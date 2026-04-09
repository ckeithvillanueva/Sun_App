// Fixture data for demo mode — derived from Figma design scenarios.
// Never calls real APIs. Safe to use on public demo routes.

import type { UVResponse } from '@/types';

export type DemoScenario =
  | 'morning'
  | 'midday'
  | 'afternoon'
  | 'evening'
  | 'overcast'
  | 'beach'
  | 'altitude';

export const DEMO_SCENARIOS: Record<DemoScenario, { label: string; emoji: string; data: UVResponse }> = {
  morning: {
    label: 'Early Morning',
    emoji: '🌅',
    data: {
      uv_index: 2,
      status: 'low',
      trend: 'rising',
      peak_hour: '2024-01-01T13:00:00',
      sunrise: '06:32',
      sunset: '19:30',
      briefing: 'UV is low in Austin this morning. No protective measures needed.',
      actions: ['No protection needed.'],
      timestamp: new Date().toISOString(),
      location: { lat: 30.2672, lon: -97.7431 },
    },
  },
  midday: {
    label: 'Midday Peak',
    emoji: '☀️',
    data: {
      uv_index: 8,
      status: 'very_high',
      trend: 'stable',
      peak_hour: '2024-01-01T13:00:00',
      sunrise: '06:32',
      sunset: '19:30',
      briefing: 'UV is very high at midday in Austin. Apply SPF 50+ sunscreen, wear a wide-brim hat and UV-blocking sunglasses, and seek shade between 10am and 4pm.',
      actions: ['Apply SPF 50+. Seek shade between 10am–4pm.'],
      timestamp: new Date().toISOString(),
      location: { lat: 30.2672, lon: -97.7431 },
    },
  },
  afternoon: {
    label: 'Late Afternoon',
    emoji: '🌤',
    data: {
      uv_index: 5,
      status: 'moderate',
      trend: 'falling',
      peak_hour: '2024-01-01T13:00:00',
      sunrise: '06:32',
      sunset: '19:30',
      briefing: 'UV is moderate in Austin this afternoon and falling. Apply SPF 30 for extended outdoor time.',
      actions: ['Apply SPF 30 for extended outdoor time.'],
      timestamp: new Date().toISOString(),
      location: { lat: 30.2672, lon: -97.7431 },
    },
  },
  evening: {
    label: 'Evening',
    emoji: '🌙',
    data: {
      uv_index: 1,
      status: 'low',
      trend: 'falling',
      peak_hour: '2024-01-01T13:00:00',
      sunrise: '06:32',
      sunset: '19:30',
      briefing: 'UV is minimal in Austin this evening. No special precautions needed.',
      actions: ['No protection needed.'],
      timestamp: new Date().toISOString(),
      location: { lat: 30.2672, lon: -97.7431 },
    },
  },
  overcast: {
    label: 'Overcast Day',
    emoji: '☁️',
    data: {
      uv_index: 3,
      status: 'low',
      trend: 'stable',
      peak_hour: '2024-01-01T13:00:00',
      sunrise: '06:32',
      sunset: '19:30',
      briefing: 'Cloud cover is cutting UV significantly today. Light sunscreen optional for long exposure.',
      actions: ['No protection needed.'],
      timestamp: new Date().toISOString(),
      location: { lat: 30.2672, lon: -97.7431 },
    },
  },
  beach: {
    label: 'Beach Reflection',
    emoji: '🏖',
    data: {
      uv_index: 9,
      status: 'extreme',
      trend: 'rising',
      peak_hour: '2024-01-01T13:00:00',
      sunrise: '06:32',
      sunset: '19:30',
      briefing: 'UV will be extreme at Barton Springs Pool at 1pm due to water surface reflection. Apply SPF 50+ sunscreen 20 minutes before arriving and reapply every 60 minutes.',
      actions: ['Avoid outdoors if possible. SPF 50+ if you must go out.'],
      timestamp: new Date().toISOString(),
      location: { lat: 30.2672, lon: -97.7431 },
    },
  },
  altitude: {
    label: 'High Altitude',
    emoji: '🏔',
    data: {
      uv_index: 7,
      status: 'high',
      trend: 'stable',
      peak_hour: '2024-01-01T13:00:00',
      sunrise: '06:32',
      sunset: '19:30',
      briefing: 'Altitude boosts UV 4% per 300m. Apply SPF 50 and reapply every 90 minutes.',
      actions: ['Apply SPF 30+. Wear a hat.'],
      timestamp: new Date().toISOString(),
      location: { lat: 30.2672, lon: -97.7431 },
    },
  },
};

export const DEFAULT_DEMO_SCENARIO: DemoScenario = 'beach';

export function getDemoByScenario(scenario: string): UVResponse | null {
  return DEMO_SCENARIOS[scenario as DemoScenario]?.data ?? null;
}

export function getDemoByUV(uv: number): UVResponse | null {
  // Find the scenario with closest UV value
  const entries = Object.values(DEMO_SCENARIOS);
  const match = entries.reduce((prev, curr) =>
    Math.abs(curr.data.uv_index - uv) < Math.abs(prev.data.uv_index - uv) ? curr : prev
  );
  // Return a copy with exact UV requested
  return { ...match.data, uv_index: uv };
}
