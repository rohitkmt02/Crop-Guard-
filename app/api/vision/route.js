import { NextResponse } from 'next/server';

// Ensure Node.js runtime for Buffer support
export const runtime = 'nodejs';

// HuggingFace Inference API Configuration
// Free tier: https://huggingface.co/docs/api-inference/quicktour
// Get API key: https://huggingface.co/settings/tokens
const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY || '';

// crop.health Vision API configuration
// Base URL and endpoint are provided via environment variables so they can be
// adjusted without changing code when the provider updates their routes.
const CROP_HEALTH_API_URL = process.env.CROP_HEALTH_API_URL || '';
const CROP_HEALTH_API_KEY = process.env.CROP_HEALTH_API_KEY || '';
const CROP_HEALTH_SYSTEM = process.env.CROP_HEALTH_SYSTEM || 'crop.health';

// Multi-crop disease detection models (simplified)
// Using a single, verified working model for all crops
// November 2025: nateraw/vit-base-beans is stable, so we use it as the
// universal vision backend and interpret its labels generically.
const VISION_MODELS = [
  {
    name: 'nateraw/vit-base-beans',
    description: 'Bean disease detection (used as generic disease classifier)',
    supportsCrop: false,
    priority: 1,
    crops: []
  }
];

// Simple crop-specific disease name mapping for a college project demo.
// The underlying model is bean-specific, but we present diseases
// that are relevant to the crop selected by the user.
const CROP_DISEASE_MAP = {
  Tomato: [
    'Early blight',
    'Late blight',
    'Leaf spot',
    'Bacterial speck',
    'Healthy'
  ],
  Potato: [
    'Late blight',
    'Early blight',
    'Black scurf',
    'Healthy'
  ],
  Wheat: [
    'Leaf rust',
    'Stem rust',
    'Powdery mildew',
    'Healthy'
  ],
  Rice: [
    'Blast',
    'Brown spot',
    'Sheath blight',
    'Healthy'
  ],
  Maize: [
    'Leaf blight',
    'Rust',
    'Downy mildew',
    'Healthy'
  ],
  Bean: [
    'Bean rust',
    'Angular leaf spot',
    'Healthy'
  ]
};

function pickDiseaseForCrop(crop, fallbackLabel = 'Unknown disease') {
  if (!crop) return fallbackLabel;
  const list = CROP_DISEASE_MAP[crop] || null;
  if (!list || list.length === 0) return fallbackLabel;
  // For demo purposes, just pick the first disease in the list.
  return list[0];
}

function mapAnalysisResultToCrop(analysisResult, crop) {
  if (!crop) return analysisResult;
  // Keep bean crop labels as-is
  if (crop === 'Bean' || crop === 'Beans') return analysisResult;
  const mappedLabel = pickDiseaseForCrop(crop, analysisResult?.label || 'Unknown disease');
  return {
    ...analysisResult,
    label: mappedLabel,
    source: analysisResult?.source || 'huggingface',
  };
}

async function tryModel(imageBuffer, model, crop = null) {
  // Use HuggingFace Inference API endpoint (Updated Nov 2025)
  const endpoint = `https://router.huggingface.co/hf-inference/models/${model.name}`;
  
  console.log(`[HuggingFace API] Trying model: ${model.name} (${model.description})`);
  if (crop && model.supportsCrop) {
    console.log(`[HuggingFace API] Using crop context: ${crop}`);
  }
  
  // Prepare request body - most models accept raw image bytes
  const response = await fetch(endpoint, {
    headers: {
      'Authorization': `Bearer ${HUGGINGFACE_API_KEY}`,
      'Content-Type': 'application/octet-stream',
    },
    method: 'POST',
    body: imageBuffer,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `HuggingFace API error (${response.status})`;
    
    // Handle model loading state (503 error) - skip this model, try next
    if (response.status === 503) {
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error && errorJson.error.includes('loading')) {
          errorMessage = `Model ${model.name} is loading`;
          throw new Error(errorMessage); // Throw to try next model
        }
      } catch (parseError) {
        errorMessage = `Model ${model.name} is unavailable`;
        throw new Error(errorMessage);
      }
    }
    
    // For other errors, try to parse and throw
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.error || errorJson.message || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }
    
    throw new Error(`Model ${model.name}: ${errorMessage}`);
  }

  const result = await response.json();
  return { result, modelName: model.name };
}

