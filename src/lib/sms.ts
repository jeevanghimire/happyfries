// Sparrow SMS (Nepal) prize notification.

const SPARROW_SMS_ENDPOINT = 'https://api.sparrowsms.com/v2/sms/';
const SPARROW_TIMEOUT_MS = 8000;

export function buildPrizeSmsMessage(name: string, offer: string): string {
  return `Happy Fries: ${name}, you won ${offer}! Claim in our opening week at Traffic Chowk, Butwal. We'll text you the date. See you there`;
}

export interface PrizeSmsInput {
  /** 10-digit Nepali mobile number. */
  to: string;
  name: string;
  offer: string;
}

/**
 * Send the prize SMS through Sparrow's v2 API.
 * Throws on missing config or a non-success response; callers decide how to
 * handle the failure.
 */
export async function sendPrizeSms({ to, name, offer }: PrizeSmsInput): Promise<void> {
  const token = process.env.SPARROW_API_TOKEN;
  const from = process.env.SPARROW_SENDER_ID;

  if (!token || !from) {
    throw new Error(
      'Missing Sparrow SMS configuration. Set SPARROW_API_TOKEN and SPARROW_SENDER_ID.'
    );
  }

  const body = new URLSearchParams({
    token,
    from,
    to,
    text: buildPrizeSmsMessage(name, offer),
  });

  const response = await fetch(SPARROW_SMS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(SPARROW_TIMEOUT_MS),
    cache: 'no-store',
  });

  const payload = (await response.json().catch(() => null)) as {
    response_code?: number;
    response?: string;
    count?: number;
  } | null;

  if (!response.ok || payload?.response_code !== 200) {
    throw new Error(
      `Sparrow SMS failed (HTTP ${response.status})${
        payload?.response_code != null ? ` [${payload.response_code}]` : ''
      }: ${payload?.response ?? 'unknown error'}`
    );
  }
}
