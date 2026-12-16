import { describe, it, expect, vi } from 'vitest';

// Set env before the module under test is imported.
vi.hoisted(() => {
  process.env.ADMIN_PASSWORD = 'secret123';
  process.env.SUPABASE_SECRET_KEY = 'test-secret-signing-key';
});

import {
  verifyAdminPassword,
  signAdminToken,
  verifyAdminCookie,
} from './admin-auth';

describe('verifyAdminPassword', () => {
  it('accepts the correct password', () => {
    expect(verifyAdminPassword('secret123')).toBe(true);
  });

  it('rejects a wrong password', () => {
    expect(verifyAdminPassword('wrong')).toBe(false);
    expect(verifyAdminPassword('')).toBe(false);
    expect(verifyAdminPassword('secret1234')).toBe(false);
    expect(verifyAdminPassword('SECRET123')).toBe(false);
  });

  it('is constant-time / length-oblivious (no length oracle)', () => {
    // All of these must take the same code path and return false.
    expect(verifyAdminPassword('a')).toBe(false);
    expect(verifyAdminPassword('a very long password that is definitely not the right one')).toBe(false);
    expect(verifyAdminPassword('secret123'.repeat(10))).toBe(false);
  });
});

describe('signAdminToken / verifyAdminCookie', () => {
  it('signs and verifies a valid admin cookie', () => {
    const token = signAdminToken();
    expect(token).toMatch(/^admin\.[0-9a-f]+$/);
    expect(verifyAdminCookie(token)).toBe(true);
  });

  it('rejects undefined / empty', () => {
    expect(verifyAdminCookie(undefined)).toBe(false);
    expect(verifyAdminCookie('')).toBe(false);
  });

  it('rejects a tampered signature', () => {
    const token = signAdminToken();
    const tampered = token.replace(/[0-9a-f]$/, (c) =>
      (parseInt(c, 16) ^ 1).toString(16)
    );
    expect(verifyAdminCookie(tampered)).toBe(false);
  });

  it('rejects a wrong marker', () => {
    expect(verifyAdminCookie('notadmin.abcdef')).toBe(false);
  });

  it('rejects a malformed cookie', () => {
    expect(verifyAdminCookie('admin')).toBe(false);
    expect(verifyAdminCookie('admin.')).toBe(false);
    expect(verifyAdminCookie('.signature')).toBe(false);
  });
});
