// Discount wheel configuration and seat-of-the-pants math.
//
// The README ladder assigns each discount a weight. The wheel renders these
// as segments around a circle, starting at 12 o'clock and going clockwise.
// The pointer sits at 12 o'clock, so to land on a segment the wheel rotates
// until that segment's centre is under the pointer.

export interface DiscountSegment {
  discount: number;
  weight: number;
  label: string;
}

export const DISCOUNT_SEGMENTS: readonly DiscountSegment[] = [
  { discount: 5, weight: 20, label: '5% OFF' },
  { discount: 10, weight: 20, label: '10% OFF' },
  { discount: 15, weight: 15, label: '15% OFF' },
  { discount: 20, weight: 15, label: '20% OFF' },
  { discount: 25, weight: 10, label: '25% OFF' },
  { discount: 30, weight: 8, label: '30% OFF' },
  { discount: 35, weight: 5, label: '35% OFF' },
  { discount: 40, weight: 4, label: '40% OFF' },
  { discount: 45, weight: 2, label: '45% OFF' },
  { discount: 50, weight: 1, label: '50% OFF' },
];

export const TOTAL_WEIGHT = DISCOUNT_SEGMENTS.reduce((sum, s) => sum + s.weight, 0);

// Pre-compute each segment's angular span (degrees) and centre angle (degrees,
// clockwise from 12 o'clock).
export const SEGMENT_SPANS: ReadonlyArray<{
  discount: number;
  start: number;
  end: number;
  center: number;
  label: string;
}> = (() => {
  const spans: Array<{
    discount: number;
    start: number;
    end: number;
    center: number;
    label: string;
  }> = [];
  let cumulative = 0;
  for (const segment of DISCOUNT_SEGMENTS) {
    const span = (segment.weight / TOTAL_WEIGHT) * 360;
    const start = cumulative;
    const end = cumulative + span;
    spans.push({
      discount: segment.discount,
      start,
      end,
      center: (start + end) / 2,
      label: segment.label,
    });
    cumulative = end;
  }
  return spans;
})();

export function getSegmentByDiscount(discount: number): DiscountSegment | undefined {
  return DISCOUNT_SEGMENTS.find((s) => s.discount === discount);
}

/** Weighted random selection of a discount segment. */
export function spinDiscount(): DiscountSegment {
  const random = Math.random() * TOTAL_WEIGHT;
  let cumulativeWeight = 0;
  for (const segment of DISCOUNT_SEGMENTS) {
    cumulativeWeight += segment.weight;
    if (random <= cumulativeWeight) {
      return segment;
    }
  }
  return DISCOUNT_SEGMENTS[0];
}

/**
 * Rotation angle (degrees, positive = clockwise) that places the assigned
 * segment's centre under the top pointer. Negative values are normalized to
 * [0, 360).
 */
export function getLandingAngle(discount: number): number {
  const span = SEGMENT_SPANS.find((s) => s.discount === discount);
  if (!span) throw new Error(`Unknown discount: ${discount}`);
  const rotation = ((-span.center) % 360 + 360) % 360;
  return rotation;
}
