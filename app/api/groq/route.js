import { NextResponse } from 'next/server';
import { streamObject } from 'ai';
import { createGroq } from '@ai-sdk/groq';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

export async function POST(req) {
  try {
    const { disease, crop, weather, language, confidence, location } = await req.json();

    // 1. Fetch Product Recommendations (Safety Layer)
    const supabase = await createClient();
    let productContext = "No specific product recommendations available. Suggest generic organic options.";

    if (disease) {
      const { data: diseaseData } = await supabase
        .from('admin_kb')
        .select('disease_id')
        .ilike('name', `%${disease}%`)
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
              name,
              technical_formula
            )
          `)
          .eq('disease_id', diseaseData.disease_id)
          .order('priority_score', { ascending: true });

        if (links && links.length > 0) {
          productContext = "SAFE PRODUCT CORPUS (ONLY RECOMMEND FROM THIS LIST):\n";
          links.forEach(link => {
            productContext += `- ${link.product.name} (${link.product.technical_formula}): ${link.dosage_metric} [Priority: ${link.priority_score}]\n`;
          });
        }
      }
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        advice: {
          disease_name: disease || "Unknown Issue",
          confidence_score: confidence || 0,
          cultural_action: ["Inspect plants daily", "Remove infected parts"],
          primary_treatment: {
            technical_formula: "Azadirachtin 1%",
            commercial_name: "Neem Oil",
            dosage: "5ml/L",
            type: "Biological"
          },
          prevention: ["Maintain spacing", "Avoid overhead watering"]
        },
        source: 'mock'
      });
    }

    const locationInfo = location?.city || (location?.lat && location?.lon ? `Lat: ${location.lat.toFixed(2)}, Lon: ${location.lon.toFixed(2)}` : 'Not specified');

    const langMap = {
      en: 'English',
      hi: 'Hindi (हिंदी)',
      bn: 'Bengali (বাংলা)',
      te: 'Telugu (తెలుగు)',
      ta: 'Tamil (தமிழ்)',
      mr: 'Marathi (मराठी)',
    };
    const targetLang = langMap[language] || langMap['en'];

    const prompt = `You are 'Kisan Mitra' (Farmer's Friend).
CRITICAL INSTRUCTION: You MUST output the response in the ${targetLang} language and script.
- If the language is Hindi, use Devanagari script (e.g., "टमाटर के पौधों को..."). DO NOT USE HINGLISH.
- If the language is Bengali, use Bengali script.
- If the language is Telugu, use Telugu script.
- If the language is Tamil, use Tamil script.
- If the language is Marathi, use Marathi script.

CONTEXT:
- Crop: ${crop}
- Disease: ${disease}
- Location: ${locationInfo}
- Weather: ${weather?.description}, ${weather?.temp}°C
- ${productContext}

TASK: Provide structured advice in ${targetLang}.
- For 'primary_treatment', you MUST pick the highest priority product from the SAFE PRODUCT CORPUS if available.
- If no corpus, suggest a safe organic remedy.
- 'technical_formula' is the active ingredient (Keep in English).
- 'commercial_name' is the product name (Keep in English).
- 'dosage' must be specific (e.g., 2g/L).
- 'type' MUST be exactly one of: 'Chemical', 'Biological', 'Organic' (Keep this in English).`;

    const groq = createGroq({ apiKey });
    console.log("--- Groq Request Data ---");
    const models = [
      process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
      'llama-3.1-70b-versatile',
      'mixtral-8x7b-32768',
      'gemma2-9b-it'
    ];

    let lastError;

    for (const modelId of models) {
      try {
        console.log(`--- Attempting with model: ${modelId} ---`);
        console.log("Temperature:", 0.3);

        const result = await streamObject({
          model: groq(modelId),
          schema: z.object({
            disease_name: z.string().describe(`Name of the disease in ${targetLang} script`),
            cultural_action: z.array(z.string()).describe(`List of immediate actions (2-3 items) in ${targetLang} script`),
            primary_treatment: z.object({
              technical_formula: z.string(),
              commercial_name: z.string().optional(),
              dosage: z.string(),
              type: z.enum(['Chemical', 'Biological', 'Organic']).describe("Must be exactly 'Chemical', 'Biological', or 'Organic' (in English)")
            }),
            organic_treatment: z.object({
              name: z.string().describe(`Name of organic treatment in ${targetLang} script`),
              dosage: z.string().describe(`Dosage instructions in ${targetLang} script`)
            }).optional().describe("Alternative organic treatment if primary is chemical"),
            prevention: z.array(z.string()).describe(`List of long-term prevention steps in ${targetLang} script`)
          }),
          prompt,
          temperature: 0.3,
        });

        return result.toTextStreamResponse();
      } catch (e) {
        console.error(`Error with model ${modelId}:`, e.message);
        lastError = e;
        // Continue to next model if it's a rate limit, server error, or bad request (likely model decommissioned)
        if (e.message.includes('429') || e.message.includes('Rate limit') || e.message.includes('500') || e.message.includes('503') || e.message.includes('400') || e.message.includes('decommissioned')) {
          continue;
        }
        // If it's a different error (e.g., auth), break
        break;
      }
    }

    throw lastError || new Error('All models failed');
  } catch (e) {
    console.error("Groq Final Error:", e);
    return NextResponse.json({ error: 'service_busy', details: 'All AI models are currently busy. Please try again in a moment.' }, { status: 503 });
  }
}