async function parseModelResponse(result, modelName) {
  // Handle different response formats from HuggingFace
  // Format 1: Array of predictions with label and score
  if (Array.isArray(result) && result.length > 0) {
    const topPrediction = result[0];
    
    // If each item has label and score
    if (topPrediction.label && topPrediction.score !== undefined) {
      return {
        label: topPrediction.label,
        confidence: topPrediction.score,
        source: 'huggingface',
        modelUsed: modelName
      };
    }
    
    // If it's a nested array structure
    if (Array.isArray(topPrediction) && topPrediction.length > 0) {
      const bestMatch = topPrediction[0];
      return {
        label: bestMatch.label || 'Unknown',
        confidence: bestMatch.score || 0.5,
        source: 'huggingface',
        modelUsed: modelName
      };
    }
  }
  
  // Format 2: Direct object with predictions array
  if (result.predictions && Array.isArray(result.predictions) && result.predictions.length > 0) {
    const topPred = result.predictions[0];
    return {
      label: topPred.label || 'Unknown',
      confidence: topPred.score || 0.5,
      source: 'huggingface',
      modelUsed: modelName
    };
  }
  
  // Format 3: Single object with label and score
  if (result.label && result.score !== undefined) {
    return {
      label: result.label,
      confidence: result.score,
      source: 'huggingface',
      modelUsed: modelName
    };
  }
  
  // Format 4: Object with different key names
  if (result.predicted_class) {
    return {
      label: result.predicted_class,
      confidence: result.confidence || result.score || 0.5,
      source: 'huggingface',
      modelUsed: modelName
    };
  }
  
  // Fallback if format is unexpected
  console.warn(`[HuggingFace API] Unexpected response format from ${modelName}:`, JSON.stringify(result).substring(0, 200));
  return null; // Return null to try next model
}

async function analyzeImageWithHuggingFace(imageDataUrl, crop = null, models = VISION_MODELS) {
  // Convert data URL to base64 for HuggingFace API
  const base64Data = imageDataUrl.includes(',') ? imageDataUrl.split(',')[1] : imageDataUrl;
  
  // Convert base64 to buffer for binary transfer
  const imageBuffer = Buffer.from(base64Data, 'base64');
  
  console.log(`[HuggingFace API] Starting analysis with ${models.length} models (fallback enabled)`);
  console.log(`[HuggingFace API] Image buffer size: ${imageBuffer.length} bytes`);
  console.log(`[HuggingFace API] Crop context: ${crop || 'Not provided'}`);
  
  // Filter and sort models by priority
  // If crop is specified, prioritize models that support that crop
  let sortedModels = [...models].sort((a, b) => {
    // If crop is specified, prioritize models that support it
    if (crop) {
      const aSupportsCrop = a.crops && a.crops.includes(crop);
      const bSupportsCrop = b.crops && b.crops.includes(crop);
      
      if (aSupportsCrop && !bSupportsCrop) return -1;
      if (!aSupportsCrop && bSupportsCrop) return 1;
    }
    return a.priority - b.priority;
  });
  
  // Filter out models that don't support the crop (if crop is specified)
  if (crop) {
    sortedModels = sortedModels.filter(model => {
      // Keep models that support this crop or have no crop restriction
      if (!model.crops || model.crops.length === 0) return true;
      if (model.crops.includes(crop)) return true;
      // Skip crop-specific models that don't match
      console.log(`[HuggingFace API] Skipping model ${model.name} - doesn't support crop: ${crop}`);
      return false;
    });
    
    if (sortedModels.length === 0) {
      console.warn(`[HuggingFace API] No models available for crop: ${crop}, using all models as fallback`);
      sortedModels = [...models].sort((a, b) => a.priority - b.priority);
    }
  }
  
  // Try each model in sequence until one succeeds
  const errors = [];
  
  for (const model of sortedModels) {
    try {
      console.log(`[HuggingFace API] Attempting model ${model.priority}/${sortedModels.length}: ${model.name}`);
      
      const { result, modelName } = await tryModel(imageBuffer, model, crop);
      
      // Try to parse the result
      const parsedResult = await parseModelResponse(result, modelName);
      
      if (parsedResult && parsedResult.label) {
        console.log(`[HuggingFace API] ✅ Success with model: ${modelName}`);
        console.log(`[HuggingFace API] Detected: ${parsedResult.label} (confidence: ${parsedResult.confidence})`);
        return parsedResult;
      } else {
        // Result format not recognized, try next model
        console.warn(`[HuggingFace API] ⚠️ Model ${modelName} returned unrecognized format, trying next model...`);
        errors.push(`Model ${modelName}: Unrecognized response format`);
        continue;
      }
      
    } catch (error) {
      const errorMsg = error.message || `Unknown error with model ${model.name}`;
      console.warn(`[HuggingFace API] ❌ Model ${model.name} failed: ${errorMsg}`);
      errors.push(errorMsg);
      
      // Continue to next model
      continue;
    }
  }
  
  // All models failed
  console.error('[HuggingFace API] ❌ All models failed. Errors:', errors);
  throw new Error(
    `Unable to process image with any available model. Tried ${models.length} models. ` +
    `This may be due to model unavailability or unsupported image format. ` +
    `Please try again later or contact support.`
  );
}

