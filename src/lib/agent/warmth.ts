import type { WarmthSignals, WarmthTrend } from '@/lib/types'
import { createServiceClient } from '@/lib/supabase/server'

/**
 * Compute warmth signals for a contact from their interaction history.
 * Pure data computation — no LLM calls, very fast.
 */
export async function computeWarmthSignals(
  contactId: string,
  userId: string
): Promise<WarmthSignals> {
  const supabase = createServiceClient()
  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  // Fetch all interactions for this contact
  const { data: interactions } = await supabase
    .from('interactions')
    .select('*')
    .eq('contact_id', contactId)
    .eq('user_id', userId)
    .order('occurred_at', { ascending: false })

  if (!interactions || interactions.length === 0) {
    return {
      daysSinceLastContact:    999,
      recentInteractionCount:  0,
      outboundCount:           0,
      inboundCount:            0,
      avgResponseTimeHours:    null,
      recentSentimentTrend:    'unknown',
      hasUnfulfilledPromise:   false,
    }
  }

  const lastInteraction = interactions[0]
  const daysSinceLastContact = Math.floor(
    (now.getTime() - new Date(lastInteraction.occurred_at).getTime()) / (1000 * 60 * 60 * 24)
  )

  const recent = interactions.filter(
    i => new Date(i.occurred_at) > thirtyDaysAgo
  )

  const outboundCount = recent.filter(i => i.direction === 'outbound').length
  const inboundCount  = recent.filter(i => i.direction === 'inbound').length

  const responseTimes = interactions
    .filter(i => i.response_time_hours != null)
    .map(i => i.response_time_hours as number)
  const avgResponseTimeHours = responseTimes.length > 0
    ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
    : null

  // Sentiment trend from last 5 interactions
  const recentSentiments = recent.slice(0, 5).map(i => i.sentiment).filter(Boolean)
  const positiveCount = recentSentiments.filter(s => s === 'positive').length
  const negativeCount = recentSentiments.filter(s => s === 'negative').length
  const recentSentimentTrend =
    recentSentiments.length === 0 ? 'unknown' :
    positiveCount > negativeCount ? 'positive' :
    negativeCount > positiveCount ? 'negative' : 'neutral'

  // Check for unfulfilled promises (meeting captures with follow_up_by in the past)
  const { data: captures } = await supabase
    .from('meeting_captures')
    .select('follow_up_by')
    .eq('contact_id', contactId)
    .eq('user_id', userId)
    .lt('follow_up_by', now.toISOString())
    .not('follow_up_by', 'is', null)

  const hasUnfulfilledPromise = (captures?.length ?? 0) > 0

  return {
    daysSinceLastContact,
    recentInteractionCount: recent.length,
    outboundCount,
    inboundCount,
    avgResponseTimeHours,
    recentSentimentTrend,
    hasUnfulfilledPromise,
  }
}

/**
 * Convert warmth signals into a 0-100 score and a trend label.
 * Higher = warmer relationship.
 */
export function scoreWarmth(signals: WarmthSignals, priorityTier: string): {
  score: number
  trend: WarmthTrend
} {
  let score = 50   // neutral baseline

  // Recency (most important factor)
  if      (signals.daysSinceLastContact <= 7)   score += 25
  else if (signals.daysSinceLastContact <= 14)  score += 15
  else if (signals.daysSinceLastContact <= 30)  score += 5
  else if (signals.daysSinceLastContact <= 60)  score -= 10
  else if (signals.daysSinceLastContact <= 90)  score -= 20
  else if (signals.daysSinceLastContact <= 180) score -= 30
  else                                          score -= 40

  // Interaction frequency (last 30 days)
  score += Math.min(signals.recentInteractionCount * 3, 15)

  // Reciprocity — both sides reaching out is healthiest
  if (signals.inboundCount > 0 && signals.outboundCount > 0) score += 10
  else if (signals.inboundCount === 0 && signals.outboundCount > 2) score -= 10  // one-sided

  // Sentiment
  if      (signals.recentSentimentTrend === 'positive') score += 5
  else if (signals.recentSentimentTrend === 'negative') score -= 5

  // Unfulfilled promise — small penalty, nudge will handle it
  if (signals.hasUnfulfilledPromise) score -= 5

  // Priority tier boost
  if (priorityTier === 'high') score = Math.min(score + 10, 100)

  score = Math.max(0, Math.min(100, score))

  // Determine trend
  let trend: WarmthTrend
  if      (score >= 70) trend = 'warming'
  else if (score >= 45) trend = 'stable'
  else if (score >= 25) trend = 'cooling'
  else                  trend = 'cold'

  return { score, trend }
}

/**
 * Run warmth scoring for all contacts of a user and persist results.
 */
export async function runWarmthScoringForUser(userId: string) {
  const supabase = createServiceClient()

  const { data: contacts } = await supabase
    .from('contacts')
    .select('id, priority_tier, last_contact_at')
    .eq('user_id', userId)
    .eq('is_archived', false)

  if (!contacts) return

  for (const contact of contacts) {
    const signals = await computeWarmthSignals(contact.id, userId)
    const { score, trend } = scoreWarmth(signals, contact.priority_tier)

    // Compute last_contact_at from interactions
    const { data: lastInteraction } = await supabase
      .from('interactions')
      .select('occurred_at')
      .eq('contact_id', contact.id)
      .order('occurred_at', { ascending: false })
      .limit(1)
      .single()

    await supabase
      .from('contacts')
      .update({
        warmth_score:    score,
        warmth_trend:    trend,
        last_contact_at: lastInteraction?.occurred_at ?? null,
      })
      .eq('id', contact.id)
  }
}
