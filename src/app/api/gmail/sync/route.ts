import { NextRequest, NextResponse } from 'next/server'
import { getGmailClient } from '@/lib/gmail/client'
import { parseMessage, getContactFromEmail, getDirection } from '@/lib/gmail/parser'
import { createServiceClient } from '@/lib/supabase/server'
import { extractTopicAndSentiment } from '@/lib/agent/summarize'

const MAX_MESSAGES = 200   // initial sync cap — increase after testing

export async function POST(request: NextRequest) {
  const { userId } = await request.json()
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })

  const supabase = createServiceClient()

  // Get user's email address
  const { data: profile } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', userId)
    .single()
  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

  const gmail    = await getGmailClient(userId)
  const userEmail = profile.email

  // Fetch recent message IDs
  const listRes = await gmail.users.messages.list({
    userId: 'me',
    maxResults: MAX_MESSAGES,
    q: '-category:promotions -category:social -category:forums',  // skip marketing noise
  })

  const messageIds = listRes.data.messages ?? []
  console.log(`Syncing ${messageIds.length} messages for user ${userId}`)

  // Batch-fetch full messages (in chunks of 10 to avoid rate limits)
  const CHUNK = 10
  const contactMap = new Map<string, { name: string | null; email: string; count: number }>()
  const interactionsToInsert: object[] = []

  for (let i = 0; i < messageIds.length; i += CHUNK) {
    const chunk = messageIds.slice(i, i + CHUNK)

    await Promise.all(chunk.map(async ({ id }) => {
      if (!id) return
      try {
        const msgRes = await gmail.users.messages.get({
          userId: 'me',
          id,
          format: 'metadata',
          metadataHeaders: ['From', 'To', 'Subject', 'Date'],
        })

        const parsed = parseMessage(msgRes.data, userEmail)
        if (!parsed) return

        const contact = getContactFromEmail(parsed, userEmail)
        if (!contact || !contact.email) return

        // Skip self-emails
        if (contact.email === userEmail.toLowerCase()) return

        // Accumulate contact data
        const existing = contactMap.get(contact.email)
        contactMap.set(contact.email, {
          name:  contact.name ?? existing?.name ?? null,
          email: contact.email,
          count: (existing?.count ?? 0) + 1,
        })

        // Prepare interaction record
        interactionsToInsert.push({
          user_id:    userId,
          contact_id: null,   // filled after contact upsert below
          _email:     contact.email,   // temp field for matching
          type:       'email',
          direction:  getDirection(parsed, userEmail),
          subject:    parsed.subject,
          topic_summary: null,   // enriched by agent in a later pass
          occurred_at: parsed.date.toISOString(),
          external_id: parsed.messageId,
        })
      } catch (err) {
        // Single message failure should not abort the whole sync
        console.warn(`Failed to parse message ${id}:`, err)
      }
    }))

    // Small delay between chunks to respect Gmail rate limits
    if (i + CHUNK < messageIds.length) {
      await new Promise(r => setTimeout(r, 200))
    }
  }

  // Upsert contacts
  const contactEntries = Array.from(contactMap.values())
  const upsertedContacts: { id: string; email: string }[] = []

  for (const c of contactEntries) {
    const { data } = await supabase
      .from('contacts')
      .upsert({
        user_id:   userId,
        email:     c.email,
        full_name: c.name,
        source:    'gmail',
      }, { onConflict: 'user_id,email', ignoreDuplicates: false })
      .select('id, email')
      .single()

    if (data) upsertedContacts.push(data)
  }

  // Build email → contact_id map
  const emailToId = new Map(upsertedContacts.map(c => [c.email, c.id]))

  // Resolve contact_ids and insert interactions
  const resolvedInteractions = interactionsToInsert
    .map((i: any) => {
      const contactId = emailToId.get(i._email)
      if (!contactId) return null
      const { _email, ...rest } = i
      return { ...rest, contact_id: contactId }
    })
    .filter(Boolean)

  if (resolvedInteractions.length > 0) {
    await supabase
      .from('interactions')
      .upsert(resolvedInteractions, { onConflict: 'external_id', ignoreDuplicates: true })
  }

  // Update last_contact_at and sync timestamp
  await supabase
    .from('profiles')
    .update({ gmail_sync_at: new Date().toISOString() })
    .eq('id', userId)

  // Kick off warmth scoring in background
  fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/agent/score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  }).catch(() => {})

  return NextResponse.json({
    contacts:     contactEntries.length,
    interactions: resolvedInteractions.length,
  })
}
