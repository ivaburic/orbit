import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/nudges — fetch pending nudges for current user
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await supabase
    .from('nudges')
    .select('*, contact:contacts(*), intro_contact:contacts!nudges_intro_contact_id_fkey(*)')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .gt('expires_at', new Date().toISOString())
    .order('generated_at', { ascending: false })

  return NextResponse.json(data ?? [])
}

// PATCH /api/nudges — update nudge status
export async function PATCH(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, status } = await request.json()
  if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })

  const update: Record<string, unknown> = { status }
  if (status === 'acted')     update.acted_at     = new Date().toISOString()
  if (status === 'dismissed') update.dismissed_at = new Date().toISOString()

  const { error } = await supabase
    .from('nudges')
    .update(update)
    .eq('id', id)
    .eq('user_id', user.id)   // enforce ownership

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
