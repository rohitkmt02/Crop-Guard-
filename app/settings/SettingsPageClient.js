'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function SettingsPageClient({ locale, messages, initialPrivacy }) {
  const [lang, setLang] = useState(locale || 'en');
  const [privacy, setPrivacy] = useState(!!initialPrivacy);

  const t = (key) => messages?.[key] || key;

  const save = () => {
    const prevLang = document.cookie
      .split('; ')
      .find((row) => row.startsWith('lang='))
      ?.split('=')[1] || 'en';

    document.cookie = `lang=${lang}; path=/; max-age=31536000`;
    document.cookie = `privacy=${privacy ? '1' : '0'}; path=/; max-age=31536000`;

    try {
      localStorage.setItem('lang', lang);
      localStorage.setItem('privacy', privacy ? '1' : '0');
    } catch {
      // ignore storage errors
    }

    const savedMsg = lang === 'hi' ? 'सेटिंग्स सहेजी गईं' : 'Settings saved';
    alert('✓ ' + savedMsg);

    if (prevLang !== lang) {
      window.location.reload();
    }
  };

  return (
    <main className="min-h-[calc(100vh-64px)] sm:min-h-[calc(100vh-72px)] lg:min-h-[calc(100vh-88px)] w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="max-w-md sm:max-w-2xl lg:max-w-4xl mx-auto space-y-4 sm:space-y-5 lg:space-y-6">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800">{t('settingsTitle')}</h2>
          <Card className="shadow-md sm:shadow-lg">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg lg:text-xl">{t('language')}</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-sm sm:text-base focus:ring-2 focus:ring-green-600 focus:border-transparent"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
              <p className="text-xs sm:text-sm text-gray-500 mt-2">{t('allAdviceLanguage')}</p>
            </CardContent>
          </Card>
          <Card className="shadow-md sm:shadow-lg">
            <CardContent className="pt-5 sm:pt-6">
              <div className="flex items-center justify-between gap-3 sm:gap-4">
                <div>
                  <div className="text-sm sm:text-base font-medium">{t('privacyMode')}</div>
                  <div className="text-xs sm:text-sm text-gray-500">{t('privacyModeDesc')}</div>
                </div>
                <input
                  type="checkbox"
                  checked={privacy}
                  onChange={(e) => setPrivacy(e.target.checked)}
                  className="w-5 h-5 sm:w-6 sm:h-6 text-green-600 focus:ring-green-500 rounded"
                />
              </div>
            </CardContent>
          </Card>
          <Button
            onClick={save}
            className="w-full h-11 sm:h-12 lg:h-14 text-sm sm:text-base lg:text-lg"
          >
            {t('saveSettings')}
          </Button>
        </div>
      </div>
    </main>
  );
}
