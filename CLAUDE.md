# CLAUDE.md — UV Index Weather Dashboard

This file tells Claude Code exactly how to build this project. Read it fully before writing any code.

---

## Project Overview

A mobile-first weather dashboard focused on UV Index. It connects to the user's Google Calendar, cross-references event locations with a UV forecast, and proactively sends sunscreen reminders before high-UV outdoor events.

**Three layers (all must be built):**
- **End User layer** — Visual UI (React, Tailwind). Screens in Figma.
- **Developer layer** — REST API endpoints (Next.js App Router serverless functions).
- **Agent layer** — Semantic fields (`status`, `trend`, `briefing`, `actions`) in every API response, enabling AI agents to act on data without interpreting charts.

**Figma design file:** https://www.figma.com/design/6rBDMLKz5cePDlBqM0lspB
All screens, color tokens, arc gauge math, component specs, and API reference are in that file. Check the **📋 Claude Code Handoff Notes** page first.

---

## Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | Next.js 14 (App Router) | API routes + React in one repo |
| Language | TypeScript (strict) | Required throughout |
| Styling | Tailwind CSS | Utility classes only, no CSS modules |
| UV Data | Open-Meteo API | Free, no API key, includes UV index |
| Geocoding | Google Maps Geocoding API | Resolves event locations to lat/lon |
| Calendar | Google Calendar API v3 | Read-only OAuth scope |
| Auth | NextAuth.js with Google provider | Handles Calendar OAuth cleanly |
| Deploy | Vercel | Zero config for Next.js |
| Notifications | Web Push API (browser) | No native app wrapper needed for v1 |

---

## Environment Variables

Create `.env.local` in the project root. **Never commit this file.**

```bash
# Google Cloud Console — console.cloud.google.com
# Enable: Google Calendar API, Google Maps Geocoding API, Google+ API
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_MAPS_API_KEY=your_maps_api_key_here

# NextAuth — generate with: openssl rand -base64 32
NEXTAUTH_SECRET=your_nextauth_secret_here
NEXTAUTH_URL=http://localhost:3000

# Open-Meteo: NO KEY NEEDED — free tier, no signup required
# Web Push (generate with: npx web-push generate-vapid-keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
```

---

## File Structure

Build exactly this structure. Do not deviate.

```
uv-dashboard/
├── app/
│   ├── layout.tsx                    # Root layout, dark bg #0B3142
│   ├── page.tsx                      # Main UV screen (End User home)
│   ├── events/
│   │   ├── page.tsx                  # Today's Events — UV risk list
│   │   └── [id]/page.tsx             # Event detail with checklist
│   └── api/
│       ├── uv/route.ts               # GET current UV
│       ├── uv/forecast/route.ts      # GET hourly UV array
│       ├── uv/calendar-check/route.ts# POST calendar × UV cross-ref
│       └── auth/[...nextauth]/route.ts # NextAuth handler
├── components/
│   ├── UVArcGauge.tsx                # SVG arc gauge — see math below
│   ├── UVBadge.tsx                   # Colored pill badge
│   ├── EventUVCard.tsx               # Calendar event with UV risk
│   ├── NotificationCard.tsx          # Lock-screen style alert card
│   ├── ChecklistCard.tsx             # Pre-event checklist
│   └── StatusBar.tsx                 # Top bar with time + location
├── lib/
│   ├── colors.ts                     # All color tokens
│   ├── uv.ts                         # Thresholds, getUVStatus(), arc math
│   ├── openmeteo.ts                  # Open-Meteo UV fetcher
│   ├── geocode.ts                    # Google Maps geocoding
│   └── calendar.ts                   # Google Calendar read helpers
├── types/
│   └── index.ts                      # All shared TypeScript types
├── CLAUDE.md                         # This file
└── .env.local                        # API keys — never commit
```

---

## Color Tokens

Define these in `/lib/colors.ts` first. Reference by name everywhere — never hardcode hex strings in components.

