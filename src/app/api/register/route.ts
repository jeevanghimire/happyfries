import { NextResponse } from 'next/server';
import { normalizePhone } from '@/lib/phone';
import { normalizeName } from '@/lib/name';
import {
  findParticipantByPhone,
  createParticipant,
} from '@/lib/supabase';
import { setParticipantCookie } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone: rawPhone, name: rawName } = body as {
      phone?: string;
      name?: string;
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

    // Validate and normalize name.
    const nameResult = normalizeName(rawName ?? '');
    if ('error' in nameResult) {
      return NextResponse.json(
        { error: nameResult.error.message },
        { status: 400 }
      );
    }
    const name = nameResult.name;

    // One phone number = one participant. Returning visitors resume the same
    // record (keeping their original name) and get no extra spin.
    let participant = await findParticipantByPhone(phone);
    if (!participant) {
      try {
        participant = await createParticipant(
          phone,
          name,
          phoneResult.countryCode ?? undefined
        );
      } catch (err) {
        // Concurrent registration for the same phone: reload the winner row.
        const code = (err as { code?: string } | null)?.code;
        if (code === '23505') {
          participant = await findParticipantByPhone(phone);
        }
        if (!participant) throw err;
      }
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
