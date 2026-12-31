import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Jost } from 'next/font/google';
import './globals.css';
import { PlannerProvider } from '@/context/PlannerContext';

const bodoni = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-bodoni',
  display: 'swap',
});

const jost = Jost({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-jost',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '2027 Planner',
  description:
    'A serene, cloud-synced 2027 life planner with a blooming sky-garden, living forest XP, tactile widgets, AI concierge, and Google Calendar & Gmail.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon-192.svg',
    apple: '/icon-192.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#0c1121',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-mood="midnight"
      data-theme="dark"
      className={`${bodoni.variable} ${jost.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <PlannerProvider>{children}</PlannerProvider>
      </body>
    </html>
  );
}
