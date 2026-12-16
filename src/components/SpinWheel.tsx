'use client';

import { useState, useEffect, useRef } from 'react';

interface SpinWheelProps {
  segments: { discount: number; weight: number; label: string }[];
  onSpin: () => Promise<{ discount: number; label: string } | null>;
  disabled: boolean;
  spinsRemaining: number;
}

export default function SpinWheel({
  segments,
  onSpin,
  disabled,
  spinsRemaining,
}: SpinWheelProps) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<{ discount: number; label: string } | null>(null);
  const wheelRef = useRef<HTMLDivElement>(null);

  // Brand colors - Warm fries theme (yellows, oranges, reds)
  const segmentColors = [
    '#FEF08A', // 5% - Light yellow
    '#FDE047', // 10% - Yellow
    '#FACC15', // 15% - Gold yellow
    '#F59E0B', // 20% - Amber
    '#F97316', // 25% - Orange
    '#FB923C', // 30% - Light orange
    '#EF4444', // 35% - Red
    '#F87171', // 40% - Light red
    '#DC2626', // 45% - Dark red
    '#B91C1C', // 50% - Deep red
  ];

  // Calculate conic gradient stops
  const totalWeight = segments.reduce((sum, s) => sum + s.weight, 0);
  let cumulativePercent = 0;
  const gradientStops = segments.map((segment, index) => {
    const segmentPercent = (segment.weight / totalWeight) * 100;
    const start = cumulativePercent;
    const end = cumulativePercent + segmentPercent;
    cumulativePercent = end;
    return `${segmentColors[index]} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
  }).join(', ');

  const handleSpin = async () => {
    if (disabled || isSpinning || spinsRemaining <= 0) return;

    setIsSpinning(true);
    setResult(null);

    // Random rotation between 5-10 full spins + random offset
    const baseRotation = rotation;
    const extraSpins = 5 + Math.random() * 5; // 5-10 full rotations
    const randomOffset = Math.random() * 360;
    const targetRotation = baseRotation + extraSpins * 360 + randomOffset;

    setRotation(targetRotation);

    // Wait for animation to complete
    await new Promise((resolve) => setTimeout(resolve, 4500));

    // Call the actual spin API
    const spinResult = await onSpin();
    setResult(spinResult);
    setIsSpinning(false);
  };

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Wheel Container */}
      <div className="relative">
        {/* Wheel */}
        <div
          ref={wheelRef}
          className="w-72 h-72 md:w-96 md:h-96 rounded-full border-8 border-amber-300 shadow-2xl transition-transform duration-[4500ms] ease-out"
          style={{
            transform: `rotate(${rotation}deg)`,
            background: `conic-gradient(${gradientStops})`,
          }}
        >
          {/* Inner circle */}
          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-yellow-50 to-amber-100 flex items-center justify-center">
            <div className="text-center">
              <p className="text-xs text-gray-500 font-medium">SPIN</p>
              <p className="text-2xl md:text-3xl font-bold text-amber-600">{spinsRemaining}</p>
              <p className="text-xs text-gray-500">TRIES LEFT</p>
            </div>
          </div>
        </div>

        {/* Pointer */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-3">
          <div className="w-0 h-0 border-l-6 border-r-6 border-b-12 border-transparent border-b-amber-600 filter drop-shadow-lg" />
        </div>

        {/* Spin Button */}
        <button
          onClick={handleSpin}
          disabled={disabled || isSpinning || spinsRemaining <= 0}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 md:w-28 md:h-28 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-white font-bold text-lg md:text-xl shadow-lg hover:from-amber-600 hover:to-orange-600 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isSpinning ? (
            <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : (
            'SPIN'
          )}
        </button>
      </div>

      {/* Result Display */}
      {result && (
        <div className="animate-bounce-in text-center">
          <div className="inline-flex items-center gap-3 px-6 py-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg">
            <span className="text-3xl font-bold">{result.label}</span>
            <span className="text-lg">🎉</span>
          </div>
          <p className="mt-2 text-gray-600">Use this code at checkout!</p>
        </div>
      )}

      {/* Legend */}
      <div className="w-full max-w-md">
        <h4 className="text-sm font-semibold text-gray-700 mb-3 text-center">Wheel Prizes</h4>
        <div className="grid grid-cols-5 gap-2 text-xs">
          {segments.map((segment, index) => (
            <div
              key={segment.discount}
              className="flex flex-col items-center gap-1 p-2 rounded-lg"
              style={{ backgroundColor: segmentColors[index] + '20' }}
            >
              <span
                className="w-3 h-3 rounded"
                style={{ backgroundColor: segmentColors[index] }}
              />
              <span className="font-semibold text-gray-700">{segment.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}