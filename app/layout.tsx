import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { Suspense } from 'react';
import './globals.css';
import { colors } from '@/lib/colors';
import DemoControls from '@/components/DemoControls';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: 'UV Index Dashboard',
  description: 'Real-time UV index with Google Calendar sunscreen reminders.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full`}>
      <body
        className="min-h-full font-[family-name:var(--font-geist)] antialiased"
        style={{ backgroundColor: colors.deepSpaceBlue, color: colors.sandDune }}
      >
        {children}
        <Suspense fallback={null}>
          <DemoControls />
        </Suspense>
      </body>
    </html>
  );
}
