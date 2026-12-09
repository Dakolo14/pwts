import { Anton, Instrument_Serif, Inter, Unbounded } from 'next/font/google';
import './globals.css';

const display = Anton({ subsets: ['latin'], weight: '400', variable: '--font-display' });
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-serif' });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans' });
const logo = Unbounded({ subsets: ['latin'], weight: '900', variable: '--font-logo' });

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3100'),
  title: 'Party With The Squad — All White · Ilashe Beach House · Dec 28',
  description: 'The All White Party at Beach House Ilashe. Dec 28, 2PM. Boat cruise + beach house access. Register your ticket code.',
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: 'Party With The Squad — All White Party',
    description: 'Beach House Ilashe · Dec 28 · 2PM',
    images: ['/img/venue.jpg'],
  },
};

export const viewport = { themeColor: '#0E1116', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${sans.variable} ${logo.variable}`}>
      <body>{children}</body>
    </html>
  );
}
