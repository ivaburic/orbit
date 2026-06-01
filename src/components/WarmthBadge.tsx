import type { WarmthTrend } from '@/lib/types'

const config: Record<WarmthTrend, { label: string; className: string; dot: string }> = {
  warming: { label: 'Warming',  className: 'bg-green-50  text-green-700  border-green-200',  dot: 'bg-green-500'  },
  stable:  { label: 'Stable',   className: 'bg-blue-50   text-blue-700   border-blue-200',   dot: 'bg-blue-500'   },
  cooling: { label: 'Cooling',  className: 'bg-amber-50  text-amber-700  border-amber-200',  dot: 'bg-amber-500'  },
  cold:    { label: 'Cold',     className: 'bg-slate-50  text-slate-600  border-slate-200',  dot: 'bg-slate-400'  },
}

export function WarmthBadge({ trend, score }: { trend: WarmthTrend; score: number }) {
  const { label, className, dot } = config[trend]
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label} · {score}
    </span>
  )
}
