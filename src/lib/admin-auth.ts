import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME } from './cookie';

// Signed, HttpOnly admin cookie.
// Grants access to the /admin winners view. The admin password itself is
// never stored in the cookie; the cookie only carries a signed marker proving
// the correct ADMIN_PASSWORD was presented at login.
//
// Signing uses SUPABASE_SECRET_KEY (server-only), so clients cannot forge it.

const COOKIE_NAME = ADMIN_COOKIE_NAME;

// Longest lifetime browsers generally accept (~400 days). No in-app expiry
// timer or logout is provided, per spec.
const MAX_AGE = 60 * 60 * 24 * 400;

// Fixed HMAC key used only to derive fixed-length hashes so password
// comparison is constant-time and length-oblivious (no length oracle).
const PASSWORD_HASH_KEY = Buffer.from('happyfries-admin-password', 'utf8');

function cookieAttributes(signed: string): string {
  const secure = process.env.NODE_ENV === 'production' ? 'Secure; ' : '';
  return `${COOKIE_NAME}=${signed}; Path=/; HttpOnly; ${secure}SameSite=Lax; Max-Age=${MAX_AGE}`;
}

function getSigningSecret(): string {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error('Missing SUPABASE_SECRET_KEY environment variable');
  }
  return secret;
}

export function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error('Missing ADMIN_PASSWORD environment variable');
  }
  return password;
}

/**
 * Constant-time, length-oblivious comparison of the supplied password against
 * ADMIN_PASSWORD. Returns true only when they match exactly.
 */
export function verifyAdminPassword(password: string): boolean {
  const expected = getAdminPassword();
  const expectedHash = createHmac('sha256', PASSWORD_HASH_KEY)
    .update(expected)
    .digest();
  const providedHash = createHmac('sha256', PASSWORD_HASH_KEY)
    .update(password)
    .digest();
  return timingSafeEqual(expectedHash, providedHash);
}

export function signAdminToken(): string {
  const secret = getSigningSecret();
  const mac = createHmac('sha256', secret);
  mac.update('admin');
  const signature = mac.digest('hex');
  return `admin.${signature}`;
}

export function verifyAdminCookie(value: string | undefined): boolean {
  if (!value) return false;
  const secret = getSigningSecret();
  const dot = value.lastIndexOf('.');
  if (dot <= 0) return false;
  const marker = value.slice(0, dot);
  const signature = value.slice(dot + 1);
  if (marker !== 'admin') return false;
  const mac = createHmac('sha256', secret);
  mac.update(marker);
  const expected = mac.digest('hex');
  const expectedBytes = Buffer.from(expected, 'hex');
  const providedBytes = Buffer.from(signature, 'hex');
  if (expectedBytes.length !== providedBytes.length) return false;
  return timingSafeEqual(providedBytes, expectedBytes);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyAdminCookie(cookieStore.get(COOKIE_NAME)?.value);
}

export function setAdminCookie(response: NextResponse): NextResponse {
  const signed = signAdminToken();
  response.headers.set('Set-Cookie', cookieAttributes(signed));
  return response;
}

export function clearAdminCookie(response: NextResponse): NextResponse {
  const secure = process.env.NODE_ENV === 'production' ? 'Secure; ' : '';
  response.headers.set(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; ${secure}SameSite=Lax; Max-Age=0`
  );
  return response;
}
