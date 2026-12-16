import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST as spin } from './route';

vi.mock('@/lib/auth', () => ({
  getParticipantIdFromCookies: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  getParticipant: vi.fn(),
  assignSpin: vi.fn(),
}));

import { getParticipantIdFromCookies } from '@/lib/auth';
import { getParticipant, assignSpin } from '@/lib/supabase';
import type { Participant } from '@/lib/supabase';

interface SimplMock {
  mockReturnValue: (value: unknown) => void;
  mockResolvedValue: (value: unknown) => void;
  mockResolvedValueOnce: (value: unknown) => void;
  mockReset: () => void;
}

const mockedGetParticipantId = vi.mocked(getParticipantIdFromCookies) as unknown as SimplMock;
const mockedGetParticipant = vi.mocked(getParticipant) as unknown as SimplMock;
const mockedAssignSpin = vi.mocked(assignSpin) as unknown as SimplMock;

const unspunParticipant: Participant = {
  id: 'participant-id',
  phone: '9841234567',
  email: 'user@gmail.com',
  discount: null,
  countryCode: null,
  spun_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const spunParticipant: Participant = {
  id: 'participant-id',
  phone: '9841234567',
  email: 'user@gmail.com',
  discount: 25,
  countryCode: null,
  spun_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

beforeEach(() => {
  vi.resetAllMocks();
  mockedGetParticipantId.mockResolvedValue('participant-id');
});

describe('POST /api/spin', () => {
  it('returns 401 without a valid participant cookie', async () => {
    mockedGetParticipantId.mockResolvedValue(null);

    const response = await spin();
    expect(response.status).toBe(401);
  });

  it('assigns a discount once for an unspun participant', async () => {
    mockedGetParticipant.mockResolvedValue(unspunParticipant);
    mockedAssignSpin.mockResolvedValue({ discount: 25, label: '25% OFF' });

    const response = await spin();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.alreadySpun).toBe(false);
    expect(body.discount).toBe(25);
    expect(body.label).toBe('25% OFF');
    expect(typeof body.landingAngle).toBe('number');
    expect(mockedAssignSpin).toHaveBeenCalledWith('participant-id', expect.any(Number));
  });

  it('returns the same discount when already spun (no re-assignment)', async () => {
    mockedGetParticipant.mockResolvedValue(spunParticipant);

    const response = await spin();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.alreadySpun).toBe(true);
    expect(body.discount).toBe(25);
    expect(mockedAssignSpin).not.toHaveBeenCalled();
  });

  it('handles concurrent spin: assignSpin returns null, then reloads the assigned discount', async () => {
    mockedGetParticipant.mockResolvedValueOnce(unspunParticipant);
    mockedAssignSpin.mockResolvedValueOnce(null);
    mockedGetParticipant.mockResolvedValueOnce({
      ...spunParticipant,
      discount: 30,
    });

    const response = await spin();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.alreadySpun).toBe(true);
    expect(body.discount).toBe(30);
  });
});
