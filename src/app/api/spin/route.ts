import { NextResponse } from "next/server";
import { getParticipantIdFromCookies } from "@/lib/auth";
import { getParticipant, assignSpin } from "@/lib/supabase";
import { PRIZE_SEGMENTS, spinOffer, getLandingAngle } from "@/lib/offers";
import { sendPrizeSms } from "@/lib/sms";

export async function POST() {
  try {
    const participantId = await getParticipantIdFromCookies();
    if (!participantId) {
      return NextResponse.json(
        { error: "Not registered. Please register first." },
        { status: 401 },
      );
    }

    const participant = await getParticipant(participantId);
    if (!participant) {
      return NextResponse.json(
        { error: "Participant not found." },
        { status: 404 },
      );
    }

    // Already spun: return the same offer without assigning or texting again.
    if (participant.spun_at != null && participant.offer != null) {
      return respondAlreadySpun(participant.offer);
    }

    // Assign an offer exactly once, atomically.
    const segment = spinOffer();
    const result = await assignSpin(participant.id, segment.offer);

    if (!result) {
      // Concurrent request already assigned; reload the assigned offer.
      const refreshed = await getParticipant(participantId);
      if (refreshed?.offer != null) {
        return respondAlreadySpun(refreshed.offer);
      }
      return NextResponse.json(
        { error: "Spin assignment failed. Please try again." },
        { status: 500 },
      );
    }

    // Notify the winner once, only on the request that assigned the offer.
    // SMS failure never rolls back or fails the spin.
    try {
      await sendPrizeSms({
        to: participant.phone,
        name: participant.name,
        offer: result.offer,
      });
    } catch (smsError) {
      console.error("Prize SMS error:", smsError);
    }

    return NextResponse.json({
      alreadySpun: false,
      offer: result.offer,
      landingAngle: getLandingAngle(result.offer),
    });
  } catch (error) {
    console.error("Spin error:", error);
    return NextResponse.json(
      { error: "Failed to spin. Please try again." },
      { status: 500 },
    );
  }
}

function respondAlreadySpun(offer: string) {
  const segment = PRIZE_SEGMENTS.find((s) => s.offer === offer);
  return NextResponse.json({
    alreadySpun: true,
    offer,
    landingAngle: segment ? getLandingAngle(offer) : 0,
  });
}
