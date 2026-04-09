const BASE_URL = 'https://api.open-meteo.com/v1/forecast';

export interface OpenMeteoResponse {
  hourly: {
    time: string[];
    uv_index: number[];
  };
  daily: {
    time: string[];
    uv_index_max: number[];
    sunrise: string[];
    sunset: string[];
  };
}

export async function fetchUVForecast(lat: number, lon: number): Promise<OpenMeteoResponse> {
  const url = new URL(BASE_URL);
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('hourly', 'uv_index');
  url.searchParams.set('daily', 'uv_index_max,sunrise,sunset');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '1');

  const res = await fetch(url.toString(), { next: { revalidate: 900 } }); // 15-min cache
  if (!res.ok) {
    throw new Error(`Open-Meteo error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<OpenMeteoResponse>;
}

// Returns the UV index for the closest hour to a given ISO 8601 timestamp
export function uvAtTime(data: OpenMeteoResponse, isoTime: string): number {
  const target = new Date(isoTime).getTime();
  let closest = 0;
  let minDiff = Infinity;

  for (let i = 0; i < data.hourly.time.length; i++) {
    const diff = Math.abs(new Date(data.hourly.time[i]).getTime() - target);
    if (diff < minDiff) {
      minDiff = diff;
      closest = i;
    }
  }

  return data.hourly.uv_index[closest] ?? 0;
}

// Returns the current UV index based on now
export function currentUV(data: OpenMeteoResponse): number {
  return uvAtTime(data, new Date().toISOString());
}

// Determines trend: compares current hour to next hour
export function uvTrend(data: OpenMeteoResponse): 'rising' | 'falling' | 'stable' {
  const now = new Date().getTime();
  let currentIdx = 0;
  let minDiff = Infinity;

  for (let i = 0; i < data.hourly.time.length; i++) {
    const diff = Math.abs(new Date(data.hourly.time[i]).getTime() - now);
    if (diff < minDiff) {
      minDiff = diff;
      currentIdx = i;
    }
  }

  const current = data.hourly.uv_index[currentIdx] ?? 0;
  const next    = data.hourly.uv_index[currentIdx + 1] ?? current;
  const delta   = next - current;

  if (delta > 0.5)  return 'rising';
  if (delta < -0.5) return 'falling';
  return 'stable';
}

// Returns the hour with peak UV as an ISO string
export function peakHour(data: OpenMeteoResponse): string {
  let maxUV = -Infinity;
  let peakTime = data.hourly.time[0];

  for (let i = 0; i < data.hourly.uv_index.length; i++) {
    if (data.hourly.uv_index[i] > maxUV) {
      maxUV = data.hourly.uv_index[i];
      peakTime = data.hourly.time[i];
    }
  }

  return peakTime;
}

// Formats Open-Meteo sunrise/sunset (ISO datetime) to "HH:MM"
export function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
