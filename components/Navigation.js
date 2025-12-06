'use client';
import { useTranslation } from '@/lib/translations';
import { useEffect, useState } from 'react';

export default function Navigation() {
  const [mounted, setMounted] = useState(false);
  const t = useTranslation();
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
  if (!mounted) return (
    <nav className="flex items-center gap-3 sm:gap-4 lg:gap-6">
      <a href="/" className="text-xs sm:text-sm lg:text-base text-green-600 hover:text-green-800 font-medium transition-colors">Home</a>
      <a href="/history" className="text-xs sm:text-sm lg:text-base text-green-600 hover:text-green-800 font-medium transition-colors">History</a>
      <a href="/settings" className="text-xs sm:text-sm lg:text-base text-green-600 hover:text-green-800 font-medium transition-colors">Settings</a>
    </nav>
  );
  
  return (
    <nav className="flex items-center gap-3 sm:gap-4 lg:gap-6">
      <a href="/" className="text-xs sm:text-sm lg:text-base text-green-600 hover:text-green-800 font-medium transition-colors">{t('home')}</a>
      <a href="/history" className="text-xs sm:text-sm lg:text-base text-green-600 hover:text-green-800 font-medium transition-colors">{t('history')}</a>
      <a href="/settings" className="text-xs sm:text-sm lg:text-base text-green-600 hover:text-green-800 font-medium transition-colors">{t('settings')}</a>
    </nav>
  );
}
