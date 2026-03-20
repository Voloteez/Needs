import { useState } from 'react'
import { cn } from '@/lib/utils'
import { SectionIcon } from './SectionIcon'
import { PropertySlideshow } from './PropertySlideshow'
import type { PropertyWithGuide } from '@/types'

interface GuideListCardProps {
  property: PropertyWithGuide & { accessCode?: string }
  onEdit?: () => void
  onDelete?: (propertyId: string) => void
  index: number
}

export function GuideListCard({ property, onEdit, onDelete, index }: GuideListCardProps) {
  const [copied, setCopied] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isPublished = property.guideStatus === 'published'
  const filledCount = property.guideSections.filter((s) => s.hasContent).length
  const totalCount = property.guideSections.length
  const accessCode = property.accessCode || property.guestLinkCode

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!accessCode) return
    const url = `${window.location.protocol}//${window.location.hostname}:3001/${accessCode}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handlePreview = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!accessCode) return
    window.open(`http://${window.location.hostname}:3001/${accessCode}`, '_blank')
  }

  const createdDate = property.createdAt
    ? new Date(property.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  return (
    <div
      className="group flex rounded-xl border border-border/60 bg-white transition-all duration-200 hover:border-border hover:shadow-sm animate-in"
      style={{ animationDelay: `${200 + index * 80}ms` }}
    >
      {/* Left: thumbnail + content */}
      <div className="flex flex-1 gap-6 p-5 min-w-0">
        {/* Inset thumbnail */}
        <div
          onClick={() => onEdit?.()}
          className="relative w-72 h-56 shrink-0 rounded-lg overflow-hidden bg-muted cursor-pointer ring-1 ring-black/[0.06] shadow-sm"
        >
          {property.photos && property.photos.length > 0 ? (
            <PropertySlideshow
              photos={property.photos}
              alt={property.displayName || property.name}
            />
          ) : property.photoUrl ? (
            <img
              src={property.photoUrl}
              alt={property.displayName || property.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted/50 to-muted">
              <svg className="h-8 w-8 text-muted-foreground/20" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={0.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M18 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75z" />
              </svg>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col min-w-0 py-1">
          {/* Title */}
          <h3
            onClick={() => onEdit?.()}
            className="text-lg font-semibold text-foreground leading-snug truncate cursor-pointer hover:text-primary transition-colors"
          >
            {property.displayName || property.name}
          </h3>

          {/* Date + location line */}
          <p className="text-sm text-muted-foreground mt-1">
            {[
              createdDate,
              [property.addressCity, property.addressCountry].filter(Boolean).join(', '),
            ].filter(Boolean).join(' · ')}
          </p>

          {/* Section list */}
          <div className="flex flex-wrap gap-1.5 mt-4">
            {property.guideSections.map((section) => (
              <div
                key={section.sectionId}
                className={cn(
                  'flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-lg border transition-colors',
                  section.hasContent
                    ? 'bg-primary/5 border-primary/20 text-foreground/80'
                    : 'bg-transparent border-dashed border-border/60 text-muted-foreground/35',
                )}
              >
                <div className={cn(
                  'w-5 h-5 rounded-md flex items-center justify-center shrink-0',
                  section.hasContent ? 'bg-primary/15' : 'bg-muted/60',
                )}>
                  <SectionIcon sectionId={section.sectionId} className={cn('w-3 h-3', section.hasContent ? 'text-primary' : 'text-muted-foreground/25')} />
                </div>
                <span className="text-[11px] font-semibold">{section.label}</span>
              </div>
            ))}
          </div>

          {/* Progress */}
          <div className="mt-auto pt-3 flex items-center gap-3">
            <div className="h-1.5 w-28 bg-primary/10 rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-700',
                  property.guideCompleteness >= 80 ? 'bg-primary'
                    : property.guideCompleteness >= 50 ? 'bg-primary/70'
                    : 'bg-primary/30',
                )}
                style={{ width: `${property.guideCompleteness}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{filledCount}/{totalCount} sections</span>
            {accessCode && (
              <span className="font-mono text-[11px] font-semibold text-primary/60 tracking-wider bg-primary/5 px-2 py-0.5 rounded">
                {accessCode}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: action column */}
      <div className="flex flex-col justify-center gap-1 border-l border-border/40 shrink-0 px-4 py-3">
        <button
          onClick={handlePreview}
          className="flex items-center gap-3 px-2 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <span className="w-9 h-9 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
          </span>
          Preview
        </button>
        <button
          onClick={handleCopyLink}
          className={cn(
            'flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors',
            copied ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <span className={cn(
            'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
            copied ? 'bg-primary/10' : 'bg-primary/5',
          )}>
            {copied ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.54a4.5 4.5 0 00-1.242-7.244l-4.5-4.5a4.5 4.5 0 00-6.364 6.364L4.35 8.87" />
              </svg>
            )}
          </span>
          {copied ? 'Copied!' : 'Share Link'}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onEdit?.() }}
          className="flex items-center gap-3 px-2 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <span className="w-9 h-9 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487z" />
            </svg>
          </span>
          Edit
        </button>
        {confirmDelete ? (
          <div className="flex items-center gap-2 px-2 py-2">
            <button
              onClick={(e) => { e.stopPropagation(); onDelete?.(property.id); setConfirmDelete(false) }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors"
            >
              Confirm
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setConfirmDelete(false) }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); setConfirmDelete(true) }}
            className="flex items-center gap-3 px-2 py-2 rounded-lg text-sm text-red-400 hover:text-red-600 transition-colors"
          >
            <span className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
            </span>
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
