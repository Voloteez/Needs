import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { KnowledgeGap } from '@/types'

interface KnowledgeGapCardProps {
  gap: KnowledgeGap
  onResolve: (gap: KnowledgeGap) => void
}

export function KnowledgeGapCard({ gap, onResolve }: KnowledgeGapCardProps) {
  return (
    <Card className="border-amber-200 bg-amber-50/50">
      <CardContent className="py-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="warning" className="text-xs">
                Asked {gap.attempts} time{gap.attempts !== 1 ? 's' : ''}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {new Date(gap.createdAt).toLocaleDateString()}
              </span>
            </div>

            <p className="font-medium text-foreground">{gap.question}</p>

            <p className="mt-2 text-sm text-amber-700">
              Guests asked this but I couldn&apos;t answer. Add an answer to help future guests.
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => onResolve(gap)}
            className="shrink-0"
          >
            <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add Answer
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
