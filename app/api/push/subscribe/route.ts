import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

// In-memory store for v1 — replace with a database in production
const subscriptions = new Map<string, PushSubscriptionJSON>();

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const subscription = await request.json() as PushSubscriptionJSON;
  subscriptions.set(session.user.email, subscription);

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  subscriptions.delete(session.user.email);
  return NextResponse.json({ ok: true });
}

// Exported for use by the cron job
export function getSubscription(email: string): PushSubscriptionJSON | undefined {
  return subscriptions.get(email);
}

export function getAllSubscriptions(): Map<string, PushSubscriptionJSON> {
  return subscriptions;
}
