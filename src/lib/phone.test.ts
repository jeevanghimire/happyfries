import { describe, it, expect } from 'vitest';
import { normalizePhone, validatePhone } from './phone';

describe('normalizePhone', () => {
  it.each([
    ['9841234567', '9841234567', null],
    ['9741234567', '9741234567', null],
    ['+977 9841-234567', '9841234567', '+977'],
    ['9779841234567', '9841234567', '+977'],
    ['98 41 23 45 67', '9841234567', null],
    ['+9779841234567', '9841234567', '+977'],
    ['9700000000', '9700000000', null],
  ])('normalizes %s to %s', (input, expected, expectedCountryCode) => {
    const result = normalizePhone(input);
    if ('error' in result) throw new Error(`unexpected error: ${result.error.message}`);
    expect(result.phone).toBe(expected);
    expect(result.countryCode).toBe(expectedCountryCode);
  });

  it.each([
    '',
    '   ',
    '1234567890', // does not start with 97/98
    '9912345678', // does not start with 97/98
    '984123456', // 9 digits
    '98412345678', // 11 digits
    '977984123456', // 977 prefix but only 9 digits remain
    'not-a-phone',
  ])('rejects %s', (input) => {
    const result = normalizePhone(input);
    expect('error' in result).toBe(true);
    if ('error' in result) {
      expect(result.error.code).toBe('INVALID');
    }
  });
});

describe('validatePhone', () => {
  it('accepts valid Nepali mobiles', () => {
    expect(validatePhone('9841234567')).toBe(true);
    expect(validatePhone('+977 9841-234567')).toBe(true);
  });

  it('rejects invalid input', () => {
    expect(validatePhone('')).toBe(false);
    expect(validatePhone('1234567890')).toBe(false);
    expect(validatePhone('984123456')).toBe(false);
  });
});
