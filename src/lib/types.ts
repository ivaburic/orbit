// ─────────────────────────────────────────────────────────────────────────────
// Orbit — Shared TypeScript Types
// ─────────────────────────────────────────────────────────────────────────────

export type WarmthTrend = 'warming' | 'stable' | 'cooling' | 'cold'
export type PriorityTier = 'high' | 'normal' | 'low'
export type NudgeType = 'reconnect' | 'value_add' | 'follow_up' | 'introduction'
export type NudgeStatus = 'pending' | 'acted' | 'dismissed' | 'snoozed'
export type InteractionType = 'email' | 'meeting' | 'note' | 'linkedin'
export type IntroStatus = 'suggested' | 'sent' | 'confirmed' | 'no_outcome'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  gmail_connected: boolean
  gmail_sync_at: string | null
  onboarding_done: boolean
  plan: 'free' | 'pro'
  created_at: string
}

export interface Contact {
  id: string
  user_id: string
  email: string
  full_name: string | null
  company: string | null
  role: string | null
  linkedin_url: string | null
  avatar_url: string | null
  priority_tier: PriorityTier
  tags: string[]
  source: 'gmail' | 'linkedin' | 'manual'
  warmth_score: number           // 0-100
  warmth_trend: WarmthTrend
  last_contact_at: string | null
  summary: string | null
  notes: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
  // Joined
  interactions?: Interaction[]
  nudges?: Nudge[]
}

export interface Interaction {
  id: string
  user_id: string
  contact_id: string
  type: InteractionType
  direction: 'inbound' | 'outbound' | 'both' | null
  subject: string | null
  topic_summary: string | null
  sentiment: 'positive' | 'neutral' | 'negative' | null
  warmth_delta: number
  response_time_hours: number | null
  occurred_at: string
  external_id: string | null
}

export interface MeetingCapture {
  id: string
  user_id: string
  contact_id: string | null
  raw_notes: string | null
  transcript: string | null
  topics: string[]
  promises: string[]
  their_needs: string[]
  follow_up_by: string | null
  meeting_at: string | null
  created_at: string
}

export interface Nudge {
  id: string
  user_id: string
  contact_id: string
  nudge_type: NudgeType
  headline: string
  context: string
  suggested_action: string | null
  intro_contact_id: string | null
  intro_reason: string | null
  status: NudgeStatus
  snoozed_until: string | null
  acted_at: string | null
  dismissed_at: string | null
  generated_at: string
  expires_at: string
  // Joined
  contact?: Contact
  intro_contact?: Contact
}

export interface Introduction {
  id: string
  user_id: string
  contact_a_id: string
  contact_b_id: string
  reason: string | null
  match_score: number | null
  status: IntroStatus
  suggested_at: string
  sent_at: string | null
  confirmed_at: string | null
  contact_a?: Contact
  contact_b?: Contact
}

// ── Agent types ───────────────────────────────────────────────────────────────

export interface WarmthSignals {
  daysSinceLastContact: number
  recentInteractionCount: number   // last 30 days
  outboundCount: number            // how many times user reached out
  inboundCount: number             // how many times contact reached out
  avgResponseTimeHours: number | null
  recentSentimentTrend: 'positive' | 'neutral' | 'negative' | 'unknown'
  hasUnfulfilledPromise: boolean
}

export interface NudgePayload {
  contactId: string
  nudgeType: NudgeType
  headline: string
  context: string
  suggestedAction: string
  introContactId?: string
  introReason?: string
}

export interface ParsedEmail {
  messageId: string
  from: { name: string | null; email: string }
  to: { name: string | null; email: string }[]
  subject: string
  date: Date
  bodySnippet: string   // first ~500 chars, used for topic extraction only
  threadId: string
}
