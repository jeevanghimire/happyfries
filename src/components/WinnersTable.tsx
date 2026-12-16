'use client';

import Image from 'next/image';
import { useState, useMemo } from 'react';
import { Trophy, Search, X, Clock } from 'lucide-react';

export interface WinnerView {
  phone: string;
  email: string;
  discount: number;
  spunAt: string;
}

function getDiscountBadgeClasses(discount: number): string {
  if (discount >= 40) {
    return 'bg-red-600 text-yellow-200 border-red-700';
  }
  if (discount >= 25) {
    return 'bg-orange-100 text-orange-800 border-orange-200';
  }
  return 'bg-amber-100 text-amber-900 border-amber-200';
}

export default function WinnersTable({
  winners,
}: {
  winners: WinnerView[];
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return winners;
    return winners.filter(
      (w) =>
        w.phone.toLowerCase().includes(term) ||
        w.email.toLowerCase().includes(term)
    );
  }, [winners, search]);

  return (
    <main className="min-h-dvh w-full py-6 sm:py-10 px-4 sm:px-6 overflow-x-hidden">
      <div className="mx-auto max-w-5xl">
        {/* Open Editorial Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200/80 pb-5">
          <div className="flex items-center gap-3">
            <Image
              src="/happy-fries-logo.jpg"
              alt="HappyFries"
              width={40}
              height={40}
              preload
              className="h-10 w-10 rounded-xl object-cover ring-1 ring-amber-200/80 shadow-xs"
            />
            <div>
              <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-extrabold tracking-tight text-stone-900">
                Winners — HappyFries
                <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
              </h1>
              <p className="text-xs font-medium text-stone-500">
                Supervisor winners ledger · Read-only
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm font-semibold text-stone-600">
            Showing <span className="text-stone-900">{filtered.length}</span> of{' '}
            <span className="text-stone-900">{winners.length}</span> winner(s)
          </p>
        </header>

        {/* Open Search Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between gap-3 py-5">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="search" className="sr-only">
              Search by phone or Gmail
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              id="search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search phone or Gmail…"
              className="w-full rounded-xl border border-stone-300/90 bg-white/90 py-2.5 pl-10 pr-10 text-sm sm:text-base text-stone-900 placeholder:text-stone-400 shadow-xs transition-all focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/15 outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Winners Data View */}
        {filtered.length === 0 ? (
          <div className="border-t border-stone-200/80 py-14 text-center">
            <Trophy className="mx-auto mb-3 h-8 w-8 text-stone-300" aria-hidden="true" />
            <p className="text-base font-semibold text-stone-800">
              {winners.length === 0
                ? 'No winners recorded yet.'
                : 'No winners match your search.'}
            </p>
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-3 text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Clean Hairline Table */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-stone-200/90 bg-white/95 shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/80">
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                      Phone
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                      Gmail
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                      Discount
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                      Spun at
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/70">
                  {filtered.map((winner, index) => (
                    <tr
                      key={`${winner.phone}-${winner.email}-${index}`}
                      className="transition-colors hover:bg-amber-50/40"
                    >
                      <td className="px-6 py-4 font-mono text-sm font-medium text-stone-900">
                        {winner.phone}
                      </td>
                      <td className="px-6 py-4 text-sm text-stone-700">
                        {winner.email}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${getDiscountBadgeClasses(
                            winner.discount
                          )}`}
                        >
                          {winner.discount}% OFF
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-stone-500">
                        {new Date(winner.spunAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Hairline List */}
            <div className="divide-y divide-stone-200/80 border-t border-b border-stone-200/80 md:hidden">
              {filtered.map((winner, index) => (
                <div
                  key={`${winner.phone}-${winner.email}-${index}`}
                  className="py-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-bold text-stone-900">
                        {winner.phone}
                      </p>
                      <p className="mt-0.5 truncate text-sm text-stone-600">
                        {winner.email}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${getDiscountBadgeClasses(
                        winner.discount
                      )}`}
                    >
                      {winner.discount}% OFF
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-stone-500">
                    <Clock className="h-3 w-3 text-amber-600" />
                    {new Date(winner.spunAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        <p className="pt-6 text-center text-xs text-stone-500">
          Read-only view. No edit, delete, export, or logout.
        </p>
      </div>
    </main>
  );
}
