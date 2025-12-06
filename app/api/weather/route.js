import { NextResponse } from 'next/server';

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  let lat = searchParams.get('lat');
  let lon = searchParams.get('lon');
  const q = searchParams.get('q');
  const debug = searchParams.get('debug') === '1';
  const key = process.env.OPENWEATHER_API_KEY;
  if (!lat || !lon) {
    if (!q) return NextResponse.json({ error: 'missing lat/lon or q' }, { status: 400 });
  }
  if (!key) {
    // Local mock when no OpenWeather key
    return NextResponse.json({
      lat: lat ? Number(lat) : 0,
      lon: lon ? Number(lon) : 0,
      temp: 28,
      humidity: 60,
      rain: 0,
      description: 'clear sky (mock)',
      ...(debug ? { debug: { hasKey: false } } : {})
    });
  }

  try {
    if ((!lat || !lon) && q) {
      const geo = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=1&appid=${key}`);
      if (!geo.ok) throw new Error(`geo:${await geo.text()}`);
      const g = await geo.json();
      if (!g?.length) throw new Error('geo:not_found');
      lat = g[0].lat;
      lon = g[0].lon;
    }

    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(await r.text());
    const j = await r.json();
    const payload = {
      lat: Number(lat),
      lon: Number(lon),
      temp: j.main?.temp,
      humidity: j.main?.humidity,
      rain: j.rain?.['1h'] || 0,
      description: j.weather?.[0]?.description || '',
      city: j.name,
      country: j.sys?.country,
      ...(debug ? { debug: { hasKey: true } } : {})
    };
    return NextResponse.json(payload);
  } catch (e) {
    // Fallback to mock on error to keep UI flowing
    return NextResponse.json({
      lat: lat ? Number(lat) : 0,
      lon: lon ? Number(lon) : 0,
      temp: 27,
      humidity: 65,
      rain: 0,
      description: 'weather unavailable (fallback)',
      ...(debug ? { debug: { hasKey: Boolean(key), error: String(e?.message || e) } } : {})
    });
  }
}
