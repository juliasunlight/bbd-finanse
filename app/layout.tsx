import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '@/lib/auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'Biznes bez dramatów · Finanse',
  description: 'Umowy, raty, koszty, VAT, PIT i ZUS oraz prognoza salda dla firm usługowych.',
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
  appleWebApp: { capable: true, title: 'BBD Finanse', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = { themeColor: '#1E293B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body className="bg-[#F8FAFC] text-[#1E293B] font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
