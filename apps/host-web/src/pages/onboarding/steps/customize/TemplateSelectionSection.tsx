import { cn } from '@/lib/utils'
import { TEMPLATE_REGISTRY } from '@/templates/registry'
import type { OnboardingCustomization } from '../../types'

interface TemplateSelectionSectionProps {
  customization: OnboardingCustomization
  onChange: (updates: Partial<OnboardingCustomization>) => void
}

const LAYOUT_ICONS: Record<string, React.ReactNode> = {
  'modern-essential': (
    <svg className="h-8 w-8" fill="none" viewBox="0 0 32 32" stroke="currentColor" strokeWidth={1.2}>
      <rect x="4" y="4" width="24" height="10" rx="2" />
      <rect x="4" y="18" width="11" height="6" rx="1.5" />
      <rect x="17" y="18" width="11" height="6" rx="1.5" />
      <line x1="4" y1="28" x2="28" y2="28" strokeLinecap="round" />
    </svg>
  ),
  'warm-cozy': (
    <svg className="h-8 w-8" fill="none" viewBox="0 0 32 32" stroke="currentColor" strokeWidth={1.2}>
      <rect x="4" y="4" width="24" height="8" rx="2" />
      <rect x="4" y="15" width="24" height="5" rx="1.5" />
      <rect x="4" y="23" width="24" height="5" rx="1.5" />
    </svg>
  ),
  'minimalist': (
    <svg className="h-8 w-8" fill="none" viewBox="0 0 32 32" stroke="currentColor" strokeWidth={1.2}>
      <rect x="6" y="4" width="20" height="6" rx="2" />
      <line x1="6" y1="15" x2="26" y2="15" strokeLinecap="round" />
      <line x1="6" y1="20" x2="20" y2="20" strokeLinecap="round" />
      <line x1="6" y1="25" x2="26" y2="25" strokeLinecap="round" />
    </svg>
  ),
  'classic-clean': (
    <svg className="h-8 w-8" fill="none" viewBox="0 0 32 32" stroke="currentColor" strokeWidth={1.2}>
      <rect x="4" y="4" width="24" height="7" rx="2" />
      <rect x="4" y="14" width="24" height="4" rx="1.5" />
      <rect x="4" y="21" width="24" height="4" rx="1.5" />
      <rect x="4" y="28" width="16" height="0" rx="0" strokeLinecap="round" />
    </svg>
  ),
  'glass-grid': (
    <svg className="h-8 w-8" fill="none" viewBox="0 0 32 32" stroke="currentColor" strokeWidth={1.2}>
      <rect x="4" y="4" width="11" height="11" rx="2" />
      <rect x="17" y="4" width="11" height="11" rx="2" />
      <rect x="4" y="17" width="11" height="11" rx="2" />
      <rect x="17" y="17" width="11" height="11" rx="2" />
    </svg>
  ),
}

export function TemplateSelectionSection({ customization, onChange }: TemplateSelectionSectionProps) {
  const handleTemplateSelect = (templateId: string) => {
    const template = TEMPLATE_REGISTRY.find((t) => t.id === templateId)
    if (template) {
      onChange({
        templateId,
        colorOverrides: {},
        background: { ...customization.background, color: template.colorScheme.sectionBg },
      })
    }
  }

  const selectedId = customization.templateId === 'custom' ? null : customization.templateId

  return (
    <div className="p-3 rounded-xl border border-border bg-muted/20">
      <h3 className="text-sm font-semibold text-foreground mb-0.5">Template</h3>
      <p className="text-xs text-muted-foreground mb-2.5">Choose a layout for your guest guide.</p>
      <div className="grid grid-cols-2 gap-2">
        {TEMPLATE_REGISTRY.map((template) => {
          const isSelected = selectedId === template.id
          return (
            <button
              key={template.id}
              type="button"
              onClick={() => handleTemplateSelect(template.id)}
              className={cn(
                'relative p-3 rounded-lg border-2 text-left transition-all group',
                isSelected
                  ? 'border-primary bg-primary/5 shadow-sm'
                  : 'border-border hover:border-foreground/20 bg-background hover:bg-muted/30'
              )}
            >
              {isSelected && (
                <div className="absolute top-2 right-2">
                  <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              )}

              {/* Layout icon */}
              <div className={cn(
                'h-12 w-full rounded-lg flex items-center justify-center mb-2 transition-colors',
                isSelected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground group-hover:text-foreground',
              )}>
                {LAYOUT_ICONS[template.id] || LAYOUT_ICONS['modern-essential']}
              </div>

              <p className="text-xs font-semibold text-foreground">{template.name}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{template.description}</p>

              {/* Color dots */}
              <div className="flex gap-1 mt-2">
                <div className="h-3 w-3 rounded-full border border-white shadow-sm" style={{ backgroundColor: `hsl(${template.colorScheme.primary})` }} />
                <div className="h-3 w-3 rounded-full border border-white shadow-sm" style={{ backgroundColor: `hsl(${template.colorScheme.accent})` }} />
                <div className="h-3 w-3 rounded-full border border-white shadow-sm" style={{ backgroundColor: `hsl(${template.colorScheme.heroBg})` }} />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
