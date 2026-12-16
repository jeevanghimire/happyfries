'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Lock, Eye, EyeOff, LogIn, ShieldAlert, ArrowLeft, RotateCw } from 'lucide-react';

export default function AdminLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        router.push('/admin');
        router.refresh();
        return;
      }

      const data = await response.json().catch(() => null);
      setError(data?.error || 'Login failed.');
    } catch {
      setError('Login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-dvh w-full flex flex-col justify-center px-5 py-6 overflow-x-hidden">
      <div className="mx-auto w-full max-w-sm sm:max-w-md">
        <header className="mb-7 text-center">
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
            Supervisor Portal
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-stone-900">
            Admin Sign In
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Enter the admin password to view winners.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-700"
              role="alert"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs sm:text-sm font-semibold text-stone-700"
            >
              Admin Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-300/90 bg-white/90 py-3.5 pl-10 pr-12 text-base font-medium text-stone-900 placeholder:text-stone-400 shadow-xs transition-all focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/15 outline-none"
                disabled={isLoading}
                autoComplete="current-password"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-orange-500/25 transition-all duration-200 hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <RotateCw className="h-5 w-5 animate-spin" />
                Signing in…
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" />
                Sign in
              </>
            )}
          </button>

          <div className="flex items-center justify-between pt-2 text-xs text-stone-500">
            <span>Supervisor-only · Read-only</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-800 hover:underline"
            >
              <ArrowLeft className="h-3 w-3" />
              Storefront
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
