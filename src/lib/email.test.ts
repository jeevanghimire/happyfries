import { describe, it, expect } from 'vitest';
import { canonicalizeGmail, validateEmail } from './email';

describe('canonicalizeGmail', () => {
  it.each([
    ['user@gmail.com', 'user@gmail.com'],
    ['USER@GMAIL.COM', 'user@gmail.com'],
    ['User.Name+tag@GMAIL.COM', 'username@gmail.com'],
    ['firstname.lastname@gmail.com', 'firstnamelastname@gmail.com'],
    ['user+newsletter@gmail.com', 'user@gmail.com'],
    ['U.S.E.R+TAG@Gmail.Com', 'user@gmail.com'],
  ])('canonicalizes %s to %s', (input, expected) => {
    const result = canonicalizeGmail(input);
    if ('error' in result) throw new Error(`unexpected error: ${result.error.message}`);
    expect(result.email).toBe(expected);
  });

  it.each([
    '',
    '   ',
    'user@yahoo.com',
    'user@googlemail.com',
    'not-an-email',
    '@gmail.com',
    'user@',
    '...@gmail.com',
    '+tag@gmail.com',
  ])('rejects %s', (input) => {
    const result = canonicalizeGmail(input);
    expect('error' in result).toBe(true);
    if ('error' in result) {
      expect(result.error.code).toBeOneOf(['INVALID', 'NOT_GMAIL']);
    }
  });
});

describe('validateEmail', () => {
  it('accepts gmail variants', () => {
    expect(validateEmail('user@gmail.com')).toBe(true);
    expect(validateEmail('User.Name+tag@GMAIL.COM')).toBe(true);
  });

  it('rejects non-gmail and invalid', () => {
    expect(validateEmail('user@yahoo.com')).toBe(false);
    expect(validateEmail('')).toBe(false);
    expect(validateEmail('not-an-email')).toBe(false);
  });
});
