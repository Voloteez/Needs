import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type { Escalation, EscalationReason } from '@/types'

interface EscalationDetailPanelProps {
  escalation: Escalation | null
  onResolve: () => void
  isResolving?: boolean
}

const reasonLabels: Record<EscalationReason, string> = {
  low_confidence: 'Low Confidence',
  guest_requested: 'Guest Requested',
  complaint: 'Complaint',
  emergency: 'Emergency',
  unknown_question: 'Unknown Question',
}

const reasonColors: Record<EscalationReason, string> = {
  low_confidence: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  guest_requested: 'bg-blue-50 text-blue-700 border-blue-200',
  complaint: 'bg-red-50 text-red-700 border-red-200',
  emergency: 'bg-red-100 text-red-800 border-red-300',
  unknown_question: 'bg-orange-50 text-orange-700 border-orange-200',
}

const reasonDescriptions: Record<EscalationReason, string> = {
  low_confidence: 'The AI was not confident enough to answer this question.',
  guest_requested: 'The guest explicitly asked to speak with the host.',
  complaint: 'This message was flagged as a potential complaint.',
  emergency: 'This message may require urgent attention.',
  unknown_question: 'The AI could not find relevant information to answer.',
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString()
}

export function EscalationDetailPanel({
  escalation,
  onResolve,
  isResolving = false,
}: EscalationDetailPanelProps) {
  if (!escalation) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center">
          <svg
            className="mx-auto h-12 w-12 text-muted-foreground/50"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          <p className="mt-2">Select an escalation to view details</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <Card className="border-0 shadow-none">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg">{escalation.propertyName}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{escalation.guestName}</p>
            </div>
            <Badge
              variant="outline"
              className={cn(
                escalation.status === 'pending' && 'bg-yellow-100 text-yellow-800',
                escalation.status === 'resolved' && 'bg-green-100 text-green-800',
                escalation.status === 'expired' && 'bg-gray-100 text-gray-600'
              )}
            >
              {escalation.status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Reason section */}
          <div>
            <h4 className="text-sm font-medium mb-2">Reason</h4>
            <Badge variant="outline" className={cn('mb-2', reasonColors[escalation.reason])}>
              {reasonLabels[escalation.reason]}
            </Badge>
            <p className="text-sm text-muted-foreground">
              {reasonDescriptions[escalation.reason]}
            </p>
          </div>

          <Separator />

          {/* Guest message */}
          <div>
            <h4 className="text-sm font-medium mb-2">Guest's Question</h4>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm">
                {escalation.triggerMessageContent || 'No message content available'}
              </p>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {formatDate(escalation.createdAt)}
            </p>
          </div>

          {/* Resolution (if resolved) */}
          {escalation.status === 'resolved' && escalation.resolutionNotes && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-medium mb-2">Your Response</h4>
                <div className="bg-primary/10 p-4 rounded-lg">
                  <p className="text-sm">{escalation.resolutionNotes}</p>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <p className="text-xs text-muted-foreground">
                    Resolved {escalation.resolvedAt && formatDate(escalation.resolvedAt)}
                  </p>
                  {escalation.knowledgeItemCreated && (
                    <Badge variant="outline" className="text-xs">
                      Saved to knowledge
                    </Badge>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Resolve button (if pending) */}
          {escalation.status === 'pending' && (
            <>
              <Separator />
              <Button onClick={onResolve} className="w-full" disabled={isResolving}>
                {isResolving ? 'Resolving...' : 'Respond to Guest'}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
