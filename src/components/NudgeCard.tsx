'use client'
import { useState } from 'react'
import type { Nudge } from '@/lib/types'
import { formatDistanceToNow } from 'date-fns'

const nudgeIcons: Record<string, string> = {
  reconnect:    '👋',
  value_add:    '💡',
  follow_up:    '✅',
  introduction: '🤝',
}

const nudgeColors: Record<string, string> = {
  reconnect:    'border-l-blue-400',
  value_add:    'border-l-emerald-400',
  follow_up:    'border-l-amber-400',
  introduction: 'border-l-purple-400',
}

interface NudgeCardProps {
  nudge: Nudge
  onAct: (id: string) => void
  onDismiss: (id: string) => void
}

export function NudgeCard({ nudge, onAct, onDismiss }: NudgeCardProps) {
  const [expanded, setExpanded] = useState(false)
  const contactName = nudge.contact?.full_name ?? nudge.contact?.email ?? 'Someone'
  const introName   = nudge.intro_contact?.full_name ?? nudge.intro_contact?.email

  return (
    <div className={`bg-white rounded-xl border border-gray-100 border-l-4 ${nudgeColors[nudge.nudge_type]} shadow-sm hover:shadow-md transition-shadow p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1">
          <span className="text-2xl flex-shrink-0">{nudgeIcons[nudge.nudge_type]}</span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 text-sm leading-snug">{nudge.headline}</p>
            <p className="text-gray-500 text-xs mt-0.5">
              {nudge.nudge_type === 'introduction' && introName
                ? `${contactName} × ${introName}`
                : contactName}
              {' · '}
              {formatDistanceToNow(new Date(nudge.generated_at), { addSuffix: true })}
            </p>
          </div>
        </div>
        <button
          onClick={() => setExpanded(e => !e)}
          className="text-gray-300 hover:text-gray-500 transition text-xs flex-shrink-0 mt-0.5"
        >
          {expanded ? '▲' : '▼'}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-gray-50 space-y-3">
          <p className="text-gray-600 text-sm leading-relaxed">{nudge.context}</p>
          {nudge.suggested_action && (
            <div className="bg-gray-50 rounded-lg px-3 py-2">
              <p className="text-xs text-gray-500 font-medium mb-0.5">Suggested</p>
              <p className="text-sm text-gray-700">{nudge.suggested_action}</p>
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => onAct(nudge.id)}
              className="flex-1 bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium py-2 rounded-lg transition"
            >
              Done ✓
            </button>
            <button
              onClick={() => onDismiss(nudge.id)}
              className="px-4 text-gray-400 hover:text-gray-600 text-xs font-medium py-2 rounded-lg hover:bg-gray-100 transition"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
