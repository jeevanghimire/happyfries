'use client';

import { useState, useEffect } from 'react';
import LoginForm from './LoginForm';
import SpinWheel from './SpinWheel';
import { formatPhoneNumber } from '@/lib/utils';

interface DiscountWon {
  discount: number;
  label: string;
  date: string;
}

export default function GamePage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [spinsRemaining, setSpinsRemaining] = useState(5);
  const [maxSpins, setMaxSpins] = useState(5);
  const [discountsWon, setDiscountsWon] = useState<DiscountWon[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Wheel segments (must match API)
  const segments = [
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

  // Check for existing session on mount
  useEffect(() => {
    const savedPhone = localStorage.getItem('happyfries_phone');
    if (savedPhone) {
      verifySession(savedPhone);
    }
  }, []);

  const verifySession = async (phone: string) => {
    try {
      const response = await fetch(`/api/login?phone=${phone}`);
      if (response.ok) {
        const data = await response.json();
        setPhoneNumber(phone);
        setEmail(data.email || '');
        setSpinsRemaining(data.spinsRemaining);
        setMaxSpins(data.maxSpins);
        setDiscountsWon(
          (data.discountsWon || []).map((d: number, i: number) => ({
            discount: d,
            label: `${d}% OFF`,
            date: data.createdAt || new Date().toISOString(),
          }))
        );
        setIsLoggedIn(true);
      } else {
        localStorage.removeItem('happyfries_phone');
      }
    } catch {
      localStorage.removeItem('happyfries_phone');
    }
  };

  const handleLogin = (phone: string, userEmail: string, data: { spinsRemaining: number; maxSpins: number; discountsWon: number[] }) => {
    setPhoneNumber(phone);
    setEmail(userEmail);
    setSpinsRemaining(data.spinsRemaining);
    setMaxSpins(data.maxSpins);
    setDiscountsWon(
      data.discountsWon.map((d) => ({
        discount: d,
        label: `${d}% OFF`,
        date: new Date().toISOString(),
      }))
    );
    setIsLoggedIn(true);
    localStorage.setItem('happyfries_phone', phone);
  };

  const handleSpin = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Spin failed');
      }

      setSpinsRemaining(data.spinsRemaining);
      setDiscountsWon(
        data.allDiscountsWon.map((d: number, i: number) => ({
          discount: d,
          label: `${d}% OFF`,
          date: new Date().toISOString(),
        }))
      );

      return { discount: data.discount, label: data.label };
    } catch (err) {
      console.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setPhoneNumber('');
    setEmail('');
    setSpinsRemaining(5);
    setDiscountsWon([]);
    localStorage.removeItem('happyfries_phone');
  };

  if (!isLoggedIn) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-white to-orange-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
              <img 
                src="/happy-fries-logo.jpg" 
                alt="HappyFries" 
                className="w-8 h-8 object-cover rounded-lg"
              />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">HappyFries</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-sm text-gray-600 flex flex-col items-end">
              <span>{formatPhoneNumber(phoneNumber)}</span>
              {email && <span className="text-xs text-gray-400">{email}</span>}
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Spins Counter */}
        <div className="mb-6 flex items-center justify-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-amber-200 shadow-sm">
            <span className="text-2xl">🎫</span>
            <span className="font-bold text-amber-700 text-lg">{spinsRemaining}</span>
            <span className="text-gray-500">/ {maxSpins} Spins</span>
          </div>
        </div>

        {/* Spin Wheel */}
        <SpinWheel
          segments={segments}
          onSpin={handleSpin}
          disabled={isLoading}
          spinsRemaining={spinsRemaining}
        />

        {/* Discounts Won */}
        {discountsWon.length > 0 && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="text-2xl">🏆</span>
              Your Discounts
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {discountsWon.map((discount, index) => (
                <div
                  key={index}
                  className="relative p-4 rounded-xl bg-white border border-amber-200 shadow-sm hover:shadow-md transition-shadow text-center"
                >
                  <div className="text-3xl font-bold text-amber-600">{discount.label}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(discount.date).toLocaleDateString()}
                  </div>
                  <div className="absolute top-2 right-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                    #{index + 1}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-sm text-gray-600">
              Show these codes at checkout to redeem your discounts!
            </p>
            {email && (
              <p className="mt-2 text-center text-sm text-amber-700 bg-amber-50 px-4 py-2 rounded-lg">
                📧 Your codes have been sent to <strong>{email}</strong>
              </p>
            )}
          </div>
        )}

        {/* Info Section */}
        <div className="mt-8 p-6 bg-white rounded-2xl border border-amber-100 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-2xl">ℹ️</span>
            How it Works
          </h3>
          <ul className="space-y-3 text-gray-600">
            <li className="flex items-start gap-3">
              <span className="text-amber-500 mt-1">1.</span>
              <span>Enter your phone number and email to get 5 free spins</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-amber-500 mt-1">2.</span>
              <span>Spin the wheel to win discounts from 5% to 50% off</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-amber-500 mt-1">3.</span>
              <span>Each discount code can be used once at checkout</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-amber-500 mt-1">4.</span>
              <span>Come back daily for more spins (resets every 24 hours)</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}