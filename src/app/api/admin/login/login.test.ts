import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST as login } from './route';

vi.mock('@/lib/admin-auth', () => ({
  verifyAdminPassword: vi.fn(),
  setAdminCookie: vi.fn((response: Response) => response),
}));

import { verifyAdminPassword, setAdminCookie } from '@/lib/admin-auth';

const mockedVerify = vi.mocked(verifyAdminPassword);
const mockedSetCookie = vi.mocked(setAdminCookie) as unknown as ReturnType<
  typeof vi.fn
>;

function jsonBody(obj: unknown) {
  return JSON.stringify(obj);
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedSetCookie.mockImplementation((response: Response) => response);
});

describe('POST /api/admin/login', () => {
  it('accepts the correct password and sets a cookie', async () => {
    mockedVerify.mockReturnValue(true);

    const request = new Request('http://localhost/api/admin/login', {
      method: 'POST',
      body: jsonBody({ password: 'secret123' }),
    });
    const response = await login(request);

    expect(response.status).toBe(200);
    expect((await response.json()).ok).toBe(true);
    expect(mockedVerify).toHaveBeenCalledWith('secret123');
    expect(mockedSetCookie).toHaveBeenCalled();
  });

  it('rejects a wrong password with 401 and no cookie', async () => {
    mockedVerify.mockReturnValue(false);

    const request = new Request('http://localhost/api/admin/login', {
      method: 'POST',
      body: jsonBody({ password: 'wrong' }),
    });
    const response = await login(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe('Wrong password.');
    expect(mockedSetCookie).not.toHaveBeenCalled();
  });

  it('rejects a missing password with 401', async () => {
    mockedVerify.mockReturnValue(false);

    const request = new Request('http://localhost/api/admin/login', {
      method: 'POST',
      body: jsonBody({}),
    });
    const response = await login(request);

    expect(response.status).toBe(401);
    expect(mockedSetCookie).not.toHaveBeenCalled();
  });
});
