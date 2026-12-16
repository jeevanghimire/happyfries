import { NextResponse } from 'next/server';
import { getParticipantIdFromCookies } from '@/lib/auth';
import { getParticipant, assignSpin } from '@/lib/supabase';
import { DISCOUNT_SEGMENTS, spinDiscount, getLandingAngle } from '@/lib/discount';

export async function POST() {
  try {
    const participantId = await getParticipantIdFromCookies();
    if (!participantId) {
      return NextResponse.json(
        { error: 'Not registered. Please register first.' },
        { status: 401 }
      );
    }

    const participant = await getParticipant(participantId);
    if (!participant) {
      return NextResponse.json({ error: 'Participant not found.' }, { status: 404 });
    }

    // Already spun: return the same discount without assigning again.
    if (participant.spun_at != null && participant.discount != null) {
      return respondAlreadySpun(participant.discount);
    }

    // Assign a discount exactly once, atomically.
    const segment = spinDiscount();
    const result = await assignSpin(participant.id, segment.discount);

    if (!result) {
      // Concurrent request already assigned; reload the assigned discount.
      const refreshed = await getParticipant(participantId);
      if (refreshed?.discount != null) {
        return respondAlreadySpun(refreshed.discount);
      }
      return NextResponse.json(
        { error: 'Spin assignment failed. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      alreadySpun: false,
      discount: result.discount,
      label: result.label,
      landingAngle: getLandingAngle(result.discount),
    });
  } catch (error) {
    console.error('Spin error:', error);
    return NextResponse.json({ error: 'Failed to spin. Please try again.' }, { status: 500 });
  }
}

function respondAlreadySpun(
  discount: number,
  labelOverride?: string
) {
  const segment = DISCOUNT_SEGMENTS.find((s) => s.discount === discount);
  return NextResponse.json({
    alreadySpun: true,
    discount,
    label: labelOverride ?? segment?.label ?? `${discount}% OFF`,
    landingAngle: getLandingAngle(discount),
  });
}