```typescript
export const colors = {
  lobsterPink:   '#E15554',  // Alerts, warnings, extreme UV
  saffron:       '#E1BC29',  // UV index number, moderate/high arc, sun dot
  jungleGreen:   '#3BB273',  // Good/low status, CTA buttons, active nav
  darkTeal:      '#0F5257',  // Navigation bar, card surfaces, tile backgrounds
  deepSpaceBlue: '#0B3142',  // App background, main canvas
  lilaAsh:       '#9C92A3',  // Muted labels, secondary info
  thistle:       '#C6B9CD',  // Borders, chart area fills
  lavender:      '#D6D3F0',  // Chart lines, hover states
  ironGrey:      '#4C5760',  // Body text, bottom tags
  coolSteel:     '#93A8AC',  // Secondary text, timestamps
  sandDune:      '#D7CEB2',  // Section headings on dark bg, card text
  khakiBeige:    '#A59E8C',  // Dividers
  dimGrey:       '#66635B',  // Disabled states, code comments
} as const;
export type ColorKey = keyof typeof colors;
```

---

## UV Thresholds

Define in `/lib/uv.ts`. This is the single source of truth for badge color, arc color, alert logic, and agent `status` field.

```typescript
export const UV_THRESHOLDS = [
  { max: 2,  status: 'low',       label: 'Low',       color: colors.jungleGreen,  notify: false, action: 'No protection needed.'                        },
  { max: 5,  status: 'moderate',  label: 'Moderate',  color: colors.saffron,      notify: false, action: 'Apply SPF 30 for extended outdoor time.'       },
  { max: 7,  status: 'high',      label: 'High',       color: colors.saffron,      notify: true,  action: 'Apply SPF 30+. Wear a hat.'                    },
  { max: 10, status: 'very_high', label: 'Very High',  color: colors.lobsterPink,  notify: true,  action: 'Apply SPF 50+. Seek shade between 10am–4pm.'   },
  { max: 12, status: 'extreme',   label: 'Extreme',    color: colors.lobsterPink,  notify: true,  action: 'Avoid outdoors if possible. SPF 50+ if you must go out.' },
] as const;

export type UVStatus = typeof UV_THRESHOLDS[number]['status'];

export function getUVStatus(uv: number) {
  return UV_THRESHOLDS.find(t => uv <= t.max) ?? UV_THRESHOLDS.at(-1)!;
}
```

---

## Arc Gauge Math

The UV gauge is a **top semicircle ring** (SVG). The arc sweeps from the left (9 o'clock) clockwise to the right (3 o'clock).

```typescript
// Constants
const UV_MAX = 12;
const INNER_RATIO = 0.66;        // Controls ring thickness
const OUTER_R = 130;             // Outer radius in px (adjust to container)
const INNER_R = OUTER_R * INNER_RATIO;

// Arc path for SVG — call this for both track (full π→2π) and fill (π→endpoint)
function uvToArcPath(uv: number, R: number, cx: number, cy: number): string {
  const startAngle = Math.PI;                           // Left edge, always
  const endAngle   = Math.PI + (uv / UV_MAX) * Math.PI; // Proportional sweep
  const x1 = cx + R * Math.cos(startAngle);
  const y1 = cy + R * Math.sin(startAngle);
  const x2 = cx + R * Math.cos(endAngle);
  const y2 = cy + R * Math.sin(endAngle);
  const largeArcFlag = uv / UV_MAX > 0.5 ? 1 : 0;
  return `M ${x1} ${y1} A ${R} ${R} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
}

// Sun dot: sits at midpoint of ring thickness at the tip of the fill arc
const midR  = (OUTER_R + INNER_R) / 2;
const angle = Math.PI + (uv / UV_MAX) * Math.PI;
const dotX  = cx + midR * Math.cos(angle);
const dotY  = cy + midR * Math.sin(angle);
```

**Rendering order (SVG layers, bottom to top):**
1. Track arc — full π→2π, color `#1E3A40`, strokeWidth to create ring
2. Fill arc — π to endpoint, color from `getUVStatus(uv).color`
3. Sun glow — 28×28 circle at dot position, arc fill color, opacity 0.35
4. Sun dot — 16×16 circle at dot position, color `colors.saffron`

