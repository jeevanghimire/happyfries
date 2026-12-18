import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { buildPrizeSmsMessage, sendPrizeSms } from './sms';

describe('buildPrizeSmsMessage', () => {
  it('builds the exact prize message with name and offer', () => {
    expect(buildPrizeSmsMessage('Sita', 'Buy 1 Get 1')).toBe(
      "Happy Fries: Sita, you won Buy 1 Get 1! Claim in our opening week at Traffic Chowk, Butwal. We'll text you the date. See you there"
    );
  });
});

describe('sendPrizeSms', () => {
  const originalToken = process.env.SPARROW_API_TOKEN;
  const originalSender = process.env.SPARROW_SENDER_ID;

  beforeEach(() => {
    process.env.SPARROW_API_TOKEN = 'test-token';
    process.env.SPARROW_SENDER_ID = 'HappyFries';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalToken === undefined) delete process.env.SPARROW_API_TOKEN;
    else process.env.SPARROW_API_TOKEN = originalToken;
    if (originalSender === undefined) delete process.env.SPARROW_SENDER_ID;
    else process.env.SPARROW_SENDER_ID = originalSender;
  });

  it('posts token, sender, recipient and message to Sparrow v2', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ response_code: 200, count: 1, response: 'queued' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await sendPrizeSms({ to: '9841234567', name: 'Sita', offer: '20% off' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.sparrowsms.com/v2/sms/');
    expect(init.method).toBe('POST');
    const params = new URLSearchParams(String(init.body));
    expect(params.get('token')).toBe('test-token');
    expect(params.get('from')).toBe('HappyFries');
    expect(params.get('to')).toBe('9841234567');
    expect(params.get('text')).toBe(
      "Happy Fries: Sita, you won 20% off! Claim in our opening week at Traffic Chowk, Butwal. We'll text you the date. See you there"
    );
  });

  it('throws when Sparrow returns an error response code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ response_code: 1012, response: 'No Credits Available' }),
      })
    );

    await expect(
      sendPrizeSms({ to: '9841234567', name: 'Sita', offer: '20% off' })
    ).rejects.toThrow(/Sparrow SMS failed/);
  });

  it('throws when Sparrow configuration is missing', async () => {
    delete process.env.SPARROW_API_TOKEN;
    await expect(
      sendPrizeSms({ to: '9841234567', name: 'Sita', offer: '20% off' })
    ).rejects.toThrow(/Missing Sparrow SMS configuration/);
  });
});
