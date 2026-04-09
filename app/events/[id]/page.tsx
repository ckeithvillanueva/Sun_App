import { redirect, notFound } from 'next/navigation';
import { auth } from '@/auth';
import { getTodaysEvents } from '@/lib/calendar';
import { geocodeLocation } from '@/lib/geocode';
import { fetchUVForecast, uvAtTime } from '@/lib/openmeteo';
import { getUVStatus } from '@/lib/uv';
import { colors } from '@/lib/colors';
import UVBadge from '@/components/UVBadge';
import UVArcGauge from '@/components/UVArcGauge';
import type { LocationType } from '@/types';

const REAPPLY_INTERVALS: Record<LocationType, number> = {
  outdoor_water: 60,
  outdoor_land:  90,
  indoor:        0,
  unknown:       90,
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id }  = await params;
  const session = await auth();

  if (!session?.accessToken) {
    redirect('/api/auth/signin');
  }

  const events = await getTodaysEvents(session.accessToken);
  const event  = events.find(e => e.id === id);

  if (!event) notFound();

  let geo;
  try {
    geo = await geocodeLocation(event.location);
  } catch {
    geo = null;
  }

  const uvData     = geo ? await fetchUVForecast(geo.lat, geo.lon) : null;
  const uvIndex    = uvData ? uvAtTime(uvData, event.start) : 0;
  const uvStatus   = getUVStatus(uvIndex);
  const locType    = geo?.locationType ?? 'unknown';
  const reapply    = REAPPLY_INTERVALS[locType];

  const eventTime  = new Date(event.start).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });

  const checklist = buildChecklist(uvIndex, locType, reapply);

  return (
    <main className="flex flex-col min-h-screen px-4 pt-8 pb-10 gap-6 max-w-md mx-auto w-full">
      {/* Header */}
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-bold leading-tight" style={{ color: colors.sandDune }}>
          {event.title}
        </h1>
        <p style={{ color: colors.coolSteel, fontSize: 13 }}>
          {eventTime}
          {event.location ? ` · ${event.location}` : ''}
        </p>
      </header>

      {/* Arc gauge */}
      {geo && (
        <div className="flex flex-col items-center gap-2">
          <UVArcGauge uv={uvIndex} />
          <UVBadge uv={uvIndex} />
          {locType === 'outdoor_water' && (
            <p style={{ color: colors.lilaAsh, fontSize: 12 }}>
              Water reflection adds UV exposure
            </p>
          )}
        </div>
      )}

      {!geo && (
        <div className="rounded-2xl p-4" style={{ backgroundColor: colors.darkTeal }}>
          <p style={{ color: colors.coolSteel, fontSize: 14 }}>
            Could not resolve event location for UV data.
          </p>
        </div>
      )}

      {/* Briefing */}
      {geo && (
        <div className="rounded-2xl p-4" style={{ backgroundColor: colors.darkTeal }}>
          <p className="text-sm leading-relaxed" style={{ color: colors.coolSteel }}>
            {uvStatus.action}
            {reapply > 0 && ` Reapply sunscreen every ${reapply} minutes.`}
          </p>
        </div>
      )}

      {/* Checklist */}
      {checklist.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: colors.coolSteel }}
          >
            Pre-Event Checklist
          </h2>
          <div className="flex flex-col gap-2">
            {checklist.map((item, i) => (
              <ChecklistItem key={i} text={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function ChecklistItem({ text }: { text: string }) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl p-3"
      style={{ backgroundColor: colors.darkTeal }}
    >
      <div
        className="flex-shrink-0 w-5 h-5 rounded-full border-2 mt-0.5"
        style={{ borderColor: colors.jungleGreen }}
      />
      <p className="text-sm leading-relaxed" style={{ color: colors.sandDune }}>
        {text}
      </p>
    </div>
  );
}

function buildChecklist(uv: number, locType: LocationType, reapply: number): string[] {
  if (locType === 'indoor') return ['No UV protection needed for this event.'];

  const items: string[] = [];

  if (uv >= 3)  items.push('Apply sunscreen 20 minutes before leaving.');
  if (uv >= 6)  items.push('Wear a wide-brim hat.');
  if (uv >= 6)  items.push('Wear UV-blocking sunglasses.');
  if (uv >= 8)  items.push('Seek shade between 10am and 4pm.');
  if (uv >= 10) items.push('Minimize time outdoors if possible.');
  if (reapply > 0) items.push(`Reapply sunscreen every ${reapply} minutes.`);
  if (locType === 'outdoor_water') items.push('Water reflects UV — apply SPF before entering.');

  return items;
}
