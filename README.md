# Orbit

**AI-native relationship intelligence for professional networks.**

Orbit is a privacy-first AI agent that builds and maintains a structured memory layer over a user's professional relationships. It ingests interaction metadata from trusted communication systems, extracts compact relationship signals, computes relationship trajectory, and generates high-confidence recommendations that help users maintain and strengthen their network over time.

Orbit is not a traditional CRM, reminder tool, or professional social network. It is a single-player relationship intelligence system designed for students, founders, operators, and early-career professionals who need to manage weak ties, follow-ups, introductions, and professional context without manual data entry.

The product philosophy is simple: the highest-value professional networks are built by consistently creating value for others. Orbit's agent layer is designed around that principle.

---

## Core System Responsibilities

Orbit is responsible for five technical jobs:

1. **Relationship Graph Construction**  
   Ingest professional interaction metadata, identify relevant contacts, deduplicate identities, and maintain a structured contact graph.

2. **Privacy-Preserving Interaction Extraction**  
   Process communication snippets or meeting notes ephemerally, extract compact relationship signals, and avoid persisting raw message content.

3. **Relationship Memory Maintenance**  
   Continuously update contact-level memory using observed interaction summaries, user-authored notes, meeting captures, inferred needs, and prior actions.

4. **Connection Strength and Trajectory Scoring**  
   Compute whether a professional relationship is strengthening, stable, weakening, or dormant using multiple signals rather than simple recency.

5. **Agentic Recommendation Generation**  
   Generate high-confidence, prosocial nudges and introduction suggestions only when the system has sufficient context and the recommendation is socially safe.

---

## Architecture Overview

Orbit is built as a Next.js application backed by Supabase Postgres and an AI agent layer powered by Anthropic models.

```text
Gmail / Calendar / User Notes
        ↓
Ingestion Layer
        ↓
Classification + Filtering
        ↓
Interaction Extraction Agent
        ↓
Contact + Interaction Store
        ↓
Relationship Memory Agent
        ↓
Connection Strength Scoring Engine
        ↓
Nudge / Introduction Candidate Generation
        ↓
Quality Guard
        ↓
User-Approved Action
```

The system is intentionally designed so that Orbit can recommend actions but never take relationship-sensitive actions automatically. The user remains the final decision-maker for all outreach and introductions.

---

## Technical Stack

| Layer | Technology |
|---|---|
| Application Framework | Next.js 14, App Router, TypeScript |
| Database | Supabase Postgres |
| Authentication | Supabase Auth |
| AI Models | Anthropic Claude API |
| Email Integration | Gmail API via OAuth 2.0 |
| Calendar Foundation | Google Calendar integration architecture |
| Styling | Tailwind CSS |
| Deployment Target | Vercel |
| Semantic Layer | Postgres-compatible semantic storage architecture |

---

## Agent System

Orbit's primary product value comes from its agent orchestration layer. The application should be understood as an AI workflow system, not as a UI-first CRM.

### 1. Email Classification Agent

The classification layer determines whether an email is useful for relationship intelligence before any deeper extraction is performed.

The classifier evaluates:

- Whether the message is relationship-relevant
- Whether it appears automated
- Whether it is transactional, promotional, recruiting-related, personal, professional, or unknown
- Whether the message should be excluded before LLM processing

The system combines deterministic filters with model-based classification. Deterministic filters are applied first to reduce cost, avoid unnecessary model calls, and prevent newsletters, alerts, receipts, and automated senders from entering the relationship graph.

Examples of excluded inputs:

- `no-reply` and `noreply` senders
- Mailing list traffic
- Transactional receipts
- Promotions and social notifications
- Calendar bots
- Bulk notifications
- Automated system alerts

### 2. Interaction Extraction Agent

For relationship-relevant interactions, Orbit extracts a compact structured representation of the interaction.

The extraction layer produces fields such as:

- Topic summary
- Sentiment signal
- Interaction intent
- User promises
- Contact needs
- Opportunities to help
- Notable context
- Follow-up date
- Privacy risk level

Raw email content is not persisted. The extraction process is designed to convert sensitive unstructured communication into minimal durable relationship memory.

### 3. Contact Memory Agent

The contact memory layer maintains a rolling summary of each professional relationship.

It consolidates:

- Recent interaction summaries
- Meeting captures
- User-authored notes
- Known professional context
- Stated needs
- Potential ways the user can help
- Relationship stage
- Confidence level

The contact summary is not intended to be a full transcript or archive. It is a compact memory object optimized for future reasoning.

### 4. Connection Strength Scoring Engine

Orbit does not treat relationship health as a simple function of time since last contact.

