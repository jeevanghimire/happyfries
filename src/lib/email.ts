// Gmail canonicalization and validation.
//
// A valid address must be `@gmail.com`. Canonical form lowercases the whole
// address, removes dots from the local part, and drops any `+tag` suffix.
// Variants (case, dots, +tag) resolve to the same canonical identity.

export interface EmailError {
  code: 'INVALID' | 'NOT_GMAIL';
  message: string;
}

export function canonicalizeGmail(email: string): { email: string } | { error: EmailError } {
  if (typeof email !== 'string' || email.trim() === '') {
    return { error: { code: 'INVALID', message: 'Gmail address is required' } };
  }

  const trimmed = email.trim();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return { error: { code: 'INVALID', message: 'Enter a valid email address' } };
  }

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1).toLowerCase();

  if (domain !== 'gmail.com') {
    return {
      error: {
        code: 'NOT_GMAIL',
        message: 'Only @gmail.com addresses are accepted.',
      },
    };
  }

  // Drop any +tag from the local part.
  const plusIndex = local.indexOf('+');
  const localPart = plusIndex !== -1 ? local.slice(0, plusIndex) : local;

  // Strip dots and lowercase.
  const canonicalLocal = localPart.replace(/\./g, '').toLowerCase();

  if (canonicalLocal.length === 0) {
    return { error: { code: 'INVALID', message: 'Enter a valid email address' } };
  }

  return { email: `${canonicalLocal}@gmail.com` };
}

export function validateEmail(email: string): boolean {
  const result = canonicalizeGmail(email);
  return !('error' in result);
}
