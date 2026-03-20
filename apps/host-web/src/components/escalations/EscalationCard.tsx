import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Escalation, EscalationReason } from '@/types'

interface EscalationCardProps {
  escalation: Escalation
  isSelected?: boolean
  onClick?: () => void
}

const reasonLabels: Record<EscalationReason, string> = {
  low_confidence: 'Low Confidence',
  guest_requested: 'Guest Requested',
  complaint: 'Complaint',
  emergency: 'Emergency',
  unknown_question: 'Unknown Question',
}

const reasonColors: Record<EscalationReason, string> = {
  low_confidence: 'bg-[#FFDFD4]/40 text-gray-800 border-[#FFDFD4]',
  guest_requested: 'bg-blue-50 text-blue-700 border-blue-200',
  complaint: 'bg-red-50 text-red-700 border-red-200',
  emergency: 'bg-red-100 text-red-800 border-red-300',
  unknown_question: 'bg-primary/5 text-primary border-primary/20',
}

const statusColors: Record<string, string> = {
  pending: 'bg-[#E7F3FF] text-[#0713FA]',
  resolved: 'bg-primary/10 text-primary',
  expired: 'bg-gray-100 text-gray-600',
}

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)

  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

export function EscalationCard({ escalation, isSelected, onClick }: EscalationCardProps) {
  return (
    <Card
      className={cn(
        'cursor-pointer transition-colors hover:bg-muted/50',
        isSelected && 'ring-2 ring-primary bg-muted/30'
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{escalation.propertyName || 'Unknown Property'}</p>
            <p className="text-sm text-muted-foreground truncate">
              {escalation.guestName || 'Unknown Guest'}
            </p>
          </div>
          <Badge variant="outline" className={cn('shrink-0', statusColors[escalation.status])}>
            {escalation.status}
          </Badge>
        </div>

        {/* Reason badge */}
        <Badge variant="outline" className={cn('mb-2', reasonColors[escalation.reason])}>
          {reasonLabels[escalation.reason]}
        </Badge>

        {/* Message preview */}
        {escalation.triggerMessageContent && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
            "{escalation.triggerMessageContent}"
          </p>
        )}

        {/* Time */}
        <p className="text-xs text-muted-foreground">
          {formatTimeAgo(new Date(escalation.createdAt))}
        </p>
      </CardContent>
    </Card>
  )
}
