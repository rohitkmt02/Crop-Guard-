import './globals.css';
import RegisterSW from '../components/RegisterSW';
import Header from '../components/Header';
import { cookies } from 'next/headers';
import { LanguageProvider } from '@/context/LanguageContext';

import { WeatherProvider } from '@/context/WeatherContext';

export const metadata = {
  title: 'CropGuard - Precision Agri-Science',
  description: 'Instant crop disease detection and treatment advice.',
  manifest: '/manifest.webmanifest',
};

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const locale = cookieStore.get('lang')?.value || 'en';

  return (
    <html lang={locale}>
      <body className="min-h-screen bg-gray-50 font-sans text-gray-900">
        <LanguageProvider initialLocale={locale}>
          <WeatherProvider>
            <RegisterSW />
            <div className="w-full">
              <Header />
              {children}
            </div>
          </WeatherProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
