import { describe, it, expect } from 'vitest';
import {
  PRIZE_SEGMENTS,
  PRIZE_SPANS,
  TOTAL_SLICE_WEIGHT,
  TOTAL_LANDING_WEIGHT,
  spinOffer,
  getLandingAngle,
  getSegmentByOffer,
} from './offers';

describe('PRIZE_SEGMENTS', () => {
  it('has the seven configured offers in order', () => {
    expect(PRIZE_SEGMENTS.map((s) => s.offer)).toEqual([
      'Free Sauce Dip with any order',
      'Buy 1 Get 1',
      '10% off',
      '20% off',
      '30% off',
      'Buy 2 Get 1',
      'Free Regular fries',
    ]);
  });

  it('keeps pie slice sizes and landing weights separate', () => {
    expect(PRIZE_SEGMENTS.map((s) => s.sliceWeight)).toEqual([15, 7, 29, 22, 7, 15, 5]);
    expect(PRIZE_SEGMENTS.map((s) => s.landingWeight)).toEqual([15, 1, 29, 22, 1, 15, 1]);
  });

  it('slice weights sum to 100 and landing weights sum to 84', () => {
    expect(TOTAL_SLICE_WEIGHT).toBe(100);
    expect(TOTAL_LANDING_WEIGHT).toBe(84);
  });

  it('each weight is positive', () => {
    for (const segment of PRIZE_SEGMENTS) {
      expect(segment.sliceWeight).toBeGreaterThan(0);
      expect(segment.landingWeight).toBeGreaterThan(0);
    }
  });
});

describe('PRIZE_SPANS', () => {
  it('covers the full circle without gaps or overlaps', () => {
    expect(PRIZE_SPANS[0].start).toBe(0);
    expect(PRIZE_SPANS[PRIZE_SPANS.length - 1].end).toBeCloseTo(360);
    for (let i = 1; i < PRIZE_SPANS.length; i++) {
      expect(PRIZE_SPANS[i].start).toBeCloseTo(PRIZE_SPANS[i - 1].end);
    }
  });

  it('sizes each slice by sliceWeight, not landingWeight', () => {
    for (const span of PRIZE_SPANS) {
      expect(span.end - span.start).toBeCloseTo(
        (span.sliceWeight / TOTAL_SLICE_WEIGHT) * 360
      );
    }
    // Free Regular fries keeps its 5% slice even though it lands ~1.2% of the time.
    const fries = PRIZE_SPANS.find((s) => s.offer === 'Free Regular fries')!;
    expect(fries.end - fries.start).toBeCloseTo(18);
  });
});

describe('spinOffer', () => {
  it('always returns a valid segment', () => {
    for (let i = 0; i < 1000; i++) {
      const segment = spinOffer();
      expect(PRIZE_SEGMENTS.map((s) => s.offer)).toContain(segment.offer);
    }
  });

  it('maps random rolls across cumulative landing weights', () => {
    // Landing cumulative bounds: 15, 16, 45, 67, 68, 83, 84 (total 84)
    expect(spinOffer(() => 0).offer).toBe('Free Sauce Dip with any order');
    expect(spinOffer(() => 0.19).offer).toBe('Buy 1 Get 1');
    expect(spinOffer(() => 0.3).offer).toBe('10% off');
    expect(spinOffer(() => 0.6).offer).toBe('20% off');
    expect(spinOffer(() => 0.805).offer).toBe('30% off');
    expect(spinOffer(() => 0.9).offer).toBe('Buy 2 Get 1');
    expect(spinOffer(() => 0.99).offer).toBe('Free Regular fries');
  });
});

describe('getSegmentByOffer', () => {
  it('returns the segment for a known offer', () => {
    const segment = getSegmentByOffer('Buy 1 Get 1');
    expect(segment?.sliceWeight).toBe(7);
    expect(segment?.landingWeight).toBe(1);
    expect(getSegmentByOffer('Unknown offer')).toBeUndefined();
  });
});

describe('getLandingAngle', () => {
  it('returns an angle in [0, 360)', () => {
    for (const segment of PRIZE_SEGMENTS) {
      const angle = getLandingAngle(segment.offer);
      expect(angle).toBeGreaterThanOrEqual(0);
      expect(angle).toBeLessThan(360);
    }
  });

  it('maps each offer to its slice centre under the top pointer', () => {
    // First slice spans [0, 54) with centre 27 -> rotation 333
    expect(getLandingAngle('Free Sauce Dip with any order')).toBeCloseTo(333, 3);
    // Last slice ends at 360 with span 18, centre 351 -> rotation 9
    expect(getLandingAngle('Free Regular fries')).toBeCloseTo(9, 3);
  });

  it('is deterministic per offer', () => {
    expect(getLandingAngle('20% off')).toBe(getLandingAngle('20% off'));
  });

  it('throws for an unknown offer', () => {
    expect(() => getLandingAngle('Mystery prize')).toThrow();
  });
});
