'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '@/lib/translations';

const LanguageContext = createContext({
    locale: 'en',
    setLocale: () => { },
    t: (key) => key,
});

export function LanguageProvider({ children, initialLocale = 'en' }) {
    const [locale, setLocale] = useState(initialLocale);

    useEffect(() => {
        // Sync with localStorage on mount if different, but prioritize prop (cookie) for initial render
        const stored = localStorage.getItem('lang');
        if (stored && translations[stored] && stored !== locale) {
            setLocale(stored);
        }
    }, []);

    const changeLocale = (newLocale) => {
        if (!translations[newLocale]) return;
        setLocale(newLocale);
        localStorage.setItem('lang', newLocale);
        document.cookie = `lang=${newLocale}; path=/; max-age=31536000`; // 1 year
        window.location.reload(); // Reload to ensure all server components update
    };

    const t = (key) => {
        return translations[locale]?.[key] || translations['en']?.[key] || key;
    };

    return (
        <LanguageContext.Provider value={{ locale, setLocale: changeLocale, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    return useContext(LanguageContext);
}
