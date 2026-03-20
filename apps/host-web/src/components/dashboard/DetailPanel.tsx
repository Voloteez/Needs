import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { SectionIcon } from './SectionIcon'
import type { PropertyWithGuide, Escalation } from '@/types'

function sectionIconId(sectionId: string): string {
  if (sectionId === 'houseManual') return 'manual'
  if (sectionId === 'houseRules') return 'rules'
  return sectionId.toLowerCase()
}

/** D365-style detail panel: action bar, header, process bar, tabs, white rounded cards. */
function formatAlertDate(iso: string): string {
  const d = new Date(iso)
  const day = d.getDate()
  const month = d.toLocaleDateString('en-GB', { month: 'short' })
  const year = d.getFullYear()
  const time = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })
  return `${day} ${month} ${year} ${time}`
}

export function DetailPanel({
  property,
  escalations = [],
  onOpenGuide,
}: {
  property: PropertyWithGuide
  escalations?: Escalation[]
  onOpenGuide: () => void
}) {
  const [activeTab, setActiveTab] = useState<'summary' | 'details' | 'related'>('summary')
  const [guestAccessCopied, setGuestAccessCopied] = useState(false)
  const navigate = useNavigate()
  const name = property.displayName || property.name
  const guideUrl = property.guestLinkCode
    ? `${window.location.protocol}//${window.location.hostname}:3001/${property.guestLinkCode}`
    : null
  const qrCodeSrc = property.qrCodeUrl || (property.guestLinkCode
    ? `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(guideUrl!)}`
    : null)

  const handleCopyGuestAccess = () => {
    if (!guideUrl) return
    navigator.clipboard.writeText(guideUrl)
    setGuestAccessCopied(true)
    setTimeout(() => setGuestAccessCopied(false), 2000)
  }

  const handleDownloadQr = async () => {
    if (!qrCodeSrc) return
    try {
      const res = await fetch(qrCodeSrc, { mode: 'cors' })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `guest-guide-qr-${property.guestLinkCode || property.id}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      window.open(qrCodeSrc, '_blank')
    }
  }
  const sections = property.guideSections ?? []
  const filledCount = sections.filter((s) => s.hasContent).length
  const totalCount = sections.length
  const progress = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#F3F4F6] overflow-auto">
      {/* Action bar */}
      <div className="shrink-0 flex items-center gap-2 px-4 py-2 border-b border-gray-200 bg-[#F3F4F6]">
        {['Save', 'New', 'Delete', 'Refresh'].map((label) => (
          <button
            key={label}
            type="button"
            className="px-3 py-1.5 rounded-2xl text-xs font-medium bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          >
            {label}
          </button>
        ))}
        <button type="button" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 ml-auto border border-gray-400">
          <span className="text-lg leading-none">⋯</span>
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-4 space-y-4 bg-[#F3F4F6]">
        {/* Header card */}
        <div className="rounded-xl p-4 bg-white shadow-sm border border-gray-200">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full overflow-hidden bg-gray-200 shrink-0">
              {property.photos?.[0] || property.photoUrl ? (
                <img src={property.photos?.[0] || property.photoUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <svg className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5z" />
                  </svg>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-semibold text-gray-900">{name || 'Unnamed property'}</h1>
              <p className="text-sm text-gray-500">Guest guide</p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-600">
                <span>Status: {property.guideStatus === 'published' ? 'Published' : 'Draft'}</span>
                <span>Progress: {filledCount}/{totalCount} sections</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {(['summary', 'details', 'related'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-4 py-2.5 text-sm font-medium rounded-t-lg capitalize',
                activeTab === tab ? 'bg-gray-800 text-white' : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Summary: three side-by-side boxes (Contact, Up Next, Lead Score) + Alerts */}
        {activeTab === 'summary' && (
          <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Box 1: Property / Contact */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 min-h-[200px] flex flex-col">
              <h3 className="text-base font-bold text-gray-900 mb-4">Property</h3>
              <dl className="space-y-4 text-sm flex-1">
                <div>
                  <dt className="text-gray-500 font-medium text-xs uppercase tracking-wide">Address</dt>
                  <dd className="text-gray-900 mt-1 text-base">{[property.addressStreet, property.addressCity, property.addressCountry].filter(Boolean).length ? [property.addressStreet, property.addressCity, property.addressCountry].filter(Boolean).join(', ') : '—'}</dd>
                </div>
                <div>
                  <dt className="text-gray-500 font-medium text-xs uppercase tracking-wide">Guest link</dt>
                  <dd className="text-gray-900 mt-1 text-base font-mono truncate">{property.guestLinkCode ? `/${property.guestLinkCode}` : '—'}</dd>
                </div>
                {/* Guest App Access: two cards */}
                <div className="pt-3 border-t border-gray-100 space-y-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-500 font-medium text-xs uppercase tracking-wide">Guest App Access</span>
                    <button type="button" className="w-4 h-4 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600" aria-label="Info">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                      </svg>
                    </button>
                  </div>
                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={handleCopyGuestAccess}
                      className="rounded-xl bg-[#E7F3FF] border border-[#0713FA]/30 p-3 text-left flex items-center gap-3 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                      disabled={!guideUrl}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">Click here to copy guest app access message</p>
                        <p className="text-xs text-gray-600 mt-0.5 truncate">
                          {guestAccessCopied ? 'Copied!' : guideUrl ? `${new URL(guideUrl).host}${new URL(guideUrl).pathname}` : 'No property selected'}
                        </p>
                      </div>
                      <span className="shrink-0 w-9 h-9 rounded-lg border-2 border-gray-400 flex items-center justify-center" aria-hidden>
                        <svg className="w-4 h-4 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadQr}
                      className="rounded-xl bg-[#E7F3FF] border border-[#0713FA]/30 p-3 text-left flex flex-col gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                      disabled={!qrCodeSrc}
                    >
                      <p className="text-sm font-medium text-gray-800">Click to download QR code</p>
                      {qrCodeSrc ? (
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0">
                          <img src={qrCodeSrc} alt="QR code for guest guide" className="w-full h-full object-contain" />
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500">No QR code available</p>
                      )}
                    </button>
                  </div>
                </div>
              </dl>
            </div>

            {/* Box 2: Up Next */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 min-h-[200px] flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-base font-bold text-gray-900">Up Next</h3>
                <button type="button" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 border border-gray-400" aria-label="Refresh">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                </button>
              </div>
              <p className="text-xs text-gray-500 mb-3">Complete your guest guide</p>
              <div className="rounded-xl bg-[#E7F3FF] border border-[#0713FA]/30 p-3 mb-3 flex-shrink-0">
                <p className="text-sm font-semibold text-gray-900">Complete guide sections</p>
                <p className="text-xs text-gray-600 mt-0.5">Step 1. Fill in WiFi, check-in, and key info</p>
                <div className="flex gap-2 mt-3">
                  <button type="button" onClick={onOpenGuide} className="px-3 py-2 rounded-2xl text-xs font-medium bg-[#0713FA] text-white hover:opacity-90">
                    Open guide
                  </button>
                  <button type="button" className="px-3 py-2 rounded-2xl text-xs font-medium border border-gray-200 text-gray-700 hover:bg-gray-50">
                    Mark complete
                  </button>
                </div>
              </div>
              <div className="flex-1 space-y-2 min-h-0">
                {sections.filter((s) => !s.hasContent).slice(0, 3).map((s) => (
                  <div key={s.sectionId} className="py-2 border-t border-gray-100">
                    <p className="text-sm font-medium text-gray-900">{s.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">To fill</p>
                  </div>
                ))}
                {sections.filter((s) => !s.hasContent).length === 0 && totalCount > 0 && (
                  <div className="py-2 border-t border-gray-100">
                    <p className="text-xs text-gray-500">All sections complete</p>
                  </div>
                )}
              </div>
            </div>

            {/* Box 3: Guide progress — clean pill ring, no overlap, smooth stroke */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 min-h-[200px] flex flex-col">
              <h3 className="text-base font-bold text-gray-900 mb-4">Guide progress</h3>
              <div className="flex items-center gap-4 flex-shrink-0">
                <div className="relative shrink-0 w-[140px] h-[64px]">
                  <svg
                    className="w-full h-full block"
                    viewBox="0 0 140 64"
                    fill="none"
                    aria-hidden
                    style={{ shapeRendering: 'geometricPrecision' }}
                  >
                    {/* Pill path: inset so stroke doesn’t clip; pathLength for accurate progress */}
                    <path
                      d="M 36 10 H 104 A 22 22 0 0 1 126 32 A 22 22 0 0 1 104 54 H 36 A 22 22 0 0 1 14 32 A 22 22 0 0 1 36 10 Z"
                      fill="none"
                      stroke="#e5e7eb"
                      strokeWidth={3.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={100}
                      strokeDasharray="1.6 1.6"
                    />
                    {progress > 0 && (
                      <path
                        d="M 36 10 H 104 A 22 22 0 0 1 126 32 A 22 22 0 0 1 104 54 H 36 A 22 22 0 0 1 14 32 A 22 22 0 0 1 36 10 Z"
                        fill="none"
                        stroke="#0713FA"
                        strokeWidth={3.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        pathLength={100}
                        {...(progress >= 100
                          ? {}
                          : { strokeDasharray: `${Math.max(0.25, progress)} ${100 - Math.max(0.25, progress)}` })}
                      />
                    )}
                  </svg>
                  {/* Content inset so badge doesn’t touch the ring */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-2">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-gray-900 tabular-nums tracking-tight">{progress}</span>
                        <span className="text-sm font-medium text-gray-600">
                          Grade {progress >= 90 ? 'A' : progress >= 70 ? 'B' : progress >= 50 ? 'C' : 'D'}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-medium text-gray-800 bg-[#FFDFD4]/90 shadow-sm">
                        → Steady
                      </span>
                    </div>
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 mt-0.5">{filledCount}/{totalCount} sections</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-gray-700 flex-1">
                {sections.slice(0, 6).map((s) => (
                  <li key={s.sectionId} className="flex items-center gap-2">
                    <span className={s.hasContent ? 'text-[#0713FA]' : 'text-gray-400'}>▸</span>
                    {s.label} {s.hasContent ? 'Done' : 'To fill'}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onOpenGuide}
                className="mt-4 w-full py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                Open guide
              </button>
            </div>
          </div>

          {/* Alerts: big box with 2x3 grid */}
            <div className="mt-6 w-full">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-gray-900">Alerts</h3>
                  <button type="button" className="w-5 h-5 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100" aria-label="Info">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                    </svg>
                  </button>
                </div>
                <button type="button" onClick={() => navigate('/escalations')} className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline">
                  View All
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {escalations.length === 0 ? (
                  <div className="col-span-full bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center text-gray-500 text-sm">
                    No alerts for this property.
                  </div>
                ) : (
                  escalations.map((e) => (
                    <div
                      key={e.id}
                      className={cn(
                        'bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-col min-h-[120px] relative',
                        e.status === 'pending' && 'ring-1 ring-red-200',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-gray-900 flex-1 line-clamp-2 min-w-0">
                          {e.triggerMessageContent || 'No message'}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {e.status === 'pending' && (
                            <span className="w-2 h-2 rounded-full bg-red-500" aria-hidden />
                          )}
                          <p className="text-xs text-gray-400 whitespace-nowrap">
                            {formatAlertDate(e.createdAt)}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {e.propertyName || property.displayName || property.name} {e.guestName}
                      </p>
                      <div className="mt-auto pt-3 flex justify-end">
                        <span
                          className={cn(
                            'inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium',
                            e.status === 'pending'
                              ? 'bg-[#0713FA] text-white'
                              : 'bg-gray-100 text-gray-600',
                          )}
                        >
                          {e.status === 'pending' ? 'Unresolved' : 'Resolved'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'details' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Sections</h3>
            <ul className="space-y-2">
              {sections.map((section) => (
                <li key={section.sectionId}>
                  <div className={cn('flex items-center gap-2 py-2 px-2 rounded-lg', section.hasContent ? 'bg-[#E7F3FF]' : 'bg-gray-50')}>
                    <div className={cn('w-7 h-7 rounded-md flex items-center justify-center shrink-0', section.hasContent ? 'bg-[#0713FA]/20' : 'bg-gray-200')}>
                      <SectionIcon sectionId={sectionIconId(section.sectionId)} className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-medium flex-1">{section.label}</span>
                    {section.hasContent ? <span className="text-xs text-[#0713FA] font-medium">Done</span> : <span className="text-xs text-gray-500">To fill</span>}
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" onClick={onOpenGuide} className="mt-4 w-full py-2.5 rounded-xl text-sm font-medium bg-[#0713FA] text-white hover:opacity-90">
              {filledCount >= totalCount && totalCount > 0 ? 'View or edit guide' : 'Complete guide'}
            </button>
          </div>
        )}

        {activeTab === 'related' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Related</h3>
            <p className="text-sm text-gray-500">Escalations and activity for this property.</p>
            <button type="button" onClick={() => navigate('/escalations')} className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline">
              View escalations →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
