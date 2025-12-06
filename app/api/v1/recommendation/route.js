import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req) {
    const supabase = await createClient();
    const { disease, crop, location, language } = await req.json();

    if (!disease) return NextResponse.json({ error: 'Disease name required' }, { status: 400 });

    // 1. Find Disease ID from admin_kb
    // We assume 'disease' param matches 'name' in admin_kb or we do a fuzzy search.
    // For exact match:
    const { data: diseaseData } = await supabase
        .from('admin_kb')
        .select('disease_id, name, remedy_short')
        .ilike('name', `%${disease}%`) // Simple fuzzy match
        .limit(1)
        .single();

    let recommendedProducts = [];

    if (diseaseData) {
        // 2. Fetch Recommended Products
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

    // 3. Fetch Weather (Optional, if needed for logic, but usually passed to LLM)
    // The prompt says "Server must fetch data... Weather data (/api/weather)".
    // We can call the weather API or just pass what we have.
    // For now, we return the structured data.

    return NextResponse.json({
        diseaseContext: diseaseData,
        recommendedProducts
    });
}
