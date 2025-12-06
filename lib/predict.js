export async function predict({ dataUrl, crop }) {
  try {
    // Use vision API for real image analysis
    const r = await fetch('/api/vision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: dataUrl, crop })
    });
    
    // Check if response has content
    const text = await r.text();
    console.log('Vision API raw response:', text.substring(0, 200));
    
    if (!text) {
      throw new Error('Vision API returned empty response');
    }
    
    let j;
    try {
      j = JSON.parse(text);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      throw new Error('Vision API returned invalid response');
    }
    
    console.log('Vision API parsed response:', j);
    
    // If API returned error, throw it
    if (!r.ok || j.success === false) {
      throw new Error(j.message || j.error || 'Vision API failed');
    }
    
    // Only return if we got real analysis
    if (!j.label) {
      throw new Error('No disease label in response');
    }
    
    return { 
      label: j.label, 
      confidence: j.confidence ?? 0.7,
      source: j.source || 'huggingface',
      modelUsed: j.modelUsed
    };
  } catch (e) {
    console.error('Prediction error:', e);
    // Re-throw error instead of returning fake data
    throw new Error(e.message || 'Failed to analyze image');
  }
}