The connection strength engine considers:

- Recency
- Frequency
- Interaction direction
- Inbound / outbound balance
- Sentiment trend
- Meeting capture history
- User priority tier
- Open promises or follow-up obligations
- Relationship trajectory over time

The output includes:

- `connection_strength_score`
- `connection_strength_trend`
- `connection_strength_explanation`
- `connection_strength_confidence`

The goal is to identify meaningful trajectory changes, including cases where a relationship may be weakening despite recent contact.

### 5. Nudge Generation Agent

Orbit generates relationship nudges only when there is enough context to make the recommendation specific, useful, and socially appropriate.

Supported nudge categories include:

- Reconnect
- Value add
- Follow-up
- Introduction
- Milestone
- Congratulate
- Check-in

Each nudge can include:

- Headline
- Reason the nudge is relevant now
- Relationship context
- Suggested action
- Optional message draft
- Source signals
- Confidence score
- Quality score

Nudges are intentionally framed around helping the other person. Orbit avoids guilt-based reminders and generic CRM-style prompts.

A strong nudge should answer:

```text
How can the user be genuinely useful to this person right now?
```

### 6. Introduction Matching Agent

Orbit can identify potential introductions between two contacts in the user's own relationship graph.

The introduction agent evaluates:

- Complementary needs and offers
- Role and company context
- Hiring or freelance signals
- Shared industry or geography
- Recent interaction context
- Prior introductions
- Social risk

The system is conservative by design. A suggested introduction must meet a high confidence threshold and pass safety checks before it is surfaced. Orbit does not auto-send introductions and does not imply that either party has consented to be introduced.

### 7. Quality Guard

Before a nudge or introduction is persisted, it is evaluated by a quality guard.

The quality guard can reject outputs that are:

- Too generic
- Unsupported by source signals
- Repetitive
- Socially risky
- Privacy-sensitive
- Transactional or self-serving
- Too speculative
- Written in a tone that feels automated or invasive

This guardrail is central to Orbit's product quality. The system should prefer no recommendation over a weak recommendation.

---

## Privacy Architecture

Orbit is designed around strict data minimization.

Core privacy principles:

- OAuth access is read-only wherever possible.
- Raw email bodies are not stored.
- Email snippets are used only for short-lived processing where necessary.
- Durable storage is limited to structured relationship signals.
- Sensitive extraction outputs can be redacted based on privacy risk.
- User data is partitioned by `user_id`.
- Supabase Row Level Security is used to isolate user records.
- Agent run logs are designed for debugging without storing raw sensitive inputs.
- Relationship actions are never automated without user approval.

Orbit's value depends on user trust. The system is therefore designed to minimize the amount of sensitive data retained while preserving enough context for useful relationship reasoning.

---

## Data Model

Orbit's database centers on a few core entities.

### Contacts

Represents a person in the user's professional graph.

Typical fields include:

- Name
- Email
- Company
- Role
- Summary
- Relationship stage
- Priority tier
- Connection strength score
- Connection strength trend
- Known context
- Their needs
- Ways the user can help
- Confidence level

### Interactions

Represents a discrete professional touchpoint.

Interaction sources may include:

- Email
- Meeting
- Manual note
- Calendar event
- Introduction
- Capture flow

Typical extracted fields include:

- Topic summary
- Sentiment
- Intent
- User promises
- Contact needs
- Opportunities to help
- Notable context
- Privacy risk
- Source

### Nudges

Represents a pending, dismissed, or completed recommendation.

Nudges store:

- Nudge type
- Headline
- Reasoning
- Suggested action
- Optional message draft
- Confidence score
- Quality score
- Source signals
- Status

### Introductions

Represents a suggested or facilitated connection between two contacts.

Introduction records store:

- Contact A
- Contact B
- Reason for A
- Reason for B
- Mutual value summary
- Suggested intro message
- Risk level
- Match score
- Facilitation status

### Agent Runs

Represents operational metadata for AI workflow execution.

Agent run records are used for observability and debugging without storing raw private source material.

---

## Repository Structure

```text
orbit/
├── supabase/
│   ├── schema.sql
│   └── migrations/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── gmail/
│   │   │   │   ├── connect/
│   │   │   │   ├── callback/
│   │   │   │   └── sync/
│   │   │   ├── agent/
│   │   │   ├── capture/
│   │   │   └── nudges/
│   │   └── dashboard/
│   │
│   ├── components/
│   │
│   └── lib/
│       ├── agent/
│       │   ├── client.ts
│       │   ├── classify.ts
│       │   ├── extract.ts
│       │   ├── enrich.ts
│       │   ├── nudge.ts
│       │   ├── pipeline.ts
│       │   ├── summarize.ts
│       │   └── warmth.ts
│       │
│       ├── gmail/
│       │   ├── client.ts
│       │   └── parser.ts
│       │
│       └── supabase/
│           ├── browser.ts
│           ├── server.ts
│           └── service.ts
```

