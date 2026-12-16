'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Smartphone, Mail, ArrowRight, ShieldCheck, AlertCircle, RotateCw } from 'lucide-react';
import { normalizePhone } from '@/lib/phone';
import { canonicalizeGmail } from '@/lib/email';

export default function Home() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const phoneResult = normalizePhone(phone);
    if ('error' in phoneResult) {
      setError(phoneResult.error.message);
      setIsLoading(false);
      return;
    }

    const emailResult = canonicalizeGmail(email);
    if ('error' in emailResult) {
      setError(emailResult.error.message);
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneResult.phone,
          email: emailResult.email,
          countryCode: phoneResult.countryCode,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Registration failed');
      }

      // Navigate to the spin page after successful registration.
      router.push('/spin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-dvh w-full flex flex-col justify-center px-5 py-6 overflow-x-hidden">
      <div className="mx-auto w-full max-w-sm sm:max-w-md">
        {/* Open Brand Header */}
        <header className="mb-7 sm:mb-8 text-center">
          <div className="mx-auto mb-3.5 inline-flex items-center justify-center rounded-2xl bg-white p-1 shadow-md shadow-amber-900/10 ring-1 ring-amber-200/80">
            <Image
              src="/happy-fries-logo.jpg"
              alt="HappyFries"
              width={56}
              height={56}
              preload
              className="h-13 w-13 sm:h-14 sm:w-14 rounded-xl object-cover"
            />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
            HappyFries Spin &amp; Win
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
            Enter to Spin
          </h1>
        </header>

        {/* Open Borderless Form */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          {error && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-xs sm:text-sm font-medium text-red-700"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="phone"
              className="mb-1.5 block text-xs sm:text-sm font-semibold text-stone-700"
            >
              Nepali Mobile Number
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center gap-2 text-stone-400">
                <Smartphone className="h-4 w-4" />
                <span className="border-r border-stone-200 pr-2 text-xs font-semibold text-stone-500">
                  +977
                </span>
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9841234567"
                className="w-full rounded-xl border border-stone-300/90 bg-white/90 py-3.5 pl-22 pr-4 text-base font-medium text-stone-900 placeholder:text-stone-400 shadow-xs transition-all focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/15 outline-none"
                disabled={isLoading}
                autoComplete="tel"
                autoFocus
              />
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs text-stone-500">
              10 digits starting with 97 or 98. Spaces, dashes, and +977 allowed.
            </p>
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs sm:text-sm font-semibold text-stone-700"
            >
              Gmail Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-stone-300/90 bg-white/90 py-3.5 pl-10 pr-4 text-base font-medium text-stone-900 placeholder:text-stone-400 shadow-xs transition-all focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/15 outline-none"
                disabled={isLoading}
                autoComplete="email"
              />
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs text-stone-500">
              Only @gmail.com addresses accepted. Dots and +tags are normalized.
            </p>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isLoading}
              className="touch-target group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-orange-500/25 transition-all duration-200 hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <RotateCw className="h-5 w-5 animate-spin" />
                  Registering…
                </>
              ) : (
                <>
                  Register &amp; Spin
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </div>

          <p className="pt-1 flex items-center justify-center gap-1.5 text-center text-[11px] sm:text-xs text-stone-500">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            One spin per phone + Gmail pair. Assigned once.
          </p>
        </form>
      </div>
    </main>
  );
}
