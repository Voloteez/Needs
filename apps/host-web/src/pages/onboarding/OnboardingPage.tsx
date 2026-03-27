import { cn } from '@/lib/utils'
import { useOnboardingState, INITIAL_STATE } from './hooks'
import { useDraftPersistence } from './hooks/useDraftPersistence'
import { buildPreviewGuide } from './utils/guideBuilder'

import { AddPropertyWithAI } from './steps/AddPropertyWithAI'
import { CustomizeStep } from './steps/CustomizeStep'
import { ModulesStep } from './steps/ModulesStep'
import { GuideReviewStep } from './steps/GuideReviewStep'

// Re-export for backward compatibility
export { buildPreviewGuide }

export function OnboardingPage() {
  const {
    state,
    setState,
    isSubmitting,
    submitError,
    updateProperty,
    updateCustomization,
    toggleModule,
    updateModuleData,
    handleAIGenerated,
    reorderModule,
    canGoNext,
    goNext,
    goBack,
    goToStep,
    handleFinish,
  } = useOnboardingState()

  const { resumedFromDraft, discardDraft } = useDraftPersistence({
    state,
    initialState: INITIAL_STATE,
    onStateChange: setState,
  })

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden">
      {/* Draft resume banner */}
      {resumedFromDraft && (
        <div className="mx-8 mt-1 flex items-center gap-3 rounded-xl bg-blue-50 border border-blue-100 px-4 py-2.5">
          <svg className="h-4 w-4 text-blue-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-[13px] text-blue-700 font-medium">
            Continuing from your saved draft — <strong>{state.property.name}</strong>
          </span>
          <button
            onClick={discardDraft}
            className="ml-auto text-[12px] text-blue-400 hover:text-blue-600 font-medium transition-colors"
          >
            Start over
          </button>
        </div>
      )}

      <main className="flex-1 w-full flex flex-col min-h-0">
        {state.step === 1 && (
          <AddPropertyWithAI
            state={state}
            onChange={updateProperty}
            onAIGenerated={handleAIGenerated}
            onAutoFinish={() => goToStep(4)}
          />
        )}
        {state.step === 2 && <CustomizeStep state={state} onCustomizationChange={updateCustomization} />}
        {state.step === 3 && (
          <ModulesStep
            state={state}
            onToggleModule={toggleModule}
            onUpdateModuleData={updateModuleData}
            onReorderModule={reorderModule}
          />
        )}
        {state.step === 4 && (
          <GuideReviewStep
            state={state}
            onContinue={handleFinish}
            isSubmitting={isSubmitting}
            onUpdateModuleData={updateModuleData}
          />
        )}

        {/* Navigation — hidden on step 1 (wizard has its own nav) and step 4 (review has its own buttons) */}
        <div className={cn(
          'flex items-center justify-between mx-6 mt-8 pt-6 border-t border-border/50',
          (state.step === 1 || state.step === 4) && 'hidden',
        )}>
          <button
            onClick={goBack}
            disabled={state.step === 1}
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground transition disabled:opacity-0"
          >
            <span className="flex items-center gap-1.5">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
              Back
            </span>
          </button>

          {state.step < 3 ? (
            <button
              onClick={goNext}
              disabled={!canGoNext()}
              className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            >
              <span className="flex items-center gap-1.5">
                Next
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              {submitError && (
                <p className="text-sm text-destructive">{submitError}</p>
              )}
              <button
                onClick={handleFinish}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-success text-white text-sm font-semibold hover:bg-success/90 transition disabled:opacity-60 shadow-sm"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Creating...
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    Finish Setup
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
