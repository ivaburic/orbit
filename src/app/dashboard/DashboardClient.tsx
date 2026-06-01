'use client'
import { useState } from 'react'
import type { Nudge, Contact } from '@/lib/types'
import { NudgeCard } from '@/components/NudgeCard'
import { ContactCard } from '@/components/ContactCard'
import { MeetingCapture } from '@/components/MeetingCapture'

interface Props {
  nudges: Nudge[]
  coldContacts: Contact[]
  stats: { totalContacts: number; warmContacts: number; actedNudges: number; pendingNudges: number }
}

export function DashboardClient({ nudges: initial, coldContacts, stats }: Props) {
  const [nudges, setNudges] = useState(initial)
  const [showCapture, setShowCapture] = useState(false)

  async function handleAct(id: string) {
    await fetch('/api/nudges', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'acted' }),
    })
    setNudges(n => n.filter(x => x.id !== id))
  }

  async function handleDismiss(id: string) {
    await fetch('/api/nudges', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'dismissed' }),
    })
    setNudges(n => n.filter(x => x.id !== id))
  }

  return (
    <div className="space-y-8">
      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Connections',    value: stats.totalContacts, icon: '👥' },
          { label: 'Warm',           value: stats.warmContacts,  icon: '🌡️' },
          { label: 'Nudges pending', value: stats.pendingNudges, icon: '💬' },
          { label: 'Actions taken',  value: stats.actedNudges,   icon: '✅' },
        ].map(({ label, value, icon }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <p className="text-2xl mb-1">{icon}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="flex gap-2">
        <button
          onClick={() => setShowCapture(true)}
          className="flex items-center gap-2 bg-orbit-600 hover:bg-orbit-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition"
        >
          <span>📝</span> Log a meeting
        </button>
      </div>

      {/* Meeting capture modal */}
      {showCapture && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <MeetingCapture
              onClose={() => setShowCapture(false)}
              onSaved={() => setShowCapture(false)}
            />
          </div>
        </div>
      )}

      {/* Nudges */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900">Orbit suggests</h2>
          <span className="text-xs text-gray-400">{nudges.length} pending</span>
        </div>
        {nudges.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
            <p className="text-2xl mb-2">🎉</p>
            <p className="text-sm text-gray-500">All clear — your network is in good shape.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {nudges.map(nudge => (
              <NudgeCard
                key={nudge.id}
                nudge={nudge}
                onAct={handleAct}
                onDismiss={handleDismiss}
              />
            ))}
          </div>
        )}
      </section>

      {/* Cooling contacts */}
      {coldContacts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Cooling down</h2>
            <a href="/dashboard/contacts" className="text-xs text-orbit-600 hover:underline">View all</a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {coldContacts.map(c => <ContactCard key={c.id} contact={c} />)}
          </div>
        </section>
      )}
    </div>
  )
}
