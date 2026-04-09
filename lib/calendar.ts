import type { CalendarEvent } from '@/types';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';

// Fetch today's events from the user's primary Google Calendar
export async function getTodaysEvents(accessToken: string): Promise<CalendarEvent[]> {
  const now       = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const endOfDay   = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();

  return getEvents(accessToken, startOfDay, endOfDay);
}

// Fetch events within a time range from the primary calendar
export async function getEvents(
  accessToken: string,
  timeMin: string,
  timeMax: string,
  calendarId = 'primary'
): Promise<CalendarEvent[]> {
  const url = new URL(`${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events`);
  url.searchParams.set('timeMin', timeMin);
  url.searchParams.set('timeMax', timeMax);
  url.searchParams.set('singleEvents', 'true');
  url.searchParams.set('orderBy', 'startTime');
  url.searchParams.set('maxResults', '50');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store', // calendar data must always be fresh
  });

  if (res.status === 401) {
    throw new Error('CALENDAR_UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error(`Calendar API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json() as GoogleCalendarListResponse;
  return data.items.flatMap(item => toCalendarEvent(item) ?? []);
}

// ─── Google Calendar API types (subset) ──────────────────────────────────────

interface GoogleCalendarListResponse {
  items: GoogleCalendarEvent[];
}

interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  location?: string;
  start: { dateTime?: string; date?: string };
  end:   { dateTime?: string; date?: string };
  status?: string;
}

function toCalendarEvent(item: GoogleCalendarEvent): CalendarEvent | null {
  // Skip cancelled events and all-day events without a time (no UV relevance)
  if (item.status === 'cancelled') return null;

  const start = item.start.dateTime ?? item.start.date;
  const end   = item.end.dateTime   ?? item.end.date;

  if (!start || !end || !item.id) return null;

  return {
    id:       item.id,
    title:    item.summary ?? '(No title)',
    start,
    end,
    location: item.location ?? '',
  };
}
