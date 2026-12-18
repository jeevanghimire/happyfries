import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST as spin } from './route';

vi.mock('@/lib/auth', () => ({
  getParticipantIdFromCookies: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  getParticipant: vi.fn(),
  assignSpin: vi.fn(),
}));

vi.mock('@/lib/sms', () => ({
  sendPrizeSms: vi.fn(),
}));

import { getParticipantIdFromCookies } from '@/lib/auth';
import { getParticipant, assignSpin } from '@/lib/supabase';
import { sendPrizeSms } from '@/lib/sms';
import type { Participant } from '@/lib/supabase';

interface SimplMock {
  mockReturnValue: (value: unknown) => void;
  mockResolvedValue: (value: unknown) => void;
  mockResolvedValueOnce: (value: unknown) => void;
  mockRejectedValue: (value: unknown) => void;
  mockReset: () => void;
}

const mockedGetParticipantId = vi.mocked(getParticipantIdFromCookies) as unknown as SimplMock;
const mockedGetParticipant = vi.mocked(getParticipant) as unknown as SimplMock;
const mockedAssignSpin = vi.mocked(assignSpin) as unknown as SimplMock;
const mockedSendPrizeSms = vi.mocked(sendPrizeSms) as unknown as SimplMock;

const unspunParticipant: Participant = {
  id: 'participant-id',
  phone: '9841234567',
  name: 'Sita',
  offer: null,
  countryCode: null,
  spun_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const spunParticipant: Participant = {
  ...unspunParticipant,
  offer: '20% off',
  spun_at: '2026-01-01T00:00:00Z',
};

beforeEach(() => {
  vi.resetAllMocks();
  mockedGetParticipantId.mockResolvedValue('participant-id');
  mockedSendPrizeSms.mockResolvedValue(undefined);
});

describe('POST /api/spin', () => {
  it('returns 401 without a valid participant cookie', async () => {
    mockedGetParticipantId.mockResolvedValue(null);

    const response = await spin();
    expect(response.status).toBe(401);
  });

  it('assigns an offer once, sends the SMS and returns the landing angle', async () => {
    mockedGetParticipant.mockResolvedValue(unspunParticipant);
    mockedAssignSpin.mockResolvedValue({ offer: 'Buy 1 Get 1' });

    const response = await spin();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.alreadySpun).toBe(false);
    expect(body.offer).toBe('Buy 1 Get 1');
    expect(typeof body.landingAngle).toBe('number');
    expect(mockedAssignSpin).toHaveBeenCalledWith(
      'participant-id',
      expect.stringMatching(/^(Free Sauce Dip with any order|Buy 1 Get 1|10% off|20% off|30% off|Buy 2 Get 1|Free Regular fries)$/)
    );
    expect(mockedSendPrizeSms).toHaveBeenCalledWith({
      to: '9841234567',
      name: 'Sita',
      offer: 'Buy 1 Get 1',
    });
  });

  it('returns the same offer when already spun without texting again', async () => {
    mockedGetParticipant.mockResolvedValue(spunParticipant);

    const response = await spin();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.alreadySpun).toBe(true);
    expect(body.offer).toBe('20% off');
    expect(mockedAssignSpin).not.toHaveBeenCalled();
    expect(mockedSendPrizeSms).not.toHaveBeenCalled();
  });

  it('handles concurrent spin: assignSpin returns null, then reloads without texting', async () => {
    mockedGetParticipant.mockResolvedValueOnce(unspunParticipant);
    mockedAssignSpin.mockResolvedValueOnce(null);
    mockedGetParticipant.mockResolvedValueOnce({
      ...spunParticipant,
      offer: 'Free Regular fries',
    });

    const response = await spin();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.alreadySpun).toBe(true);
    expect(body.offer).toBe('Free Regular fries');
    expect(mockedSendPrizeSms).not.toHaveBeenCalled();
  });

  it('keeps the spin successful when the SMS fails', async () => {
    mockedGetParticipant.mockResolvedValue(unspunParticipant);
    mockedAssignSpin.mockResolvedValue({ offer: 'Free Regular fries' });
    mockedSendPrizeSms.mockRejectedValue(new Error('Sparrow down'));
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await spin();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.alreadySpun).toBe(false);
    expect(body.offer).toBe('Free Regular fries');
    expect(mockedAssignSpin).toHaveBeenCalledTimes(1);
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
