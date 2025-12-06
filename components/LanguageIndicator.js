'use client';
import { useEffect, useState } from 'react';

const langNames = {
  en: 'English',
  hi: 'हिंदी',
  bn: 'বাংলা',
  te: 'తెలుగు',
  ta: 'தமிழ்',
  mr: 'मराठी'
};

export default function LanguageIndicator() {
  const [lang, setLang] = useState('en');

  useEffect(() => {
    setLang(localStorage.getItem('lang') || 'en');
    
    // Listen for language changes
    const handleStorageChange = () => {
      setLang(localStorage.getItem('lang') || 'en');
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <div className="text-xs text-gray-500 mt-1">
      Language: {langNames[lang] || lang}
    </div>
  );
}
