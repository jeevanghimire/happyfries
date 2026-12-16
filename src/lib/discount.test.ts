import { describe, it, expect } from 'vitest';
import {
  DISCOUNT_SEGMENTS,
  TOTAL_WEIGHT,
  spinDiscount,
  getLandingAngle,
  getSegmentByDiscount,
  SEGMENT_SPANS,
} from './discount';

describe('DISCOUNT_SEGMENTS', () => {
  it('has the ten README ladder discounts', () => {
    const discounts = DISCOUNT_SEGMENTS.map((s) => s.discount);
    expect(discounts).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
  });

  it('weights sum to 100', () => {
    expect(TOTAL_WEIGHT).toBe(100);
  });

  it('each weight is positive', () => {
    for (const segment of DISCOUNT_SEGMENTS) {
      expect(segment.weight).toBeGreaterThan(0);
    }
  });
});

describe('spinDiscount', () => {
  it('always returns a valid segment', () => {
    for (let i = 0; i < 1000; i++) {
      const segment = spinDiscount();
      expect(DISCOUNT_SEGMENTS.map((s) => s.discount)).toContain(segment.discount);
    }
  });
});

describe('getSegmentByDiscount', () => {
  it('returns the segment for a known discount', () => {
    expect(getSegmentByDiscount(50)?.label).toBe('50% OFF');
    expect(getSegmentByDiscount(5)?.label).toBe('5% OFF');
    expect(getSegmentByDiscount(99)).toBeUndefined();
  });
});

describe('getLandingAngle', () => {
  it('returns an angle in [0, 360)', () => {
    for (const segment of DISCOUNT_SEGMENTS) {
      const angle = getLandingAngle(segment.discount);
      expect(angle).toBeGreaterThanOrEqual(0);
      expect(angle).toBeLessThan(360);
    }
  });

  it('maps each discount to its segment centre under the top pointer', () => {
    // 5% segment spans [0, 72) with centre 36 -> rotation 324
    expect(getLandingAngle(5)).toBeCloseTo(324);
    // 50% segment spans [356.4, 360) with centre 358.2 -> rotation 1.8
    expect(getLandingAngle(50)).toBeCloseTo(1.8);
  });

  it('is deterministic per discount', () => {
    expect(getLandingAngle(25)).toBe(getLandingAngle(25));
  });
});

describe('SEGMENT_SPANS', () => {
  it('covers the full circle without gaps or overlaps', () => {
    expect(SEGMENT_SPANS[0].start).toBe(0);
    expect(SEGMENT_SPANS[SEGMENT_SPANS.length - 1].end).toBeCloseTo(360);
    for (let i = 1; i < SEGMENT_SPANS.length; i++) {
      expect(SEGMENT_SPANS[i].start).toBeCloseTo(SEGMENT_SPANS[i - 1].end);
    }
  });
});
