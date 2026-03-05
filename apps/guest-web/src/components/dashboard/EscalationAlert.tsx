import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { Escalation } from '@/types'

interface EscalationAlertProps {
  escalations: Escalation[]
  onViewAll?: () => void
}

export function EscalationAlert({ escalations, onViewAll }: EscalationAlertProps) {
  if (escalations.length === 0) return null

  const latestEscalation = escalations[0]
  const isUrgent = escalations.some(e => e.reason === 'emergency' || e.reason === 'complaint')

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <svg className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-medium text-amber-800">
                {escalations.length} Pending Escalation{escalations.length > 1 ? 's' : ''}
              </h3>
              {isUrgent && (
                <Badge variant="destructive" className="text-xs">Urgent</Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-amber-700 hover:text-amber-900 hover:bg-amber-100 h-8"
              onClick={onViewAll}
            >
              View All
            </Button>
          </div>

          <div className="mt-2 text-sm">
            <p className="text-amber-700">
              <span className="font-medium">{latestEscalation.propertyName}</span>
              {' · '}
              {latestEscalation.guestName}
            </p>
            <p className="text-amber-600 mt-1 truncate">
              "{latestEscalation.triggerMessageContent}"
            </p>
            <p className="text-amber-500 text-xs mt-1">
              {formatTimeAgo(new Date(latestEscalation.createdAt))}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)

  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`
  return `${Math.floor(seconds / 86400)} days ago`
}
