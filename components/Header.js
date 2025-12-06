'use client';

import { useState, useEffect } from 'react';
import { Menu, X, MapPin, Globe, Sprout, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिंदी' },
    { code: 'mr', name: 'मराठी' },
    { code: 'te', name: 'తెలుగు' },
    { code: 'ta', name: 'தமிழ்' },
    { code: 'bn', name: 'বাংলা' },
];

import { useWeather } from '@/context/WeatherContext';

export default function Header() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
    const { locale, setLocale, t } = useLanguage();
    const { weather, loading, error } = useWeather();

    const currentLangName = languages.find(l => l.code === locale)?.name || 'English';

    const locationDisplay = loading ? 'Locating...' :
        error ? 'Location Unavailable' :
            weather?.city ? `${weather.city}, ${weather.country || ''}` :
                'Location Found';

    return (
        <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">

                    {/* Logo & Brand */}
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="w-8 h-8 bg-deep-forest rounded-lg flex items-center justify-center shadow-md group-hover:shadow-lg transition-all">
                            <Sprout className="w-5 h-5 text-electric-aqua" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-lg font-bold text-deep-forest leading-none">CropGuard</span>
                            <span className="text-[10px] font-medium text-gray-500 tracking-wider uppercase">{t('precisionAgriScience')}</span>
                        </div>
                    </Link>

                    {/* Desktop Navigation & Actions */}
                    <div className="hidden md:flex items-center gap-6">
                        <div className="flex items-center gap-1 text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200">
                            <MapPin className="w-4 h-4 text-deep-forest" />
                            <span>{locationDisplay}</span>
                        </div>

                        <nav className="flex items-center gap-6 text-sm font-medium text-gray-600">
                            <Link href="/" className="hover:text-deep-forest transition-colors">{t('home')}</Link>
                            <Link href="/history" className="hover:text-deep-forest transition-colors">{t('history')}</Link>
                            <Link href="/shopping-list" className="hover:text-deep-forest transition-colors">{t('shoppingList')}</Link>
                        </nav>

                        <div className="relative">
                            <button
                                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                                className="flex items-center gap-2 text-sm font-medium text-deep-forest hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors border border-transparent hover:border-gray-200"
                            >
                                <Globe className="w-4 h-4" />
                                <span>{currentLangName}</span>
                                <ChevronDown className="w-3 h-3 opacity-50" />
                            </button>

                            {isLangMenuOpen && (
                                <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border border-gray-100 py-1 animate-fade-in-up">
                                    {languages.map((lang) => (
                                        <button
                                            key={lang.code}
                                            onClick={() => {
                                                setLocale(lang.code);
                                                setIsLangMenuOpen(false);
                                            }}
                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${locale === lang.code ? 'text-deep-forest font-bold bg-green-50' : 'text-gray-700'}`}
                                        >
                                            {lang.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                    >
                        {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {isMenuOpen && (
                <div className="md:hidden bg-white border-t border-gray-100 absolute w-full shadow-lg animate-fade-in-up">
                    <div className="px-4 py-4 space-y-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                            <MapPin className="w-4 h-4 text-deep-forest" />
                            <span>{locationDisplay}</span>
                        </div>

                        <nav className="flex flex-col gap-2">
                            <Link
                                href="/"
                                className="p-3 rounded-lg hover:bg-gray-50 text-gray-700 font-medium"
                                onClick={() => setIsMenuOpen(false)}
                            >
                                {t('home')}
                            </Link>
                            <Link
                                href="/history"
                                className="p-3 rounded-lg hover:bg-gray-50 text-gray-700 font-medium"
                                onClick={() => setIsMenuOpen(false)}
                            >
                                {t('history')}
                            </Link>
                            <Link
                                href="/shopping-list"
                                className="p-3 rounded-lg hover:bg-gray-50 text-gray-700 font-medium"
                                onClick={() => setIsMenuOpen(false)}
                            >
                                {t('shoppingList')}
                            </Link>
                        </nav>

                        <div className="space-y-2">
                            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-1">{t('selectLanguage')}</div>
                            <div className="grid grid-cols-2 gap-2">
                                {languages.map((lang) => (
                                    <button
                                        key={lang.code}
                                        onClick={() => {
                                            setLocale(lang.code);
                                            setIsMenuOpen(false);
                                        }}
                                        className={`p-2 rounded-lg text-sm border ${locale === lang.code ? 'border-deep-forest bg-green-50 text-deep-forest font-bold' : 'border-gray-200 text-gray-600'}`}
                                    >
                                        {lang.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
