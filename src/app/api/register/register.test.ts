import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST as register } from './route';
import type { NextResponse } from 'next/server';
import type { Participant } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  findParticipantByPhoneOrEmail: vi.fn(),
  createParticipant: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  setParticipantCookie: vi.fn(),
}));

import { findParticipantByPhoneOrEmail, createParticipant } from '@/lib/supabase';
import { setParticipantCookie } from '@/lib/auth';

const mockedFind = vi.mocked(findParticipantByPhoneOrEmail);
const mockedCreate = vi.mocked(createParticipant);
const mockedSetCookie = vi.mocked(setParticipantCookie) as unknown as ReturnType<typeof vi.fn>;

function jsonBody(obj: unknown) {
  return JSON.stringify(obj);
}

const newParticipant: Participant = {
  id: 'new-id',
  phone: '9841234567',
  email: 'username@gmail.com',
  discount: null,
  spun_at: null,
  countryCode: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const exactParticipant: Participant = {
  id: 'exact-id',
  phone: '9841234567',
  email: 'user@gmail.com',
  discount: null,
  spun_at: null,
  countryCode: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

beforeEach(() => {
  vi.resetAllMocks();
  mockedSetCookie.mockImplementation((response: NextResponse) => response);
});

describe('POST /api/register', () => {
  it('registers a new pair and sets the participant cookie', async () => {
    mockedFind.mockResolvedValue({ kind: 'none' });
    mockedCreate.mockResolvedValue(newParticipant);

    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '+977 9841-234567', email: 'User.Name@gmail.com' }),
    });
    const response = await register(request);

    expect(response.status).toBe(200);
    expect((await response.json()).ok).toBe(true);
    expect(mockedCreate).toHaveBeenCalledWith('9841234567', 'username@gmail.com', '+977');
    expect(mockedSetCookie).toHaveBeenCalled();
  });

  it('treats an exact existing pair as already registered', async () => {
    mockedFind.mockResolvedValue({ kind: 'exact', participant: exactParticipant });

    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '9841234567', email: 'user@gmail.com' }),
    });
    const response = await register(request);

    expect(response.status).toBe(200);
    expect((await response.json()).ok).toBe(true);
    expect(mockedCreate).not.toHaveBeenCalled();
    expect(mockedSetCookie).toHaveBeenCalled();
  });

  it('returns generic 409 for phone-only collision', async () => {
    mockedFind.mockResolvedValue({
      kind: 'phoneOnly',
      participant: exactParticipant,
    });

    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '9841234567', email: 'different@gmail.com' }),
    });
    const response = await register(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('This phone number or Gmail has already been used.');
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('returns generic 409 for email-only collision', async () => {
    mockedFind.mockResolvedValue({
      kind: 'emailOnly',
      participant: exactParticipant,
    });

    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '9811111111', email: 'user@gmail.com' }),
    });
    const response = await register(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('This phone number or Gmail has already been used.');
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('rejects invalid phone with 400', async () => {
    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '1234567890', email: 'user@gmail.com' }),
    });
    const response = await register(request);
    expect(response.status).toBe(400);
  });

  it('rejects non-gmail email with 400', async () => {
    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '9841234567', email: 'user@yahoo.com' }),
    });
    const response = await register(request);
    expect(response.status).toBe(400);
  });
});
