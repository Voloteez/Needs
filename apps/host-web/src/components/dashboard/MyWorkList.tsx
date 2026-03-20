import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { PropertyWithGuide } from '@/types'

/** D365-style list: "My Work" header + date groups + rows with avatar, name, description, badge. Selected row = light blue highlight. */

function LinkIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('w-4 h-4', className)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('w-4 h-4', className)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('w-4 h-4', className)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function formatDate(updatedAt: string | undefined): string {
  if (!updatedAt) return ''
  const d = new Date(updatedAt)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 86400000) return 'Today'
  if (diff < 604800000) return 'This week'
  if (diff < 1209600000) return '2 weeks ago'
  return '3 weeks ago'
}

function formatDateShort(updatedAt: string | undefined): string {
  if (!updatedAt) return ''
  return new Date(updatedAt).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function getGuideLink(property: PropertyWithGuide): string | null {
  const code = (property as PropertyWithGuide & { accessCode?: string }).accessCode ?? property.guestLinkCode ?? property.id
  if (!code) return null
  return `${window.location.protocol}//${window.location.hostname}:3001/${code}`
}

export function MyWorkList({
  properties,
  selectedId,
  onSelect,
}: {
  properties: PropertyWithGuide[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const [copiedPropertyId, setCopiedPropertyId] = useState<string | null>(null)
  const groups = new Map<string, PropertyWithGuide[]>()
  properties.forEach((p) => {
    const group = formatDate(p.updatedAt ?? p.createdAt)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group)!.push(p)
  })
  const orderedGroups = ['Today', 'This week', '2 weeks ago', '3 weeks ago'].filter((g) => groups.has(g))

  const handleCopyLink = (e: React.MouseEvent, property: PropertyWithGuide) => {
    e.stopPropagation()
    const url = getGuideLink(property)
    if (!url) return
    navigator.clipboard.writeText(url)
    setCopiedPropertyId(property.id)
    setTimeout(() => setCopiedPropertyId(null), 2000)
  }

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#F3F4F6]">
      <div className="shrink-0 px-4 py-3 border-b border-gray-200 bg-[#F3F4F6]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2 className="text-base font-semibold text-gray-900">My Work</h2>
          <div className="flex items-center gap-1">
            <button type="button" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 border border-gray-300 bg-white" aria-label="Refresh">
              <RefreshIcon />
            </button>
            <button type="button" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 border border-gray-300 bg-white" aria-label="Calendar">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
            </button>
            <button type="button" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 border border-gray-300 bg-white" aria-label="Search">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-auto px-2 py-2">
        {orderedGroups.map((groupLabel) => (
          <div key={groupLabel} className="mb-4">
            <div className="flex items-center gap-2 px-2 py-1.5">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-500">{groupLabel}</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            <div className="space-y-1">
              {(groups.get(groupLabel) ?? []).map((property) => {
                const isSelected = selectedId === property.id
                const name = property.displayName || property.name
                const imageUrl = property.photos?.[0] || property.photoUrl
                const sections = property.guideSections ?? []
                const filled = sections.filter((s) => s.hasContent).length
                const total = sections.length
                const score = total > 0 ? Math.round((filled / total) * 100) : 0
                const badgeColor =
                  score >= 80
                    ? 'bg-[#E7F3FF] text-[#0713FA]'
                    : score >= 50
                      ? 'bg-[#E7F3FF]/70 text-[#0713FA]'
                      : 'bg-[#FFDFD4] text-gray-800'

                const guideUrl = getGuideLink(property)
                const showTick = copiedPropertyId === property.id

                return (
                  <div
                    key={property.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(property.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(property.id) } }}
                    className={cn(
                      'w-full text-left flex flex-col px-3 py-3 rounded-2xl transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[#E7F3FF] border border-[#0713FA]/30'
                        : 'bg-white hover:bg-[#F3F4F6] border border-transparent'
                    )}
                  >
                    {/* Single row: avatar, text, link button (same height as name), score */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 shrink-0 flex items-center justify-center">
                        {imageUrl ? (
                          <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5z" />
                          </svg>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{name || 'Unnamed property'}</p>
                        <p className="text-xs text-gray-500 truncate">Guest guide · {total > 0 ? `${filled}/${total} sections` : 'Setup'}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">{formatDateShort(property.updatedAt ?? property.createdAt)}</p>
                        <span className="inline-block mt-1 text-[10px] font-medium text-gray-600 bg-gray-300 px-1.5 py-0.5 rounded">Property</span>
                      </div>
                      {guideUrl ? (
                        <button
                          type="button"
                          onClick={(e) => handleCopyLink(e, property)}
                          className={cn(
                            'w-8 h-8 rounded-full flex items-center justify-center transition-colors border border-gray-400 shrink-0 self-end',
                            showTick ? 'text-[#0713FA] bg-[#E7F3FF]' : 'text-gray-500 hover:bg-black/10 hover:text-gray-800'
                          )}
                          aria-label={showTick ? 'Link copied' : 'Copy guide link'}
                        >
                          {showTick ? <CheckIcon /> : <LinkIcon />}
                        </button>
                      ) : null}
                      <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 self-end', badgeColor)}>
                        {total > 0 ? score : '—'}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
