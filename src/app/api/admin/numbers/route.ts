import { NextResponse } from 'next/server';
import { getAllPhoneNumbers } from '@/lib/supabase';

// Simple admin protection - in production, use proper authentication
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'happyfries-admin-2024';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get('secret');

    if (secret !== ADMIN_SECRET) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const numbers = await getAllPhoneNumbers();

    return NextResponse.json({
      success: true,
      count: numbers.length,
      numbers,
    });
  } catch (error) {
    console.error('Admin error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch numbers' },
      { status: 500 }
    );
  }
}