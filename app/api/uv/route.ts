import { NextRequest, NextResponse } from 'next/server';
import { fetchUVForecast, currentUV, uvTrend, peakHour, formatTime } from '@/lib/openmeteo';
import { getUVStatus } from '@/lib/uv';
import { getDemoByScenario, getDemoByUV } from '@/lib/demo-data';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  // --- Demo shortcut: ?demo=beach (named scenario) ---
  const demoParam = searchParams.get('demo');
  if (demoParam) {
    const fixture = getDemoByScenario(demoParam);
    if (fixture) return NextResponse.json(fixture);
    return NextResponse.json({ error: `Unknown demo scenario: "${demoParam}"` }, { status: 400 });
  }

  // --- Demo shortcut: ?uv=8 (specific UV value, skips Open-Meteo) ---
  const uvParam = searchParams.get('uv');
  if (uvParam !== null) {
    const uv = parseFloat(uvParam);
    if (isNaN(uv) || uv < 0 || uv > 12) {
      return NextResponse.json({ error: 'uv must be a number between 0 and 12' }, { status: 400 });
    }
    const fixture = getDemoByUV(uv);
    if (fixture) return NextResponse.json(fixture);
  }

  // --- Real API path ---
  const lat = parseFloat(searchParams.get('lat') ?? '');
  const lon = parseFloat(searchParams.get('lon') ?? '');

  if (isNaN(lat) || isNaN(lon)) {
    return NextResponse.json(
      { error: 'Missing or invalid query params: lat, lon (or use ?demo=<scenario> / ?uv=<0-12>)' },
      { status: 400 }
    );
  }

  const data     = await fetchUVForecast(lat, lon);
  const uv       = currentUV(data);
  const uvStatus = getUVStatus(uv);
  const trend    = uvTrend(data);
  const peak     = peakHour(data);
  const sunrise  = formatTime(data.daily.sunrise[0]);
  const sunset   = formatTime(data.daily.sunset[0]);

  return NextResponse.json({
    uv_index:  uv,
    status:    uvStatus.status,
    trend,
    peak_hour: peak,
    sunrise,
    sunset,
    briefing:  buildBriefing(uv, uvStatus.label, trend, peak),
    actions:   [uvStatus.action],
    timestamp: new Date().toISOString(),
    location:  { lat, lon },
  });
}

function buildBriefing(
  uv: number,
  label: string,
  trend: 'rising' | 'falling' | 'stable',
  peak: string
): string {
  const trendPhrase =
    trend === 'rising'  ? 'and rising'  :
    trend === 'falling' ? 'and falling' : 'and stable';

  const peakLocal = new Date(peak).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });

  return `UV is currently ${uv.toFixed(1)} (${label}) ${trendPhrase}. Peak UV today is expected around ${peakLocal}.`;
}
