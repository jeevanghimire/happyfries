import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST as register } from './route';
import type { NextResponse } from 'next/server';
import type { Participant } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  findParticipantByPhone: vi.fn(),
  createParticipant: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  setParticipantCookie: vi.fn(),
}));

import { findParticipantByPhone, createParticipant } from '@/lib/supabase';
import { setParticipantCookie } from '@/lib/auth';

const mockedFind = vi.mocked(findParticipantByPhone);
const mockedCreate = vi.mocked(createParticipant);
const mockedSetCookie = vi.mocked(setParticipantCookie) as unknown as ReturnType<typeof vi.fn>;

function jsonBody(obj: unknown) {
  return JSON.stringify(obj);
}

const existingParticipant: Participant = {
  id: 'existing-id',
  phone: '9841234567',
  name: 'Sita',
  offer: null,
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
  it('registers a new phone + name and sets the participant cookie', async () => {
    mockedFind.mockResolvedValue(null);
    mockedCreate.mockResolvedValue({
      ...existingParticipant,
      id: 'new-id',
      name: 'Sita Devi',
      countryCode: '+977',
    });

    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '+977 9841-234567', name: '  Sita   Devi  ' }),
    });
    const response = await register(request);

    expect(response.status).toBe(200);
    expect((await response.json()).ok).toBe(true);
    expect(mockedCreate).toHaveBeenCalledWith('9841234567', 'Sita Devi', '+977');
    expect(mockedSetCookie).toHaveBeenCalled();
  });

  it('resumes an existing participant for the same phone without creating a new row', async () => {
    mockedFind.mockResolvedValue(existingParticipant);

    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '9841234567', name: 'Another Name' }),
    });
    const response = await register(request);

    expect(response.status).toBe(200);
    expect((await response.json()).ok).toBe(true);
    expect(mockedCreate).not.toHaveBeenCalled();
    expect(mockedSetCookie).toHaveBeenCalled();
  });

  it('reloads the participant when a concurrent insert hits the unique phone constraint', async () => {
    mockedFind.mockResolvedValueOnce(null).mockResolvedValueOnce(existingParticipant);
    mockedCreate.mockRejectedValue({ code: '23505' });

    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '9841234567', name: 'Sita' }),
    });
    const response = await register(request);

    expect(response.status).toBe(200);
    expect(mockedSetCookie).toHaveBeenCalled();
  });

  it('rejects invalid phone with 400', async () => {
    const request = new Request('http://localhost/api/register', {
      method: 'POST',
      body: jsonBody({ phone: '1234567890', name: 'Sita' }),
    });
    const response = await register(request);
    expect(response.status).toBe(400);
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('rejects a missing or too-short name with 400', async () => {
    for (const name of ['', '   ', 'A']) {
      const request = new Request('http://localhost/api/register', {
        method: 'POST',
        body: jsonBody({ phone: '9841234567', name }),
      });
      const response = await register(request);
      expect(response.status).toBe(400);
    }
    expect(mockedCreate).not.toHaveBeenCalled();
  });
});
