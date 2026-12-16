import { NextResponse } from 'next/server';
import { verifyAdminPassword, setAdminCookie } from '@/lib/admin-auth';

export async function POST(request: Request) {
  try {
    const { password } = (await request.json()) as { password?: string };

    if (!verifyAdminPassword(password ?? '')) {
      return NextResponse.json({ error: 'Wrong password.' }, { status: 401 });
    }

    return setAdminCookie(NextResponse.json({ ok: true }));
  } catch {
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
