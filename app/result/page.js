import ResultPageClient from './ResultPageClient';
import { cookies } from 'next/headers';
import { loadLocaleMessages } from '@/lib/translations';
import { createClient } from '@/lib/supabase/server';

export default async function Page({ searchParams }) {
  const params = await searchParams;
  const rawLabel = params?.label ?? 'Unknown';
  const confidence = Number(params?.confidence ?? '0');
  const crop = params?.crop ?? 'Tomato';
  const source = params?.source ?? 'unknown';
  const modelUsed = params?.model ?? null;
  const symptoms = params?.symptoms ?? '';

  const cookieStore = await cookies();
  const locale = cookieStore.get('lang')?.value || 'en';
  const messages = loadLocaleMessages(locale);

  // Fetch Recommended Products
  const supabase = await createClient();
  let recommendedProducts = [];

  if (rawLabel && rawLabel !== 'Unknown') {
    const { data: diseaseData } = await supabase
      .from('admin_kb')
      .select('disease_id')
      .ilike('name', `%${rawLabel}%`)
      .limit(1)
      .single();

    if (diseaseData) {
      const { data: links } = await supabase
        .from('diagnosis_products_link')
        .select(`
          priority_score,
          treatment_type,
          dosage_metric,
          product:products (
            product_id,
            name,
            technical_formula,
            price_inr,
            image_url,
            stock_level
          )
        `)
        .eq('disease_id', diseaseData.disease_id)
        .order('priority_score', { ascending: true });

      if (links) {
        recommendedProducts = links.map(link => ({
          ...link.product,
          priority_score: link.priority_score,
          treatment_type: link.treatment_type,
          dosage_metric: link.dosage_metric
        }));
      }
    }
  }

  // Map raw model labels to stable English names and translation keys
  const diseaseEnglishMap = {
    angular_leaf_spot: 'Angular leaf spot',
    early_blight: 'Early blight',
    late_blight: 'Late blight',
    leaf_mold: 'Leaf mold',
  };

  const diseaseKeyMap = {
    angular_leaf_spot: 'angularLeafSpot',
    early_blight: 'earlyBlight',
    late_blight: 'lateBlight',
    leaf_mold: 'leafMold',
  };

  const englishName = diseaseEnglishMap[rawLabel] || rawLabel;
  const diseaseKey = diseaseKeyMap[rawLabel];

  let displayLabel = englishName;
  if (diseaseKey && locale !== 'en') {
    const localized = messages[diseaseKey] || englishName;
    displayLabel = `${localized} (${englishName})`;
  }

  return (
    <ResultPageClient
      label={rawLabel}
      displayLabel={displayLabel}
      confidence={confidence}
      crop={crop}
      source={source}
      modelUsed={modelUsed}
      symptoms={symptoms}
      locale={locale}
      messages={messages}
      recommendedProducts={recommendedProducts}
    />
  );
}
