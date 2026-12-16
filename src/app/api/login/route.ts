import { NextRequest, NextResponse } from 'next/server';
import { validatePhoneNumber, validateEmail, getOrCreatePhoneNumber, getPhoneNumberEntry } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { phoneNumber, email } = await request.json();

    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }

    // Validate phone number
    if (!validatePhoneNumber(phoneNumber)) {
      return NextResponse.json(
        { error: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    // Validate email if provided
    if (email && !validateEmail(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Clean phone number
    const cleanedPhone = phoneNumber.replace(/\D/g, '');

    // Check if user exists and get their spin count
    const existingEntry = await getPhoneNumberEntry(cleanedPhone);
    const maxSpins = parseInt(process.env.NEXT_PUBLIC_MAX_SPINS || '5');
    const spinsUsed = existingEntry?.spins_used || 0;
    const spinsRemaining = Math.max(0, maxSpins - spinsUsed);

    // Get or create phone number (this increments spins_used for new users)
    // Pass email to update if provided
    await getOrCreatePhoneNumber(cleanedPhone, email);

    return NextResponse.json({
      success: true,
      phoneNumber: cleanedPhone,
      email: email || existingEntry?.email || null,
      spinsRemaining,
      maxSpins,
      isNewUser: !existingEntry,
      discountsWon: existingEntry?.discounts_won || [],
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Failed to process login. Please try again.' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phoneNumber = searchParams.get('phone');

    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }

    const entry = await getPhoneNumberEntry(phoneNumber);
    const maxSpins = parseInt(process.env.NEXT_PUBLIC_MAX_SPINS || '5');
    const spinsUsed = entry?.spins_used || 0;
    const spinsRemaining = Math.max(0, maxSpins - spinsUsed);

    return NextResponse.json({
      phoneNumber,
      email: entry?.email || null,
      spinsUsed,
      spinsRemaining,
      maxSpins,
      discountsWon: entry?.discounts_won || [],
      createdAt: entry?.created_at,
      lastSpinAt: entry?.last_spin_at,
    });
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: 'Failed to get user data' },
      { status: 500 }
    );
  }
}