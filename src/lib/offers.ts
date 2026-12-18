// Prize wheel configuration and weighted selection.
//
// `sliceWeight` controls the drawn pie-slice size on the wheel.
// `landingWeight` controls how often the offer is actually drawn — it is
// independent, so an offer can have a normal-sized slice but be rare to land.
// Edit this list to change the promotion; the wheel slices, landing angle,
// popup wording, and winner SMS all follow from it.

export interface PrizeSegment {
  offer: string;
  sliceWeight: number;
  landingWeight: number;
}

export const PRIZE_SEGMENTS: readonly PrizeSegment[] = [
  { offer: 'Free Sauce Dip with any order', sliceWeight: 15, landingWeight: 15 },
  { offer: 'Buy 1 Get 1', sliceWeight: 7, landingWeight: 1 },
  { offer: '10% off', sliceWeight: 29, landingWeight: 29 },
  { offer: '20% off', sliceWeight: 22, landingWeight: 22 },
  { offer: '30% off', sliceWeight: 7, landingWeight: 1 },
  { offer: 'Buy 2 Get 1', sliceWeight: 15, landingWeight: 15 },
  { offer: 'Free Regular fries', sliceWeight: 5, landingWeight: 1 },
];

export const TOTAL_SLICE_WEIGHT = PRIZE_SEGMENTS.reduce(
  (sum, s) => sum + s.sliceWeight,
  0
);

export const TOTAL_LANDING_WEIGHT = PRIZE_SEGMENTS.reduce(
  (sum, s) => sum + s.landingWeight,
  0
);

// Pre-compute each segment's angular span (degrees) and centre angle (degrees,
// clockwise from 12 o'clock, where 0 is the top pointer). Slice size comes
// from sliceWeight, independent of landing odds.
export const PRIZE_SPANS: ReadonlyArray<{
  offer: string;
  sliceWeight: number;
  start: number;
  end: number;
  center: number;
}> = (() => {
  const spans: Array<{
    offer: string;
    sliceWeight: number;
    start: number;
    end: number;
    center: number;
  }> = [];
  let cumulative = 0;
  for (const segment of PRIZE_SEGMENTS) {
    const span = (segment.sliceWeight / TOTAL_SLICE_WEIGHT) * 360;
    const start = cumulative;
    const end = cumulative + span;
    spans.push({
      offer: segment.offer,
      sliceWeight: segment.sliceWeight,
      start,
      end,
      center: (start + end) / 2,
    });
    cumulative = end;
  }
  return spans;
})();

export function getSegmentByOffer(offer: string): PrizeSegment | undefined {
  return PRIZE_SEGMENTS.find((s) => s.offer === offer);
}

/** Weighted random selection of a prize offer using landing weights. */
export function spinOffer(random: () => number = Math.random): PrizeSegment {
  const roll = random() * TOTAL_LANDING_WEIGHT;
  let cumulativeWeight = 0;
  for (const segment of PRIZE_SEGMENTS) {
    cumulativeWeight += segment.landingWeight;
    if (roll <= cumulativeWeight) {
      return segment;
    }
  }
  return PRIZE_SEGMENTS[PRIZE_SEGMENTS.length - 1];
}

/**
 * Rotation angle (degrees, positive = clockwise) that places the assigned
 * offer's slice centre under the top pointer. Normalized to [0, 360).
 */
export function getLandingAngle(offer: string): number {
  const span = PRIZE_SPANS.find((s) => s.offer === offer);
  if (!span) throw new Error(`Unknown prize offer: ${offer}`);
  return ((-span.center % 360) + 360) % 360;
}