**Container:** set `overflow: hidden` and height = `outerDiameter / 2 + sunDotRadius` to clip the bottom semicircle.

---

## API Endpoints

### GET `/api/uv`
Fetches current UV for a location.

**Query params:** `lat`, `lon`

**Response (all responses must include the agent-ready semantic fields):**
```typescript
{
  uv_index: number,           // 0–12
  status: UVStatus,           // 'low' | 'moderate' | 'high' | 'very_high' | 'extreme'
  trend: 'rising' | 'falling' | 'stable',
  peak_hour: string,          // ISO 8601 local time
  sunrise: string,            // "HH:MM"
  sunset: string,             // "HH:MM"
  briefing: string,           // Plain-language summary for agents — always include
  actions: string[],          // Ordered list of recommended actions
  timestamp: string,          // ISO 8601 UTC
  location: { lat: number, lon: number }
}
```

**Open-Meteo URL:**
```
https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}
  &hourly=uv_index&daily=uv_index_max,sunrise,sunset&timezone=auto&forecast_days=1
```

---

### GET `/api/uv/forecast`
Hourly UV array for a full day.

**Query params:** `lat`, `lon`, `date` (ISO 8601, optional, defaults to today)

**Response:**
```typescript
{
  date: string,
  location: { lat: number, lon: number },
  hourly: Array<{
    time: string,       // ISO 8601
    uv_index: number,
    status: UVStatus,
    trend: 'rising' | 'falling' | 'stable',
    briefing: string,
    actions: string[]
  }>
}
```

---

### POST `/api/uv/calendar-check`
The calendar-agent endpoint. Accepts calendar events, geocodes their locations, fetches UV forecast for each event time and location, returns risk assessment.

**Request body:**
```typescript
{
  events: Array<{
    id: string,
    title: string,
    start: string,      // ISO 8601
    end: string,        // ISO 8601
    location: string,   // Raw string from Google Calendar
  }>,
  notify_threshold?: number  // UV index to trigger alert, default 6
}
```

**Response:**
```typescript
{
  results: Array<{
    event_id: string,
    event_title: string,
    resolved_location: string,
    lat: number,
    lon: number,
    location_type: 'outdoor_water' | 'outdoor_land' | 'indoor' | 'unknown',
    uv_index: number,
    surface_reflection_multiplier: number,  // 1.0–1.5 depending on location type
    effective_uv: number,                   // uv_index × multiplier
    status: UVStatus,
    notify: boolean,
    briefing: string,         // Agent-ready plain-language text
    actions: string[],        // Ordered recommended actions
    notify_at: string,        // ISO 8601 — 45 min before event start
    reapply_interval: number  // Minutes — 60 for water, 90 for land
  }>
}
```

**Surface reflection multipliers (hardcode these):**
```typescript
const REFLECTION_MULTIPLIERS: Record<string, number> = {
  outdoor_water: 1.3,   // Pool, beach, lake
  outdoor_land:  1.0,   // Park, field, road
  indoor:        0.0,   // No UV exposure
  unknown:       1.0,   // Default to no boost
};
```

**Location type detection:** Use Google Maps Places API `types` field on the geocoded result. Map to your `location_type` using a lookup table (e.g. `['swimming_pool', 'beach', 'lake']` → `outdoor_water`).

---

## Google Calendar OAuth Setup

Use **NextAuth.js** with the Google provider. Request the Calendar readonly scope.

```typescript
// app/api/auth/[...nextauth]/route.ts
import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: [
            'openid',
            'email',
            'profile',
            'https://www.googleapis.com/auth/calendar.readonly',
          ].join(' '),
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      return session;
    },
  },
};
```

**Google Cloud Console steps (user must do this manually):**
1. Go to console.cloud.google.com → New Project
2. Enable: Google Calendar API, Maps Geocoding API
3. OAuth consent screen → External → add `calendar.readonly` scope
4. Credentials → OAuth 2.0 Client ID → Web application
5. Add redirect URI: `http://localhost:3000/api/auth/callback/google`
6. Copy Client ID and Secret into `.env.local`

