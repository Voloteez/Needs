/**
 * EditableBlock Component
 *
 * A text block that communicates "AI-generated, but yours to edit."
 * Designed for the phone preview panel where hosts review guide content.
 *
 * Visual Design Principles:
 * - Resting state: polished preview with subtle editability cues
 * - Hover state: border highlight + pencil icon slides in
 * - Active/editing state: smooth transition to inline textarea
 * - Focus ring uses primary color for consistency with design system
 *
 * Accessibility:
 * - WCAG AA contrast on all text (4.5:1 minimum)
 * - Keyboard navigable: Tab to focus, Enter to edit, Escape to cancel
 * - aria-label describes the editable region
 * - Focus-visible ring for keyboard users
 */

import * as React from 'react'
import { useState, useRef, useEffect, useCallback } from 'react'
import { cn } from '../../lib/utils'

// ---------------------------------------------------------------------------
// AIBadge - "AI Generated" indicator with edit affordance
// ---------------------------------------------------------------------------

export interface AIBadgeProps {
  /** Whether the content has been manually edited */
  isEdited?: boolean
  /** Optional click handler to trigger editing */
  onEditClick?: () => void
  className?: string
}

export function AIBadge({ isEdited, onEditClick, className }: AIBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1',
        'text-[11px] font-medium tracking-wide',
        'transition-all duration-200 ease-out',
        'select-none',
        isEdited
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
          : 'bg-violet-50 text-violet-600 border border-violet-200/60',
        onEditClick && 'cursor-pointer hover:shadow-sm active:scale-[0.97]',
        className,
      )}
      onClick={onEditClick}
      role={onEditClick ? 'button' : undefined}
      tabIndex={onEditClick ? 0 : undefined}
      onKeyDown={
        onEditClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onEditClick()
              }
            }
          : undefined
      }
    >
      {/* Sparkle icon for AI, check for edited */}
      {isEdited ? (
        <svg
          className="h-3 w-3"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M13.25 4.75l-7.5 7.5-3-3" />
        </svg>
      ) : (
        <svg
          className="h-3 w-3"
          viewBox="0 0 16 16"
          fill="currentColor"
        >
          <path d="M8 1l1.286 3.953h4.157L10.078 7.39l1.287 3.953L8 8.905l-3.365 2.438L5.922 7.39 2.557 4.953h4.157L8 1z" />
        </svg>
      )}

      <span>{isEdited ? 'Edited' : 'AI Generated'}</span>

      {/* Edit pencil affordance -- only shown when not yet edited */}
      {onEditClick && !isEdited && (
        <>
          <span className="mx-0.5 h-3 w-px bg-violet-200" aria-hidden />
          <span className="text-violet-500 font-semibold">Edit</span>
        </>
      )}
    </span>
  )
}

// ---------------------------------------------------------------------------
// EditableBlock - The core editable content container
// ---------------------------------------------------------------------------

export interface EditableBlockProps {
  /** The text content to display/edit */
  value: string
  /** Called when user finishes editing (on blur or Enter in single-line mode) */
  onChange: (value: string) => void
  /** Section label shown above the block */
  label?: string
  /** Whether this content was AI-generated */
  isAIGenerated?: boolean
  /** Whether the content has been manually edited from the AI original */
  isEdited?: boolean
  /** Placeholder text shown when value is empty */
  placeholder?: string
  /** Minimum height of the editing textarea */
  minHeight?: number
  /** Maximum height before scrolling */
  maxHeight?: number
  /** Additional className for the outer wrapper */
  className?: string
  /** Whether this block is read-only (disables editing) */
  readOnly?: boolean
  /** Called when editing begins */
  onEditStart?: () => void
  /** Called when editing ends */
  onEditEnd?: () => void
}

