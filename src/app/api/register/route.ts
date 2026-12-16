import { NextResponse } from 'next/server';
import { normalizePhone } from '@/lib/phone';
import { canonicalizeGmail } from '@/lib/email';
import {
  findParticipantByPhoneOrEmail,
  createParticipant,
} from '@/lib/supabase';
import { setParticipantCookie } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone: rawPhone, email: rawEmail } = body as {
      phone?: string;
      email?: string;
    };

    // Validate and canonicalize phone.
    const phoneResult = normalizePhone(rawPhone ?? '');
    if ('error' in phoneResult) {
      return NextResponse.json(
        { error: phoneResult.error.message },
        { status: 400 }
      );
    }
    const phone = phoneResult.phone;

    // Validate and canonicalize Gmail.
    const emailResult = canonicalizeGmail(rawEmail ?? '');
    if ('error' in emailResult) {
      return NextResponse.json(
        { error: emailResult.error.message },
        { status: 400 }
      );
    }
    const email = emailResult.email;

    // Look for existing participant by phone and/or email.
    const found = await findParticipantByPhoneOrEmail(phone, email);

    let participant;
    switch (found.kind) {
      case 'none':
        participant = await createParticipant(
          phone,
          email,
          phoneResult.countryCode ?? undefined
        );
        break;
      case 'exact':
        // Same phone + Gmail already registered: treat as an existing
        // registered participant (return them to the spin page).
        participant = found.participant;
        break;
      case 'phoneOnly':
      case 'emailOnly':
      case 'bothPartial':
        // Any partial collision reveals nothing about the existing record.
        return NextResponse.json(
          { error: 'This phone number or Gmail has already been used.' },
          { status: 409 }
        );
    }

    const response = NextResponse.json({ ok: true });
    return setParticipantCookie(response, participant.id);
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Failed to register. Please try again.' },
      { status: 500 }
    );
  }
}
