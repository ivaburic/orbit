import Anthropic from '@anthropic-ai/sdk'
import type { Contact, NudgePayload, WarmthSignals } from '@/lib/types'
import { createServiceClient } from '@/lib/supabase/server'
import { computeWarmthSignals } from './warmth'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

/**
 * Determine what type of nudge (if any) a contact needs right now.
 * Returns null if no nudge is warranted.
 */
function classifyNudgeType(
  signals: WarmthSignals,
  contact: Contact
): 'reconnect' | 'value_add' | 'follow_up' | null {
  // Highest priority: unfulfilled promise
  if (signals.hasUnfulfilledPromise) return 'follow_up'

  // Cold or cooling contacts above normal priority
  if (signals.daysSinceLastContact >= 60 && contact.priority_tier === 'high') return 'reconnect'
  if (signals.daysSinceLastContact >= 90 && contact.priority_tier === 'normal') return 'reconnect'
  if (signals.daysSinceLastContact >= 180) return 'reconnect'

  // One-sided outreach — gently surface a value-add framing instead
  if (signals.outboundCount >= 3 && signals.inboundCount === 0) return 'value_add'

  return null
}

/**
 * Generate a nudge payload for a single contact using Claude.
 */
async function generateNudgeContent(
  contact: Contact,
  nudgeType: 'reconnect' | 'value_add' | 'follow_up',
  signals: WarmthSignals,
  recentTopics: string[]
): Promise<{ headline: string; context: string; suggestedAction: string }> {
  const name = contact.full_name ?? contact.email
  const topicsText = recentTopics.length > 0
    ? `Recent topics you discussed: ${recentTopics.join(', ')}.`
    : ''
  const daysSince = signals.daysSinceLastContact

  const typeInstructions = {
    reconnect:  `The relationship has been quiet for ${daysSince} days. Frame this as a warm, natural check-in — not a reminder that time has passed.`,
    value_add:  `You have reached out more than they have. Find a way to offer something genuinely useful rather than asking for anything.`,
    follow_up:  `You made a commitment to this person that you haven't followed through on yet. The nudge should acknowledge this naturally.`,
  }

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 250,
    messages: [{
      role: 'user',
      content: `Generate a relationship nudge for my contact ${name}.

Context:
- Days since last contact: ${daysSince}
- ${topicsText}
- Contact summary: ${contact.summary ?? 'No summary available'}
- Nudge type: ${nudgeType}
- Instruction: ${typeInstructions[nudgeType]}

Return a JSON object with exactly three fields:
- "headline": a short, warm 5-8 word prompt (e.g. "Might be a good time to check in")
- "context": 1-2 sentences explaining why this nudge is being surfaced, written as if a thoughtful friend is reminding you
- "suggested_action": one specific, natural suggested opener or action (1 sentence)

The tone should be warm, human, and never feel like a task manager. Return only valid JSON.`,
    }]
  })

  try {
    const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
    const parsed = JSON.parse(text)
    return {
      headline:        parsed.headline        ?? `Reconnect with ${name}`,
      context:         parsed.context         ?? `It has been a while since you spoke with ${name}.`,
      suggestedAction: parsed.suggested_action ?? 'Send a quick message to check in.',
    }
  } catch {
    return {
      headline:        `Reconnect with ${name}`,
      context:         `It has been ${daysSince} days since you last spoke.`,
      suggestedAction: 'Send a quick message to check in.',
    }
  }
}

/**
 * Run the full nudge generation pass for all contacts of a user.
 * Called after warmth scoring completes.
 */
export async function generateNudgesForUser(userId: string) {
  const supabase = createServiceClient()

  // Get contacts sorted by warmth score ascending (coldest first)
  const { data: contacts } = await supabase
    .from('contacts')
    .select('*')
    .eq('user_id', userId)
    .eq('is_archived', false)
    .order('warmth_score', { ascending: true })
    .limit(50)

  if (!contacts) return

  // Delete expired or old pending nudges first
  await supabase
    .from('nudges')
    .delete()
    .eq('user_id', userId)
    .eq('status', 'pending')
    .lt('expires_at', new Date().toISOString())

  // Check which contacts already have a pending nudge
  const { data: existingNudges } = await supabase
    .from('nudges')
    .select('contact_id')
    .eq('user_id', userId)
    .eq('status', 'pending')

  const alreadyNudged = new Set(existingNudges?.map(n => n.contact_id) ?? [])

  for (const contact of contacts) {
    if (alreadyNudged.has(contact.id)) continue

    const signals = await computeWarmthSignals(contact.id, userId)
    const nudgeType = classifyNudgeType(signals, contact as Contact)
    if (!nudgeType) continue

    // Get recent topic summaries for context
    const { data: recentInteractions } = await supabase
      .from('interactions')
      .select('topic_summary')
      .eq('contact_id', contact.id)
      .not('topic_summary', 'is', null)
      .order('occurred_at', { ascending: false })
      .limit(5)

    const recentTopics = (recentInteractions ?? [])
      .map(i => i.topic_summary)
      .filter(Boolean) as string[]

    const { headline, context, suggestedAction } = await generateNudgeContent(
      contact as Contact,
      nudgeType,
      signals,
      recentTopics
    )

    await supabase.from('nudges').insert({
      user_id:          userId,
      contact_id:       contact.id,
      nudge_type:       nudgeType,
      headline,
      context,
      suggested_action: suggestedAction,
    })
  }
}

/**
 * Find the best introduction opportunity across a user's contacts.
 * Returns a nudge payload if a strong match is found.
 */
export async function findIntroductionOpportunity(
  userId: string
): Promise<NudgePayload | null> {
  const supabase = createServiceClient()

  // Get contacts with summaries
  const { data: contacts } = await supabase
    .from('contacts')
    .select('*')
    .eq('user_id', userId)
    .eq('is_archived', false)
    .not('summary', 'is', null)
    .limit(30)

  if (!contacts || contacts.length < 2) return null

  // Use Claude to find the best match pair
  const contactDescriptions = contacts.map((c, i) =>
    `[${i}] ${c.full_name ?? c.email} (${c.role ?? 'unknown role'} at ${c.company ?? 'unknown company'}): ${c.summary}`
  ).join('\n')

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    messages: [{
      role: 'user',
      content: `Review these professional contacts and identify the single best introduction opportunity — two people who would genuinely benefit from meeting each other.

Contacts:
${contactDescriptions}

Return a JSON object with:
- "contact_a_index": number — index of first person
- "contact_b_index": number — index of second person
- "reason": 2 sentences explaining why this introduction would benefit both parties specifically
- "match_score": number 0-100 — confidence this is a valuable intro

Only return a result if the match score is above 65. Otherwise return {"match_score": 0}.
Return only valid JSON.`,
    }]
  })

  try {
    const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
    const parsed = JSON.parse(text)
    if (!parsed.match_score || parsed.match_score < 65) return null

    const contactA = contacts[parsed.contact_a_index]
    const contactB = contacts[parsed.contact_b_index]
    if (!contactA || !contactB) return null

    return {
      contactId:       contactA.id,
      nudgeType:       'introduction',
      headline:        `${contactA.full_name ?? contactA.email} and ${contactB.full_name ?? contactB.email} should meet`,
      context:         parsed.reason,
      suggestedAction: `Introduce ${contactA.full_name ?? contactA.email} to ${contactB.full_name ?? contactB.email}`,
      introContactId:  contactB.id,
      introReason:     parsed.reason,
    }
  } catch {
    return null
  }
}
