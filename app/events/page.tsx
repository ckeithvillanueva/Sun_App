import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/auth';
import { getTodaysEvents } from '@/lib/calendar';
import { colors } from '@/lib/colors';
import EventUVCard from '@/components/EventUVCard';
import type { CalendarCheckRequest, CalendarCheckResponse } from '@/types';

export default async function EventsPage() {
  const session = await auth();

  if (!session?.accessToken) {
    redirect('/api/auth/signin');
  }

  let results: CalendarCheckResponse['results'] = [];
  let error: string | null = null;

  try {
    const events = await getTodaysEvents(session.accessToken);

    // Only process events that have a location
    const eventsWithLocation = events.filter(e => e.location.trim() !== '');

    if (eventsWithLocation.length > 0) {
      const body: CalendarCheckRequest = { events: eventsWithLocation, notify_threshold: 6 };
      const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000';
      const res = await fetch(`${baseUrl}/api/uv/calendar-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
      });

      if (res.ok) {
        const data = await res.json() as CalendarCheckResponse;
        results = data.results;
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'CALENDAR_UNAUTHORIZED') {
      redirect('/api/auth/signin');
    }
    error = 'Failed to load calendar events.';
  }

  const highRisk   = results.filter(r => r.notify);
  const normalRisk = results.filter(r => !r.notify);

  return (
    <main className="flex flex-col min-h-screen px-4 pt-8 pb-10 gap-6 max-w-md mx-auto w-full">
      <header>
        <h1 className="text-xl font-bold" style={{ color: colors.sandDune }}>
          Today's Events
        </h1>
        <p className="text-xs mt-1" style={{ color: colors.coolSteel }}>
          UV risk for your calendar events
        </p>
      </header>

      {error && (
        <div className="rounded-2xl p-4" style={{ backgroundColor: colors.darkTeal }}>
          <p style={{ color: colors.lobsterPink, fontSize: 14 }}>{error}</p>
        </div>
      )}

      {results.length === 0 && !error && (
        <div className="rounded-2xl p-6 text-center" style={{ backgroundColor: colors.darkTeal }}>
          <p style={{ color: colors.coolSteel, fontSize: 14 }}>
            No outdoor events with locations found for today.
          </p>
        </div>
      )}

      {highRisk.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest" style={{ color: colors.lobsterPink }}>
            High UV Risk
          </h2>
          {highRisk.map(result => (
            <Link key={result.event_id} href={`/events/${result.event_id}`}>
              <EventUVCard result={result} />
            </Link>
          ))}
        </section>
      )}

      {normalRisk.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest" style={{ color: colors.coolSteel }}>
            Other Events
          </h2>
          {normalRisk.map(result => (
            <Link key={result.event_id} href={`/events/${result.event_id}`}>
              <EventUVCard result={result} />
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
