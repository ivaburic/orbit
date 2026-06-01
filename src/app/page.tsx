'use client'
import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'

export default function LandingPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const supabase = createClient()

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setLoading(false)
    if (!error) setSent(true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orbit-600 to-orbit-800 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="text-5xl font-bold text-white tracking-tight mb-3">Orbit</h1>
          <p className="text-orbit-100 text-lg leading-relaxed">
            Be the person your network remembers.
          </p>
          <p className="text-orbit-200 text-sm mt-2">
            The AI agent that keeps your professional relationships warm.
          </p>
        </div>

        {/* Auth card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {!sent ? (
            <>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">Get started</h2>
              <p className="text-gray-500 text-sm mb-6">
                Enter your email — we'll send you a magic link.
              </p>
              <form onSubmit={handleMagicLink} className="space-y-4">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orbit-500 focus:border-transparent transition"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-orbit-600 hover:bg-orbit-700 text-white font-medium py-3 rounded-xl text-sm transition disabled:opacity-60"
                >
                  {loading ? 'Sending…' : 'Continue with email'}
                </button>
              </form>
              <p className="text-xs text-gray-400 mt-4 text-center">
                No password required. No credit card. Free to start.
              </p>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="text-4xl mb-4">📬</div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Check your inbox</h2>
              <p className="text-gray-500 text-sm">
                We sent a magic link to <strong>{email}</strong>.<br />
                Click it to sign in.
              </p>
            </div>
          )}
        </div>

        {/* Value props */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          {[
            { icon: '🧠', text: 'AI scans your inbox' },
            { icon: '🌡️', text: 'Tracks relationship warmth' },
            { icon: '🤝', text: 'Suggests the right intro' },
          ].map(({ icon, text }) => (
            <div key={text} className="bg-white/10 rounded-xl p-3">
              <div className="text-2xl mb-1">{icon}</div>
              <p className="text-orbit-100 text-xs font-medium">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
