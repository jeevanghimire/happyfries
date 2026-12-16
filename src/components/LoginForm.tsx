'use client';

import { useState } from 'react';

interface LoginFormProps {
  onLogin: (phoneNumber: string, email: string, data: { spinsRemaining: number; maxSpins: number; discountsWon: number[] }) => void;
}

export default function LoginForm({ onLogin }: LoginFormProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const formatPhoneInput = (value: string) => {
    // Remove all non-digits
    const digits = value.replace(/\D/g, '');

    // Format as (XXX) XXX-XXXX for US numbers
    if (digits.length <= 3) {
      return `(${digits}`;
    } else if (digits.length <= 6) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    } else if (digits.length <= 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    } else {
      // For international numbers
      return `+${digits}`;
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneInput(e.target.value);
    setPhoneNumber(formatted);
    setError('');
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setError('');
  };

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Extract digits only for API
    const digitsOnly = phoneNumber.replace(/\D/g, '');

    if (digitsOnly.length < 10) {
      setError('Please enter a valid phone number');
      setIsLoading(false);
      return;
    }

    if (email && !validateEmail(email)) {
      setError('Please enter a valid email address');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: digitsOnly, email: email || undefined }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      onLogin(digitsOnly, data.email || email, {
        spinsRemaining: data.spinsRemaining,
        maxSpins: data.maxSpins,
        discountsWon: data.discountsWon || [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 mb-4 shadow-lg">
          <img 
            src="/happy-fries-logo.jpg" 
            alt="HappyFries" 
            className="w-14 h-14 object-cover rounded-xl"
          />
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Welcome to HappyFries! 🍟</h1>
        <p className="text-gray-600">Enter your details to spin the wheel and win discounts up to 50% OFF!</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
          {error}
        </div>
      )}

      <div className="mb-6">
        <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
          Phone Number
        </label>
        <div className="relative">
          <input
            id="phone"
            type="tel"
            value={phoneNumber}
            onChange={handlePhoneChange}
            placeholder="(555) 123-4567"
            className="w-full px-4 py-4 pl-12 text-lg border-2 border-gray-200 rounded-xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
            disabled={isLoading}
            autoComplete="tel"
            autoFocus
          />
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">📱</span>
        </div>
      </div>

      <div className="mb-8">
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
          Email Address (Gmail preferred)
        </label>
        <div className="relative">
          <input
            id="email"
            type="email"
            value={email}
            onChange={handleEmailChange}
            placeholder="your@gmail.com"
            className="w-full px-4 py-4 pl-12 text-lg border-2 border-gray-200 rounded-xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
            disabled={isLoading}
            autoComplete="email"
          />
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">✉️</span>
        </div>
        <p className="mt-2 text-xs text-gray-500 text-center">
          We'll send your discount codes here. No spam, ever.
        </p>
      </div>

      <button
        type="submit"
        disabled={isLoading || phoneNumber.replace(/\D/g, '').length < 10}
        className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold text-lg shadow-lg hover:from-amber-600 hover:to-orange-600 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Verifying...
          </>
        ) : (
          'Spin the Wheel! 🎰'
        )}
      </button>

      <p className="mt-6 text-center text-xs text-gray-500">
        By continuing, you agree to our{' '}
        <a href="#" className="text-amber-600 hover:underline">Terms of Service</a>
        {' '}and{' '}
        <a href="#" className="text-amber-600 hover:underline">Privacy Policy</a>
      </p>
    </form>
  );
}