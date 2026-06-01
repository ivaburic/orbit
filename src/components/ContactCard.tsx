import Link from 'next/link'
import type { Contact } from '@/lib/types'
import { WarmthBadge } from './WarmthBadge'
import { formatDistanceToNow } from 'date-fns'

export function ContactCard({ contact }: { contact: Contact }) {
  const initials = contact.full_name
    ? contact.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : contact.email[0].toUpperCase()

  return (
    <Link href={`/dashboard/contacts/${contact.id}`}>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-orbit-200 transition-all p-4 cursor-pointer group">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="w-10 h-10 rounded-full bg-orbit-100 text-orbit-700 font-semibold text-sm flex items-center justify-center flex-shrink-0 group-hover:bg-orbit-200 transition">
            {initials}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 text-sm truncate">
              {contact.full_name ?? contact.email}
            </p>
            {contact.company && (
              <p className="text-gray-400 text-xs truncate mt-0.5">
                {contact.role ? `${contact.role} · ` : ''}{contact.company}
              </p>
            )}
          </div>

          {/* Warmth badge */}
          <WarmthBadge trend={contact.warmth_trend} score={contact.warmth_score} />
        </div>

        {/* Last contact */}
        {contact.last_contact_at && (
          <p className="text-xs text-gray-400 mt-3 pl-13">
            Last contact {formatDistanceToNow(new Date(contact.last_contact_at), { addSuffix: true })}
          </p>
        )}

        {/* Summary preview */}
        {contact.summary && (
          <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
            {contact.summary}
          </p>
        )}
      </div>
    </Link>
  )
}
