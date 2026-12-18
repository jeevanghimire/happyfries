import { describe, it, expect } from 'vitest';
import { normalizeName, validateName } from './name';

describe('normalizeName', () => {
  it('trims and collapses whitespace', () => {
    expect(normalizeName('  Sita   Devi  ')).toEqual({ name: 'Sita Devi' });
  });

  it('rejects empty or whitespace-only names', () => {
    expect(normalizeName('')).toHaveProperty('error');
    expect(normalizeName('   ')).toHaveProperty('error');
  });

  it('rejects names shorter than 2 characters', () => {
    expect(normalizeName('A')).toHaveProperty('error');
  });

  it('rejects names longer than 80 characters', () => {
    expect(normalizeName('a'.repeat(81))).toHaveProperty('error');
  });

  it('accepts a normal name', () => {
    const result = normalizeName('Ram Bahadur');
    expect('name' in result && result.name).toBe('Ram Bahadur');
  });
});

describe('validateName', () => {
  it('accepts valid names and rejects invalid ones', () => {
    expect(validateName('Sita')).toBe(true);
    expect(validateName(' ')).toBe(false);
    expect(validateName('A')).toBe(false);
  });
});
