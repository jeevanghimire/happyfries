// Participant name normalization and validation.

export interface NameError {
  code: 'INVALID';
  message: string;
}

export function normalizeName(name: string): { name: string } | { error: NameError } {
  if (typeof name !== 'string' || name.trim() === '') {
    return { error: { code: 'INVALID', message: 'Name is required' } };
  }

  const normalized = name.trim().replace(/\s+/g, ' ');

  if (normalized.length < 2) {
    return {
      error: { code: 'INVALID', message: 'Enter your name (at least 2 characters).' },
    };
  }

  if (normalized.length > 80) {
    return {
      error: { code: 'INVALID', message: 'Name must be 80 characters or fewer.' },
    };
  }

  return { name: normalized };
}

export function validateName(name: string): boolean {
  return !('error' in normalizeName(name));
}
