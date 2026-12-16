import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { PARTICIPANT_COOKIE_NAME } from './cookie';

// Signed, HttpOnly participant cookie.
// Identifies the registered participant so /spin can load their row without
// revealing any data about other participants. This module is server-only
// (it reads cookies via next/headers) but is not a Client-callable Server
// Action, so it does not use the "use server" directive.

const COOKIE_NAME = PARTICIPANT_COOKIE_NAME;

function cookieAttributes(signed: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === 'production' ? 'Secure; ' : '';
  return `${COOKIE_NAME}=${signed}; Path=/; HttpOnly; ${secure}SameSite=Lax; Max-Age=${maxAge}`;
}

function getSecret(): string {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error('Missing SUPABASE_SECRET_KEY environment variable');
  }
  return secret;
}

export function signParticipant(participantId: string): string {
  const secret = getSecret();
  const mac = createHmac('sha256', secret);
  mac.update(participantId);
  const signature = mac.digest('hex');
  return `${participantId}.${signature}`;
}

export function verifyParticipantCookie(value: string | undefined): string | null {
  if (!value) return null;
  const secret = getSecret();
  const dot = value.lastIndexOf('.');
  if (dot <= 0) return null;
  const participantId = value.slice(0, dot);
  const signature = value.slice(dot + 1);
  const mac = createHmac('sha256', secret);
  mac.update(participantId);
  const expected = mac.digest('hex');
  if (!timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'))) {
    return null;
  }
  return participantId;
}

export async function getParticipantIdFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  return verifyParticipantCookie(value);
}

export function setParticipantCookie(
  response: NextResponse,
  participantId: string
): NextResponse {
  const signed = signParticipant(participantId);
  response.headers.set(
    'Set-Cookie',
    cookieAttributes(signed, 60 * 60 * 24 * 30)
  );
  return response;
}
