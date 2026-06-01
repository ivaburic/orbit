'use client'
import { useState } from 'react'

interface MeetingCaptureProps {
  contactId?: string
  contactName?: string
  onClose: () => void
  onSaved: () => void
}

export function MeetingCapture({ contactId, contactName, onClose, onSaved }: MeetingCaptureProps) {
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{
    topics: string[]; promises: string[]; theirNeeds: string[]
  } | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!notes.trim()) return
    setLoading(true)

    const res = await fetch('/api/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactId,
        rawNotes: notes,
        meetingAt: new Date().toISOString(),
      }),
    })
    const data = await res.json()
    setLoading(false)
    if (res.ok) setResult(data)
  }

  if (result) {
    return (
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Got it 🎉</h3>
          <button onClick={onSaved} className="text-gray-400 hover:text-gray-600 text-sm">Close</button>
        </div>
        <p className="text-sm text-gray-500">Here's what Orbit picked up from your notes:</p>

        {result.topics.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Topics</p>
            <ul className="space-y-1">
              {result.topics.map((t, i) => <li key={i} className="text-sm text-gray-700 flex gap-2"><span>·</span>{t}</li>)}
            </ul>
          </div>
        )}

        {result.promises.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-1">Your commitments</p>
            <ul className="space-y-1">
              {result.promises.map((p, i) => <li key={i} className="text-sm text-gray-700 flex gap-2"><span>✓</span>{p}</li>)}
            </ul>
          </div>
        )}

        {result.theirNeeds.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-orbit-600 uppercase tracking-wide mb-1">They mentioned needing</p>
            <ul className="space-y-1">
              {result.theirNeeds.map((n, i) => <li key={i} className="text-sm text-gray-700 flex gap-2"><span>→</span>{n}</li>)}
            </ul>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">How did it go?</h3>
          {contactName && <p className="text-sm text-gray-500 mt-0.5">Meeting with {contactName}</p>}
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="What did you talk about? What did you promise? What are they working on? Anything goes — write it like a text to yourself."
          rows={6}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orbit-500 resize-none"
        />
        <button
          type="submit"
          disabled={loading || !notes.trim()}
          className="w-full bg-orbit-600 hover:bg-orbit-700 text-white text-sm font-medium py-2.5 rounded-xl transition disabled:opacity-50"
        >
          {loading ? 'Orbit is reading…' : 'Save & extract key details'}
        </button>
      </form>
    </div>
  )
}
