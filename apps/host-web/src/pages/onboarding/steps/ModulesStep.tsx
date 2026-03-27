import type { OnboardingState, GuideModuleId } from '../types'

interface ModulesStepProps {
  state: OnboardingState
  onToggleModule: (id: GuideModuleId) => void
  onUpdateModuleData: (id: GuideModuleId, data: Record<string, unknown>) => void
  onReorderModule: (id: GuideModuleId, direction: 'up' | 'down') => void
}

export function ModulesStep({ state, onToggleModule, onUpdateModuleData, onReorderModule }: ModulesStepProps) {
  const enabledModules = state.modules.filter(m => m.enabled).sort((a, b) => a.order - b.order)
  const disabledModules = state.modules.filter(m => !m.enabled)

  return (
    <div className="px-6 py-8">
      <h2 className="text-xl font-semibold mb-2">Guide Modules</h2>
      <p className="text-muted-foreground mb-6">Choose which sections to include in your guest guide.</p>
      <div className="space-y-2">
        {[...enabledModules, ...disabledModules].map((mod) => (
          <div
            key={mod.id}
            className="flex items-center justify-between rounded-xl border border-border/50 bg-white px-4 py-3"
          >
            <span className="text-sm font-medium capitalize">{mod.id.replace(/-/g, ' ')}</span>
            <button
              onClick={() => onToggleModule(mod.id)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                mod.enabled
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {mod.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
