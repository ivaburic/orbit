# Orbit — Setup Guide

## Prerequisites
- Node.js 18+
- A Supabase account (free tier works)
- A Google Cloud account (free)
- An Anthropic API key

---

## Step 1 — Install dependencies

```bash
cd orbit
npm install
```

---

## Step 2 — Set up Supabase

1. Go to https://supabase.com and create a new project
2. Once created, go to **SQL Editor → New Query**
3. Paste the contents of `supabase/schema.sql` and run it
4. Go to **Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon/public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY`

---

## Step 3 — Set up Google OAuth (Gmail)

1. Go to https://console.cloud.google.com
2. Create a new project (or use an existing one)
3. Go to **APIs & Services → Enable APIs**:
   - Enable **Gmail API**
   - Enable **Google People API**
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth Client ID**
   - Application type: **Web application**
   - Authorized redirect URIs: `http://localhost:3000/api/gmail/callback`
5. Copy the Client ID and Client Secret

---

## Step 4 — Get your Anthropic API key

1. Go to https://console.anthropic.com
2. Create an API key
3. Copy it

---

## Step 5 — Configure environment

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in all values from the steps above.

---

## Step 6 — Run locally

```bash
npm run dev
```

Open http://localhost:3000

---

## Step 7 — Test the core loop

1. Sign up with your email (magic link)
2. Click **Connect Gmail** in the nav
3. Authorize Orbit (read-only access)
4. Wait ~30 seconds for the initial sync to complete
5. Return to the dashboard — contacts and nudges should appear
6. Click **Log a meeting** to test the capture flow

---

## Architecture Overview

```
src/
├── app/
│   ├── page.tsx                  # Landing / auth
│   ├── dashboard/
│   │   ├── page.tsx              # Main dashboard (server component)
│   │   └── DashboardClient.tsx   # Interactive dashboard (client component)
│   └── api/
│       ├── gmail/connect         # Starts Gmail OAuth flow
│       ├── gmail/callback        # Handles OAuth callback + stores tokens
│       ├── gmail/sync            # Syncs emails → contacts + interactions
│       ├── agent/score           # Runs warmth scoring + nudge generation
│       ├── nudges                # CRUD for nudges
│       └── capture               # Saves meeting notes + parses with Claude
├── lib/
│   ├── gmail/                    # Gmail API client + email parser
│   ├── agent/
│   │   ├── warmth.ts             # Warmth scoring algorithm
│   │   ├── nudge.ts              # Nudge generation via Claude
│   │   └── summarize.ts          # Topic extraction + meeting parsing
│   └── supabase/                 # Browser + server + service clients
└── components/
    ├── NudgeCard.tsx             # Individual nudge display
    ├── ContactCard.tsx           # Contact summary card
    ├── WarmthBadge.tsx           # Warmth trend indicator
    └── MeetingCapture.tsx        # Post-meeting note capture flow
```

---

## What's built vs. what's next

### Built in this codebase
- Auth (magic link via Supabase)
- Gmail OAuth + email sync
- Contact graph builder
- Interaction log
- Warmth scoring algorithm
- Nudge generation via Claude API (reconnect, value_add, follow_up, introduction)
- Introduction matching via Claude
- Post-meeting capture + AI parsing
- Main dashboard with stats, nudge queue, cooling contacts

### Next to build
- `/dashboard/contacts` — full contact list with search + filter
- `/dashboard/contacts/[id]` — contact detail page with full interaction timeline
- `/dashboard/nudges` — full nudge history
- `/dashboard/intros` — introductions tracker
- Calendar integration (Google Calendar API)
- Daily digest email (via Resend or SendGrid + cron)
- Mobile-responsive polish
- LinkedIn integration (Phase 2)

---

## Deployment (Vercel)

```bash
npm install -g vercel
vercel
```

Add all `.env.local` values as environment variables in the Vercel dashboard.
Update `GOOGLE_REDIRECT_URI` to your production URL.
