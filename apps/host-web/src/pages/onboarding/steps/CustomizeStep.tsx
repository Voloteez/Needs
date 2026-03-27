import type { OnboardingState, OnboardingCustomization } from '../types'

interface CustomizeStepProps {
  state: OnboardingState
  onCustomizationChange: (updates: Partial<OnboardingCustomization>) => void
}

export function CustomizeStep({ state, onCustomizationChange }: CustomizeStepProps) {
  return (
    <div className="px-6 py-8">
      <h2 className="text-xl font-semibold mb-2">Customize Your Guide</h2>
      <p className="text-muted-foreground mb-6">Personalize the look and feel of your digital guide.</p>
      <div className="rounded-2xl border border-border/50 bg-muted/20 p-8 text-center text-muted-foreground">
        Customization options coming soon
      </div>
    </div>
  )
}
