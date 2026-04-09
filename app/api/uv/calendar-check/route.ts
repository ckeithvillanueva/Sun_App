import { NextRequest, NextResponse } from 'next/server';
import { geocodeLocation } from '@/lib/geocode';
import { fetchUVForecast, uvAtTime } from '@/lib/openmeteo';
import { getUVStatus } from '@/lib/uv';
import type { CalendarCheckRequest, CalendarCheckResponse, CalendarCheckResult, LocationType } from '@/types';

const REFLECTION_MULTIPLIERS: Record<LocationType, number> = {
  outdoor_water: 1.3,
  outdoor_land:  1.0,
  indoor:        0.0,
  unknown:       1.0,
};

const REAPPLY_INTERVALS: Record<LocationType, number> = {
  outdoor_water: 60,
  outdoor_land:  90,
  indoor:        0,
  unknown:       90,
};

export async function POST(request: NextRequest) {
  let body: CalendarCheckRequest;
  try {
    body = await request.json() as CalendarCheckRequest;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { events, notify_threshold = 6 } = body;

  if (!Array.isArray(events) || events.length === 0) {
    return NextResponse.json({ error: 'events array is required and must not be empty' }, { status: 400 });
  }

  // Process all events in parallel
  const results = await Promise.all(
    events.map(event => processEvent(event, notify_threshold))
  );

  const response: CalendarCheckResponse = { results: results.flatMap(r => r ?? []) };
  return NextResponse.json(response);
}

async function processEvent(
  event: CalendarCheckRequest['events'][number],
  notifyThreshold: number
): Promise<CalendarCheckResult | null> {
  // Skip events with no location — can't assess UV risk
  if (!event.location?.trim()) return null;

  let geo;
  try {
    geo = await geocodeLocation(event.location);
  } catch {
    return null; // silently skip unresolvable locations
  }

  const uvData   = await fetchUVForecast(geo.lat, geo.lon);
  const uvIndex  = uvAtTime(uvData, event.start);
  const uvStatus = getUVStatus(uvIndex);

  const multiplier  = REFLECTION_MULTIPLIERS[geo.locationType];
  const effectiveUV = parseFloat((uvIndex * multiplier).toFixed(2));

  // notify_at = 45 minutes before event start
  const notifyAt = new Date(new Date(event.start).getTime() - 45 * 60 * 1000).toISOString();

  const notify = effectiveUV >= notifyThreshold && uvStatus.notify;

  const briefing = buildBriefing(event.title, uvIndex, effectiveUV, uvStatus.label, geo.resolvedLocation, geo.locationType, event.start);

  return {
    event_id:                     event.id,
    event_title:                  event.title,
    resolved_location:            geo.resolvedLocation,
    lat:                          geo.lat,
    lon:                          geo.lon,
    location_type:                geo.locationType,
    uv_index:                     uvIndex,
    surface_reflection_multiplier: multiplier,
    effective_uv:                 effectiveUV,
    status:                       uvStatus.status,
    notify,
    briefing,
    actions:                      [uvStatus.action],
    notify_at:                    notifyAt,
    reapply_interval:             REAPPLY_INTERVALS[geo.locationType],
  };
}

function buildBriefing(
  title: string,
  uv: number,
  effectiveUV: number,
  label: string,
  location: string,
  locationType: LocationType,
  startISO: string
): string {
  const time = new Date(startISO).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const locationNote =
    locationType === 'outdoor_water'
      ? ` due to water surface reflection (effective UV: ${effectiveUV.toFixed(1)})`
      : locationType === 'indoor'
      ? ' (indoor — UV exposure is negligible)'
      : '';

  return `UV will be ${uv.toFixed(1)} (${label}) at ${location} during "${title}" at ${time}${locationNote}. ${getUVStatus(uv).action}`;
}

