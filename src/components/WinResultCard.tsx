import { PartyPopper } from 'lucide-react';

interface WinResultCardProps {
  discount: number;
  animate?: boolean;
}

export default function WinResultCard({
  discount,
  animate = false,
}: WinResultCardProps) {
  return (
    <div
      className={`relative w-full max-w-md px-4 py-6 text-center ${
        animate ? 'animate-bounce-in' : ''
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-500/25">
        <PartyPopper className="h-7 w-7" aria-hidden="true" />
      </div>

      <div className="mx-auto mb-4 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 px-7 py-4 text-white shadow-xl shadow-orange-500/25">
        <span className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          {discount}% OFF
        </span>
      </div>
    </div>
  );
}
