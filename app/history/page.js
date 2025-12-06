'use client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/translations';

export default function HistoryPage() {
  const t = useTranslation();

  return (
    <main className="min-h-[calc(100vh-64px)] w-full bg-gray-50 fade-in-up">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="max-w-md sm:max-w-2xl lg:max-w-4xl mx-auto space-y-4 sm:space-y-5 lg:space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-deep-forest">{t('historyTitle')}</h2>
          </div>
          <Card className="shadow-md sm:shadow-lg">
            <CardContent className="pt-6 sm:pt-8 lg:pt-10 text-center space-y-3">
              <p className="text-sm sm:text-base text-gray-600">
                {t('historyDisabled')}
              </p>
              <p className="text-xs sm:text-sm text-gray-500">
                {t('historyDisabledSub')}
              </p>
              <Button asChild className="mt-2 bg-deep-forest hover:bg-deep-forest/90">
                <a href="/upload">{t('uploadPhoto')}</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
