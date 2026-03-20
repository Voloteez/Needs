import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { PropertyWithGuide } from '@/types'

interface PropertyListViewProps {
  properties: PropertyWithGuide[]
  onSelectProperty: (id: string) => void
  selectedIds: string[]
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('w-4 h-4', className)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('w-3.5 h-3.5 shrink-0', className)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  )
}

function formatLocation(property: PropertyWithGuide): string {
  const parts: string[] = []
  if (property.addressCity) parts.push(property.addressCity)
  if (property.addressState && property.addressState !== property.addressCity) parts.push(property.addressState)
  if (property.addressCountry) parts.push(property.addressCountry)
  if (parts.length > 0) return parts.join(', ')
  if (property.addressStreet) return property.addressStreet
  return ''
}

export function PropertyListView({ properties, onSelectProperty, selectedIds }: PropertyListViewProps) {
  return (
    <div className="h-full min-h-0 flex flex-col bg-white px-4 py-5">
        {/* Header: fixed at top */}
        <div className="shrink-0">
          <p className="text-xs text-[#9ca3af] mb-1">Guest guides</p>
          <div className="flex items-center justify-between gap-2 mb-1">
            <h1 className="text-lg font-bold text-[#1a1a2e] tracking-tight truncate">Available properties</h1>
            <button type="button" className="p-1.5 rounded-lg text-[#6b7280] hover:bg-[#e5e7eb] hover:text-[#374151] transition-colors shrink-0" aria-label="Refresh">
              <RefreshIcon />
            </button>
          </div>
          <div className="flex items-center gap-2 text-sm mb-4">
            <span className="text-[#374151]">
              {properties.length === 0
                ? 'No guides yet'
                : properties.length === 1
                  ? '1 guest guide'
                  : `${properties.length} guest guides`}
            </span>
          </div>
        </div>

        {/* List body: scrollable, fills remaining height */}
        <div className="flex-1 min-h-0 overflow-auto flex flex-col gap-1.5">
          {properties.map((property) => {
            const isSelected = selectedIds.includes(property.id)
            const name = property.displayName || property.name
            const imageUrl = property.photos?.[0] || property.photoUrl

            const location = formatLocation(property)

            return (
              <div
                key={property.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectProperty(property.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectProperty(property.id) } }}
                className={cn(
                  'w-full text-left px-3 py-4 transition-colors rounded-lg grid grid-cols-[auto_auto_1fr] gap-x-3 gap-y-1.5 items-start cursor-pointer',
                  isSelected ? 'bg-[#E7F3FF] text-[#0713FA]' : 'bg-[#F3F4F6] hover:bg-white text-[#1a1a2e]',
                )}
              >
                <div className="flex items-center self-center row-span-2" onClick={(e) => e.stopPropagation()}>
                  <label className={cn(
                    'flex items-center justify-center w-5 h-5 cursor-pointer rounded-md border-2 shrink-0 flex-shrink-0 transition-colors',
                    isSelected ? 'border-[#1a1a2e] bg-[#e5e7eb]' : 'border-[#9ca3af] bg-white',
                  )}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onSelectProperty(property.id)}
                      className="sr-only"
                      aria-label={`Select ${name || property.id}`}
                    />
                    {isSelected && (
                      <svg className="w-3 h-3 text-[#1a1a2e] pointer-events-none" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </label>
                </div>
                <div className={cn('w-14 h-14 rounded-lg overflow-hidden bg-[#e5e7eb] shrink-0 flex items-center justify-center self-center', location && 'row-span-2')}>
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <svg className="w-6 h-6 text-[#9ca3af]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008H12.75V8.25zm0 2.25h.008v.008H12.75V10.5z" />
                    </svg>
                  )}
                </div>
                <span className="text-sm font-normal min-w-0 text-[#1a1a2e] break-words line-clamp-2 -mt-0.5">
                  {name || property.id.slice(0, 8)}
                </span>
                {location ? (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <PinIcon className="text-[#6b7280] shrink-0" />
                    <span className="text-sm text-[#6b7280] truncate">{location}</span>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
    </div>
  )
}
