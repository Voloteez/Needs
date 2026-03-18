/**
 * Generated Section Item Component
 *
 * Accordion item showing a generated section with inline editing.
 */

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { SvgIcon } from '@/utils/icons'
import { SectionBadge } from './SectionBadge'
import type { GeneratedGuideSection } from '@/types/aiGeneration'

interface GeneratedSectionItemProps {
  /** The generated section data */
  section: GeneratedGuideSection
  /** Whether this section is currently expanded */
  isExpanded: boolean
  /** Whether this section is included (checked) */
  isIncluded: boolean
  /** Callback when expand/collapse is toggled */
  onToggleExpand: () => void
  /** Callback when content is edited */
  onContentChange: (content: string) => void
  /** Callback when include checkbox changes */
  onIncludeChange: (included: boolean) => void
  /** Optional callback to regenerate this section */
  onRegenerate?: () => void
}

const SECTION_LABELS: Record<string, string> = {
  welcome: 'Welcome Message',
  rules: 'House Rules',
  manual: 'House Manual',
  checkin: 'Check-in Instructions',
  checkout: 'Check-out Instructions',
  accommodation: 'Accommodation',
}

const SECTION_ICONS: Record<string, string> = {
  welcome: 'house',
  rules: 'shield',
  manual: 'clipboard',
  checkin: 'key',
  checkout: 'exit',
  accommodation: 'house',
}

export function GeneratedSectionItem({
  section,
  isExpanded,
  isIncluded,
  onToggleExpand,
  onContentChange,
  onIncludeChange,
  onRegenerate,
}: GeneratedSectionItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState(section.content)

  const handleContentBlur = () => {
    setIsEditing(false)
    if (editedContent !== section.content) {
      onContentChange(editedContent)
    }
  }

  const status = section.needsInput ? 'needs-input' : 'generated'
  const label = SECTION_LABELS[section.section]
  const icon = SECTION_ICONS[section.section]

  return (
    <div className="border border-border rounded-xl overflow-hidden bg-white">
      {/* Header */}
      <div
        className={cn(
          'flex items-center gap-3 p-4 cursor-pointer transition-colors',
          isExpanded ? 'bg-muted/30' : 'hover:bg-muted/20'
        )}
        onClick={onToggleExpand}
      >
        {/* Checkbox */}
        <input
          type="checkbox"
          checked={isIncluded}
          onChange={(e) => {
            e.stopPropagation()
            onIncludeChange(e.target.checked)
          }}
          className="w-4 h-4 rounded border-border text-primary focus:ring-primary/30"
        />

        {/* Icon + Title */}
        <div className="flex-1 flex items-center gap-2.5">
          <SvgIcon name={icon || 'clipboard'} size={20} color="#6B7280" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-foreground">{label}</h3>
            <p className="text-xs text-muted-foreground">
              {section.content.length} characters • Confidence: {Math.round(section.confidence * 100)}%
            </p>
          </div>
        </div>

        {/* Badge */}
        <SectionBadge status={status} />

        {/* Expand icon */}
        <svg
          className={cn('w-5 h-5 text-muted-foreground transition-transform', isExpanded && 'rotate-180')}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="p-4 pt-0 space-y-3">
          <div className="border-t border-border pt-4">
            {/* Inline editable content */}
            <div className="relative">
              <textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                onFocus={() => setIsEditing(true)}
                onBlur={handleContentBlur}
                className={cn(
                  'w-full min-h-[200px] px-3 py-2 rounded-lg border text-sm resize-y',
                  'focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition',
                  isEditing ? 'border-primary/50 bg-white' : 'border-border bg-slate-50/50'
                )}
                style={{ fontFamily: 'inherit', lineHeight: '1.6' }}
              />
              {!isEditing && (
                <div className="absolute top-2 right-2">
                  <span className="text-xs text-muted-foreground bg-white px-2 py-0.5 rounded border border-border">
                    Click to edit
                  </span>
                </div>
              )}
            </div>

            {/* Placeholders warning */}
            {section.placeholders && section.placeholders.length > 0 && (
              <div className="mt-3 p-3 rounded-lg bg-[#FFDFD4]/40 border border-[#FFDFD4]">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-[#0713FA] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-gray-800">Fill in these details:</p>
                    <ul className="mt-1 text-xs text-gray-700 space-y-0.5">
                      {section.placeholders.map((placeholder) => (
                        <li key={placeholder} className="font-mono">
                          [{placeholder}]
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => {
                setEditedContent(section.content)
                onContentChange(section.content)
              }}
              className="text-xs text-muted-foreground hover:text-foreground transition"
            >
              Reset to original
            </button>
            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-medium transition"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Regenerate
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
