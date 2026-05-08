/**
 * PhonePreview Component
 *
 * A realistic phone mockup frame that wraps guide content.
 * Designed to show how guest-facing content will look on mobile,
 * while still allowing inline editing by the host.
 *
 * Visual design:
 * - Rounded corners with device bezel simulation
 * - Status bar with time/battery
 * - "Edit Mode" toggle in the device toolbar
 * - Content scrolls independently inside the frame
 *
 * The key UX insight: when Edit Mode is OFF, content looks like a real
 * phone screen. When ON, editable regions gain hover affordances and
 * click-to-edit behavior. This preserves the preview fidelity while
 * making editability unmistakable when active.
 */

import * as React from 'react'
import { useState } from 'react'
import { cn } from '../../lib/utils'

// ---------------------------------------------------------------------------
// PhoneFrame - The device chrome wrapper
// ---------------------------------------------------------------------------

export interface PhonePreviewProps {
  /** Content rendered inside the phone screen */
  children: React.ReactNode
  /** Whether edit mode is active (editable blocks respond to clicks) */
  editMode?: boolean
  /** Toggle callback for edit mode */
  onEditModeChange?: (enabled: boolean) => void
  /** Optional title shown in the phone's nav bar */
  title?: string
  /** Additional className for the outer container */
  className?: string
  /** Height of the phone frame (default: 680px) */
  height?: number
}

export function PhonePreview({
  children,
  editMode = false,
  onEditModeChange,
  title = 'Guest Guide',
  className,
  height = 680,
}: PhonePreviewProps) {
  return (
    <div
      className={cn(
        'relative mx-auto w-[375px] select-none',
        className,
      )}
    >
      {/* Device frame */}
      <div
        className={cn(
          'relative overflow-hidden rounded-[3rem] border-[8px]',
          'bg-black shadow-2xl',
          'transition-shadow duration-300',
          editMode
            ? 'border-primary/60 shadow-primary/10'
            : 'border-gray-800 shadow-black/20',
        )}
        style={{ height }}
      >
        {/* Status bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between bg-white px-6 pb-1 pt-3">
          <span className="text-xs font-semibold text-foreground">9:41</span>
          <div className="flex items-center gap-1.5">
            {/* Signal bars */}
            <svg className="h-3 w-3 text-foreground" viewBox="0 0 16 16" fill="currentColor">
              <rect x="1" y="11" width="2.5" height="4" rx="0.5" />
              <rect x="5" y="8" width="2.5" height="7" rx="0.5" />
              <rect x="9" y="5" width="2.5" height="10" rx="0.5" />
              <rect x="13" y="2" width="2.5" height="13" rx="0.5" />
            </svg>
            {/* WiFi */}
            <svg className="h-3 w-3 text-foreground" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 12.5a1 1 0 100 2 1 1 0 000-2zM4.354 9.354a5 5 0 017.292 0 .5.5 0 10.708-.708 6 6 0 00-8.708 0 .5.5 0 10.708.708zM2.232 7.232a8 8 0 0111.536 0 .5.5 0 10.708-.708 9 9 0 00-12.952 0 .5.5 0 10.708.708z" />
            </svg>
            {/* Battery */}
            <svg className="h-3 w-5 text-foreground" viewBox="0 0 22 12" fill="currentColor">
              <rect x="0" y="1" width="18" height="10" rx="2" stroke="currentColor" strokeWidth="1" fill="none" />
              <rect x="2" y="3" width="12" height="6" rx="1" />
              <rect x="19" y="4" width="2" height="4" rx="0.5" />
            </svg>
          </div>
        </div>

        {/* Navigation bar */}
        <div className="sticky top-8 z-20 flex items-center justify-between border-b border-border/40 bg-white/95 backdrop-blur-md px-4 py-2.5">
          <span className="text-sm font-semibold text-foreground">{title}</span>

          {/* Edit mode toggle */}
          {onEditModeChange && (
            <button
              onClick={() => onEditModeChange(!editMode)}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1',
                'text-xs font-medium',
                'transition-all duration-200 ease-out',
                editMode
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted',
              )}
            >
              <svg
                className="h-3 w-3"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11.333 2A1.886 1.886 0 0 1 14 4.667L5.333 13.333 2 14l.667-3.333L11.333 2z" />
              </svg>
              {editMode ? 'Editing' : 'Edit'}
            </button>
          )}
        </div>

        {/* Scrollable content area */}
        <div
          className={cn(
            'h-full overflow-y-auto bg-white',
            // Subtle background pattern in edit mode to differentiate from pure preview
            editMode && 'bg-[linear-gradient(to_bottom,transparent_0%,hsl(var(--primary)/0.01)_100%)]',
          )}
          style={{
            // Account for status bar + nav bar height
            height: `calc(100% - 72px)`,
            // Smooth scrolling
            scrollBehavior: 'smooth',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <div className="px-5 py-4">
            {children}
          </div>

          {/* Bottom safe area */}
          <div className="h-8" aria-hidden />
        </div>

        {/* Home indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 h-1 w-32 rounded-full bg-gray-800/20" aria-hidden />
      </div>

      {/* Edit mode indicator outside the phone */}
      {editMode && (
        <div
          className={cn(
            'absolute -bottom-8 left-1/2 -translate-x-1/2',
            'flex items-center gap-1.5',
            'text-xs text-primary font-medium',
            'animate-in fade-in-0 slide-in-from-bottom-1 duration-200',
          )}
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
          Click any text to edit
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// EditableSection - A section wrapper for use inside PhonePreview
// ---------------------------------------------------------------------------

export interface EditableSectionProps {
  /** Section content */
  children: React.ReactNode
  /** Whether this section is in edit mode (inherits from PhonePreview) */
  editMode?: boolean
  /** Visual separator above this section */
  showDivider?: boolean
  /** Additional className */
  className?: string
}

export function EditableSection({
  children,
  editMode = false,
  showDivider = false,
  className,
}: EditableSectionProps) {
  return (
    <div
      className={cn(
        'relative py-3',
        showDivider && 'border-t border-border/30 mt-3',
        editMode && [
          'rounded-xl -mx-1 px-1',
          'transition-colors duration-200',
        ],
        className,
      )}
    >
      {children}
    </div>
  )
}