---

## Build Order

Build in this sequence. Each step should be committed and working before moving to the next.

1. **`/lib/colors.ts`** — color tokens
2. **`/lib/uv.ts`** — thresholds, `getUVStatus()`, `uvToArcPath()`
3. **`/lib/openmeteo.ts`** — UV data fetcher
4. **`/api/uv/route.ts`** — GET current UV endpoint (test with curl before UI)
5. **`<UVArcGauge />`** — the arc gauge component (test at `/dev` route with hardcoded UV values)
6. **`<UVBadge />`** — pill badge
7. **`app/page.tsx`** — main UV screen wiring components together
8. **`/api/uv/forecast/route.ts`** — hourly forecast endpoint
9. **NextAuth setup** — Google OAuth (longest task, ~2–3 hrs)
10. **`/lib/calendar.ts`** — read today's events from Google Calendar API
11. **`/lib/geocode.ts`** — Google Maps geocoding
12. **`/api/uv/calendar-check/route.ts`** — the cross-reference endpoint
13. **`<EventUVCard />`** — event list card
14. **`app/events/page.tsx`** — Today's Events list
15. **`app/events/[id]/page.tsx`** — Event detail with checklist
16. **`<NotificationCard />`** — browser push notification UI
17. **Web Push registration** — service worker + VAPID keys
18. **Proactive notification scheduler** — Vercel cron job, fires 45 min before events

---

## Screens Reference

All screens are in the Figma file. Build them in this order:

| Screen | Figma Page | Route |
|--------|-----------|-------|
| Main UV screen | 👤 End User — Row 1 | `/` |
| Today's Events | 📅 Calendar Integration | `/events` |
| Event detail | 📅 Calendar Integration | `/events/[id]` |
| Push notification | 📅 Calendar Integration | Web Push |

---

## Agent-Ready API Contract

Every API response **must** include these fields. This is what makes the product "agent-ready" — an AI agent can read `status`, `trend`, `briefing`, and `actions` without interpreting any charts.

```typescript
// Required on every UV response object:
status: UVStatus            // Machine-readable risk level
trend: 'rising'|'falling'|'stable'
briefing: string            // One paragraph, plain English, complete sentence
actions: string[]           // Ordered, specific, actionable strings
```

**Example briefing strings (match this tone exactly):**
- `"UV is low in Austin this morning. No protective measures needed."`
- `"UV is very high at midday in Austin. Apply SPF 50+ sunscreen, wear a wide-brim hat and UV-blocking sunglasses, and seek shade between 10am and 4pm."`
- `"UV will be extreme at Barton Springs Pool at 1pm due to water surface reflection. Apply SPF 50+ sunscreen 20 minutes before arriving and reapply every 60 minutes."`

---

## Deployment Checklist (Vercel)

1. Push repo to GitHub
2. Connect to Vercel → Import project
3. Set all environment variables in Vercel dashboard (Settings → Environment Variables)
4. Update `NEXTAUTH_URL` to your Vercel production URL
5. Add Vercel production URL to Google OAuth authorized redirect URIs
6. Set up Vercel Cron Job for notification scheduling: `{"crons": [{"path": "/api/cron/check-events", "schedule": "*/15 * * * *"}]}`
7. Deploy

**Estimated deploy time from zero:** 45 minutes (excluding Google Console setup, which takes ~30 additional minutes and requires manual steps in the browser).

---

## Do Not Do

- Do not use `localStorage` or `sessionStorage` — use server-side session via NextAuth
- Do not hardcode hex color strings in components — always use `colors.*` from `/lib/colors.ts`
- Do not store Google Calendar tokens in the database for v1 — NextAuth session is sufficient
- Do not request write scopes for Google Calendar — read-only only
- Do not use `pages/` router — use App Router only
- Do not create a separate CSS file — Tailwind utilities only
- Do not use any chart library (Recharts, Chart.js, etc.) — the arc gauge is custom SVG

---

*Generated from design session — Figma file: https://www.figma.com/design/6rBDMLKz5cePDlBqM0lspB*
