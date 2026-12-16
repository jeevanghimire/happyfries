import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://happyfries.com'),
  title: "HappyFries - Spin & Win Discounts! 🍟",
  description: "Enter your phone number and email, spin the wheel, and win up to 50% off at HappyFries!",
  keywords: ["happyfries", "discounts", "spin wheel", "coupons", "food deals", "fries"],
  authors: [{ name: "HappyFries" }],
  openGraph: {
    title: "HappyFries - Spin & Win Discounts!",
    description: "Enter your phone number and email, spin the wheel, and win up to 50% off!",
    type: "website",
    locale: "en_US",
    siteName: "HappyFries",
    images: [
      {
        url: "/happy-fries-logo.jpg",
        width: 1200,
        height: 630,
        alt: "HappyFries - Spin & Win",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "HappyFries - Spin & Win Discounts!",
    description: "Enter your phone number and email, spin the wheel, and win up to 50% off!",
    images: ["/happy-fries-logo.jpg"],
  },
  robots: "index, follow",
};

export const viewport: Viewport = {
  themeColor: "#f59e0b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="min-h-full flex flex-col bg-happyfries-canvas text-[#1f160e] antialiased">
        {children}
      </body>
    </html>
  );
}