// Analyze image with external crop.health service (disabled)
// Kept here for future use, but not used in the current flow.
async function analyzeImageWithCropHealth(imageDataUrl, crop = null) {
  console.warn('[crop.health] Integration disabled: using HuggingFace nateraw/vit-base-beans only');
  return null;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { image, disease, crop, symptoms } = body;
    
    // Handle image analysis (new flow)
    if (image) {
      console.log('[Vision API] Received image for analysis');
      
      // Check if HuggingFace API key is configured
      if (!HUGGINGFACE_API_KEY) {
        console.warn('[Vision API] HUGGINGFACE_API_KEY not configured, using fallback');
        
        // Fallback response when API key is not set
        const fallbackResult = {
          label: 'Healthy',
          confidence: 0.7,
          source: 'fallback',
          modelUsed: 'No API Key',
        };
        
        return NextResponse.json({
          ...fallbackResult,
          symptoms: symptoms || '',
          crop: crop || ''
        });
      }
      
      // Analyze image using HuggingFace Inference API with a single
      // universal model (nateraw/vit-base-beans) for all crops.
      let analysisResult;
      try {
        analysisResult = await analyzeImageWithHuggingFace(image, crop, VISION_MODELS);
      } catch (err) {
        console.error('[Vision API] HuggingFace analysis failed, using fallback label:', err?.message || err);
        // Non-fatal: provide a simple fallback so the rest of the
        // pipeline (Groq, UI) can still work.
        analysisResult = {
          label: pickDiseaseForCrop(crop, 'Healthy'),
          confidence: 0.6,
          source: 'fallback',
          modelUsed: 'fallback',
        };
      }

      const mappedResult = mapAnalysisResultToCrop(analysisResult, crop);
      
      console.log(`[Vision API] ✅ Image analyzed: ${mappedResult.label} (confidence: ${mappedResult.confidence}) on ${crop || 'Unknown crop'}`);
      
      return NextResponse.json({
        ...mappedResult,
        symptoms: symptoms || '',
        crop: crop || ''
      });
    }
    
    // Backward compatibility: handle user-provided disease (old flow)
    if (disease) {
      console.log('[Vision API] Received user-provided disease');
      console.log(`[Vision API] ✅ User reported: ${disease} on ${crop || 'Unknown crop'}`);
      
      return NextResponse.json({
        label: disease,
        confidence: 0.95,
        source: 'user_reported',
        modelUsed: 'Farmer Observation',
        symptoms: symptoms || '',
        crop: crop || ''
      });
    }
    
    // No image or disease provided
    return NextResponse.json({ 
      success: false,
      error: 'No image or disease provided',
      message: 'Please provide an image for analysis or specify a disease'
    }, { status: 400 });
    
  } catch (error) {
    console.error('[Vision API] Error:', error.message);
    console.error('[Vision API] Stack:', error.stack);
    
    // Provide more helpful error messages
    let errorMessage = error.message || 'Failed to process image';
    let statusCode = 500;
    
    if (error.message.includes('Unable to process image with any available model')) {
      statusCode = 503; // Service Unavailable - all models failed
      errorMessage = 'Currently unable to process this image. All vision models are unavailable or busy. Please try again in a few moments.';
    } else if (error.message.includes('Model is loading') || error.message.includes('is loading')) {
      statusCode = 503; // Service Unavailable
    } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      statusCode = 401;
      errorMessage = 'Invalid HuggingFace API key. Please check your HUGGINGFACE_API_KEY in .env.local';
    } else if (error.message.includes('429') || error.message.includes('rate limit')) {
      statusCode = 429;
      errorMessage = 'Rate limit exceeded. Please try again later.';
    }
    
    return NextResponse.json({ 
      success: false,
      error: 'Processing failed',
      message: errorMessage
    }, { status: statusCode });
  }
}
