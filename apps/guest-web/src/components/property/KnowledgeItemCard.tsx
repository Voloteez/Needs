import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { KnowledgeItem } from '@/types'

const categoryLabels: Record<string, string> = {
  critical: 'Critical',
  amenity: 'Amenity',
  local: 'Local',
  house_rules: 'House Rules',
  other: 'Other',
}

const categoryColors: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  amenity: 'bg-blue-100 text-blue-800 border-blue-200',
  local: 'bg-green-100 text-green-800 border-green-200',
  house_rules: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  other: 'bg-gray-100 text-gray-800 border-gray-200',
}

interface KnowledgeItemCardProps {
  item: KnowledgeItem
  onEdit: (item: KnowledgeItem) => void
  onDelete: (item: KnowledgeItem) => void
}

export function KnowledgeItemCard({ item, onEdit, onDelete }: KnowledgeItemCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const isAnswered = item.answer !== null

  return (
    <Card className={cn(
      'transition-all',
      !isAnswered && 'border-orange-200 bg-orange-50/50'
    )}>
      <CardContent className="py-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            {/* Question */}
            <div className="flex items-center gap-2 mb-2">
              <span className={cn(
                'px-2 py-0.5 text-xs font-medium rounded border',
                categoryColors[item.category]
              )}>
                {categoryLabels[item.category]}
              </span>
              {item.isRequired && (
                <Badge variant="destructive" className="text-xs">Required</Badge>
              )}
              {item.source === 'escalation' && (
                <Badge variant="secondary" className="text-xs">From Guest</Badge>
              )}
            </div>

            <p className="font-medium text-foreground">{item.question}</p>

            {/* Answer */}
            {isAnswered ? (
              <div className="mt-2">
                <p className={cn(
                  'text-sm text-muted-foreground',
                  !isExpanded && 'line-clamp-2'
                )}>
                  {item.answer}
                </p>
                {item.answer && item.answer.length > 150 && (
                  <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="text-xs text-primary mt-1 hover:underline"
                  >
                    {isExpanded ? 'Show less' : 'Show more'}
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-orange-600 italic">
                No answer provided yet
              </p>
            )}

            {/* Usage stats */}
            {item.timesUsed > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Used {item.timesUsed} time{item.timesUsed !== 1 ? 's' : ''}
                {item.lastUsedAt && ` · Last used ${new Date(item.lastUsedAt).toLocaleDateString()}`}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(item)}
              className="h-8 w-8 p-0"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </Button>
            {!item.isRequired && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(item)}
                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
