import { NextRequest, NextResponse } from 'next/server';
import { getPhoneNumberEntry, getOrCreatePhoneNumber, updateDiscountsWon } from '@/lib/supabase';

// Wheel segments: 5% to 50% discount variations
const WHEEL_SEGMENTS = [
  { discount: 5, weight: 20, label: '5% OFF' },
  { discount: 10, weight: 20, label: '10% OFF' },
  { discount: 15, weight: 15, label: '15% OFF' },
  { discount: 20, weight: 15, label: '20% OFF' },
  { discount: 25, weight: 10, label: '25% OFF' },
  { discount: 30, weight: 8, label: '30% OFF' },
  { discount: 35, weight: 5, label: '35% OFF' },
  { discount: 40, weight: 4, label: '40% OFF' },
  { discount: 45, weight: 2, label: '45% OFF' },
  { discount: 50, weight: 1, label: '50% OFF' },
];

// Calculate total weight
const TOTAL_WEIGHT = WHEEL_SEGMENTS.reduce((sum, s) => sum + s.weight, 0);

// Spin the wheel - weighted random selection
function spinWheel(): { discount: number; label: string } {
  const random = Math.random() * TOTAL_WEIGHT;
  let cumulativeWeight = 0;

  for (const segment of WHEEL_SEGMENTS) {
    cumulativeWeight += segment.weight;
    if (random <= cumulativeWeight) {
      return { discount: segment.discount, label: segment.label };
    }
  }

  // Fallback (should never reach here)
  return { discount: 5, label: '5% OFF' };
}

export async function POST(request: NextRequest) {
  try {
    const { phoneNumber } = await request.json();

    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }

    const cleanedPhone = phoneNumber.replace(/\D/g, '');
    const maxSpins = parseInt(process.env.NEXT_PUBLIC_MAX_SPINS || '5');

    // Get current user entry
    const entry = await getPhoneNumberEntry(cleanedPhone);

    if (!entry) {
      return NextResponse.json(
        { error: 'User not found. Please login first.' },
        { status: 404 }
      );
    }

    const spinsUsed = entry.spins_used;
    const spinsRemaining = maxSpins - spinsUsed;

    if (spinsRemaining <= 0) {
      return NextResponse.json(
        { error: 'No spins remaining', spinsRemaining: 0 },
        { status: 400 }
      );
    }

    // Spin the wheel
    const result = spinWheel();
    const newDiscountsWon = [...(entry.discounts_won || []), result.discount];

    // Update user data - increment spins_used and update discounts
    await getOrCreatePhoneNumber(cleanedPhone); // This increments spins_used
    await updateDiscountsWon(cleanedPhone, newDiscountsWon);

    const newSpinsRemaining = spinsRemaining - 1;

    return NextResponse.json({
      success: true,
      discount: result.discount,
      label: result.label,
      spinsRemaining: newSpinsRemaining,
      maxSpins,
      allDiscountsWon: newDiscountsWon,
      email: entry.email,
      message: `Congratulations! You won ${result.label}!`,
    });
  } catch (error) {
    console.error('Spin error:', error);
    return NextResponse.json(
      { error: 'Failed to spin. Please try again.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    segments: WHEEL_SEGMENTS,
    totalWeight: TOTAL_WEIGHT,
  });
}