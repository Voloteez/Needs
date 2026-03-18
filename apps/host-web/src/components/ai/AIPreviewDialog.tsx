/**
 * AI Preview Dialog Component
 *
 * Modal dialog showing AI-generated guide content with inline editing.
 */

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { CompletenessScore } from './CompletenessScore'
import { GeneratedSectionItem } from './GeneratedSectionItem'
import type { AIGenerationResult, SectionEdit, GuideSectionType } from '@/types/aiGeneration'

interface AIPreviewDialogProps {
  /** The AI generation result to preview */
  result: AIGenerationResult
  /** Whether the dialog is open */
  isOpen: boolean
  /** Callback when user clicks "Apply to Guide" */
  onApply: (edits: SectionEdit[]) => void
  /** Callback when user clicks "Cancel" */
  onCancel: () => void
  /** Optional callback to regenerate a specific section */
  onRegenerateSection?: (section: GuideSectionType) => void
}

export function AIPreviewDialog({
  result,
  isOpen,
  onApply,
  onCancel,
  onRegenerateSection,
}: AIPreviewDialogProps) {
  // Track which sections are expanded
  const [expandedSections, setExpandedSections] = useState<Set<GuideSectionType>>(
    new Set(result.sections.map((s) => s.section))
  )

  // Track edited content per section
  const [edits, setEdits] = useState<Map<GuideSectionType, string>>(
    new Map(result.sections.map((s) => [s.section, s.content]))
  )

  // Track which sections are included
  const [includedSections, setIncludedSections] = useState<Set<GuideSectionType>>(
    new Set(result.sections.map((s) => s.section))
  )

  if (!isOpen) return null

  const toggleExpand = (section: GuideSectionType) => {
    setExpandedSections((prev) => {
      const next = new Set(prev)
      if (next.has(section)) {
        next.delete(section)
      } else {
        next.add(section)
      }
      return next
    })
  }

  const handleContentChange = (section: GuideSectionType, content: string) => {
    setEdits((prev) => new Map(prev).set(section, content))
  }

  const handleIncludeChange = (section: GuideSectionType, included: boolean) => {
    setIncludedSections((prev) => {
      const next = new Set(prev)
      if (included) {
        next.add(section)
      } else {
        next.delete(section)
      }
      return next
    })
  }

  const handleApply = () => {
    const sectionEdits: SectionEdit[] = result.sections.map((section) => ({
      section: section.section,
      content: edits.get(section.section) || section.content,
      included: includedSections.has(section.section),
    }))
    onApply(sectionEdits)
  }

  const itemsNeedingInput = result.sections.filter((s) => s.needsInput).length

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[110] animate-in fade-in duration-200"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 pointer-events-none">
        <div
          className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col pointer-events-auto animate-in zoom-in-95 fade-in duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-border">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h2 className="text-xl font-bold text-foreground mb-1">Review Your Generated Guide</h2>
                <p className="text-sm text-muted-foreground">
                  AI has created content for your guest guide. Review each section and make any edits before
                  applying.
                </p>
              </div>
              <button
                onClick={onCancel}
                className="p-2 -mr-2 -mt-2 rounded-lg hover:bg-muted transition"
                aria-label="Close"
              >
                <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Completeness Score */}
            <div className="mt-4">
              <CompletenessScore score={result.completenessScore} itemsNeedingInput={itemsNeedingInput} />
            </div>
          </div>

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <div className="space-y-3">
              {result.sections.map((section) => (
                <GeneratedSectionItem
                  key={section.section}
                  section={section}
                  isExpanded={expandedSections.has(section.section)}
                  isIncluded={includedSections.has(section.section)}
                  onToggleExpand={() => toggleExpand(section.section)}
                  onContentChange={(content) => handleContentChange(section.section, content)}
                  onIncludeChange={(included) => handleIncludeChange(section.section, included)}
                  onRegenerate={onRegenerateSection ? () => onRegenerateSection(section.section) : undefined}
                />
              ))}
            </div>

            {/* AI Disclaimer */}
            <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1 text-xs text-slate-600">
                  <p className="font-medium mb-1">AI-Generated Content</p>
                  <p>
                    This content was generated by AI based on your property details. Please review carefully and
                    add any missing information (WiFi passwords, check-in codes, etc.). You own all rights to
                    the final content.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border bg-slate-50/50">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {includedSections.size} of {result.sections.length} sections will be applied
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={onCancel}
                  className="px-4 py-2 rounded-lg border border-border hover:bg-white text-sm font-medium transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApply}
                  disabled={includedSections.size === 0}
                  className={cn(
                    'px-6 py-2 rounded-lg text-sm font-semibold transition shadow-sm',
                    includedSections.size === 0
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-primary text-white hover:bg-primary/90'
                  )}
                >
                  Apply to Guide
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
