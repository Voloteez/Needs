/**
 * EditableGuidePreview
 *
 * Composes PhonePreview + EditableBlock + EditableHeading into a
 * complete, interactive phone mockup of the guest guide.
 *
 * This is the right-panel component that solves the discoverability
 * problem: hosts immediately see the Edit toggle in the phone chrome,
 * and every text block responds to hover/click when editing is active.
 *
 * Usage:
 *   <EditableGuidePreview
 *     sections={guideSections}
 *     onSectionChange={(id, field, value) => updateSection(id, field, value)}
 *   />
 */

import { useState, useCallback } from 'react'
import { PhonePreview, EditableSection } from '@/components/ui/phone-preview'
import { EditableBlock, EditableHeading, AIBadge } from '@/components/ui/editable-block'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GuideSection {
  id: string
  title: string
  content: string
  icon?: string
  isAIGenerated?: boolean
  isEdited?: boolean
}

interface EditableGuidePreviewProps {
  /** The guide sections to render in the phone preview */
  sections: GuideSection[]
  /** Called when a section field is modified */
  onSectionChange: (sectionId: string, field: 'title' | 'content', value: string) => void
  /** Property name shown in the phone nav bar */
  propertyName?: string
  /** Additional className for the outer wrapper */
  className?: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function EditableGuidePreview({
  sections,
  onSectionChange,
  propertyName = 'Guest Guide',
  className,
}: EditableGuidePreviewProps) {
  const [editMode, setEditMode] = useState(false)
  const [activeSection, setActiveSection] = useState<string | null>(null)

  const handleEditStart = useCallback((sectionId: string) => {
    setActiveSection(sectionId)
  }, [])

  const handleEditEnd = useCallback(() => {
    setActiveSection(null)
  }, [])

  return (
    <div className={cn('relative', className)}>
      {/* First-time hint -- shown when edit mode is OFF and no section has been edited */}
      {!editMode && sections.every((s) => !s.isEdited) && (
        <div
          className={cn(
            'absolute -top-10 left-1/2 -translate-x-1/2 z-10',
            'flex items-center gap-2 rounded-full',
            'bg-primary/5 border border-primary/10',
            'px-4 py-2 text-xs text-primary font-medium',
            'animate-in fade-in-0 slide-in-from-top-2 duration-300',
            'whitespace-nowrap',
          )}
        >
          <svg
            className="h-4 w-4 text-primary/70"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M11.333 2A1.886 1.886 0 0 1 14 4.667L5.333 13.333 2 14l.667-3.333L11.333 2z" />
          </svg>
          Tap "Edit" to customize your guide content
        </div>
      )}

      <PhonePreview
        title={propertyName}
        editMode={editMode}
        onEditModeChange={setEditMode}
      >
        {/* Welcome hero area */}
        <div className="mb-4 rounded-2xl bg-gradient-to-br from-primary/5 to-primary/[0.02] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-primary/60 mb-1">
            Welcome to
          </p>
          <EditableHeading
            value={propertyName}
            onChange={(v) => {
              // Property name editing would be handled at a higher level
              // This is here to show the pattern
            }}
            level="h1"
            readOnly={!editMode}
          />
        </div>

        {/* Guide sections */}
        {sections.map((section, index) => (
          <EditableSection
            key={section.id}
            editMode={editMode}
            showDivider={index > 0}
          >
            <EditableHeading
              value={section.title}
              onChange={(v) => onSectionChange(section.id, 'title', v)}
              level="h2"
              readOnly={!editMode}
            />

            <div className="mt-2">
              <EditableBlock
                value={section.content}
                onChange={(v) => onSectionChange(section.id, 'content', v)}
                isAIGenerated={section.isAIGenerated}
                isEdited={section.isEdited}
                readOnly={!editMode}
                placeholder="Add content for this section..."
                minHeight={60}
                onEditStart={() => handleEditStart(section.id)}
                onEditEnd={handleEditEnd}
              />
            </div>
          </EditableSection>
        ))}

        {/* AI disclaimer footer */}
        <div className="mt-6 rounded-xl bg-muted/30 border border-border/30 p-3">
          <div className="flex items-start gap-2">
            <svg
              className="h-4 w-4 text-muted-foreground/50 shrink-0 mt-0.5"
              viewBox="0 0 16 16"
              fill="currentColor"
            >
              <path d="M8 1l1.286 3.953h4.157L10.078 7.39l1.287 3.953L8 8.905l-3.365 2.438L5.922 7.39 2.557 4.953h4.157L8 1z" />
            </svg>
            <p className="text-[10px] text-muted-foreground/60 leading-relaxed">
              Content generated by AI from your property details.
              {editMode
                ? ' Click any section to customize it.'
                : ' Tap Edit to make changes.'}
            </p>
          </div>
        </div>
      </PhonePreview>
    </div>
  )
}
