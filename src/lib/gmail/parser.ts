import type { gmail_v1 } from 'googleapis'
import type { ParsedEmail } from '@/lib/types'

type GmailMessage = gmail_v1.Schema$Message

/** Extract name + email from a header string like "Jane Doe <jane@example.com>" */
export function parseEmailAddress(raw: string): { name: string | null; email: string } {
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/)
  if (match) return { name: match[1].trim() || null, email: match[2].trim().toLowerCase() }
  return { name: null, email: raw.trim().toLowerCase() }
}

/** Get a specific header value from a message */
function getHeader(msg: GmailMessage, name: string): string {
  return msg.payload?.headers?.find(
    h => h.name?.toLowerCase() === name.toLowerCase()
  )?.value ?? ''
}

/** Decode base64url body part */
function decodeBody(part: gmail_v1.Schema$MessagePart): string {
  if (!part.body?.data) return ''
  return Buffer.from(part.body.data, 'base64').toString('utf-8')
}

/** Extract readable text from a message — snippet only, not full body */
function extractSnippet(msg: GmailMessage): string {
  // Gmail's built-in snippet is safe and short — perfect for topic extraction
  return (msg.snippet ?? '').slice(0, 500)
}

/** Convert a raw Gmail message to a ParsedEmail */
export function parseMessage(msg: GmailMessage, userEmail: string): ParsedEmail | null {
  if (!msg.id || !msg.payload) return null

  const from    = parseEmailAddress(getHeader(msg, 'from'))
  const toRaw   = getHeader(msg, 'to')
  const to      = toRaw.split(',').map(t => parseEmailAddress(t.trim()))
  const subject = getHeader(msg, 'subject') || '(no subject)'
  const dateStr = getHeader(msg, 'date')
  const date    = dateStr ? new Date(dateStr) : new Date(Number(msg.internalDate))

  return {
    messageId:   msg.id,
    from,
    to,
    subject,
    date,
    bodySnippet: extractSnippet(msg),
    threadId:    msg.threadId ?? msg.id,
  }
}

/** Determine the "other person" in an email given the user's own email */
export function getContactFromEmail(
  parsed: ParsedEmail,
  userEmail: string
): { name: string | null; email: string } | null {
  const lower = userEmail.toLowerCase()

  // If user sent it, the contact is in the To field
  if (parsed.from.email === lower) {
    const other = parsed.to.find(t => t.email !== lower)
    return other ?? null
  }

  // If user received it, the contact is the sender
  if (parsed.from.email !== lower) {
    return parsed.from
  }

  return null
}

/** Determine interaction direction */
export function getDirection(
  parsed: ParsedEmail,
  userEmail: string
): 'inbound' | 'outbound' {
  return parsed.from.email === userEmail.toLowerCase() ? 'outbound' : 'inbound'
}