export function EditableBlock({
  value,
  onChange,
  label,
  isAIGenerated = false,
  isEdited = false,
  placeholder = 'Click to add content...',
  minHeight = 80,
  maxHeight = 400,
  className,
  readOnly = false,
  onEditStart,
  onEditEnd,
}: EditableBlockProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [isHovered, setIsHovered] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const blockRef = useRef<HTMLDivElement>(null)

  // Sync draft when external value changes (e.g. AI regeneration)
  useEffect(() => {
    if (!editing) {
      setDraft(value)
    }
  }, [value, editing])

  // Auto-resize textarea to fit content
  const autoResize = useCallback(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${Math.min(Math.max(ta.scrollHeight, minHeight), maxHeight)}px`
  }, [minHeight, maxHeight])

  // Focus textarea when entering edit mode
  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus()
      // Place cursor at the end
      const len = textareaRef.current.value.length
      textareaRef.current.setSelectionRange(len, len)
      autoResize()
    }
  }, [editing, autoResize])

  const startEditing = () => {
    if (readOnly) return
    setEditing(true)
    onEditStart?.()
  }

  const finishEditing = () => {
    setEditing(false)
    if (draft !== value) {
      onChange(draft)
    }
    onEditEnd?.()
  }

  const cancelEditing = () => {
    setEditing(false)
    setDraft(value)
    onEditEnd?.()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      cancelEditing()
    }
    // Cmd/Ctrl+Enter to save
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      finishEditing()
    }
  }

  return (
    <div
      ref={blockRef}
      className={cn('group relative', className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Header: Label + AI Badge */}
      {(label || isAIGenerated) && (
        <div className="mb-2 flex items-center justify-between">
          {label && (
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {label}
            </span>
          )}
          {isAIGenerated && (
            <AIBadge
              isEdited={isEdited}
              onEditClick={readOnly ? undefined : startEditing}
            />
          )}
        </div>
      )}

      {/* Content area */}
      {editing ? (
        /* ── Editing State ── */
        <div
          className={cn(
            'relative rounded-xl border-2 border-primary/40 bg-white',
            'shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]',
            'transition-all duration-200 ease-out',
            'animate-in fade-in-0 zoom-in-[0.99] duration-150',
          )}
        >
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              autoResize()
            }}
            onBlur={finishEditing}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={cn(
              'w-full resize-none rounded-xl border-0 bg-transparent',
              'px-4 py-3 text-sm leading-relaxed text-foreground',
              'placeholder:text-muted-foreground/50',
              'focus:outline-none focus:ring-0',
              'font-[inherit]',
            )}
            style={{ minHeight, maxHeight }}
            aria-label={label ? `Edit ${label}` : 'Edit content'}
          />

          {/* Save hint */}
          <div
            className={cn(
              'absolute bottom-2 right-3',
              'flex items-center gap-1.5',
              'text-[10px] text-muted-foreground/60',
              'select-none pointer-events-none',
            )}
          >
            <kbd className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px]">Esc</kbd>
            <span>cancel</span>
            <span className="mx-1">|</span>
            <kbd className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px]">
              {navigator.platform?.includes('Mac') ? 'Cmd' : 'Ctrl'}+Enter
            </kbd>
            <span>save</span>
          </div>
        </div>
      ) : (
        /* ── Display State ── */
        <div
          onClick={startEditing}
          onKeyDown={(e) => {
            if (!readOnly && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault()
              startEditing()
            }
          }}
          tabIndex={readOnly ? -1 : 0}
          role={readOnly ? undefined : 'button'}
          aria-label={
            readOnly
              ? label
              : label
                ? `Click to edit ${label}`
                : 'Click to edit'
          }
          className={cn(
            'relative rounded-xl border bg-white',
            'px-4 py-3 text-sm leading-relaxed text-foreground',
            'transition-all duration-200 ease-out',
            // Resting state: very subtle dashed border to hint editability
            readOnly
              ? 'border-transparent cursor-default'
              : [
                  'cursor-text',
                  'border-border/60',
                  // Hover: solid border, slight lift, pencil icon appears
                  'hover:border-primary/30 hover:shadow-sm hover:bg-primary/[0.015]',
                  // Focus-visible for keyboard navigation
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary/40',
                ],
          )}
        >
          {/* The actual content, with prose formatting */}
          <div className="whitespace-pre-wrap">
            {value || (
              <span className="text-muted-foreground/50 italic">{placeholder}</span>
            )}
          </div>

          {/* Pencil icon -- appears on hover, positioned top-right */}
          {!readOnly && (
            <div
              className={cn(
                'absolute -right-1 -top-1',
                'flex h-7 w-7 items-center justify-center',
                'rounded-full bg-white border border-border shadow-sm',
                'transition-all duration-200 ease-out',
                isHovered
                  ? 'opacity-100 scale-100 translate-y-0'
                  : 'opacity-0 scale-90 translate-y-1',
                'pointer-events-none',
              )}
              aria-hidden
            >
              <svg
                className="h-3.5 w-3.5 text-primary"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11.333 2A1.886 1.886 0 0 1 14 4.667L5.333 13.333 2 14l.667-3.333L11.333 2z" />
              </svg>
            </div>
          )}

          {/* Subtle "Click to edit" text -- appears only on hover, for first-time users */}
          {!readOnly && !value && (
            <div
              className={cn(
                'absolute inset-0 flex items-center justify-center',
                'transition-opacity duration-200',
                isHovered ? 'opacity-100' : 'opacity-0',
              )}
            >
              <span className="text-xs text-muted-foreground/60 font-medium">
                Click to add content
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// EditableHeading - For section titles in the preview
// ---------------------------------------------------------------------------

export interface EditableHeadingProps {
  value: string
  onChange: (value: string) => void
  level?: 'h1' | 'h2' | 'h3'
  className?: string
  readOnly?: boolean
}

export function EditableHeading({
  value,
  onChange,
  level = 'h2',
  className,
  readOnly = false,
}: EditableHeadingProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [isHovered, setIsHovered] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) setDraft(value)
  }, [value, editing])

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  const finish = () => {
    setEditing(false)
    if (draft.trim() && draft !== value) {
      onChange(draft.trim())
    } else {
      setDraft(value)
    }
  }

  const sizeClasses = {
    h1: 'text-xl font-bold',
    h2: 'text-lg font-semibold',
    h3: 'text-base font-semibold',
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === 'Enter') finish()
          if (e.key === 'Escape') {
            setDraft(value)
            setEditing(false)
          }
        }}
        className={cn(
          sizeClasses[level],
          'w-full border-0 border-b-2 border-primary/40 bg-transparent',
          'px-0 py-0.5 text-foreground',
          'focus:outline-none focus:ring-0',
          'animate-in fade-in-0 duration-150',
          className,
        )}
        aria-label={`Edit heading: ${value}`}
      />
    )
  }

  const Tag = level

  return (
    <Tag
      onClick={() => !readOnly && setEditing(true)}
      onKeyDown={(e) => {
        if (!readOnly && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          setEditing(true)
        }
      }}
      tabIndex={readOnly ? -1 : 0}
      role={readOnly ? undefined : 'button'}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        sizeClasses[level],
        'text-foreground',
        'transition-all duration-200',
        !readOnly && [
          'cursor-text',
          'rounded-md px-1 -mx-1 py-0.5',
          'hover:bg-primary/[0.04]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
        ],
        'relative inline-flex items-center gap-2',
        className,
      )}
    >
      {value}
      {/* Inline pencil for headings */}
      {!readOnly && (
        <svg
          className={cn(
            'h-3.5 w-3.5 text-muted-foreground/40 transition-all duration-200 shrink-0',
            isHovered ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-1',
          )}
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M11.333 2A1.886 1.886 0 0 1 14 4.667L5.333 13.333 2 14l.667-3.333L11.333 2z" />
        </svg>
      )}
    </Tag>
  )
}
