import Image from 'next/image';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getParticipantIdFromCookies } from '@/lib/auth';
import { getParticipant, Participant } from '@/lib/supabase';
import SpinWheelContainer from '@/components/SpinWheelContainer';
import WinResultCard from '@/components/WinResultCard';

// Per-user page (depends on the participant cookie), so it must be rendered
// dynamically at request time as a blocking route, not statically prerendered.
export const instant = false;

export default async function SpinPage() {
  const participantId = await getParticipantIdFromCookies();

  if (!participantId) {
    redirect('/');
  }

  const participant = await getParticipant(participantId);
  if (!participant) {
    redirect('/');
  }

  return (
    <main className="min-h-dvh w-full flex flex-col px-4 py-3 sm:py-5 overflow-x-hidden">
      <SpinView participant={participant} />
    </main>
  );
}

async function SpinView({
  participant,
}: {
  participant: Participant;
}) {
  const alreadySpun = participant.spun_at != null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-stone-200/70 pb-3">
        <div className="flex items-center gap-2.5">
          <Image
            src="/happy-fries-logo.jpg"
            alt="HappyFries"
            width={36}
            height={36}
            preload
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-cover ring-1 ring-amber-200/80 shadow-xs"
          />
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-stone-900 leading-tight">
              HappyFries
            </h1>
            <p className="text-[11px] font-medium text-stone-500 leading-tight">
              Spin &amp; Win
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-900/5 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center py-3 sm:py-4">
        {alreadySpun && participant.discount != null ? (
          <WinResultCard discount={participant.discount} />
        ) : (
          <SpinWheelContainer />
        )}
      </div>
    </div>
  );
}
