'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/translations';

export default function ManualPage() {
  const t = useTranslation();
  const [crop, setCrop] = useState('Tomato');
  const [disease, setDisease] = useState('');

  const diseaseOptions = {
    'Tomato': ['Healthy', 'Early Blight', 'Late Blight', 'Leaf Mold', 'Septoria Leaf Spot', 'Spider Mites', 'Target Spot', 'Mosaic Virus', 'Yellow Leaf Curl'],
    'Potato': ['Healthy', 'Early Blight', 'Late Blight'],
    'Wheat': ['Healthy', 'Leaf Rust', 'Stem Rust', 'Powdery Mildew'],
    'Rice': ['Healthy', 'Bacterial Leaf Blight', 'Brown Spot', 'Leaf Blast'],
    'Cotton': ['Healthy', 'Bacterial Blight', 'Leaf Curl']
  };

  const onSubmit = () => {
    if (!disease) {
      alert('Please select a disease');
      return;
    }
    const params = new URLSearchParams({ 
      label: disease, 
      confidence: '1.0', 
      crop, 
      source: 'manual'
    });
    window.location.href = `/result?${params.toString()}`;
  };

  return (
    <main className="min-h-[calc(100vh-64px)] sm:min-h-[calc(100vh-72px)] lg:min-h-[calc(100vh-88px)] w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="max-w-md sm:max-w-2xl lg:max-w-4xl mx-auto">
          <Card className="shadow-md sm:shadow-lg">
            <CardHeader>
              <CardTitle className="text-lg sm:text-xl lg:text-2xl">{t('manualTitle')}</CardTitle>
              <p className="text-xs sm:text-sm text-gray-500">{t('manualDescription')}</p>
            </CardHeader>
            <CardContent className="space-y-4 sm:space-y-5">
              <div>
                <label className="block text-sm sm:text-base font-medium mb-2">{t('selectCrop')}</label>
                <select 
                  className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-sm sm:text-base focus:ring-2 focus:ring-green-600" 
                  value={crop} 
                  onChange={(e) => { setCrop(e.target.value); setDisease(''); }}
                >
                  <option>Tomato</option>
                  <option>Potato</option>
                  <option>Wheat</option>
                  <option>Rice</option>
                  <option>Cotton</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm sm:text-base font-medium mb-2">{t('selectDiseaseObserved')}</label>
                <select 
                  className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-sm sm:text-base focus:ring-2 focus:ring-green-600" 
                  value={disease} 
                  onChange={(e) => setDisease(e.target.value)}
                >
                  <option value="">{t('chooseDiseaseOption')}</option>
                  {(diseaseOptions[crop] || []).map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              
              <Button onClick={onSubmit} className="w-full h-11 sm:h-12 lg:h-14 text-sm sm:text-base lg:text-lg">
                {t('getTreatmentAdvice')}
              </Button>
              
              <div className="text-center">
                <a href="/upload" className="text-xs sm:text-sm text-blue-600 hover:underline">
                  {t('backToUpload')}
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
