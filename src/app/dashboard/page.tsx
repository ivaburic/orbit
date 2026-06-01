import { createClient } from '@/lib/supabase/server'
import { NudgeCard } from '@/components/NudgeCard'
import { ContactCard } from '@/components/ContactCard'
import type { Nudge, Contact } from '@/lib/types'

// Client wrapper for interactive nudge actions
import { DashboardClient } from './DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Fetch pending nudges with contact info
  const { data: nudges } = await supabase
    .from('nudges')
    .select('*, contact:contacts(*), intro_contact:contacts!nudges_intro_contact_id_fkey(*)')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .gt('expires_at', new Date().toISOString())
    .order('generated_at', { ascending: false })
    .limit(10)

  // Fetch coldest contacts (warming candidates)
  const { data: coldContacts } = await supabase
    .from('contacts')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_archived', false)
    .in('warmth_trend', ['cooling', 'cold'])
    .order('warmth_score', { ascending: true })
    .limit(6)

  // Stats
  const { count: totalContacts } = await supabase
    .from('contacts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_archived', false)

  const { count: warmContacts } = await supabase
    .from('contacts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .in('warmth_trend', ['warming', 'stable'])

  const { count: actedNudges } = await supabase
    .from('nudges')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'acted')

  return (
    <DashboardClient
      nudges={(nudges ?? []) as Nudge[]}
      coldContacts={(coldContacts ?? []) as Contact[]}
      stats={{
        totalContacts: totalContacts ?? 0,
        warmContacts:  warmContacts ?? 0,
        actedNudges:   actedNudges ?? 0,
        pendingNudges: nudges?.length ?? 0,
      }}
    />
  )
}
