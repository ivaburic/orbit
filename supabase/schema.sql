-- ─────────────────────────────────────────────────────────────────────────────
-- Orbit — Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable pgvector for future semantic search / intro matching
create extension if not exists vector;

-- ── Profiles ─────────────────────────────────────────────────────────────────
-- Extends Supabase auth.users with app-specific fields
create table public.profiles (
  id              uuid references auth.users(id) on delete cascade primary key,
  email           text not null,
  full_name       text,
  avatar_url      text,
  -- Gmail integration
  gmail_connected boolean default false,
  gmail_sync_at   timestamptz,
  -- App state
  onboarding_done boolean default false,
  plan            text default 'free' check (plan in ('free', 'pro')),
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "Users can view own profile"   on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Gmail Tokens ──────────────────────────────────────────────────────────────
-- Stored encrypted; never exposed to client
create table public.gmail_tokens (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references public.profiles(id) on delete cascade not null unique,
  access_token  text not null,
  refresh_token text not null,
  expiry_date   bigint,
  scope         text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

alter table public.gmail_tokens enable row level security;
-- Tokens are only accessible server-side via service role key — no client policies

-- ── Contacts ─────────────────────────────────────────────────────────────────
create table public.contacts (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  -- Identity
  email           text not null,
  full_name       text,
  company         text,
  role            text,
  linkedin_url    text,
  avatar_url      text,
  -- Classification
  priority_tier   text default 'normal' check (priority_tier in ('high', 'normal', 'low')),
  tags            text[] default '{}',
  source          text default 'gmail' check (source in ('gmail', 'linkedin', 'manual')),
  -- Agent-computed
  warmth_score    integer default 50 check (warmth_score between 0 and 100),
  warmth_trend    text default 'stable' check (warmth_trend in ('warming', 'stable', 'cooling', 'cold')),
  last_contact_at timestamptz,
  summary         text,           -- LLM-generated relationship summary
  summary_at      timestamptz,    -- When summary was last generated
  -- Embedding for intro matching
  embedding       vector(1536),
  -- Metadata
  notes           text,
  is_archived     boolean default false,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now(),
  unique(user_id, email)
);

alter table public.contacts enable row level security;
create policy "Users manage own contacts" on public.contacts
  for all using (auth.uid() = user_id);

create index contacts_user_id_idx       on public.contacts(user_id);
create index contacts_warmth_score_idx  on public.contacts(user_id, warmth_score);
create index contacts_last_contact_idx  on public.contacts(user_id, last_contact_at);

-- ── Interactions ──────────────────────────────────────────────────────────────
create table public.interactions (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  contact_id      uuid references public.contacts(id) on delete cascade not null,
  -- Type
  type            text not null check (type in ('email', 'meeting', 'note', 'linkedin')),
  direction       text check (direction in ('inbound', 'outbound', 'both')),
  -- Content (ephemerally processed — raw content never stored)
  subject         text,
  topic_summary   text,     -- LLM-extracted topic, NOT raw email content
  sentiment       text check (sentiment in ('positive', 'neutral', 'negative')),
  -- Warmth signal
  warmth_delta    integer default 0,   -- positive = warming, negative = cooling
  response_time_hours integer,         -- null if no reply
  -- Timing
  occurred_at     timestamptz not null,
  created_at      timestamptz default now(),
  -- Dedup
  external_id     text unique          -- gmail message_id
);

alter table public.interactions enable row level security;
create policy "Users manage own interactions" on public.interactions
  for all using (auth.uid() = user_id);

create index interactions_contact_id_idx on public.interactions(contact_id);
create index interactions_occurred_at_idx on public.interactions(user_id, occurred_at desc);

-- ── Meeting Captures ──────────────────────────────────────────────────────────
create table public.meeting_captures (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  contact_id      uuid references public.contacts(id) on delete cascade,
  -- Content
  raw_notes       text,           -- user's text input
  transcript      text,           -- voice-to-text (future)
  -- LLM-extracted structure
  topics          text[],
  promises        text[],         -- "I said I would..."
  their_needs     text[],         -- "They mentioned needing..."
  follow_up_by    date,
  -- Timing
  meeting_at      timestamptz,
  created_at      timestamptz default now()
);

alter table public.meeting_captures enable row level security;
create policy "Users manage own captures" on public.meeting_captures
  for all using (auth.uid() = user_id);

-- ── Nudges ────────────────────────────────────────────────────────────────────
create table public.nudges (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  contact_id      uuid references public.contacts(id) on delete cascade not null,
  -- Classification
  nudge_type      text not null check (nudge_type in (
                    'reconnect',      -- relationship going cold
                    'value_add',      -- opportunity to help them
                    'follow_up',      -- you made a promise
                    'introduction'    -- suggest intro between two contacts
                  )),
  -- Content
  headline        text not null,      -- short nudge title
  context         text not null,      -- why Orbit is surfacing this
  suggested_action text,              -- suggested opener or action
  -- Intro-specific (nullable for non-intro nudges)
  intro_contact_id uuid references public.contacts(id),
  intro_reason    text,
  -- State
  status          text default 'pending' check (status in ('pending', 'acted', 'dismissed', 'snoozed')),
  snoozed_until   timestamptz,
  acted_at        timestamptz,
  dismissed_at    timestamptz,
  -- Timing
  generated_at    timestamptz default now(),
  expires_at      timestamptz default now() + interval '7 days'
);

alter table public.nudges enable row level security;
create policy "Users manage own nudges" on public.nudges
  for all using (auth.uid() = user_id);

create index nudges_user_pending_idx on public.nudges(user_id, status, generated_at desc);

-- ── Introductions ─────────────────────────────────────────────────────────────
create table public.introductions (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  contact_a_id    uuid references public.contacts(id) on delete cascade not null,
  contact_b_id    uuid references public.contacts(id) on delete cascade not null,
  -- Context
  reason          text,
  match_score     integer check (match_score between 0 and 100),
  -- State
  status          text default 'suggested' check (status in ('suggested', 'sent', 'confirmed', 'no_outcome')),
  suggested_at    timestamptz default now(),
  sent_at         timestamptz,
  confirmed_at    timestamptz
);

alter table public.introductions enable row level security;
create policy "Users manage own introductions" on public.introductions
  for all using (auth.uid() = user_id);

-- ── Updated_at triggers ───────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger set_profiles_updated_at  before update on public.profiles  for each row execute procedure public.set_updated_at();
create trigger set_contacts_updated_at  before update on public.contacts  for each row execute procedure public.set_updated_at();
create trigger set_tokens_updated_at    before update on public.gmail_tokens for each row execute procedure public.set_updated_at();
