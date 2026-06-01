import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { parseMeetingCapture } from '@/lib/agent/summarize'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { contactId, rawNotes, meetingAt } = await request.json()
  if (!rawNotes) return NextResponse.json({ error: 'rawNotes required' }, { status: 400 })

  const serviceSupabase = createServiceClient()

  // Get contact name for better LLM context
  let contactName = 'your contact'
  if (contactId) {
    const { data: contact } = await serviceSupabase
      .from('contacts')
      .select('full_name, email')
      .eq('id', contactId)
      .single()
    contactName = contact?.full_name ?? contact?.email ?? contactName
  }

  // Parse the notes with Claude
  const { topics, promises, theirNeeds, followUpBy } = await parseMeetingCapture(
    rawNotes,
    contactName
  )

  // Store the capture
  const { data: capture, error } = await serviceSupabase
    .from('meeting_captures')
    .insert({
      user_id:     user.id,
      contact_id:  contactId ?? null,
      raw_notes:   rawNotes,
      topics,
      promises,
      their_needs: theirNeeds,
      follow_up_by: followUpBy,
      meeting_at:  meetingAt ?? null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // If there's a follow-up date, this might warrant a follow_up nudge — re-run scoring
  if (followUpBy && contactId) {
    fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/agent/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id }),
    }).catch(() => {})
  }

  return NextResponse.json({ capture, topics, promises, theirNeeds, followUpBy })
}
