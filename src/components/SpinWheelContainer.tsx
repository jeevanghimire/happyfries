'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { RotateCw, Sparkles, AlertCircle, PartyPopper, CheckCircle2, X } from 'lucide-react';
import { DISCOUNT_SEGMENTS } from '@/lib/discount';

interface VisualSlice {
  discount: number;
  fill: string;
  startDeg: number;
  endDeg: number;
  centerDeg: number;
  labelMode: 'top-horizontal' | 'radial-right' | 'radial-left';
  fontSize: number;
  labelRadius: number;
}

// Wheel geometry & rainbow palette directly modeled after the reference wheel:
// Narrower vivid red 50% jackpot wedge at 12 o'clock (24°), and 9 vibrant slices (37.33° each)
// sweeping clockwise from 5% through 45% with crisp dark dividers and chunky upright-readable text.
const JACKPOT_SPAN = 24;
const OTHER_SPAN = (360 - JACKPOT_SPAN) / 9; // 37.3333...°

const RAW_SLICES: ReadonlyArray<{
  discount: number;
  fill: string;
  span: number;
}> = [
  { discount: 50, fill: '#FA1414', span: JACKPOT_SPAN }, // Vivid red (top 12 o'clock)
  { discount: 5, fill: '#FF4E00', span: OTHER_SPAN },    // Tangerine-red
  { discount: 10, fill: '#FF7D00', span: OTHER_SPAN },   // Bright orange
  { discount: 15, fill: '#FFD400', span: OTHER_SPAN },   // Golden yellow
  { discount: 20, fill: '#2FC81E', span: OTHER_SPAN },   // Arcade green
  { discount: 25, fill: '#00C2FF', span: OTHER_SPAN },   // Sky cyan
  { discount: 30, fill: '#0062FF', span: OTHER_SPAN },   // Royal blue
  { discount: 35, fill: '#6B11EE', span: OTHER_SPAN },   // Deep purple
  { discount: 40, fill: '#FF128C', span: OTHER_SPAN },   // Hot pink
  { discount: 45, fill: '#B012F7', span: OTHER_SPAN },   // Bright violet
];

const WHEEL_CENTER = 210;
const WHEEL_OUTER_R = 200;
const WHEEL_RIM_MID_R = 191;
const WHEEL_SLICE_R = 181;
const SPIN_DURATION_MS = 4600;

