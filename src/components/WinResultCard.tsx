import { PartyPopper } from 'lucide-react';

interface WinResultCardProps {
  offer: string;
  animate?: boolean;
}

export default function WinResultCard({
  offer,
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

      <div className="mx-auto mb-4 inline-flex max-w-full items-center justify-center rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 px-7 py-4 text-white shadow-xl shadow-orange-500/25">
        <span className="text-2xl sm:text-3xl font-extrabold tracking-tight break-words">
          You won {offer}
        </span>
      </div>

      <p className="text-sm font-medium text-stone-600">
        Claim in our opening week at Traffic Chowk, Butwal. We&apos;ll text you the date. See you there.
      </p>
    </div>
  );
}
