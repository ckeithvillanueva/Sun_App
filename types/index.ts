import type { UVStatus } from '@/lib/uv';

// ─── NextAuth session augmentation ───────────────────────────────────────────
declare module 'next-auth' {
  interface Session {
    accessToken?: string;
  }
}

// JWT token fields are extended via the next-auth jwt callback — no module augmentation needed

// ─── UV API types ─────────────────────────────────────────────────────────────
export interface UVResponse {
  uv_index: number;
  status: UVStatus;
  trend: 'rising' | 'falling' | 'stable';
  peak_hour: string;
  sunrise: string;
  sunset: string;
  briefing: string;
  actions: string[];
  timestamp: string;
  location: { lat: number; lon: number };
}

export interface UVForecastHour {
  time: string;
  uv_index: number;
  status: UVStatus;
  trend: 'rising' | 'falling' | 'stable';
  briefing: string;
  actions: string[];
}

export interface UVForecastResponse {
  date: string;
  location: { lat: number; lon: number };
  hourly: UVForecastHour[];
}

// ─── Calendar check types ─────────────────────────────────────────────────────
export type LocationType = 'outdoor_water' | 'outdoor_land' | 'indoor' | 'unknown';

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  location: string;
}

export interface CalendarCheckRequest {
  events: CalendarEvent[];
  notify_threshold?: number;
}

export interface CalendarCheckResult {
  event_id: string;
  event_title: string;
  resolved_location: string;
  lat: number;
  lon: number;
  location_type: LocationType;
  uv_index: number;
  surface_reflection_multiplier: number;
  effective_uv: number;
  status: UVStatus;
  notify: boolean;
  briefing: string;
  actions: string[];
  notify_at: string;
  reapply_interval: number;
}

export interface CalendarCheckResponse {
  results: CalendarCheckResult[];
}
