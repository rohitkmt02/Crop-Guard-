'use client';

import { useEffect, useState, useRef } from 'react';
import { ShoppingCart, Check, AlertTriangle, Sprout, ShieldCheck, Leaf } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/lib/translations';
import { useWeather } from '@/context/WeatherContext';
import { experimental_useObject as useObject } from 'ai/react';
import { z } from 'zod';

export default function ResultPageClient({ label, displayLabel, confidence, crop, source, modelUsed, symptoms, locale, messages, recommendedProducts }) {
  const t = useTranslation();
  const { weather, loading: loadingWeather, fetchWeather } = useWeather();
  const [addingToCart, setAddingToCart] = useState(null);
  const [error, setError] = useState(null);

  const hasFetched = useRef(false);

  const { object: advice, submit, isLoading: loadingAdvice } = useObject({
    api: '/api/groq',
    schema: z.object({
      disease_name: z.string(),
      cultural_action: z.array(z.string()),
      primary_treatment: z.object({
        technical_formula: z.string(),
        commercial_name: z.string().optional(),
        dosage: z.string(),
        type: z.enum(['Chemical', 'Biological', 'Organic'])
      }),
      organic_treatment: z.object({
        name: z.string(),
        dosage: z.string()
      }).optional(),
      prevention: z.array(z.string())
    }),
    onError: (err) => {
      console.error("Streaming error:", err);
      setError("Failed to generate advice. Please try again.");
    }
  });

  useEffect(() => {
    if (hasFetched.current) return;

    // Wait for weather to be loaded (or at least attempted)
    if (loadingWeather && !weather) return;

    hasFetched.current = true;

    (async () => {
      try {
        // Ensure we have weather data
        let currentWeather = weather;
        if (!currentWeather) {
          currentWeather = await fetchWeather();
        }

        const loc = { city: currentWeather?.city || '', lat: currentWeather?.lat, lon: currentWeather?.lon };

        submit({
          disease: label,
          crop,
          weather: currentWeather,
          language: locale,
          confidence,
          location: loc,
          symptoms: symptoms || '',
        });

      } catch (err) {
        console.error(err);
        setError(err.message);
      }
    })();
  }, [label, crop, locale, confidence, symptoms, weather, loadingWeather, fetchWeather, submit]);

  const addToShoppingList = async (product) => {
    setAddingToCart(product.product_id);
    try {
      const res = await fetch('/api/v1/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.product_id, quantity: 1 }),
      });
      if (res.ok) {
        // Show a toast or small notification ideally
      } else {
        alert('Failed to add to list');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddingToCart(null);
    }
  };

  return (
    <main className="min-h-[calc(100vh-64px)] w-full bg-gray-50 pb-24 fade-in-up">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* Diagnosis Header */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 mb-2">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{displayLabel || label}</h1>
          <div className="flex items-center justify-center gap-2">
            <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-medium">
              {Math.round(confidence * 100)}% {t('match')}
            </span>
            {source === 'user_reported' && (
              <span className="text-sm text-gray-500 flex items-center gap-1">
                <Leaf className="w-4 h-4" /> {t('farmerObservation')}
              </span>
            )}
          </div>
        </div>

        {/* AI Advice - Loading & Content */}
        {loadingAdvice && !advice ? (
          <Card>
            <CardContent className="p-8 flex flex-col items-center justify-center space-y-4">
              <div className="w-10 h-10 border-4 border-electric-aqua border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500">{t('generatingPlan')}</p>
            </CardContent>
          </Card>
        ) : advice ? (
          <div className="space-y-6">

            {/* Cultural Actions */}
            {advice.cultural_action && (
              <Card className="border-none shadow-md overflow-hidden">
                <div className="bg-blue-50/50 px-6 py-4 border-b border-blue-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                    <Sprout className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">{t('immediateAction')}</h2>
                </div>
                <CardContent className="p-6">
                  <ul className="space-y-3">
                    {advice.cultural_action.map((action, i) => (
                      <li key={i} className="flex items-start gap-3 text-gray-700">
                        <span className="mt-1.5 w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                        <span className="leading-relaxed">{action}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Primary Treatment */}
            {advice.primary_treatment && (
              <Card className="border-none shadow-md overflow-hidden">
                <div className="bg-green-50/50 px-6 py-4 border-b border-green-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center text-green-600">
                    <Leaf className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">{t('primaryTreatment')}</h2>
                </div>
                <CardContent className="p-6 bg-green-50/30">
                  <div className="space-y-4">
                    <div className="bg-white p-5 rounded-xl border border-green-100 shadow-sm">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-bold text-green-800 text-xl">
                          {advice.primary_treatment.commercial_name || advice.primary_treatment.technical_formula}
                        </h4>
                        {advice.primary_treatment.type && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded uppercase tracking-wide">
                            {advice.primary_treatment.type}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                        <strong className="text-gray-900">{t('technical')}:</strong> {advice.primary_treatment.technical_formula}
                      </p>
                      <div className="flex items-center gap-3 text-green-700 bg-green-50 p-4 rounded-lg font-medium border border-green-100">
                        <div className="w-1 h-8 bg-green-500 rounded-full" />
                        <span className="text-lg">{t('dosage')}: {advice.primary_treatment.dosage}</span>
                      </div>
                    </div>
                    {advice.organic_treatment && (
                      <div className="bg-amber-50 p-5 rounded-xl border border-amber-100">
                        <h4 className="font-bold text-amber-800 mb-2 flex items-center gap-2">
                          <Leaf className="w-4 h-4" /> {t('organicAlternative')}
                        </h4>
                        <p className="text-amber-800 font-medium text-lg">
                          {advice.organic_treatment.name}
                        </p>
                        <p className="text-amber-700 mt-1">
                          {advice.organic_treatment.dosage}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Prevention */}
            {advice.prevention && (
              <Card className="border-none shadow-md overflow-hidden">
                <div className="bg-purple-50/50 px-6 py-4 border-b border-purple-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">{t('longTermPrevention')}</h2>
                </div>
                <CardContent className="p-6">
                  <ul className="space-y-3">
                    {advice.prevention.map((step, i) => (
                      <li key={i} className="flex items-start gap-3 text-gray-700">
                        <span className="mt-1.5 w-2 h-2 rounded-full bg-purple-500 flex-shrink-0" />
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            {error ? 'Failed to load advice. Please try again.' : t('failedToLoadAdvice')}
          </div>
        )}

        {/* Shopping List CTA (Sticky Footer) */}
        <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 p-4 shadow-lg z-40">
          <div className="max-w-3xl mx-auto flex gap-3">
            {recommendedProducts && recommendedProducts.length > 0 ? (
              <>
                <Button
                  className="flex-1 h-12 text-base bg-deep-forest hover:bg-deep-forest/90 shadow-lg"
                  onClick={() => addToShoppingList(recommendedProducts[0])}
                  disabled={addingToCart === recommendedProducts[0].product_id}
                >
                  {addingToCart === recommendedProducts[0].product_id ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5" />
                      Add {recommendedProducts[0].name}
                    </div>
                  )}
                </Button>
                <Button variant="outline" className="h-12 px-4 border-electric-aqua text-deep-forest" asChild>
                  <a href="/shopping-list">{t('viewList')}</a>
                </Button>
              </>
            ) : (
              <Button className="w-full h-12 bg-deep-forest" asChild>
                <a href="/shopping-list">{t('viewShoppingList')}</a>
              </Button>
            )}
          </div>
        </div>

      </div>
    </main>
  );
}
