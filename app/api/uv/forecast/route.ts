import { NextRequest, NextResponse } from 'next/server';
import { fetchUVForecast } from '@/lib/openmeteo';
import { getUVStatus, type UVStatus } from '@/lib/uv';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const lat  = parseFloat(searchParams.get('lat') ?? '');
  const lon  = parseFloat(searchParams.get('lon') ?? '');
  const date = searchParams.get('date') ?? new Date().toISOString().slice(0, 10);

  if (isNaN(lat) || isNaN(lon)) {
    return NextResponse.json(
      { error: 'Missing or invalid query params: lat, lon' },
      { status: 400 }
    );
  }

  const data = await fetchUVForecast(lat, lon);

  // Filter to requested date and attach semantic fields to each hour
  const hourly = data.hourly.time
    .map((time, i) => {
      const uv       = data.hourly.uv_index[i] ?? 0;
      const uvStatus = getUVStatus(uv);
      return { time, uv_index: uv, uvStatus };
    })
    .filter(({ time }) => time.startsWith(date))
    .map(({ time, uv_index, uvStatus }, i, arr) => {
      const next  = arr[i + 1]?.uv_index ?? uv_index;
      const delta = next - uv_index;
      const trend: 'rising' | 'falling' | 'stable' =
        delta > 0.5  ? 'rising'  :
        delta < -0.5 ? 'falling' :
        'stable';

      return {
        time,
        uv_index,
        status:   uvStatus.status as UVStatus,
        trend,
        briefing: buildHourlyBriefing(uv_index, uvStatus.label, trend, time),
        actions:  [uvStatus.action],
      };
    });

  return NextResponse.json({
    date,
    location: { lat, lon },
    hourly,
  });
}

function buildHourlyBriefing(
  uv: number,
  label: string,
  trend: 'rising' | 'falling' | 'stable',
  isoTime: string
): string {
  const hour = new Date(isoTime).toLocaleTimeString('en-US', {
    hour: 'numeric',
    hour12: true,
  });

  const trendPhrase =
    trend === 'rising'  ? 'and rising' :
    trend === 'falling' ? 'and falling' :
    'and stable';

  return `UV is ${uv.toFixed(1)} (${label}) at ${hour} ${trendPhrase}.`;
}
