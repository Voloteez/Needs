import { cn } from '@/lib/utils'
import type { Escalation } from '@/types'

interface EscalationBannerProps {
  escalations: Escalation[]
  onViewAll?: () => void
}

export function EscalationBanner({ escalations, onViewAll }: EscalationBannerProps) {
  const latest = escalations[0]
  const isUrgent = escalations.some(
    (e) => e.reason === 'emergency' || e.reason === 'complaint',
  )

  return (
    <div
      className={cn(
        'rounded-2xl p-5 flex items-start gap-4 border',
        isUrgent
          ? 'bg-red-50/60 border-red-200/50'
          : 'bg-primary/5 border-primary/20',
      )}
    >
      <div
        className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
          isUrgent ? 'bg-red-100' : 'bg-primary/10',
        )}
      >
        <svg
          className={cn('w-5 h-5', isUrgent ? 'text-red-600' : 'text-primary')}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-sm font-semibold text-foreground">
            {escalations.length} pending escalation{escalations.length > 1 ? 's' : ''}
          </h3>
          {isUrgent && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 uppercase tracking-wide">
              Urgent
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground leading-snug">
          <span className="font-medium text-foreground">{latest.propertyName}</span>
          {' \u00B7 '}
          {latest.guestName}
        </p>
      </div>
      <button
        onClick={onViewAll}
        className={cn(
          'shrink-0 text-sm font-semibold px-4 py-2 rounded-xl transition-all',
          isUrgent
            ? 'text-red-700 bg-red-100 hover:bg-red-200'
            : 'text-primary bg-primary/10 hover:bg-primary/20',
        )}
      >
        Review
      </button>
    </div>
  )
}
