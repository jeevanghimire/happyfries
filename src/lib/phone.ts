// Nepali mobile phone normalization and validation.
//
// A valid Nepali mobile is exactly 10 digits starting with `97` or `98`.
// Input may contain spaces, dashes, and an optional `+977` / `977` country
// code prefix, all of which are stripped during normalization.

export interface PhoneError {
  code: 'INVALID';
  message: string;
}

export interface PhoneResult {
  phone: string;
  countryCode: string | null;
}

export function normalizePhone(phone: string): PhoneResult | { error: PhoneError } {
  if (typeof phone !== 'string' || phone.trim() === '') {
    return { error: { code: 'INVALID', message: 'Phone number is required' } };
  }

  // Strip everything that isn't a digit or a leading plus.
  const digits = phone.replace(/[^\d]/g, '');

  // Detect an optional country-code prefix `977` (or `+977`).
  let countryCode: string | null = null;
  let cleaned = digits;
  if (cleaned.startsWith('977') && cleaned.length > 10) {
    countryCode = '+977';
    cleaned = cleaned.slice(3);
  }

  // Must be exactly 10 digits starting with 97 or 98.
  if (!/^(97|98)\d{8}$/.test(cleaned)) {
    return {
      error: {
        code: 'INVALID',
        message:
          'Enter a valid Nepali mobile number (10 digits starting with 97 or 98).',
      },
    };
  }

  return { phone: cleaned, countryCode };
}

export function validatePhone(phone: string): boolean {
  const result = normalizePhone(phone);
  return !('error' in result);
}
