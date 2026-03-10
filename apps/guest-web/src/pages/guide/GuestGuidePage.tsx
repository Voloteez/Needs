/**
 * Guest Digital Guide Page
 *
 * Mobile-first digital guide with bottom tab navigation.
 * Designed for phone screens with 5 clean tabs.
 */

import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useGuestGuide } from '@/hooks/useGuide'
import { useRecommendations } from '@/hooks/useRecommendations'
import { contactHost } from '@/api/guestApi'
import { Skeleton } from '@/components/ui/skeleton'
import { RichText, highlightPlaceholders, InfoBadge } from '@/components/ui/rich-text'
import { SvgIcon, svgIconHtml, categoryIconName } from '@/utils/icons'
import type {
  DigitalGuide,
  ApplianceGuide,
  NearbyService,
} from '@/types/guide'
import type { Recommendation, RecommendationCategory } from '@/types/recommendations'

// ============================================================================
// Bottom Sheet Modal (shared shell for Getting There / How to Get Inside)
// ============================================================================

function BottomSheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-[60] flex flex-col">
      {/* Dimmed backdrop */}
      <div className="flex-shrink-0 h-[15%] bg-black/40" onClick={onClose} />
      {/* Sheet */}
      <div className="flex-1 bg-white rounded-t-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center px-5 py-4 border-b border-gray-200 flex-shrink-0">
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center">
            <svg className="w-5 h-5 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h2 className="flex-1 text-center font-bold text-[17px] text-gray-900 pr-8">{title}</h2>
        </div>
        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Tab Types
// ============================================================================

type TabId = 'home' | 'info' | 'map' | 'ai'

interface Tab {
  id: TabId
  label: string
  icon: React.ReactNode
}

const TABS: Tab[] = [
  {
    id: 'home',
    label: 'Home',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
      </svg>
    ),
  },
  {
    id: 'info',
    label: 'Info',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
      </svg>
    ),
  },
  {
    id: 'map',
    label: 'Map',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
      </svg>
    ),
  },
  {
    id: 'ai',
    label: 'CHAT',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
      </svg>
    ),
  },
]

// ============================================================================
// Bottom Tab Bar
// ============================================================================

function BottomTabs({
  activeTab,
  onSelect,
}: {
  activeTab: TabId
  onSelect: (id: TabId) => void
}) {
  return (
    <nav
      className="flex-shrink-0"
      style={{
        height: 80,
        backgroundColor: '#FFFFFF',
        borderTop: '1px solid #F1F5F9',
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
      }}
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id
        return (
          <button
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              height: '100%',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: isActive ? '#1A1A2E' : '#B0B0B8',
              transition: 'color 0.15s',
            }}
          >
            {tab.icon}
            <span style={{
              fontSize: 11,
              marginTop: 4,
              fontWeight: isActive ? 700 : 500,
              fontFamily: "'Outfit', sans-serif",
            }}>
              {tab.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}

// ============================================================================
// Home Tab — Full-screen hero with property photo + Get Started CTA
// ============================================================================

function HomeTab({ guide, onNavigate }: { guide: DigitalGuide; onNavigate: (tab: TabId) => void }) {
  const heroPhoto = guide.propertyPhotos?.[0] || guide.propertyPhotoUrl
  const allPhotos = guide.propertyPhotos && guide.propertyPhotos.length > 0
    ? guide.propertyPhotos
    : guide.propertyPhotoUrl ? [guide.propertyPhotoUrl] : []
  // Pick a photo for the image card in the 2x2 grid (bottom-right)
  const gridImagePhoto = allPhotos[1] || allPhotos[0]

  const font = "'Outfit', 'SF Pro Display', system-ui, sans-serif"

  return (
    <div style={{
      flex: 1,
      overflowY: 'auto',
      backgroundColor: '#F5F5F7',
      WebkitOverflowScrolling: 'touch',
    }}>
      {/* ── Header bar ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '24px 20px 10px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Home outline icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
          <span style={{ fontFamily: font, fontSize: 16, fontWeight: 700, color: '#1A1A2E', letterSpacing: '-0.01em' }}>
            NEEDS <span style={{ fontWeight: 400, color: '#71717A' }}>Digital Guide</span>
          </span>
        </div>
        {/* Bell icon with red notification dot */}
        <div style={{ position: 'relative', cursor: 'pointer' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
          <div style={{
            position: 'absolute', top: -1, right: -1,
            width: 8, height: 8, borderRadius: '50%',
            backgroundColor: '#EF4444',
            border: '1.5px solid #F5F5F7',
          }} />
        </div>
      </div>

      {/* ── Welcome Hero Card ── */}
      <div style={{ padding: '8px 16px 0' }}>
        <div
          onClick={() => onNavigate('info')}
          className="active:scale-[0.98] transition-transform"
          style={{
            position: 'relative',
            borderRadius: 26,
            overflow: 'hidden',
            height: 190,
            cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          {heroPhoto ? (
            <img
              src={heroPhoto}
              alt={guide.propertyName}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div style={{
              width: '100%', height: '100%',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            }} />
          )}
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0.05) 100%)',
          }} />
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0,
            padding: '20px 22px',
          }}>
            <h2 style={{
              fontFamily: font, fontSize: 24, fontWeight: 800,
              color: '#FFFFFF', margin: 0, lineHeight: 1.15,
            }}>
              Welcome Home
            </h2>
            <p style={{
              fontFamily: font, fontSize: 13, fontWeight: 400,
              color: 'rgba(255,255,255,0.85)', margin: '4px 0 0',
            }}>
              Key info for your complete stay,
            </p>
            <p style={{
              fontFamily: font, fontSize: 13, fontWeight: 400,
              color: 'rgba(255,255,255,0.7)', margin: '1px 0 0',
            }}>
              you can count on us.
            </p>
            {/* White button with black text and arrow */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              marginTop: 14, padding: '8px 18px',
              backgroundColor: '#FFFFFF',
              borderRadius: 24, cursor: 'pointer',
            }}>
              <span style={{ fontFamily: font, fontSize: 13, fontWeight: 600, color: '#1A1A2E' }}>
                Key info
              </span>
              <span style={{ fontSize: 14, color: '#1A1A2E', lineHeight: 1 }}>&rarr;</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2x2 Grid ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr',
        gap: 12, padding: '12px 16px 0',
      }}>
        {/* WiFi & Check-in — top left */}
        <div
          onClick={() => onNavigate('info')}
          className="active:scale-[0.97] transition-transform"
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 26,
            padding: '18px 16px',
            cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 130,
          }}
        >
          {/* WiFi icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={1.8} style={{ marginBottom: 14 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
          <div style={{ marginTop: 'auto' }}>
            <p style={{ fontFamily: font, fontSize: 15, fontWeight: 700, color: '#1A1A2E', margin: 0, lineHeight: 1.25 }}>
              WiFi & Check-in
            </p>
            <p style={{ fontFamily: font, fontSize: 12, fontWeight: 400, color: '#A0A0A8', margin: '5px 0 0', lineHeight: 1.4 }}>
              Keep your WiFi info or check-in details.
            </p>
          </div>
        </div>

        {/* House Rules — top right */}
        <div
          onClick={() => onNavigate('info')}
          className="active:scale-[0.97] transition-transform"
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 26,
            padding: '18px 16px',
            cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 130,
          }}
        >
          {/* Document icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={1.8} style={{ marginBottom: 14 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
          <div style={{ marginTop: 'auto' }}>
            <p style={{ fontFamily: font, fontSize: 15, fontWeight: 700, color: '#1A1A2E', margin: 0, lineHeight: 1.25 }}>
              House Rules
            </p>
            <p style={{ fontFamily: font, fontSize: 12, fontWeight: 400, color: '#A0A0A8', margin: '5px 0 0', lineHeight: 1.4 }}>
              Please read and respect our guidelines.
            </p>
          </div>
        </div>

        {/* Local Tips — bottom left */}
        <div
          onClick={() => onNavigate('map')}
          className="active:scale-[0.97] transition-transform"
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 26,
            padding: '18px 16px',
            cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 130,
          }}
        >
          {/* Paper plane / navigation icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={1.8} style={{ marginBottom: 14 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
          </svg>
          <div style={{ marginTop: 'auto' }}>
            <p style={{ fontFamily: font, fontSize: 15, fontWeight: 700, color: '#1A1A2E', margin: 0, lineHeight: 1.25 }}>
              Local Tips
            </p>
            <p style={{ fontFamily: font, fontSize: 12, fontWeight: 400, color: '#A0A0A8', margin: '5px 0 0', lineHeight: 1.4 }}>
              Enjoy your tips about your local area.
            </p>
          </div>
        </div>

        {/* Image Card — bottom right */}
        <div
          onClick={() => onNavigate('map')}
          className="active:scale-[0.97] transition-transform"
          style={{
            borderRadius: 26,
            overflow: 'hidden',
            cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            minHeight: 130,
          }}
        >
          {gridImagePhoto ? (
            <img src={gridImagePhoto} alt="Local area" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          ) : (
            <div style={{
              width: '100%', height: '100%', minHeight: 130,
              background: 'linear-gradient(135deg, #CDDDD3, #BACDC2)',
            }} />
          )}
        </div>
      </div>

      {/* ── CHAT Bar ── */}
      <div style={{ padding: '12px 16px 28px' }}>
        <div
          onClick={() => onNavigate('ai')}
          className="active:scale-[0.98] transition-transform"
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 26,
            padding: '18px 20px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            WebkitTapHighlightColor: 'transparent',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Speech bubble outline icon */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
            </svg>
            <div>
              <p style={{ fontFamily: font, fontSize: 16, fontWeight: 700, color: '#1A1A2E', margin: 0 }}>
                CHAT
              </p>
              <p style={{ fontFamily: font, fontSize: 12, fontWeight: 400, color: '#A0A0A8', margin: '2px 0 0' }}>
                Ask me anything, 24/7
              </p>
            </div>
          </div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8C8D0" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </div>
      </div>
    </div>
  )
}


// ============================================================================
// Essentials Tab (WiFi + Codes)
// ============================================================================

