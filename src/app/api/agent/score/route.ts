import { NextRequest, NextResponse } from 'next/server'
import { runWarmthScoringForUser } from '@/lib/agent/warmth'
import { generateNudgesForUser, findIntroductionOpportunity } from '@/lib/agent/nudge'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const { userId } = await request.json()
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })

  try {
    // 1. Score all contacts
    await runWarmthScoringForUser(userId)

    // 2. Generate nudges
    await generateNudgesForUser(userId)

    // 3. Check for an introduction opportunity (max one per run)
    const introPotential = await findIntroductionOpportunity(userId)
    if (introPotential) {
      const supabase = createServiceClient()
      // Only insert if no pending intro nudge already exists
      const { data: existingIntro } = await supabase
        .from('nudges')
        .select('id')
        .eq('user_id', userId)
        .eq('nudge_type', 'introduction')
        .eq('status', 'pending')
        .limit(1)
        .single()

      if (!existingIntro) {
        await supabase.from('nudges').insert({
          user_id:          userId,
          contact_id:       introPotential.contactId,
          nudge_type:       'introduction',
          headline:         introPotential.headline,
          context:          introPotential.context,
          suggested_action: introPotential.suggestedAction,
          intro_contact_id: introPotential.introContactId,
          intro_reason:     introPotential.introReason,
        })
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Agent scoring error:', err)
    return NextResponse.json({ error: 'Scoring failed' }, { status: 500 })
  }
}
