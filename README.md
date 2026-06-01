# Orbit

**Be the person your network remembers.**

Orbit is a personal AI agent for students and early-career professionals that automatically tracks your professional relationships and tells you when and how to show up for your network — so no meaningful connection ever goes cold.

Unlike LinkedIn or traditional CRMs, Orbit runs in the background, scans your Gmail and calendar, and surfaces contextual nudges framed around what you can *give* — not just what you can get.

---

## Features

- **Automated contact graph** — built from your Gmail, no manual entry
- **Relationship warmth signal** — trajectory-based scoring, not just time since last contact
- **Mutual value nudges** — surfaced opportunities to help someone in your network
- **Post-meeting capture** — log a meeting in 30 seconds, Claude extracts topics, promises, and their needs
- **Introduction matching** — Claude analyzes your contacts and suggests who should meet whom
- **Connector score** — tracks every introduction you've facilitated

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend / API | Next.js 14 (App Router) |
| Database + Auth | Supabase (Postgres + pgvector) |
| AI Agent | Claude API (Anthropic) |
| Email Integration | Gmail API via OAuth 2.0 |
| Styling | Tailwind CSS |
| Deployment | Vercel |

---

## Getting Started

### Prerequisites

- Node.js 18+
- [Supabase](https://supabase.com) account (free tier works)
- [Google Cloud](https://console.cloud.google.com) account (free)
- [Anthropic API key](https://console.anthropic.com)

### 1. Clone and install

```bash
git clone https://github.com/your-username/orbit.git
cd orbit
npm install
```

### 2. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor → New Query**, paste `supabase/schema.sql`, and run it
3. Go to **Settings → API** and copy your Project URL, anon key, and service role key

### 3. Set up Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project and enable **Gmail API** and **Google People API**
3. Go to **Credentials → Create OAuth Client ID** (Web application)
4. Add `http://localhost:3000/api/gmail/callback` as an authorized redirect URI
5. Copy your Client ID and Client Secret

### 4. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/gmail/callback

ANTHROPIC_API_KEY=your-anthropic-api-key

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. Test the core loop

1. Sign up with your email (magic link)
2. Click **Connect Gmail** in the nav and authorize Orbit (read-only)
3. Wait ~30 seconds for the initial sync
4. Return to the dashboard — contacts and nudges should appear
5. Click **Log a meeting** to test the capture flow

> **Tip:** During local testing, disable email confirmation in Supabase under Authentication → Settings → uncheck "Confirm email"

---

## Project Structure

```
orbit/
├── supabase/
│   └── schema.sql              # Full database schema — run this first
├── src/
│   ├── middleware.ts            # Auth route protection
│   ├── app/
│   │   ├── page.tsx             # Landing page + magic link auth
│   │   ├── dashboard/
│   │   │   ├── page.tsx         # Dashboard (server component)
│   │   │   └── DashboardClient.tsx  # Interactive dashboard (client)
│   │   └── api/
│   │       ├── gmail/connect    # Initiates Gmail OAuth flow
│   │       ├── gmail/callback   # Handles OAuth callback
│   │       ├── gmail/sync       # Syncs emails → contacts + interactions
│   │       ├── agent/score      # Warmth scoring + nudge generation
│   │       ├── nudges           # Nudge CRUD
│   │       └── capture          # Meeting note saving + AI parsing
│   ├── components/
│   │   ├── NudgeCard.tsx        # Individual nudge display
│   │   ├── ContactCard.tsx      # Contact summary card
│   │   ├── WarmthBadge.tsx      # Warmth trend indicator
│   │   └── MeetingCapture.tsx   # Post-meeting capture flow
│   └── lib/
│       ├── gmail/               # Gmail API client + email parser
│       ├── agent/
│       │   ├── warmth.ts        # Warmth scoring algorithm
│       │   ├── nudge.ts         # Nudge generation via Claude
│       │   └── summarize.ts     # Topic extraction + meeting parsing
│       ├── supabase/            # Browser + server + service role clients
│       └── types.ts             # Shared TypeScript types
```

---

## Deploying to Vercel

```bash
npm install -g vercel
vercel
```

Add all `.env.local` values as environment variables in the Vercel dashboard. Update `GOOGLE_REDIRECT_URI` to your production URL.

---

## Roadmap

- [x] Auth (magic link)
- [x] Gmail OAuth + email sync
- [x] Contact graph + interaction log
- [x] Warmth scoring algorithm
- [x] Nudge generation (reconnect, value add, follow up, introduction)
- [x] Introduction matching via Claude
- [x] Post-meeting capture + AI parsing
- [x] Main dashboard
- [ ] Contact detail page with full interaction timeline
- [ ] Full nudge history view
- [ ] Introductions tracker
- [ ] Google Calendar integration
- [ ] Daily digest email
- [ ] LinkedIn integration (Phase 2)
- [ ] Mobile app (React Native)

---

## Privacy

Orbit is built privacy-first by design:

- **Read-only OAuth** — Orbit never writes to your email or calendar
- **No raw content stored** — email text is processed ephemerally for topic extraction only
- **No data monetization** — no ads, no selling of relationship data, ever
- **Full data export** — your data is yours, exportable at any time
- **GDPR + CCPA compliant** from day one

---

## License

MIT
