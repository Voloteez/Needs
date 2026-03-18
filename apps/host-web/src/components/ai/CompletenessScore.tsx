/**
 * Completeness Score Component
 *
 * Shows overall guide completeness with progress bar.
 */

import { cn } from '@/lib/utils'

interface CompletenessScoreProps {
  /** Score from 0-100 */
  score: number
  /** Number of sections needing input */
  itemsNeedingInput: number
  /** Optional custom className */
  className?: string
}

export function CompletenessScore({ score, itemsNeedingInput, className }: CompletenessScoreProps) {
  const isHigh = score >= 80
  const isMid = score >= 60
  const textClass = isHigh ? 'text-[#0713FA]' : isMid ? 'text-[#0713FA]' : 'text-slate-600'
  const barClass = isHigh ? 'bg-[#0713FA]' : isMid ? 'bg-[#E7F3FF]' : 'bg-[#FFDFD4]'

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-foreground">Guide Completeness</h4>
          <p className="text-xs text-muted-foreground">
            {itemsNeedingInput > 0 ? (
              <>
                {itemsNeedingInput} {itemsNeedingInput === 1 ? 'item' : 'items'} need your input
              </>
            ) : (
              'All sections complete!'
            )}
          </p>
        </div>
        <div className="text-right">
          <div className={cn('text-2xl font-bold', textClass)}>{score}%</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', barClass)}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  )
}