function EssentialsTab({ guide }: { guide: DigitalGuide }) {
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="space-y-6">
      {/* WiFi Card */}
      <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-5 text-white">
        <div className="flex items-center gap-2 mb-4">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
          <span className="font-bold text-lg">WiFi</span>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-blue-100 text-xs uppercase tracking-wide mb-1">Network</p>
            <div className="flex items-center justify-between bg-white/10 rounded-lg px-4 py-3">
              <span className="font-mono font-medium">{highlightPlaceholders(guide.essentials.wifi.networkName)}</span>
              <button
                onClick={() => copyToClipboard(guide.essentials.wifi.networkName, 'network')}
                className="p-1 hover:bg-white/20 rounded transition-colors"
              >
                {copied === 'network' ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div>
            <p className="text-blue-100 text-xs uppercase tracking-wide mb-1">Password</p>
            <div className="flex items-center justify-between bg-white/10 rounded-lg px-4 py-3">
              <span className="font-mono font-medium">
                {showPassword ? highlightPlaceholders(guide.essentials.wifi.password) : '••••••••••'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 hover:bg-white/20 rounded transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showPassword ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    )}
                  </svg>
                </button>
                <button
                  onClick={() => copyToClipboard(guide.essentials.wifi.password, 'password')}
                  className="p-1 hover:bg-white/20 rounded transition-colors"
                >
                  {copied === 'password' ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {guide.essentials.wifi.speed && (
            <p className="text-blue-100 text-sm">Speed: {guide.essentials.wifi.speed}</p>
          )}
        </div>
      </div>

      {/* WiFi Instructions / Tips */}
      {guide.essentials.wifi.instructions && (
        <div className="bg-white rounded-2xl border p-5">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            WiFi Details & Tips
          </h3>
          <RichText className="text-sm text-muted-foreground leading-relaxed">
            {guide.essentials.wifi.instructions}
          </RichText>
        </div>
      )}

      {/* Access Codes */}
      {guide.essentials.accessCodes && guide.essentials.accessCodes.length > 0 && (
        <div>
          <h3 className="font-bold mb-3">Access Codes</h3>
          <div className="space-y-2">
            {guide.essentials.accessCodes.map((code, i) => (
              <div key={i} className="bg-white rounded-xl border p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{code.name}</p>
                  {code.instructions && (
                    <p className="text-xs text-muted-foreground">{code.instructions}</p>
                  )}
                </div>
                <button
                  onClick={() => copyToClipboard(code.code, `code-${i}`)}
                  className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg transition-colors"
                >
                  <code className="font-mono font-bold">{code.code}</code>
                  {copied === `code-${i}` ? (
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Essential Items */}
      <div>
        <h3 className="font-bold mb-3">Find in Property</h3>
        <div className="grid grid-cols-2 gap-2">
          {guide.essentials.items.map((item, i) => (
            <div key={i} className="bg-white rounded-xl border p-3">
              <div className="flex items-center gap-2 mb-1">
                <SvgIcon name="clipboard" size={16} color="#6B7280" />
                <span className="font-medium text-sm">{item.name}</span>
              </div>
              <p className="text-xs text-muted-foreground">{item.location}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Manual Tab (Appliances)
// ============================================================================

function ManualTab({ guide }: { guide: DigitalGuide }) {
  const [expandedAppliance, setExpandedAppliance] = useState<string | null>(null)

  return (
    <div className="space-y-3">
      <h3 className="font-bold mb-1">How Things Work</h3>
      <p className="text-sm text-muted-foreground mb-4">Tap any item for instructions</p>

      {guide.houseManual.appliances.map((appliance) => (
        <ApplianceCard
          key={appliance.id}
          appliance={appliance}
          isExpanded={expandedAppliance === appliance.id}
          onToggle={() =>
            setExpandedAppliance(expandedAppliance === appliance.id ? null : appliance.id)
          }
        />
      ))}
    </div>
  )
}

function ApplianceCard({
  appliance,
  isExpanded,
  onToggle,
}: {
  appliance: ApplianceGuide
  isExpanded: boolean
  onToggle: () => void
}) {
  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-4 text-left"
      >
        <span className="text-2xl">{appliance.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="font-medium">{appliance.name}</p>
          {appliance.brandModel && (
            <p className="text-xs text-muted-foreground">{appliance.brandModel}</p>
          )}
        </div>
        <svg
          className={`w-5 h-5 text-muted-foreground transition-transform shrink-0 ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 border-t bg-slate-50">
          <div className="pt-4 space-y-3">
            <RichText className="text-sm">{appliance.instructions}</RichText>

            {appliance.tips && (
              <div className="bg-primary/10 rounded-lg p-3 border border-primary/20">
                <p className="text-xs font-medium text-primary mb-1">💡 Tip</p>
                <p className="text-sm">{appliance.tips}</p>
              </div>
            )}

            {appliance.mediaUrl && (
              <img
                src={appliance.mediaUrl}
                alt={appliance.name}
                className="w-full rounded-lg object-cover"
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Rules Tab (House Rules + Checkout)
// ============================================================================

function RulesTab({ guide }: { guide: DigitalGuide }) {
  const [checkedTasks, setCheckedTasks] = useState<Set<string>>(new Set())

  const toggleTask = (id: string) => {
    const newSet = new Set(checkedTasks)
    if (newSet.has(id)) newSet.delete(id)
    else newSet.add(id)
    setCheckedTasks(newSet)
  }

  return (
    <div className="space-y-6">
      {/* Quiet Hours */}
      {guide.houseRules.quietHours && (
        <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
          <div className="flex items-center gap-2 mb-1">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
            <span className="font-medium">Quiet Hours</span>
          </div>
          <p className="text-xl font-bold text-indigo-700">
            {guide.houseRules.quietHours.start} - {guide.houseRules.quietHours.end}
          </p>
        </div>
      )}

      {/* House Rules */}
      <div>
        <h3 className="font-bold mb-3">House Rules</h3>
        <div className="space-y-2">
          {guide.houseRules.rules.map((rule) => (
            <div
              key={rule.id}
              className={`flex items-center gap-3 p-3 rounded-xl ${
                rule.isStrict ? 'bg-red-50 border border-red-100' : 'bg-white border'
              }`}
            >
              <span className="text-xl">{rule.icon || '•'}</span>
              <span className="flex-1 text-sm">{rule.text}</span>
              {rule.isStrict && (
                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full shrink-0">
                  Strict
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Policies */}
      <div className="grid grid-cols-2 gap-2">
        {Object.entries({
          Smoking: guide.houseRules.policies.smoking,
          Pets: guide.houseRules.policies.pets,
          Parties: guide.houseRules.policies.parties,
          Guests: guide.houseRules.policies.additionalGuests,
        }).map(([label, policy]) => (
          <div
            key={label}
            className={`p-3 rounded-xl text-center ${
              policy.allowed ? 'bg-green-50 border border-green-100' : 'bg-red-50 border border-red-100'
            }`}
          >
            <span className={`text-lg ${policy.allowed ? 'text-green-600' : 'text-red-600'}`}>
              {policy.allowed ? '✓' : '✗'}
            </span>
            <p className="font-medium text-sm mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Checkout */}
      <div className="pt-4 border-t">
        <div className="flex items-center gap-3 bg-amber-50 rounded-xl p-4 border border-amber-100 mb-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
            <svg className="w-6 h-6 text-amber-700" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" /></svg>
          </div>
          <div>
            <p className="text-sm text-amber-700">Check-out by</p>
            <p className="text-xl font-bold text-amber-900">{guide.checkOut.time}</p>
          </div>
        </div>

        <h3 className="font-bold mb-3">Before You Leave</h3>
        <div className="space-y-2">
          {guide.checkOut.tasks.map((task) => (
            <button
              key={task.id}
              onClick={() => toggleTask(task.id)}
              className="w-full flex items-center gap-3 p-3 bg-white rounded-xl border text-left"
            >
              <div
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  checkedTasks.has(task.id)
                    ? 'bg-green-500 border-green-500 text-white'
                    : 'border-slate-300'
                }`}
              >
                {checkedTasks.has(task.id) && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span className={`flex-1 text-sm ${checkedTasks.has(task.id) ? 'line-through text-muted-foreground' : ''}`}>
                {task.task}
              </span>
              {task.required && !checkedTasks.has(task.id) && (
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full shrink-0">
                  Required
                </span>
              )}
            </button>
          ))}
        </div>

        {guide.checkOut.keyReturn && (
          <div className="mt-4 bg-slate-50 rounded-xl p-4">
            <p className="text-sm font-medium mb-1 flex items-center gap-1.5"><SvgIcon name="key" size={14} color="#6B7280" /> Keys</p>
            <p className="text-sm text-muted-foreground">{guide.checkOut.keyReturn}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Help Modal (Emergency)
// ============================================================================

function HelpModal({ guide, onClose }: { guide: DigitalGuide; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full bg-white rounded-t-3xl max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom">
        {/* Handle */}
        <div className="sticky top-0 bg-white pt-3 pb-2 border-b">
          <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between px-4">
            <h2 className="text-lg font-bold">Emergency & Help</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-4 space-y-6 pb-8">
          {/* Host Contact */}
          <div className="bg-primary/10 rounded-2xl p-5 border border-primary/20">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-xl">👤</span>
              </div>
              <div>
                <p className="font-bold">{guide.emergency.hostContact.name}</p>
                <p className="text-sm text-muted-foreground">{guide.emergency.hostContact.availableHours}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${guide.emergency.hostContact.phone}`}
                className="flex items-center justify-center gap-2 bg-green-500 text-white py-3 rounded-xl font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                Call
              </a>
              <a
                href={`sms:${guide.emergency.hostContact.phone}`}
                className="flex items-center justify-center gap-2 bg-blue-500 text-white py-3 rounded-xl font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Text
              </a>
            </div>
          </div>

          {/* Emergency Numbers */}
          <div>
            <h3 className="font-bold mb-3">Emergency Numbers</h3>
            <div className="grid grid-cols-2 gap-2">
              {guide.emergency.emergencyNumbers.map((num, i) => (
                <a
                  key={i}
                  href={`tel:${num.number}`}
                  className="flex flex-col items-center gap-1 bg-red-50 border border-red-100 rounded-xl p-4"
                >
                  <SvgIcon name="phone" size={24} color="#DC2626" />
                  <span className="font-bold text-red-700 text-lg">{num.number}</span>
                  <span className="text-xs text-red-600">{num.service}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Nearby Services */}
          {guide.emergency.nearbyServices.length > 0 && (
            <div>
              <h3 className="font-bold mb-3">Nearby</h3>
              <div className="space-y-2">
                {guide.emergency.nearbyServices.map((service, i) => (
                  <NearbyServiceCard key={i} service={service} />
                ))}
              </div>
            </div>
          )}

          {/* Property Emergency */}
          {guide.emergency.propertyEmergency && (
            <div className="bg-slate-50 rounded-xl p-4">
              <h4 className="font-medium mb-3">In Property</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Fire Extinguisher</p>
                  <p className="font-medium">{guide.emergency.propertyEmergency.fireExtinguisher}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">First Aid</p>
                  <p className="font-medium">{guide.emergency.propertyEmergency.firstAidKit}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Circuit Breaker</p>
                  <p className="font-medium">{guide.emergency.propertyEmergency.circuitBreaker}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Water Shutoff</p>
                  <p className="font-medium">{guide.emergency.propertyEmergency.waterShutoff}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function NearbyServiceCard({ service }: { service: NearbyService }) {
  const iconMap: Record<string, string> = {
    hospital: 'hospital',
    pharmacy: 'medicalCross',
    police: 'shieldBadge',
    urgent_care: 'heartPulse',
    vet: 'paw',
  }

  return (
    <div className="bg-white rounded-xl border p-4">
      <div className="flex items-start gap-3">
        <SvgIcon name={iconMap[service.type] || 'mapPin'} size={22} color="#6B7280" />
        <div className="flex-1 min-w-0">
          <p className="font-medium">{service.name}</p>
          <p className="text-xs text-muted-foreground">{service.address}</p>
          {service.hours && (
            <p className="text-xs text-muted-foreground">{service.hours}</p>
          )}
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-muted-foreground mb-1">{service.distance}</p>
          {service.phone && (
            <a
              href={`tel:${service.phone}`}
              className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full"
            >
              Call
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Info Tab — Pastel card grid (2-column tile navigation)
// ============================================================================

type InfoSection = 'arrival' | 'accommodation' | 'wifi' | 'rules' | 'contacts' | 'area' | 'farewell'

// Apple-style Widget UI — muted dusty pastels with tone-on-tone 60px icon pods
const INFO_CARDS: { id: InfoSection; title: string; subtitle: string; cardBg: string; circleBg: string; iconColor: string }[] = [
  { id: 'arrival',       title: 'Arrival',         subtitle: 'Check-in details',  cardBg: '#DED8EE', circleBg: '#CCC5E3', iconColor: '#6B5BA0' },
  { id: 'accommodation', title: 'Accommodation',   subtitle: 'Your space',        cardBg: '#CCDDD9', circleBg: '#B8CEC9', iconColor: '#3D7A6B' },
  { id: 'wifi',          title: 'WiFi',            subtitle: 'Internet access',   cardBg: '#D4D8E7', circleBg: '#C1C6D9', iconColor: '#4E5A8A' },
  { id: 'rules',         title: 'Rules & Safety',  subtitle: 'House policies',    cardBg: '#E3E1E0', circleBg: '#D4D1D0', iconColor: '#7A7270' },
  { id: 'contacts',      title: 'Contacts',        subtitle: 'Useful numbers',    cardBg: '#EADBD8', circleBg: '#DCC9C5', iconColor: '#A35A50' },
  { id: 'area',          title: 'Local Area',      subtitle: 'Explore around',    cardBg: '#CDDDD3', circleBg: '#BACDC2', iconColor: '#3D7A60' },
  { id: 'farewell',      title: 'Farewell',        subtitle: 'Check-out info',    cardBg: '#DDDAD0', circleBg: '#CCC8BD', iconColor: '#7A7260' },
]

function InfoCardIcon({ id, color }: { id: InfoSection; color: string }) {
  const style = { color }
  // 28px icons (w-7 h-7) inside 56px circles
  switch (id) {
    case 'arrival':
      return (
        <svg style={style} className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
        </svg>
      )
    case 'accommodation':
      return (
        <svg style={style} className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>
      )
    case 'wifi':
      return (
        <svg style={style} className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
        </svg>
      )
    case 'rules':
      return (
        <svg style={style} className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      )
    case 'contacts':
      return (
        <svg style={style} className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
        </svg>
      )
    case 'area':
      return (
        <svg style={style} className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
        </svg>
      )
    case 'farewell':
      return (
        <svg style={style} className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
        </svg>
      )
  }
}

// Detail sheet content — custom box layouts per section
function InfoSectionContent({ section, guide }: { section: InfoSection; guide: DigitalGuide }) {
  const card = INFO_CARDS.find(c => c.id === section)!
  const font: React.CSSProperties = { fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", letterSpacing: '-0.01em' }

  const keyBox: React.CSSProperties = {
    background: card.cardBg, borderRadius: 16, padding: '16px 18px', marginBottom: 12,
  }
  const contentBox: React.CSSProperties = {
    background: '#F5F5F7', borderRadius: 16, padding: '16px 18px', marginBottom: 12,
  }
  const label: React.CSSProperties = {
    ...font, fontSize: 11, fontWeight: 600, color: card.iconColor, textTransform: 'uppercase' as const,
    letterSpacing: '0.06em', margin: '0 0 4px',
  }
  const val: React.CSSProperties = {
    ...font, fontSize: 18, fontWeight: 700, color: '#1A1A2E', margin: 0, lineHeight: 1.3,
  }
  const body: React.CSSProperties = {
    ...font, fontSize: 15, color: '#374151', lineHeight: 1.75, margin: 0,
  }

  const v = (s: string | undefined | null) => s && s.trim() ? s.trim() : null

  switch (section) {
    case 'arrival': {
      const wifi = guide.essentials.wifi
      const phone = guide.emergency.hostContact.phone
      const email = guide.emergency.hostContact.email

      const isMissing = (s: string | undefined | null) => !s || !s.trim() || /\[[A-Z][A-Z0-9_]+/.test(s)

      const proseStyle: React.CSSProperties = {
        fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif",
        fontSize: 16.5,
        color: '#374151',
        lineHeight: 1.85,
        letterSpacing: '-0.01em',
      }

      // Placeholder → badge label mapping
      const placeholderLabels: Record<string, string> = {
        'YOUR_CHECK_IN_TIME': 'check-in time',
        'KEY_LOCATION': 'key location',
        'FULL_ADDRESS': 'address',
        'TRANSPORTATION_INSTRUCTIONS': 'transportation instructions',
        'YOUR_PHONE': 'phone number',
      }

      // Render prose string with [PLACEHOLDER] tokens replaced by inline badges
      const renderProse = (text: string) => {
        const parts = text.split(/(\[[A-Z][A-Z0-9_ -]*(?:\s*-\s*e\.?g\.?[^\]]*)?\])/g)
        return parts.map((part, i) => {
          const placeholderMatch = part.match(/^\[([A-Z][A-Z0-9_]+)/)
          if (placeholderMatch) {
            const key = placeholderMatch[1]
            const label = placeholderLabels[key] || key.replace(/_/g, ' ').toLowerCase()
            return <InfoBadge key={i} variant="missing">{label}</InfoBadge>
          }
          return <span key={i}>{part.replace(/\*\*/g, '')}</span>
        })
      }

      // Reconstruct prose from instruction steps
      const steps = guide.checkIn.instructions
      const rawContent = steps.map(s => s.description).join('\n')
      const paragraphs = rawContent.split(/\n\n+/).map(p => p.replace(/\n/g, ' ').trim()).filter(Boolean)

      return (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 24,
          padding: '28px 24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          border: '1px solid #F0F0F3',
        }}>
          <div style={proseStyle}>
            {paragraphs.map((para, i) => (
              <p key={i} style={{ margin: i < paragraphs.length - 1 ? '0 0 20px' : '0 0 20px' }}>
                {renderProse(para)}
              </p>
            ))}

            {/* WiFi — from essentials data, always shown */}
            <p style={{ margin: '0 0 20px' }}>
              The WiFi network is {isMissing(wifi.networkName)
                ? <InfoBadge variant="missing">wifi network</InfoBadge>
                : <InfoBadge variant="filled">{wifi.networkName}</InfoBadge>
              } and the password is {isMissing(wifi.password)
                ? <InfoBadge variant="missing">wifi password</InfoBadge>
                : <InfoBadge variant="filled">{wifi.password}</InfoBadge>
              }. You should be connected in no time.
            </p>

            {/* Contact — only if not already in the AI prose */}
            {!rawContent.includes('[YOUR_PHONE]') && !rawContent.includes('reach out') && (
              <p style={{ margin: 0 }}>
                If you need anything at all, don't hesitate to reach out
                {!isMissing(phone) ? <> — call or text us at <InfoBadge variant="filled">{phone!}</InfoBadge></> : ''}
                {!isMissing(email) && phone ? <> or email <InfoBadge variant="filled">{email!}</InfoBadge></> : !isMissing(email) ? <> at <InfoBadge variant="filled">{email!}</InfoBadge></> : ''}.
                {' '}We're here to make your stay perfect!
              </p>
            )}
          </div>
        </div>
      )
    }
    case 'accommodation': {
      const acContent = guide.houseManual.accommodationContent
      const apps = guide.houseManual.appliances
      const items = guide.essentials.items
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 24, padding: '28px 24px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 16.5, color: '#374151', lineHeight: 1.85, letterSpacing: '-0.01em' }

      // Render markdown-style bold (**text**) in prose
      const renderProse = (text: string) => {
        const parts = text.split(/(\*\*[^*]+\*\*)/)
        return parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} style={{ fontWeight: 600, color: '#1A1A2E' }}>{part.slice(2, -2)}</strong>
          }
          return <span key={i}>{part}</span>
        })
      }

      return (
        <div style={pb}><div style={ps}>
          {acContent ? (
            // AI-generated prose paragraphs
            acContent.split('\n\n').filter(Boolean).map((paragraph, i) => (
              <p key={i} style={{ margin: i === 0 ? '0 0 16px' : '0 0 16px' }}>
                {renderProse(paragraph)}
              </p>
            ))
          ) : apps.length > 0 ? (
            // Fallback: structured appliance list
            <>
              <p style={{ margin: '0 0 20px' }}>Make yourself at home! Here's what you'll find in the space.</p>
              {apps.map((a, i) => (
                <p key={i} style={{ margin: '0 0 10px' }}>
                  <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{a.name}{a.brandModel ? ` (${a.brandModel})` : ''}:</strong>{' '}
                  {a.instructions}{a.tips ? ` ${a.tips}` : ''}
                </p>
              ))}
            </>
          ) : (
            <p style={{ margin: '0 0 10px', color: '#9CA3AF', fontStyle: 'italic' }}>Your host will add details about appliances and amenities here.</p>
          )}
          {items.length > 0 && (
            <p style={{ margin: '16px 0 0' }}>
              You'll find {items.map(it => `${it.name} in the ${it.location}`).join(', ')}. Everything is here for you — feel free to use it all.
            </p>
          )}
        </div></div>
      )
    }
    case 'wifi': {
      const w = guide.essentials.wifi
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 24, padding: '28px 24px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 16.5, color: '#374151', lineHeight: 1.85, letterSpacing: '-0.01em' }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 16px' }}>
            The WiFi network is {v(w.networkName) ? <strong style={{ fontWeight: 700, color: '#1A1A2E' }}>{w.networkName}</strong> : highlightPlaceholders('[YOUR_WIFI_NETWORK]')} and the password is {v(w.password) ? <strong style={{ fontWeight: 700, color: '#1A1A2E', fontFamily: "'SF Mono', 'Fira Code', monospace" }}>{w.password}</strong> : highlightPlaceholders('[YOUR_WIFI_PASSWORD]')}.
          </p>
          {(w.speed || w.routerLocation) && (
            <p style={{ margin: '0 0 16px' }}>
              {w.speed ? `Speed is around ${w.speed}. ` : ''}{w.routerLocation ? `The router is in the ${w.routerLocation}.` : ''}
            </p>
          )}
          <p style={{ margin: 0 }}>If you have trouble connecting, try restarting your device or moving closer to the router.</p>
        </div></div>
      )
    }
    case 'rules': {
      const rules = guide.houseRules.rules
      const quiet = guide.houseRules.quietHours
      const policies = guide.houseRules.policies
      const allRules = rules.map(r => r.text)
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 24, padding: '28px 24px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 16.5, color: '#374151', lineHeight: 1.85, letterSpacing: '-0.01em' }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 16px' }}>A few guidelines to keep things running smoothly for everyone.</p>
          {allRules.length > 0 ? allRules.map((rule, i) => (
            <p key={i} style={{ margin: '0 0 8px' }}>{highlightPlaceholders(rule.replace(/^\*\*/g, '').replace(/\*\*/g, ':'))}</p>
          )) : (
            <p style={{ margin: '0 0 10px', color: '#9CA3AF', fontStyle: 'italic' }}>House rules will be provided by your host.</p>
          )}
          {quiet && (
            <p style={{ margin: '12px 0' }}>
              Quiet hours: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{quiet.start}</strong> to <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{quiet.end}</strong>.{quiet.description ? ` ${quiet.description}` : ''}
            </p>
          )}
          {policies && (
            <p style={{ margin: '0 0 16px' }}>
              {!policies.smoking?.allowed ? 'No smoking indoors. ' : ''}
              {!policies.pets?.allowed ? 'No pets. ' : ''}
              {!policies.parties?.allowed ? 'No parties or large gatherings.' : ''}
            </p>
          )}
          <p style={{ margin: 0 }}>Thank you for respecting our home!</p>
        </div></div>
      )
    }
    case 'contacts': {
      const h = guide.emergency.hostContact
      const nums = guide.emergency.emergencyNumbers
      const svcs = guide.emergency.nearbyServices
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 24, padding: '28px 24px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 16.5, color: '#374151', lineHeight: 1.85, letterSpacing: '-0.01em' }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 16px' }}>
            Your host is <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{v(h.name) || 'your host'}</strong>.
            {v(h.phone) ? <> Reach them at <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{h.phone}</strong>.</> : ''}
            {h.email ? <> Email: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{h.email}</strong>.</> : ''}
            {h.availableHours ? ` Available ${h.availableHours}.` : ' Don\'t hesitate to reach out — they\'re happy to help.'}
          </p>
          {guide.emergency.backupContact && (
            <p style={{ margin: '0 0 16px' }}>
              Backup contact: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{guide.emergency.backupContact.name}</strong> — <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{guide.emergency.backupContact.phone}</strong>.
            </p>
          )}
          {nums.length > 0 && (
            <p style={{ margin: '0 0 16px' }}>
              Emergency: {nums.map(n => `${n.service} ${n.number}`).join(', ')}. European emergency: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>112</strong>.
            </p>
          )}
          {svcs && svcs.length > 0 && (
            <p style={{ margin: '0 0 16px' }}>
              Nearby: {svcs.map(s => `${s.name} (${s.distance})${s.phone ? ` — ${s.phone}` : ''}`).join(', ')}.
            </p>
          )}
          <p style={{ margin: 0 }}>In a serious emergency, call <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>112</strong> first, then notify your host.</p>
        </div></div>
      )
    }
    case 'area': {
      const dirs = guide.checkIn.directions
      const city = v(guide.checkIn.address.city) || 'the area'
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 24, padding: '28px 24px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 16.5, color: '#374151', lineHeight: 1.85, letterSpacing: '-0.01em' }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 16px' }}>
            You're staying in <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{city}</strong> — great restaurants, cafés, and shops are all within walking distance.
          </p>
          {dirs && dirs.length > 0 && dirs.map((d, i) => (
            <p key={i} style={{ margin: '0 0 8px' }}>
              <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>From {d.from}:</strong> {d.instructions}{d.estimatedTime ? ` (~${d.estimatedTime}).` : '.'}
            </p>
          ))}
          <p style={{ margin: '16px 0 0' }}>
            Check the <strong style={{ fontWeight: 700 }}>Map</strong> tab for curated recommendations nearby.
          </p>
        </div></div>
      )
    }
    case 'farewell': {
      const tasks = guide.checkOut.tasks
      const allTasks = tasks.map(t => t.task)
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 24, padding: '28px 24px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 16.5, color: '#374151', lineHeight: 1.85, letterSpacing: '-0.01em' }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 16px' }}>
            Check-out is at {v(guide.checkOut.time) ? <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{guide.checkOut.time}</strong> : highlightPlaceholders('[YOUR_CHECK_OUT_TIME]')}. Here's a quick checklist before you go.
          </p>
          {allTasks.length > 0 && (
            <div style={{ margin: '0 0 16px' }}>
              {allTasks.map((task, i) => (
                <p key={i} style={{ margin: '0 0 5px' }}>• {highlightPlaceholders(task)}</p>
              ))}
            </div>
          )}
          {guide.checkOut.keyReturn && (
            <p style={{ margin: '0 0 16px' }}>Keys: {highlightPlaceholders(guide.checkOut.keyReturn!)}.</p>
          )}
          <p style={{ margin: 0 }}>Thank you for staying with us — safe travels!</p>
        </div></div>
      )
    }
  }
}

function getTimeGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good Morning.'
  if (hour < 18) return 'Good Afternoon.'
  return 'Good Evening.'
}

/** Shorten property name to max 4 words for clean display */
function getDisplayName(name: string): string {
  const words = name.trim().split(/\s+/)
  if (words.length <= 4) return name
  return words.slice(0, 4).join(' ')
}

function InfoTab({ guide }: { guide: DigitalGuide }) {
  const [activeSection, setActiveSection] = useState<InfoSection | null>(null)

  // Detail sheet view
  if (activeSection) {
    const card = INFO_CARDS.find(c => c.id === activeSection)!
    const showHeroImage = activeSection === 'arrival' && guide.propertyPhotoUrl
    return (
      <div style={{ backgroundColor: '#F7F8FA', minHeight: '100%' }}>
        {/* Hero property image for arrival */}
        {showHeroImage && (
          <div style={{ position: 'relative', width: '100%', height: '25vh', minHeight: 180, overflow: 'hidden' }}>
            <img
              src={guide.propertyPhotoUrl}
              alt={guide.propertyName}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, transparent 40%, transparent 60%, rgba(247,248,250,0.9) 90%, #F7F8FA 100%)',
            }} />
            {/* Back button overlaid on image */}
            <button
              onClick={() => setActiveSection(null)}
              className="flex items-center justify-center"
              style={{
                position: 'absolute', top: 18, left: 22,
                width: 42, height: 42, borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.85)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.08)',
                border: 'none',
              }}
            >
              <svg className="w-5 h-5" style={{ color: card.iconColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
          </div>
        )}
        {/* Back header (non-arrival or no image) */}
        {!showHeroImage && (
          <div className="flex items-center gap-3" style={{ padding: '18px 22px 14px' }}>
            <button
              onClick={() => setActiveSection(null)}
              className="flex items-center justify-center"
              style={{
                width: 42,
                height: 42,
                borderRadius: 16,
                backgroundColor: '#FFFFFF',
                boxShadow: '0 8px 20px rgba(0,0,0,0.04)',
                border: 'none',
              }}
            >
              <svg className="w-5 h-5" style={{ color: card.iconColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
            <div
              className="flex items-center justify-center"
              style={{ width: 42, height: 42, borderRadius: '50%', backgroundColor: card.circleBg }}
            >
              <InfoCardIcon id={activeSection} color={card.iconColor} />
            </div>
            <h2 style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 24, fontWeight: 700, color: '#1A1A2E', letterSpacing: '-0.02em' }}>{card.title}</h2>
          </div>
        )}
        {/* Section title after hero image */}
        {showHeroImage && (
          <div className="flex items-center gap-3" style={{ padding: '0 24px 4px' }}>
            <div
              className="flex items-center justify-center"
              style={{ width: 42, height: 42, borderRadius: '50%', backgroundColor: card.circleBg }}
            >
              <InfoCardIcon id={activeSection} color={card.iconColor} />
            </div>
            <h2 style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 26, fontWeight: 700, color: '#1A1A2E', letterSpacing: '-0.02em' }}>{card.title}</h2>
          </div>
        )}
        {/* Content — auto-generated prose from property data */}
        <div style={{ padding: '4px 24px 32px' }}>
          <InfoSectionContent section={activeSection} guide={guide} />
        </div>
      </div>
    )
  }

  // Card grid view with greeting
  return (
    <div style={{ backgroundColor: '#F7F8FA', minHeight: '100%' }}>
      {/* Centered greeting with profile photo — scrolls with content */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 24, paddingBottom: 12 }}>
        {/* Profile photo */}
        <div style={{ width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', backgroundColor: '#E8E4F0', marginBottom: 8 }}>
          {guide.propertyPhotoUrl ? (
            <img src={guide.propertyPhotoUrl} alt={guide.propertyName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : guide.welcome.hostPhotoUrl ? (
            <img src={guide.welcome.hostPhotoUrl} alt={guide.welcome.hostName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#D8D0E8' }}>
              <SvgIcon name="house" size={18} color="#6B5BA0" />
            </div>
          )}
        </div>
        {/* Greeting */}
        <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 13, fontWeight: 400, color: '#9D9DA8', marginBottom: 2 }}>
          {getTimeGreeting().replace('.', '')}
        </p>
        {/* Name — max 4 words, centered with generous margins */}
        <h1 style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 21, fontWeight: 700, color: '#1A1A1A', lineHeight: 1.2, textAlign: 'center', padding: '0 32px', wordBreak: 'break-word' }}>
          {getDisplayName(guide.propertyName)}
        </h1>
      </div>

      {/* Card grid — Apple-style Widget design */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, padding: 20 }}>
        {INFO_CARDS.map((card) => (
          <div
            key={card.id}
            role="button"
            tabIndex={-1}
            onClick={() => setActiveSection(card.id)}
            className="active:scale-[0.97] transition-transform"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              backgroundColor: card.cardBg,
              borderRadius: 44,
              paddingTop: 24,
              paddingBottom: 20,
              paddingLeft: 10,
              paddingRight: 10,
              aspectRatio: '1 / 1.1',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
              cursor: 'pointer',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                backgroundColor: card.circleBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <InfoCardIcon id={card.id} color={card.iconColor} />
            </div>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 16, fontWeight: 600, color: '#1A1A1A', lineHeight: 1.2, marginTop: 12, marginBottom: 0 }}>{card.title}</p>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 13, fontWeight: 400, color: '#71717A', marginTop: 4, marginBottom: 0 }}>{card.subtitle}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================================================
// CHAT Tab — AI or Host (messages to host appear in host Alerts)
// ============================================================================

function getAiResponse(question: string, guide: DigitalGuide): string {
  const q = question.toLowerCase()

  if (/^(hi|hello|hey|bonjour|salut|good morning|good afternoon|good evening)/i.test(q)) {
    return `Hello! Welcome to ${guide.propertyName}. I know everything about your stay — feel free to ask about WiFi, check-in, house rules, or anything else!`
  }
  if (/thank|thanks|merci|appreciate/i.test(q)) {
    return "You're welcome! Don't hesitate to ask if you need anything else during your stay."
  }
  if (q.includes('wifi') || q.includes('password') || q.includes('internet') || q.includes('wi-fi')) {
    return `The WiFi network is "${guide.essentials.wifi.networkName}" and the password is "${guide.essentials.wifi.password}". You should be able to connect right away!`
  }
  if (q.includes('check-in') || q.includes('check in') || q.includes('arrive') || q.includes('arrival') || q.includes('get in')) {
    const steps = guide.checkIn.instructions.map((s, i) => `${i + 1}. ${s.description}`).join('\n')
    return `Check-in is at ${guide.checkIn.time}.\n\nThe address is ${guide.checkIn.address.street}, ${guide.checkIn.address.city}.${steps ? '\n\nHere\'s how to get in:\n' + steps : ''}`
  }
  if (q.includes('check-out') || q.includes('check out') || q.includes('checkout') || q.includes('leaving') || q.includes('departure')) {
    const tasks = guide.checkOut.tasks.map(t => `• ${t.task}`).join('\n')
    return `Check-out is by ${guide.checkOut.time}.${tasks ? '\n\nBefore you leave:\n' + tasks : ''}${guide.checkOut.keyReturn ? '\n\nKeys: ' + guide.checkOut.keyReturn : ''}`
  }
  if (q.includes('rule') || q.includes('quiet') || q.includes('noise') || q.includes('smoking') || q.includes('pet') || q.includes('party')) {
    const rules = guide.houseRules.rules.map(r => `${r.icon || '•'} ${r.text}`).join('\n')
    let response = `Here are the house rules:\n\n${rules}`
    if (guide.houseRules.quietHours) {
      response += `\n\nQuiet hours: ${guide.houseRules.quietHours.start} – ${guide.houseRules.quietHours.end}`
    }
    return response
  }
  if (q.includes('parking') || q.includes('car') || q.includes('drive')) {
    if (guide.checkIn.parking?.available) {
      return `Parking: ${guide.checkIn.parking.location}${guide.checkIn.parking.instructions ? '\n' + guide.checkIn.parking.instructions : ''}${guide.checkIn.parking.cost ? '\nCost: ' + guide.checkIn.parking.cost : ''}`
    }
    return "Parking information isn't available in the guide. You may want to check with your host for the best options."
  }
  if (q.includes('address') || q.includes('location') || q.includes('where is') || q.includes('directions')) {
    const addr = guide.checkIn.address
    return `The property is at ${addr.street}, ${addr.city} ${addr.postalCode}, ${addr.country}.`
  }
  if (q.includes('host') || q.includes('contact') || q.includes('call') || q.includes('message')) {
    return `Your host is ${guide.welcome.hostName}. You can reach them via the Home tab — look for the "Message" button.`
  }
  if (q.includes('emergency') || q.includes('help') || q.includes('urgent') || q.includes('hospital') || q.includes('police')) {
    const nums = guide.emergency.emergencyNumbers.map(n => `${n.service}: ${n.number}`).join('\n')
    return `Emergency contacts:\n\n${nums}\n\nYour host: ${guide.emergency.hostContact.name} (${guide.emergency.hostContact.phone})`
  }
  if (q.includes('nearby') || q.includes('around') || q.includes('restaurant') || q.includes('store') || q.includes('area') || q.includes('grocery') || q.includes('eat') || q.includes('food')) {
    if (guide.checkIn.directions && guide.checkIn.directions.length > 0) {
      return guide.checkIn.directions.map(d => `${d.from}: ${d.instructions}`).join('\n\n')
    }
    return "Check out the Map tab — it shows all the nearby restaurants, shops, and attractions around the property!"
  }
  return `I'm not sure about that specific question, but I can help with:\n\n• WiFi & internet access\n• Check-in & check-out details\n• House rules & policies\n• Nearby places & restaurants\n• Emergency contacts\n• Parking information\n\nTry asking about any of these!`
}

interface ChatMessage {
  id: string
  role: 'user' | 'ai' | 'system'
  content: string
}

function ChatTab({ guide }: { guide: DigitalGuide }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [chatMode, setChatMode] = useState<'ai' | 'host'>('ai')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    const el = inputRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`
    }
  }, [input])

  const handleSend = useCallback(async (text?: string) => {
    const msg = (text || input).trim()
    if (!msg || isTyping) return
    setMessages(prev => [...prev, { id: `u${Date.now()}`, role: 'user', content: msg }])
    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'

    if (chatMode === 'host') {
      setIsTyping(true)
      try {
        await contactHost(msg, 'general')
        setMessages(prev => [...prev, { id: `s${Date.now()}`, role: 'system', content: "Your message was sent to your host. They'll see it in their Alerts tab and can reply here." }])
      } catch {
        setMessages(prev => [...prev, { id: `s${Date.now()}`, role: 'system', content: "Couldn't send. Sign in to message your host (use the link you received)." }])
      }
      setIsTyping(false)
      return
    }

    setIsTyping(true)
    await new Promise(r => setTimeout(r, 600 + Math.random() * 800))
    const response = getAiResponse(msg, guide)
    setMessages(prev => [...prev, { id: `a${Date.now()}`, role: 'ai', content: response }])
    setIsTyping(false)
  }, [input, guide, isTyping, chatMode])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const suggestions = [
    { text: "What's the WiFi password?", iconName: 'wifi' },
    { text: 'How do I check in?', iconName: 'key' },
    { text: 'What are the house rules?', iconName: 'clipboard' },
    { text: "What's nearby?", iconName: 'mapPin' },
  ]

  const sparkleIcon = (size: number) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={1.5}>
      <path d="M12 2L14.4 9.2L22 12L14.4 14.8L12 22L9.6 14.8L2 12L9.6 9.2L12 2Z" stroke="#6B4FA8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )

  const inputBar = (
    <div style={{ padding: '8px 16px 12px', backgroundColor: '#FFFFFF' }}>
      <div style={{
        display: 'flex', alignItems: 'flex-end', gap: 8,
        backgroundColor: '#F5F5F8', borderRadius: 24, padding: '4px 4px 4px 18px',
      }}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message..."
          rows={1}
          className="placeholder:text-[#B0B0B8]"
          style={{
            flex: 1, border: 'none', backgroundColor: 'transparent', outline: 'none',
            resize: 'none', fontFamily: "'Outfit', sans-serif", fontSize: 16, fontWeight: 400,
            color: '#1A1A2E', lineHeight: 1.4, padding: '10px 0', maxHeight: 120,
          }}
        />
        <button
          onClick={() => handleSend()}
          disabled={!input.trim() || isTyping}
          className="transition-colors"
          style={{
            width: 36, height: 36, borderRadius: '50%',
            backgroundColor: input.trim() && !isTyping ? '#1A1A2E' : '#D0D0D8',
            border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: input.trim() && !isTyping ? 'pointer' : 'default', flexShrink: 0,
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.5}>
            <path d="M12 19V5m0 0l-6 6m6-6l6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 80,
      display: 'flex', flexDirection: 'column', backgroundColor: '#FFFFFF', zIndex: 10,
    }}>
      {/* Mode switcher: AI | Host */}
      <div style={{
        flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0,
        padding: '12px 16px', backgroundColor: '#FAFAFA', borderBottom: '1px solid #F1F5F9',
      }}>
        <button
          type="button"
          onClick={() => setChatMode('ai')}
          style={{
            padding: '8px 20px', borderRadius: 20, border: 'none', cursor: 'pointer',
            fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 600,
            backgroundColor: chatMode === 'ai' ? '#1A1A2E' : 'transparent',
            color: chatMode === 'ai' ? '#FFFFFF' : '#9D9DA8',
          }}
        >
          Chat with AI
        </button>
        <button
          type="button"
          onClick={() => setChatMode('host')}
          style={{
            padding: '8px 20px', borderRadius: 20, border: 'none', cursor: 'pointer',
            fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 600,
            backgroundColor: chatMode === 'host' ? '#1A1A2E' : 'transparent',
            color: chatMode === 'host' ? '#FFFFFF' : '#9D9DA8',
          }}
        >
          Chat with host
        </button>
      </div>

      {messages.length === 0 ? (
        /* ===== WELCOME STATE ===== */
        <>
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', padding: '0 24px', overflow: 'auto',
          }}>
            {chatMode === 'ai' ? (
              <>
                <div className="animate-in fade-in duration-500" style={{
                  width: 60, height: 60, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #EDE8F5 0%, #DCD0F8 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
                }}>
                  {sparkleIcon(28)}
                </div>
                <h2 className="animate-in fade-in duration-500 delay-100" style={{
                  fontFamily: "'Outfit', sans-serif", fontSize: 26, fontWeight: 700,
                  color: '#1A1A2E', textAlign: 'center', margin: 0,
                }}>
                  Ask me anything
                </h2>
                <p className="animate-in fade-in duration-500 delay-150" style={{
                  fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 500,
                  color: '#9D9DA8', marginTop: 8, textAlign: 'center',
                }}>
                  I know everything about your stay
                </p>
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 delay-200" style={{
                  marginTop: 36, width: '100%', maxWidth: 340,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
                }}>
                  {suggestions.map((s) => (
                    <button
                      key={s.text}
                      onClick={() => handleSend(s.text)}
                      className="active:scale-[0.98] transition-all"
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14,
                        padding: '16px 18px', borderRadius: 16,
                        backgroundColor: '#F5F5F8', border: 'none', textAlign: 'center',
                        fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 500,
                        color: '#1A1A2E', cursor: 'pointer', width: '100%',
                      }}
                    >
                      <SvgIcon name={s.iconName} size={20} color="#6B5BA0" />
                      {s.text}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div style={{
                  width: 60, height: 60, borderRadius: '50%',
                  backgroundColor: '#E8F0FE', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
                }}>
                  <svg width={28} height={28} fill="none" stroke="#1A73E8" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                  </svg>
                </div>
                <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 26, fontWeight: 700, color: '#1A1A2E', textAlign: 'center', margin: 0 }}>
                  Message your host
                </h2>
                <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 500, color: '#9D9DA8', marginTop: 8, textAlign: 'center' }}>
                  They'll see your message in their Alerts tab and can reply here.
                </p>
              </>
            )}
          </div>
          {inputBar}
        </>
      ) : (
        /* ===== CONVERSATION STATE ===== */
        <>
          <div style={{ flex: 1, overflowY: 'auto', padding: '56px 16px 8px' }}>
            {messages.map((msg) => {
              if (msg.role === 'system') {
                return (
                  <div key={msg.id} style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
                    <div style={{
                      maxWidth: '90%', padding: '8px 14px', borderRadius: 12,
                      backgroundColor: '#E8F0FE', color: '#1A73E8',
                      fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 500,
                      textAlign: 'center',
                    }}>
                      {msg.content}
                    </div>
                  </div>
                )
              }
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    alignItems: 'flex-start',
                    marginBottom: 14, gap: 8,
                  }}
                >
                  {msg.role === 'ai' && (
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #EDE8F5 0%, #DCD0F8 100%)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, marginTop: 2,
                    }}>
                      {sparkleIcon(14)}
                    </div>
                  )}
                  <div style={{
                    maxWidth: '80%', padding: '12px 16px',
                    borderRadius: msg.role === 'user' ? '20px 20px 6px 20px' : '20px 20px 20px 6px',
                    backgroundColor: msg.role === 'user' ? '#1A1A2E' : '#F5F5F8',
                    color: msg.role === 'user' ? '#FFFFFF' : '#1A1A2E',
                    fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 400,
                    lineHeight: 1.55, whiteSpace: 'pre-wrap',
                  }}>
                    {msg.content}
                  </div>
                </div>
              )
            })}

            {/* Typing indicator */}
            {isTyping && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 14 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #EDE8F5 0%, #DCD0F8 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  {sparkleIcon(14)}
                </div>
                <div style={{
                  padding: '14px 18px', borderRadius: '20px 20px 20px 6px',
                  backgroundColor: '#F5F5F8', display: 'flex', gap: 5, alignItems: 'center',
                }}>
                  <span className="animate-bounce" style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#B0B0B8', display: 'inline-block', animationDelay: '0ms' }} />
                  <span className="animate-bounce" style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#B0B0B8', display: 'inline-block', animationDelay: '150ms' }} />
                  <span className="animate-bounce" style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#B0B0B8', display: 'inline-block', animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          {inputBar}
        </>
      )}
    </div>
  )
}

// ============================================================================
// Map Tab — "Around" view with Leaflet map + nearby recommendation cards
// ============================================================================

const MAP_CATEGORY_STYLES: Record<RecommendationCategory, { cardBg: string; iconBg: string; iconColor: string }> = {
  restaurant:    { cardBg: '#C8EDDF', iconBg: '#A0D6C0', iconColor: '#2A8B5E' },
  cafe:          { cardBg: '#DCD0F8', iconBg: '#BFB0E8', iconColor: '#6B4FA8' },
  grocery:       { cardBg: '#F8E8C8', iconBg: '#E8D0A0', iconColor: '#A07820' },
  attraction:    { cardBg: '#CCDAF5', iconBg: '#A8BFE5', iconColor: '#3558A0' },
  transport:     { cardBg: '#D8D8E8', iconBg: '#B8B8D0', iconColor: '#505070' },
  pharmacy:      { cardBg: '#F5CCE2', iconBg: '#E5A8CA', iconColor: '#A82868' },
  entertainment: { cardBg: '#C8EDE5', iconBg: '#9DD8C8', iconColor: '#2A8B70' },
  studio:        { cardBg: '#E0D8F0', iconBg: '#C0B0E0', iconColor: '#6040A0' },
}

function createMarkerIcon(category: RecommendationCategory, isSelected = false): L.DivIcon {
  const s = MAP_CATEGORY_STYLES[category]
  const size = isSelected ? 48 : 36
  const iconSize = isSelected ? 20 : 16
  const icon = svgIconHtml(categoryIconName(category), iconSize, isSelected ? s.iconColor : s.iconColor)
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${isSelected ? 'white' : s.cardBg};border:${isSelected ? `3px solid ${s.iconColor}` : '2.5px solid white'};display:flex;align-items:center;justify-content:center;box-shadow:${isSelected ? `0 4px 16px ${s.iconColor}40` : '0 2px 10px rgba(0,0,0,0.15)'};transition:all 0.3s ease;">${icon}</div>`,
  })
}

const propertyIcon = L.divIcon({
  className: '',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  html: `<div style="position:relative;width:44px;height:44px;">
    <div style="position:absolute;inset:0;border-radius:50%;background:hsl(230 100% 64%);opacity:0.2;animation:pulse-ring 2s ease-out infinite;"></div>
    <div style="position:absolute;inset:8px;border-radius:50%;background:hsl(230 100% 64%);border:3px solid white;box-shadow:0 2px 12px rgba(75,114,255,0.4);display:flex;align-items:center;justify-content:center;">
      ${svgIconHtml('house', 14, 'white')}
    </div>
  </div>`,
})

function PlaceDetailSheet({
  place,
  propertyCenter,
  onClose,
}: {
  place: Recommendation
  propertyCenter: [number, number]
  onClose: () => void
}) {
  const cs = MAP_CATEGORY_STYLES[place.category]
  const [copied, setCopied] = useState(false)
  const placeIcon = L.divIcon({
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div style="width:40px;height:40px;border-radius:50%;background:${cs.cardBg};border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(0,0,0,0.15);">${svgIconHtml(categoryIconName(place.category), 18, cs.iconColor)}</div>`,
  })

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${propertyCenter[0]},${propertyCenter[1]}&destination=${place.coordinates.lat},${place.coordinates.lng}&travelmode=walking`

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(place.address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const categoryLabel = place.category.charAt(0).toUpperCase() + place.category.slice(1)

  return (
    <BottomSheet title={place.name} onClose={onClose}>
      <div className="pb-8">
        {/* Hero map section */}
        <div className="relative overflow-hidden bg-gray-100" style={{ height: 180 }}>
          <MapContainer
            center={[place.coordinates.lat, place.coordinates.lng]}
            zoom={16}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
            attributionControl={false}
          >
            <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
            <Marker position={[place.coordinates.lat, place.coordinates.lng]} icon={placeIcon} />
          </MapContainer>
          {/* Category badge */}
          <div
            className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold backdrop-blur-sm"
            style={{ background: `${cs.cardBg}ee`, color: cs.iconColor }}
          >
            <SvgIcon name={categoryIconName(place.category)} size={13} color={cs.iconColor} />
            {categoryLabel}
          </div>
          {/* Distance pill */}
          <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/90 backdrop-blur-sm text-[12px] font-medium text-gray-700 shadow-sm">
            <SvgIcon name="mapPin" size={12} color="#6B7280" />
            {place.distance}
          </div>
        </div>

        <div className="px-6 pt-5">
          {/* Rating + Price row */}
          {(place.rating > 0 || place.priceLevel) && (
            <div className="flex items-center gap-3 mb-3">
              {place.rating > 0 && (
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50">
                    <SvgIcon name="star" size={13} color="#F59E0B" />
                    <span className="text-[14px] font-bold text-amber-700">{place.rating.toFixed(1)}</span>
                  </div>
                  {place.reviewCount > 0 && (
                    <span className="text-[13px] text-gray-400">{place.reviewCount.toLocaleString()} reviews</span>
                  )}
                </div>
              )}
              {place.priceLevel && (
                <span className="text-[14px] font-medium text-gray-400">
                  <span className="text-gray-700">{'€'.repeat(place.priceLevel)}</span>
                  <span className="text-gray-200">{'€'.repeat(4 - place.priceLevel)}</span>
                </span>
              )}
            </div>
          )}

          {/* Address */}
          <div className="flex items-start gap-2 mb-4">
            <SvgIcon name="mapPin" size={16} color="#9CA3AF" className="mt-0.5 flex-shrink-0" />
            <p className="text-[14px] text-gray-500 leading-snug">{place.address}</p>
          </div>

          {/* Tags */}
          {place.tags && place.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-5">
              {place.tags.slice(0, 5).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium"
                  style={{ background: `${cs.cardBg}88`, color: cs.iconColor }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Description */}
          <p className="text-[15px] text-gray-700 leading-relaxed">
            {place.description}
          </p>

          {/* Host note */}
          {place.hostNote && (
            <div className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] border border-[#E9E5F5]">
              <p className="text-[12px] font-bold text-[#7C3AED] uppercase tracking-wide mb-1.5">Host tip</p>
              <p className="text-[14px] text-gray-700 leading-relaxed">{place.hostNote}</p>
            </div>
          )}

          {/* Hours */}
          {place.hours && (
            <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-gray-50">
              <SvgIcon name="clock" size={16} color="#6B7280" className="mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-[12px] font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Hours</p>
                <p className="text-[14px] text-gray-700">{place.hours}</p>
              </div>
            </div>
          )}

          {/* Website & Phone links */}
          {(place.website || place.phone) && (
            <div className="mt-3 flex gap-2">
              {place.website && (
                <a
                  href={place.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 text-[13px] font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <SvgIcon name="globe" size={14} color="#6B7280" />
                  Website
                </a>
              )}
              {place.phone && (
                <a
                  href={`tel:${place.phone}`}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 text-[13px] font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <SvgIcon name="phone" size={14} color="#6B7280" />
                  Call
                </a>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-6 flex gap-3">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-semibold text-[15px] active:opacity-90 transition-all shadow-lg"
              style={{ background: cs.iconColor, boxShadow: `0 4px 14px ${cs.iconColor}40` }}
            >
              <SvgIcon name="navigate" size={16} color="white" />
              Directions
            </a>
            <button
              onClick={handleCopyAddress}
              className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl border-2 font-semibold text-[15px] active:scale-95 transition-all"
              style={{ borderColor: `${cs.iconColor}30`, color: cs.iconColor }}
            >
              <SvgIcon name={copied ? 'shield' : 'copy'} size={16} color={cs.iconColor} />
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}

// Map sync: smoothly pan map when a place is selected
function MapSynchronizer({ selectedPlace }: { selectedPlace: Recommendation | null }) {
  const map = useMap()
  useEffect(() => {
    if (!selectedPlace) return
    // Pan so the selected marker is in the upper portion of the map (above the sheet)
    const targetLatLng = L.latLng(selectedPlace.coordinates.lat, selectedPlace.coordinates.lng)
    const targetPoint = map.latLngToContainerPoint(targetLatLng)
    const mapSize = map.getSize()
    // Offset downward so marker sits in upper 40% of map (above the bottom sheet)
    const offsetPoint = L.point(targetPoint.x - mapSize.x / 2, targetPoint.y - mapSize.y * 0.15)
    const offsetLatLng = map.containerPointToLatLng(L.point(mapSize.x / 2 + offsetPoint.x, mapSize.y / 2 + offsetPoint.y))
    map.flyTo(offsetLatLng, 16, { duration: 0.5, easeLinearity: 0.4 })
  }, [selectedPlace, map])
  return null
}

// Category gradient configs for active pill state
const CATEGORY_PILL_GRADIENTS: Record<RecommendationCategory, string> = {
  restaurant:    'linear-gradient(135deg, #34D399, #059669)',
  cafe:          'linear-gradient(135deg, #A78BFA, #7C3AED)',
  grocery:       'linear-gradient(135deg, #FBBF24, #D97706)',
  attraction:    'linear-gradient(135deg, #60A5FA, #2563EB)',
  transport:     'linear-gradient(135deg, #94A3B8, #475569)',
  pharmacy:      'linear-gradient(135deg, #F472B6, #DB2777)',
  entertainment: 'linear-gradient(135deg, #2DD4BF, #0D9488)',
  studio:        'linear-gradient(135deg, #C084FC, #9333EA)',
}

function MapTab({ guide, accessCode }: { guide: DigitalGuide; accessCode: string }) {
  const addr = guide.checkIn.address
  const [geocodedCoords, setGeocodedCoords] = useState<{ lat: number; lng: number } | undefined>(
    addr.coordinates ? { lat: addr.coordinates.lat, lng: addr.coordinates.lng } : undefined,
  )

  // Geocode fallback
  useEffect(() => {
    if (addr.coordinates) return
    if (!addr.street && !addr.city) return
    const fullAddr = [addr.street, addr.city, addr.postalCode, addr.country].filter(Boolean).join(', ')
    import('@/services/geocoding').then(({ geocodeAddress }) =>
      geocodeAddress(fullAddr).then(result => {
        if (result) setGeocodedCoords(result)
      }),
    )
  }, [addr])

  const { data: recommendations } = useRecommendations(accessCode, geocodedCoords, guide.propertyName, addr.city)
  const [activeCategory, setActiveCategory] = useState<RecommendationCategory | 'all'>('all')
  const [selectedPlace, setSelectedPlace] = useState<Recommendation | null>(null)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const sheetRef = useRef<HTMLDivElement>(null)
  const dragStartY = useRef(0)
  const dragStartHeight = useRef(0)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const mapCenter: [number, number] = [
    geocodedCoords?.lat ?? 48.85,
    geocodedCoords?.lng ?? 2.35,
  ]

  const allRecs = useMemo(
    () => recommendations?.categories.flatMap(c => c.recommendations) ?? [],
    [recommendations],
  )
  const filteredRecs = useMemo(() => {
    let recs = activeCategory === 'all'
      ? [...allRecs]
      : allRecs.filter(r => r.category === activeCategory)

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      recs = recs.filter(r =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.tags.some(t => t.toLowerCase().includes(q)) ||
        r.category.includes(q)
      )
    }

    return recs.sort((a, b) => a.distanceMeters - b.distanceMeters)
  }, [allRecs, activeCategory, searchQuery])

  const availableCategories = recommendations?.categories.map(c => ({
    category: c.category,
    label: c.label,
    icon: c.icon,
  })) ?? []

  const handlePlaceClick = (rec: Recommendation) => {
    setSelectedPlace(rec)
  }

  const handleCardTap = (rec: Recommendation) => {
    setSelectedPlace(prev => prev?.id === rec.id ? null : rec)
  }

  // Bottom sheet drag handlers
  const peekHeight = typeof window !== 'undefined' ? window.innerHeight * 0.32 : 280
  const expandedHeight = typeof window !== 'undefined' ? window.innerHeight * 0.72 : 600

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    dragStartY.current = e.touches[0].clientY
    dragStartHeight.current = sheetRef.current?.offsetHeight ?? peekHeight
    if (sheetRef.current) sheetRef.current.style.transition = 'none'
  }, [peekHeight])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!sheetRef.current) return
    const delta = dragStartY.current - e.touches[0].clientY
    const newH = Math.max(peekHeight * 0.6, Math.min(expandedHeight, dragStartHeight.current + delta))
    sheetRef.current.style.height = `${newH}px`
  }, [peekHeight, expandedHeight])

  const handleTouchEnd = useCallback(() => {
    if (!sheetRef.current) return
    const h = sheetRef.current.offsetHeight
    const mid = (peekHeight + expandedHeight) / 2
    const snap = h > mid
    sheetRef.current.style.transition = 'height 0.4s cubic-bezier(0.32, 0.72, 0, 1)'
    sheetRef.current.style.height = `${snap ? expandedHeight : peekHeight}px`
    setSheetExpanded(snap)
  }, [peekHeight, expandedHeight])

  const cityName = addr.city || 'your area'

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 80,
      display: 'flex', flexDirection: 'column', backgroundColor: '#FAF8F5', zIndex: 10,
    }}>
      {/* ── Full-screen map ── */}
      <div style={{ position: 'absolute', inset: 0, bottom: 0 }}>
        <MapContainer
          center={mapCenter}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
          <Marker position={mapCenter} icon={propertyIcon} />
          {filteredRecs.map(rec => (
            <Marker
              key={rec.id}
              position={[rec.coordinates.lat, rec.coordinates.lng]}
              icon={createMarkerIcon(rec.category, selectedPlace?.id === rec.id)}
              eventHandlers={{ click: () => handlePlaceClick(rec) }}
            />
          ))}
          <MapSynchronizer selectedPlace={selectedPlace} />
        </MapContainer>
      </div>

      {/* ── Floating search bar ── */}
      <div style={{ position: 'absolute', top: 52, left: 16, right: 16, zIndex: 500 }}>
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '12px 16px', borderRadius: 18,
            background: searchFocused ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.82)',
            backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.6)',
            boxShadow: searchFocused
              ? '0 4px 24px rgba(0,0,0,0.12)'
              : '0 2px 16px rgba(0,0,0,0.06)',
            transition: 'all 0.3s ease',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Search restaurants, cafes, parks..."
            style={{
              flex: 1, background: 'transparent', border: 'none', outline: 'none',
              fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 500,
              color: '#1D1D20',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); searchInputRef.current?.blur() }}
              style={{
                width: 24, height: 24, borderRadius: '50%', background: '#E5E7EB',
                border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="3" strokeLinecap="round">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* ── Floating category pills ── */}
      <div
        className="no-scrollbar"
        style={{
          position: 'absolute', left: 0, right: 0, zIndex: 500,
          bottom: sheetExpanded ? expandedHeight + 8 : peekHeight + 8,
          display: 'flex', gap: 8, overflowX: 'auto',
          padding: '0 16px 4px',
          transition: 'bottom 0.4s cubic-bezier(0.32, 0.72, 0, 1)',
        }}
      >
        <button
          onClick={() => setActiveCategory('all')}
          style={{
            flexShrink: 0, padding: '8px 16px', borderRadius: 20, border: 'none',
            background: activeCategory === 'all'
              ? 'linear-gradient(135deg, #1A1A2E, #2D2D4E)'
              : 'rgba(255,255,255,0.82)',
            color: activeCategory === 'all' ? 'white' : '#6B6B7B',
            fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 600,
            cursor: 'pointer', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            boxShadow: activeCategory === 'all'
              ? '0 4px 16px rgba(26,26,46,0.3)'
              : '0 2px 12px rgba(0,0,0,0.06)',
            transition: 'all 0.2s ease',
          }}
        >
          All places
        </button>
        {availableCategories.map(cat => {
          const isActive = activeCategory === cat.category
          return (
            <button
              key={cat.category}
              onClick={() => setActiveCategory(cat.category)}
              style={{
                flexShrink: 0, padding: '8px 16px', borderRadius: 20, border: 'none',
                display: 'flex', alignItems: 'center', gap: 6,
                background: isActive
                  ? CATEGORY_PILL_GRADIENTS[cat.category]
                  : 'rgba(255,255,255,0.82)',
                color: isActive ? 'white' : '#6B6B7B',
                fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 600,
                cursor: 'pointer', whiteSpace: 'nowrap',
                backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
                boxShadow: isActive ? '0 4px 16px rgba(0,0,0,0.15)' : '0 2px 12px rgba(0,0,0,0.06)',
                transition: 'all 0.2s ease',
              }}
            >
              <SvgIcon name={categoryIconName(cat.category)} size={14} color={isActive ? 'white' : '#808088'} />
              {cat.label}
            </button>
          )
        })}
      </div>

      {/* ── Draggable bottom sheet ── */}
      <div
        ref={sheetRef}
        style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 400,
          height: peekHeight,
          background: '#FAF8F5',
          borderRadius: '28px 28px 0 0',
          boxShadow: '0 -4px 30px rgba(0,0,0,0.08)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          transition: 'height 0.4s cubic-bezier(0.32, 0.72, 0, 1)',
        }}
      >
        {/* Drag handle */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            flexShrink: 0, display: 'flex', justifyContent: 'center',
            padding: '12px 0 8px', cursor: 'grab',
          }}
        >
          <div style={{ width: 40, height: 4, borderRadius: 2, background: '#D1D5DB' }} />
        </div>

        {/* Sheet header */}
        <div style={{ flexShrink: 0, padding: '0 20px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
            <h2 style={{
              fontFamily: "'Outfit', sans-serif", fontSize: 22, fontWeight: 800,
              color: '#1A1A2E', letterSpacing: '-0.02em', margin: 0,
            }}>
              Your neighborhood
            </h2>
            <span style={{
              fontFamily: "'Outfit', sans-serif", fontSize: 12, fontWeight: 600,
              padding: '3px 10px', borderRadius: 12,
              background: '#F0EDE8', color: '#808088',
            }}>
              {filteredRecs.length} places
            </span>
          </div>
          <p style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 500,
            color: '#808088', margin: 0,
          }}>
            Discover what's around you in {cityName}
          </p>
        </div>

        {/* Horizontal carousel (always visible) */}
        <div
          className="no-scrollbar"
          style={{
            flexShrink: 0, display: 'flex', gap: 12, overflowX: 'auto',
            padding: '0 20px 16px',
            scrollSnapType: 'x mandatory',
          }}
        >
          {filteredRecs.slice(0, 12).map(rec => {
            const cs = MAP_CATEGORY_STYLES[rec.category]
            const isSelected = selectedPlace?.id === rec.id
            return (
              <button
                key={rec.id}
                onClick={() => handleCardTap(rec)}
                style={{
                  flexShrink: 0, width: 160, borderRadius: 22, padding: 16,
                  display: 'flex', flexDirection: 'column', gap: 8,
                  border: isSelected ? `2px solid ${cs.iconColor}` : '2px solid transparent',
                  backgroundColor: isSelected ? 'white' : cs.cardBg,
                  textAlign: 'left', cursor: 'pointer',
                  boxShadow: isSelected
                    ? `0 4px 20px ${cs.iconColor}25`
                    : '0 2px 8px rgba(0,0,0,0.04)',
                  transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                  transition: 'all 0.2s ease',
                  scrollSnapAlign: 'start',
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  backgroundColor: isSelected ? cs.cardBg : cs.iconBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <SvgIcon name={categoryIconName(rec.category)} size={20} color={cs.iconColor} />
                </div>
                <p style={{
                  fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 700,
                  color: '#1A1A2E', lineHeight: 1.25, margin: 0,
                  overflow: 'hidden', textOverflow: 'ellipsis',
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                }}>
                  {rec.name}
                </p>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 4,
                  fontFamily: "'Outfit', sans-serif", fontSize: 12, fontWeight: 500, color: '#6B6B7B',
                }}>
                  <span>{rec.distance}</span>
                  {rec.rating > 0 && (
                    <>
                      <span style={{ opacity: 0.4 }}>·</span>
                      <SvgIcon name="star" size={11} color="#F59E0B" />
                      <span>{rec.rating.toFixed(1)}</span>
                    </>
                  )}
                </div>
                {rec.isFeatured && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 4,
                    fontSize: 11, fontWeight: 600, fontFamily: "'Outfit', sans-serif",
                    padding: '2px 8px', borderRadius: 10, width: 'fit-content',
                    background: 'linear-gradient(135deg, #FFF3E0, #FFE0B2)',
                    color: '#E07830',
                  }}>
                    <SvgIcon name="star" size={10} color="#E07830" />
                    Host pick
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Expanded vertical list */}
        <div style={{
          flex: 1, overflowY: 'auto', overscrollBehavior: 'contain',
          padding: '4px 20px 24px',
          opacity: sheetExpanded ? 1 : 0,
          transition: 'opacity 0.3s ease',
          pointerEvents: sheetExpanded ? 'auto' : 'none',
        }}>
          {/* Section divider */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14,
          }}>
            <div style={{ height: 1, flex: 1, background: '#E8E5E1' }} />
            <span style={{
              fontFamily: "'Outfit', sans-serif", fontSize: 12, fontWeight: 600,
              color: '#B0B0B8', textTransform: 'uppercase', letterSpacing: '0.05em',
            }}>
              All nearby
            </span>
            <div style={{ height: 1, flex: 1, background: '#E8E5E1' }} />
          </div>

          {filteredRecs.map((rec, index) => {
            const cs = MAP_CATEGORY_STYLES[rec.category]
            const isSelected = selectedPlace?.id === rec.id
            return (
              <div
                key={rec.id}
                style={{
                  animation: 'slide-up-fade 0.3s ease-out both',
                  animationDelay: `${index * 40}ms`,
                }}
              >
                <button
                  onClick={() => handlePlaceClick(rec)}
                  style={{
                    width: '100%', textAlign: 'left', cursor: 'pointer',
                    display: 'flex', alignItems: 'flex-start', gap: 14,
                    padding: 14, borderRadius: 20, marginBottom: 8,
                    border: isSelected ? `1.5px solid ${cs.iconColor}40` : '1.5px solid transparent',
                    backgroundColor: isSelected ? 'white' : '#FFFFFF',
                    boxShadow: isSelected
                      ? `0 4px 16px ${cs.iconColor}15`
                      : '0 1px 4px rgba(0,0,0,0.04)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {/* Category icon */}
                  <div style={{
                    width: 48, height: 48, borderRadius: 16, flexShrink: 0,
                    backgroundColor: cs.cardBg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <SvgIcon name={categoryIconName(rec.category)} size={22} color={cs.iconColor} />
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 700,
                        color: '#1A1A2E', lineHeight: 1.3,
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>
                        {rec.name}
                        {rec.isFeatured && (
                          <span style={{
                            marginLeft: 6, fontSize: 10, fontWeight: 600,
                            padding: '1px 6px', borderRadius: 8,
                            background: '#FFF3E0', color: '#E07830',
                            verticalAlign: 'middle',
                          }}>
                            <SvgIcon name="star" size={8} color="#E07830" /> Pick
                          </span>
                        )}
                      </div>
                      <span style={{
                        flexShrink: 0, fontFamily: "'Outfit', sans-serif",
                        fontSize: 12, fontWeight: 500,
                        padding: '2px 8px', borderRadius: 10,
                        background: '#F0EDE8', color: '#808088',
                      }}>
                        {rec.distance}
                      </span>
                    </div>

                    {rec.description && (
                      <p style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 500,
                        color: '#808088', margin: '2px 0 0', lineHeight: 1.4,
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>
                        {rec.description}
                      </p>
                    )}

                    {/* Rating + price + tags */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                      {rec.rating > 0 && (
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: 4,
                          padding: '2px 8px', borderRadius: 6, background: '#FFFBEB',
                        }}>
                          <SvgIcon name="star" size={11} color="#F59E0B" />
                          <span style={{ fontSize: 12, fontWeight: 700, color: '#92400E' }}>
                            {rec.rating.toFixed(1)}
                          </span>
                          {rec.reviewCount > 0 && (
                            <span style={{ fontSize: 11, color: '#D97706', opacity: 0.7 }}>
                              ({rec.reviewCount > 999 ? `${(rec.reviewCount / 1000).toFixed(1)}k` : rec.reviewCount})
                            </span>
                          )}
                        </div>
                      )}
                      {rec.priceLevel && (
                        <span style={{ fontSize: 13, fontWeight: 500 }}>
                          <span style={{ color: '#374151' }}>{'€'.repeat(rec.priceLevel)}</span>
                          <span style={{ color: '#E5E7EB' }}>{'€'.repeat(4 - rec.priceLevel)}</span>
                        </span>
                      )}
                      {rec.tags.slice(0, 2).map(tag => (
                        <span key={tag} style={{
                          fontSize: 11, fontWeight: 500,
                          padding: '2px 8px', borderRadius: 10,
                          background: `${cs.cardBg}88`, color: cs.iconColor,
                        }}>
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Host note preview */}
                    {rec.hostNote && (
                      <div style={{
                        marginTop: 8, display: 'flex', alignItems: 'flex-start', gap: 6,
                        padding: '6px 10px', borderRadius: 12,
                        background: 'linear-gradient(135deg, #F5F3FF, #F5F3FF80)',
                        border: '1px solid #EDE9FE99',
                      }}>
                        <SvgIcon name="clipboard" size={12} color="#7C3AED" className="mt-0.5 flex-shrink-0" />
                        <p style={{
                          fontSize: 12, fontWeight: 500, color: '#6D28D9', lineHeight: 1.4, margin: 0,
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                          {rec.hostNote}
                        </p>
                      </div>
                    )}
                  </div>
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Place detail sheet */}
      {selectedPlace && (
        <PlaceDetailSheet
          place={selectedPlace}
          propertyCenter={mapCenter}
          onClose={() => setSelectedPlace(null)}
        />
      )}
    </div>
  )
}

// ============================================================================
// Main Page
// ============================================================================

export function GuestGuidePage() {
  const { accessCode } = useParams<{ accessCode: string }>()
  const { data: guide, isLoading, error } = useGuestGuide(accessCode || '')
  const [activeTab, setActiveTab] = useState<TabId>('home')
  const [showHelp, setShowHelp] = useState(false)

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <span className="text-4xl mb-4 block">😕</span>
          <h1 className="text-xl font-bold mb-2">Guide Not Found</h1>
          <Link to={`/${accessCode}`} className="text-primary">
            ← Back to chat
          </Link>
        </div>
      </div>
    )
  }

  if (isLoading || !guide) {
    return (
      <div className="min-h-screen bg-background p-4">
        <Skeleton className="h-8 w-32 mb-4" />
        <Skeleton className="h-40 rounded-2xl mb-4" />
        <Skeleton className="h-24 rounded-xl mb-2" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    )
  }

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#F5F5F7',
      overflow: 'hidden',
    }}>
      {/* Content — fills space between top and bottom nav */}
      {activeTab === 'home' && <HomeTab guide={guide} onNavigate={setActiveTab} />}
      {activeTab === 'info' && (
        <div className="flex-1" style={{ overflowY: 'auto' }}>
          <InfoTab guide={guide} />
        </div>
      )}
      {activeTab === 'map' && <MapTab guide={guide} accessCode={accessCode || ''} />}
      {activeTab === 'ai' && <ChatTab guide={guide} />}

      {/* Help Modal */}
      {showHelp && (
        <HelpModal guide={guide} onClose={() => setShowHelp(false)} />
      )}

      {/* Bottom Navigation — hidden on home (single-scroll view) */}
      {activeTab !== 'home' && <BottomTabs activeTab={activeTab} onSelect={setActiveTab} />}
    </div>
  )
}