const CONFETTI_PIECES = [
  { left: '10%', delay: '0ms', color: 'bg-amber-400' },
  { left: '24%', delay: '110ms', color: 'bg-orange-500' },
  { left: '40%', delay: '50ms', color: 'bg-yellow-300' },
  { left: '56%', delay: '160ms', color: 'bg-red-500' },
  { left: '72%', delay: '80ms', color: 'bg-amber-500' },
  { left: '88%', delay: '130ms', color: 'bg-orange-400' },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createWedgePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

const VISUAL_SLICES: readonly (VisualSlice & { path: string })[] = (() => {
  let cursor = -JACKPOT_SPAN / 2; // center 50% at 0° (12 o'clock)
  return RAW_SLICES.map((raw) => {
    const startDeg = cursor;
    const endDeg = cursor + raw.span;
    const centerDeg = (startDeg + endDeg) / 2;
    cursor = endDeg;

    const normalizedCenter = ((centerDeg % 360) + 360) % 360;
    const labelMode: VisualSlice['labelMode'] =
      raw.discount === 50
        ? 'top-horizontal'
        : normalizedCenter <= 180
        ? 'radial-right'
        : 'radial-left';

    return {
      discount: raw.discount,
      fill: raw.fill,
      startDeg,
      endDeg,
      centerDeg: normalizedCenter,
      labelMode,
      fontSize: raw.discount === 50 ? 22 : 28,
      labelRadius: raw.discount === 50 ? 132 : 114,
      path: createWedgePath(WHEEL_CENTER, WHEEL_CENTER, WHEEL_SLICE_R, startDeg, endDeg),
    };
  });
})();

const SLICE_COLOR_MAP = new Map(VISUAL_SLICES.map((s) => [s.discount, s.fill]));

function getVisualLandingAngle(discount: number): number | null {
  const slice = VISUAL_SLICES.find((s) => s.discount === discount);
  if (!slice) return null;
  return ((360 - slice.centerDeg) % 360 + 360) % 360;
}

export default function SpinWheelContainer() {
  const [rotation, setRotation] = useState(0);
  const [isRequesting, setIsRequesting] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [revealedResult, setRevealedResult] = useState<{
    discount: number;
    label: string;
  } | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [error, setError] = useState('');

  const pendingResultRef = useRef<{ discount: number; label: string } | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const revealPending = useCallback(() => {
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setIsAnimating(false);
    if (pendingResultRef.current) {
      setRevealedResult(pendingResultRef.current);
      setIsPopupOpen(true);
      pendingResultRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isPopupOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPopupOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPopupOpen]);

  const handleSpin = useCallback(async () => {
    if (isRequesting || isAnimating || revealedResult != null) return;

    setError('');
    setIsRequesting(true);

    try {
      // Do not move the wheel until the server assigns the discount.
      const response = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || 'Could not spin right now. Please try again.');
      }

      const data = await response.json();
      if (!data || data.discount == null) {
        throw new Error('Unexpected response from server.');
      }

      const assigned = {
        discount: data.discount as number,
        label: (data.label as string) || `${data.discount}% OFF`,
      };

      const visualLanding =
        getVisualLandingAngle(assigned.discount) ??
        (typeof data.landingAngle === 'number' ? data.landingAngle : 0);

      // Integer full rotations preserve exact alignment under the 12 o'clock pointer.
      const fullTurns = 6 + Math.floor(Math.random() * 4);
      const currentMod = ((rotation % 360) + 360) % 360;
      const deltaToLanding = ((visualLanding - currentMod) % 360 + 360) % 360;
      const targetRotation = rotation + fullTurns * 360 + deltaToLanding;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      setIsRequesting(false);

      if (prefersReducedMotion) {
        setRotation(targetRotation);
        setRevealedResult(assigned);
        setIsPopupOpen(true);
        return;
      }

      pendingResultRef.current = assigned;
      setIsAnimating(true);

      requestAnimationFrame(() => {
        setRotation(targetRotation);
      });

      fallbackTimerRef.current = setTimeout(() => {
        revealPending();
      }, SPIN_DURATION_MS + 180);
    } catch (err) {
      setIsRequesting(false);
      setIsAnimating(false);
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }, [isRequesting, isAnimating, revealedResult, rotation, revealPending]);

  const isBusy = isRequesting || isAnimating;
  const hasSpun = revealedResult != null;

  return (
    <>
      <div className="flex w-full flex-col items-center">
        {/* Clean Open Headline */}
        <div className="mb-3 sm:mb-4 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700">
            {hasSpun ? 'Spin Complete' : isAnimating ? 'Good Luck' : 'One Spin Ready'}
          </p>
          <h2 className="mt-0.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            {hasSpun
              ? `You got ${revealedResult.discount}% discount`
              : isAnimating
              ? 'Spinning the Wheel…'
              : 'Spin to Win'}
          </h2>
        </div>

        {error && (
          <div
            className="mb-3 flex w-full max-w-sm items-center gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-red-700"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Open Floating Wheel Stage */}
        <div className="relative mx-auto flex w-[min(80vw,47dvh,340px)] sm:w-[min(74vw,53dvh,400px)] items-center justify-center pt-6 pb-2">
          {/* Soft ambient shadow */}
          <div
            className="pointer-events-none absolute inset-x-8 -bottom-2 h-8 rounded-full bg-stone-900/15 blur-xl"
            aria-hidden="true"
          />

          {/* Top Downward Pointer Clapper */}
          <div
            className={`pointer-events-none absolute top-0 left-1/2 z-30 -translate-x-1/2 ${
              isAnimating ? 'animate-pointer-tick' : ''
            }`}
            aria-hidden="true"
          >
            <svg
              width="38"
              height="46"
              viewBox="0 0 48 58"
              className="overflow-visible drop-shadow-[0_4px_6px_rgba(4,7,36,0.4)]"
            >
              <defs>
                <linearGradient id="pointerGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFE44D" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <path
                d="M24 52 L9.5 26.76 A16 16 0 1 1 38.5 26.76 Z"
                fill="url(#pointerGold)"
                stroke="#040724"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <circle cx="24" cy="20" r="5" fill="#040724" />
              <circle cx="24" cy="20" r="2.2" fill="#FFFBEB" />
            </svg>
          </div>

          {/* GPU-Composited Rotating Wheel matching the reference illustration */}
          <div
            onClick={() => {
              if (!isBusy && !hasSpun) {
                void handleSpin();
              }
            }}
            className={`relative aspect-square w-full select-none rounded-full shadow-[0_18px_40px_-12px_rgba(4,7,36,0.42)] ${
              !isBusy && !hasSpun ? 'cursor-pointer' : 'cursor-default'
            }`}
            style={{
              transform: `translate3d(0, 0, 0) rotate(${rotation}deg)`,
              willChange: isAnimating ? 'transform' : 'auto',
              backfaceVisibility: 'hidden',
              transition: isAnimating
                ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.12, 0.85, 0.16, 1)`
                : undefined,
            }}
            onTransitionEnd={(e) => {
              if (e.propertyName === 'transform' && isAnimating) {
                revealPending();
              }
            }}
          >
            <svg
              viewBox="0 0 420 420"
              className="block h-full w-full"
              role="img"
              aria-label="HappyFries discount prize wheel with segments from 5% to 50% off"
            >
              <defs>
                <linearGradient id="rimBlueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#008CFF" />
                  <stop offset="50%" stopColor="#0055EE" />
                  <stop offset="100%" stopColor="#002899" />
                </linearGradient>
                <radialGradient id="sliceDepth" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="rgba(0,0,0,0.12)" />
                  <stop offset="45%" stopColor="rgba(255,255,255,0.06)" />
                  <stop offset="100%" stopColor="rgba(0,0,0,0.08)" />
                </radialGradient>
                <radialGradient id="goldPinGrad" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFE94D" />
                  <stop offset="60%" stopColor="#FFB800" />
                  <stop offset="100%" stopColor="#EB8000" />
                </radialGradient>
              </defs>

              {/* Outer dark navy ring + electric blue layered rim */}
              <circle
                cx={WHEEL_CENTER}
                cy={WHEEL_CENTER}
                r={WHEEL_OUTER_R}
                fill="#002288"
                stroke="#040724"
                strokeWidth="6"
              />
              <circle
                cx={WHEEL_CENTER}
                cy={WHEEL_CENTER}
                r={WHEEL_RIM_MID_R}
                fill="none"
                stroke="url(#rimBlueGrad)"
                strokeWidth="12"
              />
              <circle
                cx={WHEEL_CENTER}
                cy={WHEEL_CENTER}
                r={WHEEL_SLICE_R + 3}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.5"
                opacity="0.5"
              />

              {/* 10 Rainbow Slices */}
              {VISUAL_SLICES.map((slice) => {
                let textTransform: string;
                let textX = WHEEL_CENTER;
                let textY = WHEEL_CENTER;

                if (slice.labelMode === 'top-horizontal') {
                  textY = WHEEL_CENTER - slice.labelRadius;
                  textTransform = `rotate(${slice.centerDeg} ${WHEEL_CENTER} ${WHEEL_CENTER})`;
                } else if (slice.labelMode === 'radial-right') {
                  textX = WHEEL_CENTER + slice.labelRadius;
                  textTransform = `rotate(${slice.centerDeg - 90} ${WHEEL_CENTER} ${WHEEL_CENTER})`;
                } else {
                  textX = WHEEL_CENTER - slice.labelRadius;
                  textTransform = `rotate(${slice.centerDeg - 270} ${WHEEL_CENTER} ${WHEEL_CENTER})`;
                }

                return (
                  <g key={slice.discount}>
                    <path
                      d={slice.path}
                      fill={slice.fill}
                      stroke="#060A24"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <text
                      x={textX}
                      y={textY}
                      fill="#FFFFFF"
                      stroke="#060A24"
                      strokeWidth="4.5"
                      paintOrder="stroke"
                      fontSize={slice.fontSize}
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={textTransform}
                      style={{ letterSpacing: '-0.03em' }}
                    >
                      {slice.discount}%
                    </text>
                  </g>
                );
              })}

              {/* Subtle 3D pie depth & crisp inner bezel border */}
              <circle
                cx={WHEEL_CENTER}
                cy={WHEEL_CENTER}
                r={WHEEL_SLICE_R}
                fill="url(#sliceDepth)"
                stroke="#040724"
                strokeWidth="4.5"
                pointerEvents="none"
              />

              {/* Golden Yellow Center Button Pin */}
              <circle
                cx={WHEEL_CENTER}
                cy={WHEEL_CENTER}
                r="21"
                fill="url(#goldPinGrad)"
                stroke="#060A24"
                strokeWidth="3.5"
              />
              <ellipse
                cx={WHEEL_CENTER - 4.5}
                cy={WHEEL_CENTER - 5.5}
                rx="6.5"
                ry="3.6"
                fill="rgba(255,255,255,0.55)"
                transform={`rotate(-25 ${WHEEL_CENTER - 4.5} ${WHEEL_CENTER - 5.5})`}
              />
            </svg>
          </div>
        </div>

        {/* Primary Action Button */}
        <div className="mt-4 sm:mt-5 flex w-full max-w-xs justify-center">
          {!hasSpun ? (
            <button
              type="button"
              onClick={handleSpin}
              disabled={isBusy}
              className="touch-target animate-pulse-glow flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 px-6 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-lg shadow-orange-500/30 transition-all duration-200 hover:brightness-105 active:scale-[0.98] disabled:animate-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRequesting ? (
                <>
                  <RotateCw className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                  Locking your spin…
                </>
              ) : isAnimating ? (
                <>
                  <RotateCw className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                  Spinning…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                  Spin the Wheel
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsPopupOpen(true)}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 px-6 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-lg shadow-orange-500/25 transition-all hover:brightness-105 active:scale-[0.98]"
            >
              <PartyPopper className="h-4 w-4 sm:h-5 sm:w-5" />
              View Result ({revealedResult.discount}% OFF)
            </button>
          )}
        </div>

        {/* Minimal Inline Prize Legend */}
        <div
          className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 text-[11px] sm:text-xs font-semibold text-stone-600"
          aria-label="Wheel prize tiers"
        >
          {DISCOUNT_SEGMENTS.map((seg) => {
            const color = SLICE_COLOR_MAP.get(seg.discount) ?? '#F59E0B';
            const isWinner = revealedResult?.discount === seg.discount;
            return (
              <span
                key={seg.discount}
                className={`inline-flex items-center gap-1 transition-opacity ${
                  isWinner
                    ? 'font-extrabold text-stone-900 underline decoration-amber-500 decoration-2 underline-offset-2'
                    : hasSpun
                    ? 'opacity-40'
                    : ''
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
                {seg.discount}%
              </span>
            );
          })}
        </div>
      </div>

      {/* Center-Screen Congratulations Popup Modal */}
      {isPopupOpen && revealedResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
          onClick={() => setIsPopupOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="win-popup-title"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-bounce-in relative w-full max-w-sm overflow-hidden rounded-3xl border border-amber-200 bg-white p-6 sm:p-7 text-center shadow-2xl"
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden"
              aria-hidden="true"
            >
              {CONFETTI_PIECES.map((piece, idx) => (
                <span
                  key={idx}
                  style={{ left: piece.left, animationDelay: piece.delay }}
                  className={`animate-confetti absolute top-2 h-2.5 w-2.5 rounded-sm ${piece.color}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsPopupOpen(false)}
              aria-label="Close popup"
              className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-500/30">
              <PartyPopper className="h-7 w-7" aria-hidden="true" />
            </div>

            <h3
              id="win-popup-title"
              className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900"
            >
              Congratulations!
            </h3>

            <div className="my-4 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 px-5 py-4 text-white shadow-lg shadow-orange-500/25">
              <p className="text-xl sm:text-2xl font-extrabold tracking-tight">
                You got {revealedResult.discount}% discount
              </p>
            </div>

            <p className="mb-5 flex items-center justify-center gap-1.5 text-sm font-medium text-stone-600">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Your discount has been assigned.
            </p>

            <button
              type="button"
              onClick={() => setIsPopupOpen(false)}
              className="touch-target w-full rounded-xl bg-stone-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-stone-800 active:scale-[0.98]"
            >
              Awesome!
            </button>
          </div>
        </div>
      )}
    </>
  );
}
