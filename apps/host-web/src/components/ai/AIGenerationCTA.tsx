/**
 * AI Generation CTA Component
 *
 * Call-to-action button/card to trigger AI guide generation after Airbnb import.
 */

interface AIGenerationCTAProps {
  /** Callback when user clicks "Generate with AI" */
  onGenerate: () => void
  /** Optional custom className */
  className?: string
}

export function AIGenerationCTA({ onGenerate, className }: AIGenerationCTAProps) {
  return (
    <div className={className}>
      <div className="rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-start gap-4">
          {/* AI Icon */}
          <div className="shrink-0">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 22.5l-.394-1.933a2.25 2.25 0 00-1.423-1.423L13 18l1.683-.144a2.25 2.25 0 001.423-1.423l.394-1.933.394 1.933a2.25 2.25 0 001.423 1.423L20 18l-1.933.144a2.25 2.25 0 00-1.423 1.423z"
                />
              </svg>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h3 className="text-lg font-bold text-foreground mb-1 flex items-center gap-2">
                  Generate Your Guide with AI
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary text-white">NEW</span>
                </h3>
                <p className="text-sm text-muted-foreground">
                  Let AI create professional guide content from your Airbnb listing in seconds.
                </p>
              </div>
            </div>

            {/* Benefits list */}
            <ul className="space-y-1.5 mb-4">
              {[
                'Welcome message personalized with your details',
                'House rules expanded and professionally written',
                'House manual generated from your amenities',
                'Check-in/check-out templates with placeholders',
              ].map((benefit, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                  <svg className="w-4 h-4 text-[#0713FA] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  {benefit}
                </li>
              ))}
            </ul>

            {/* CTA Button */}
            <button
              onClick={onGenerate}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-primary hover:bg-primary/90 text-white font-semibold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 group"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                />
              </svg>
              Generate with AI
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>

            {/* Fine print */}
            <p className="mt-3 text-xs text-muted-foreground">
              Takes 30-60 seconds • You can review and edit everything before applying
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
