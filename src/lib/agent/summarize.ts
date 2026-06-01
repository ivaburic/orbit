import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

/**
 * Extract topic summary and sentiment from an email snippet.
 * Uses Claude Haiku for speed and cost efficiency on high-volume processing.
 */
export async function extractTopicAndSentiment(
  subject: string,
  snippet: string
): Promise<{ topicSummary: string; sentiment: 'positive' | 'neutral' | 'negative' }> {
  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 150,
    messages: [{
      role: 'user',
      content: `Analyze this email and return a JSON object with two fields:
- "topic": a 1-sentence description of what this email is about (max 20 words)
- "sentiment": one of "positive", "neutral", or "negative" based on the tone

Email subject: ${subject}
Email snippet: ${snippet}

Return only valid JSON, nothing else.`,
    }]
  })

  try {
    const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
    const parsed = JSON.parse(text)
    return {
      topicSummary: parsed.topic ?? 'General correspondence',
      sentiment:    parsed.sentiment ?? 'neutral',
    }
  } catch {
    return { topicSummary: 'General correspondence', sentiment: 'neutral' }
  }
}

/**
 * Generate a relationship summary for a contact based on their interaction history.
 * Uses Claude Sonnet for richer reasoning.
 */
export async function generateContactSummary(
  contactName: string,
  interactions: { type: string; topic_summary: string | null; occurred_at: string; direction: string }[]
): Promise<string> {
  if (interactions.length === 0) return 'No interactions recorded yet.'

  const interactionText = interactions
    .slice(0, 20)  // last 20 interactions max
    .map(i => `- ${i.occurred_at.slice(0, 10)} [${i.direction}] ${i.topic_summary ?? 'General correspondence'}`)
    .join('\n')

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 200,
    messages: [{
      role: 'user',
      content: `Based on this interaction history with ${contactName}, write a 2-3 sentence relationship summary. Focus on: what you have discussed, the general nature of the relationship, and anything notable about the dynamic. Be factual and concise.

Interaction history:
${interactionText}

Write only the summary, no preamble.`,
    }]
  })

  return response.content[0].type === 'text'
    ? response.content[0].text
    : 'Relationship summary unavailable.'
}

/**
 * Parse a meeting capture note into structured data.
 */
export async function parseMeetingCapture(rawNotes: string, contactName: string): Promise<{
  topics: string[]
  promises: string[]
  theirNeeds: string[]
  followUpBy: string | null
}> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 400,
    messages: [{
      role: 'user',
      content: `Parse these meeting notes from a conversation with ${contactName} into structured JSON.

Return a JSON object with:
- "topics": array of strings — main topics discussed
- "promises": array of strings — things I said I would do
- "their_needs": array of strings — things they mentioned needing or working on
- "follow_up_by": ISO date string if a specific follow-up date was mentioned, otherwise null

Meeting notes:
${rawNotes}

Return only valid JSON.`,
    }]
  })

  try {
    const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
    const parsed = JSON.parse(text)
    return {
      topics:      Array.isArray(parsed.topics)      ? parsed.topics      : [],
      promises:    Array.isArray(parsed.promises)    ? parsed.promises    : [],
      theirNeeds:  Array.isArray(parsed.their_needs) ? parsed.their_needs : [],
      followUpBy:  parsed.follow_up_by ?? null,
    }
  } catch {
    return { topics: [], promises: [], theirNeeds: [], followUpBy: null }
  }
}
