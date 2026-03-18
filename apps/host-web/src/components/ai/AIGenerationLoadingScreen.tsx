/**
 * AI Generation Loading Screen
 *
 * Shows progress while AI generates guide content.
 */

import { cn } from '@/lib/utils'
import type { AIGenerationProgress } from '@/types/aiGeneration'

interface AIGenerationLoadingScreenProps {
  /** Current generation progress */
  progress: AIGenerationProgress
  /** Whether the loading screen is visible */
  isVisible: boolean
}

export function AIGenerationLoadingScreen({ progress, isVisible }: AIGenerationLoadingScreenProps) {
  if (!isVisible) return null

  return (
    <div className="fixed inset-0 bg-white z-[110] flex items-center justify-center">
      <div className="max-w-md w-full px-6">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            {/* Spinning ring */}
            <div className="w-20 h-20 rounded-full border-4 border-slate-200 border-t-primary animate-spin" />
            {/* AI Sparkle */}
            <div className="absolute inset-0 flex items-center justify-center">
              <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 22.5l-.394-1.933a2.25 2.25 0 00-1.423-1.423L13 18l1.683-.144a2.25 2.25 0 001.423-1.423l.394-1.933.394 1.933a2.25 2.25 0 001.423 1.423L20 18l-1.933.144a2.25 2.25 0 00-1.423 1.423z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold text-center text-foreground mb-2">
          Generating Your Guide
        </h2>

        {/* Status message */}
        <p className="text-center text-muted-foreground mb-6">
          {progress.message}
        </p>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full bg-primary rounded-full transition-all duration-300 ease-out',
                progress.step === 'error' && 'bg-red-500'
              )}
              style={{ width: `${progress.progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{progress.progress}%</span>
            {progress.currentSection && (
              <span className="capitalize">
                {progress.currentSection.replace('-', ' ')}
              </span>
            )}
          </div>
        </div>

        {/* Steps indicator */}
        <div className="mt-8 space-y-2">
          {[
            { key: 'initializing', label: 'Analyzing property' },
            { key: 'analyzing', label: 'Understanding details' },
            { key: 'generating', label: 'Writing content' },
            { key: 'validating', label: 'Validating quality' },
            { key: 'complete', label: 'Finalizing' },
          ].map((step, index) => {
            const isActive = progress.step === step.key
            const isComplete = ['initializing', 'analyzing', 'generating', 'validating', 'complete'].indexOf(progress.step) > index

            return (
              <div key={step.key} className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all',
                    isComplete
                      ? 'bg-primary border-primary text-white'
                      : isActive
                      ? 'border-primary text-primary'
                      : 'border-slate-200 text-slate-400'
                  )}
                >
                  {isComplete ? (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <span className="text-xs font-semibold">{index + 1}</span>
                  )}
                </div>
                <span
                  className={cn(
                    'text-sm transition-colors',
                    isComplete || isActive ? 'text-foreground font-medium' : 'text-muted-foreground'
                  )}
                >
                  {step.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Helper text */}
        <p className="mt-8 text-center text-xs text-muted-foreground">
          This usually takes 30-60 seconds. Please don't close this window.
        </p>
      </div>
    </div>
  )
}
