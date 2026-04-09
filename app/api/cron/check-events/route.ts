import { NextRequest, NextResponse } from 'next/server';
import webpush from 'web-push';
import { getAllSubscriptions } from '@/app/api/push/subscribe/route';
import { getEvents } from '@/lib/calendar';
import { geocodeLocation } from '@/lib/geocode';
import { fetchUVForecast, uvAtTime } from '@/lib/openmeteo';
import { getUVStatus } from '@/lib/uv';

webpush.setVapidDetails(
  'mailto:admin@example.com',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

// Vercel cron runs this every 15 minutes — checks for events starting in 40–50 min window
export async function GET(request: NextRequest) {
  // Verify this is called by Vercel cron (not a public request)
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now        = new Date();
  const windowMin  = new Date(now.getTime() + 40 * 60 * 1000); // 40 min from now
  const windowMax  = new Date(now.getTime() + 50 * 60 * 1000); // 50 min from now

  const subscriptions = getAllSubscriptions();
  if (subscriptions.size === 0) {
    return NextResponse.json({ sent: 0 });
  }

  // For each subscribed user, check their upcoming events
  // In v1 we use a shared access token approach — in production each user's
  // token should be stored alongside their push subscription
  let sent = 0;

  for (const [, subscription] of subscriptions) {
    try {
      // Note: without per-user tokens stored we can't fetch their calendar here.
      // This is intentionally left as a stub — wire up once tokens are persisted.
      void subscription;
    } catch {
      // continue processing other users
    }
  }

  return NextResponse.json({ sent, checked: subscriptions.size });
}

// Exported helper — called when we have a valid access token + subscription
export async function sendUVAlertIfNeeded(
  accessToken: string,
  subscription: PushSubscriptionJSON,
  notifyThreshold = 6
): Promise<number> {
  const now       = new Date();
  const windowMin = new Date(now.getTime() + 40 * 60 * 1000).toISOString();
  const windowMax = new Date(now.getTime() + 50 * 60 * 1000).toISOString();

  const events = await getEvents(accessToken, windowMin, windowMax);
  let sent = 0;

  for (const event of events) {
    if (!event.location) continue;

    let geo;
    try {
      geo = await geocodeLocation(event.location);
    } catch {
      continue;
    }

    const uvData   = await fetchUVForecast(geo.lat, geo.lon);
    const uvIndex  = uvAtTime(uvData, event.start);
    const uvStatus = getUVStatus(uvIndex);

    if (uvIndex < notifyThreshold || !uvStatus.notify) continue;

    const eventTime = new Date(event.start).toLocaleTimeString('en-US', {
      hour: 'numeric', minute: '2-digit', hour12: true,
    });

    const payload = JSON.stringify({
      title: `UV Alert — ${uvStatus.label}`,
      body:  `"${event.title}" at ${eventTime}. ${uvStatus.action}`,
      url:   `/events/${event.id}`,
      tag:   `uv-${event.id}`,
    });

    await webpush.sendNotification(subscription as webpush.PushSubscription, payload);
    sent++;
  }

  return sent;
}
