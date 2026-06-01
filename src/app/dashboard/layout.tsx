import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, gmail_connected')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top nav */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/dashboard" className="font-bold text-orbit-600 text-lg tracking-tight">
            Orbit
          </Link>
          <div className="flex items-center gap-4">
            {!profile?.gmail_connected && (
              <a
                href="/api/gmail/connect"
                className="text-xs font-medium bg-orbit-50 text-orbit-700 hover:bg-orbit-100 px-3 py-1.5 rounded-lg transition"
              >
                Connect Gmail →
              </a>
            )}
            <div className="w-8 h-8 rounded-full bg-orbit-100 text-orbit-700 text-xs font-semibold flex items-center justify-center">
              {profile?.full_name?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? '?'}
            </div>
          </div>
        </div>
      </nav>

      {/* Sidebar + main */}
      <div className="max-w-5xl mx-auto px-4 py-6 flex gap-6">
        {/* Sidebar */}
        <aside className="w-48 flex-shrink-0 hidden md:block">
          <nav className="space-y-1">
            {[
              { href: '/dashboard',          label: 'Home',        icon: '🏠' },
              { href: '/dashboard/contacts', label: 'Contacts',    icon: '👥' },
              { href: '/dashboard/nudges',   label: 'Nudges',      icon: '💬' },
              { href: '/dashboard/intros',   label: 'Introductions', icon: '🤝' },
            ].map(({ href, label, icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-white hover:text-orbit-700 hover:shadow-sm transition-all"
              >
                <span>{icon}</span>
                <span>{label}</span>
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  )
}