> Note: some internal implementation files may still use the historical term `warmth`. Product-facing documentation uses **Connection Strength**.

---

## Local Development

### Prerequisites

- Node.js 18+
- Supabase project
- Google Cloud project
- Anthropic API key

### Install Dependencies

```bash
npm install
```

### Configure Environment

Create a local environment file:

```bash
cp .env.example .env.local
```

Required environment variables:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/gmail/callback

ANTHROPIC_API_KEY=
ANTHROPIC_FAST_MODEL=
ANTHROPIC_REASONING_MODEL=

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Supabase Setup

Run the base schema and migrations in order:

```text
supabase/schema.sql
supabase/migrations/001_calendar_events.sql
supabase/migrations/002_pipeline_support.sql
supabase/migrations/003_v2_agent_columns.sql
supabase/migrations/004_fix_nudge_types_and_intro_safety.sql
```

### Google OAuth Setup

In Google Cloud Console:

1. Create or select a project.
2. Enable the Gmail API.
3. Create an OAuth client.
4. Add the local callback URL:

```text
http://localhost:3000/api/gmail/callback
```

5. Add the generated client ID and client secret to `.env.local`.

### Run the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## Core Development Loop

A healthy local system should support the following end-to-end flow:

```text
User signs in
    ↓
User connects Gmail
    ↓
Orbit syncs Gmail metadata
    ↓
Classifier filters irrelevant or automated messages
    ↓
Extractor converts relevant interactions into structured signals
    ↓
Contact graph is updated
    ↓
Contact memory is refreshed
    ↓
Connection strength score is computed
    ↓
Nudge candidates are generated
    ↓
Quality guard validates candidates
    ↓
Approved nudges are surfaced to the user
```

Testing should focus on the full agent loop rather than individual UI states.

---

## Verification Commands

Run TypeScript checks:

```bash
npx tsc --noEmit
```

Run the production build:

```bash
npm run build
```

Recommended manual verification:

```text
1. Create an account.
2. Connect Gmail using read-only OAuth.
3. Run Gmail sync.
4. Confirm contacts are created.
5. Confirm interactions are created.
6. Confirm snippets are cleared after enrichment.
7. Confirm extracted fields are populated.
8. Confirm connection strength scores update.
9. Confirm nudges include reasoning, source signals, and confidence.
10. Confirm introductions are conservative and never auto-sent.
```

---

## Agent Quality Requirements

Orbit should optimize for precision over volume.

The system should not generate a nudge when:

- The recommendation is generic.
- The contact context is insufficient.
- The user recently dismissed a similar nudge.
- The recommendation is based only on elapsed time.
- The suggested action primarily benefits the user.
- The action could feel intrusive.
- The model cannot ground the message draft in stored source signals.

The correct behavior in uncertain cases is silence.

---

## Security and Data Handling

Engineering rules:

- Do not expose service-role Supabase keys to the browser.
- Do not persist raw Gmail bodies.
- Do not use LinkedIn scraping or browser automation.
- Do not auto-send emails, messages, or introductions.
- Do not store agent prompts containing raw private source text.
- Do not log sensitive interaction payloads.
- Do not bypass RLS except in trusted server-side service contexts.
- Do not create recommendations from data the user does not already hold.

---

## Current Scope

Implemented or in progress:

- Supabase authentication
- Gmail OAuth
- Gmail metadata sync
- Contact graph generation
- Interaction logging
- Classification and extraction agent architecture
- Connection strength scoring
- Nudge generation
- Nudge quality guard
- Introduction matching
- Meeting capture flow
- Agent run logging
- Privacy-oriented persistence model

Planned:

- Contact detail timeline
- Nudge history and analytics
- Introduction tracker
- Google Calendar ingestion
- Post-meeting capture triggers
- Daily relationship digest
- Mobile client
- LinkedIn integration through approved APIs only

---

## Product Principle

Orbit should help users become more thoughtful, reliable, and useful within their professional network.

The system should never feel like a surveillance product, a sales automation tool, or a transactional CRM. Its intelligence should be quiet, grounded, and conservative.

A good Orbit recommendation should feel like:

```text
This is a thoughtful reason to show up for someone.
```

Not:

```text
This is a reminder to extract value from a contact.
```

---

## License

MIT
