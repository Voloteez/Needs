import { useState, useCallback, useRef, useEffect } from 'react'
import { Home as HomeIcon, Info, Map, MessageCircle, Bell, ArrowRight, Wifi } from 'lucide-react'
import { MapContainer, TileLayer, Marker } from 'react-leaflet'
import L from 'leaflet'
import { cn } from '@/lib/utils'
import type { OnboardingState, GuideModuleId, GuideModuleState } from '../types'
import { buildPreviewGuide } from '../OnboardingPage'
import type { DigitalGuide } from '@/types/guide'
import { fetchNearbyPlaces, type NearbyPlace, type PlaceCategory } from '@/api/nearbyPlaces'
import { enrichPlacesBatch } from '@/api/googlePlaces'
import { SvgIcon, svgIconHtml, categoryIconName } from '@/utils/icons'
import { highlightPlaceholders, InfoBadge } from '@/components/ui/rich-text'
import { reviewGuide, type ReviewGuideIssue } from '@/api/guideReview'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

// ============================================================================
// Shopify-style Theme Editor Colors
// ============================================================================

const THEME = {
  panelBg: '#FAFAFA',
  mainBg: '#F1F1F1',
  white: '#FFFFFF',
  border: '#E3E3E3',
  borderLight: '#EFEFEF',
  textPrimary: '#1A1A1A',
  textSecondary: '#6D7175',
  textTertiary: '#999DA0',
  accent: '#60A5FA',
  accentHover: '#3B82F6',
  warning: '#EF6C00',
  warningBg: '#FFF3E0',
  success: '#3B82F6',
  selectedBg: '#DBEAFE',
  hoverBg: '#F6F6F7',
  inputBorder: '#C9CCCF',
  inputFocus: '#60A5FA',
} as const

// ============================================================================
// Inline Edit Modal — focused overlay for editing a single field
// ============================================================================

interface InlineEditState {
  moduleId: GuideModuleId
  fieldName: string
  label: string
  placeholder: string
  inputType: 'text' | 'textarea'
}

function InlineEditModal({
  editState,
  modules,
  onSave,
  onClose,
}: {
  editState: InlineEditState
  modules: GuideModuleState[]
  onSave: (moduleId: GuideModuleId, data: Record<string, unknown>) => void
  onClose: () => void
}) {
  const mod = modules.find(m => m.id === editState.moduleId)
  const currentData = mod?.data || {}
  const currentValue = (currentData[editState.fieldName] as string) || ''
  const [value, setValue] = useState(currentValue)

  const handleSave = () => {
    onSave(editState.moduleId, { ...currentData, [editState.fieldName]: value })
    onClose()
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        backgroundColor: 'rgba(0,0,0,0.35)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 20,
          padding: '28px 24px 24px',
          width: 400,
          maxWidth: '90vw',
          boxShadow: '0 25px 50px rgba(0,0,0,0.2)',
          fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif",
        }}
      >
        <p style={{
          fontSize: 11, fontWeight: 600, color: '#DC2626',
          textTransform: 'uppercase', letterSpacing: '0.06em',
          margin: '0 0 6px',
        }}>
          Missing information
        </p>
        <h3 style={{
          fontSize: 20, fontWeight: 700, color: '#1A1A2E',
          margin: '0 0 16px', letterSpacing: '-0.02em',
        }}>
          {editState.label}
        </h3>

        {editState.inputType === 'textarea' ? (
          <textarea
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={editState.placeholder}
            rows={4}
            style={{
              width: '100%', padding: '12px 14px',
              borderRadius: 12, border: '1.5px solid #E5E7EB',
              fontSize: 15, fontFamily: 'inherit',
              lineHeight: 1.6, resize: 'vertical',
              outline: 'none', transition: 'border-color 0.15s',
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = '#6B5BA0' }}
            onBlur={(e) => { e.currentTarget.style.borderColor = '#E5E7EB' }}
          />
        ) : (
          <input
            autoFocus
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={editState.placeholder}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave() }}
            style={{
              width: '100%', padding: '12px 14px',
              borderRadius: 12, border: '1.5px solid #E5E7EB',
              fontSize: 15, fontFamily: 'inherit',
              outline: 'none', transition: 'border-color 0.15s',
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = '#6B5BA0' }}
            onBlur={(e) => { e.currentTarget.style.borderColor = '#E5E7EB' }}
          />
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button
            onClick={onClose}
            style={{
              flex: 1, padding: '11px 16px', borderRadius: 12,
              border: '1.5px solid #E5E7EB', backgroundColor: '#FFFFFF',
              fontSize: 14, fontWeight: 600, color: '#6B7280',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            style={{
              flex: 1, padding: '11px 16px', borderRadius: 12,
              border: 'none', backgroundColor: '#6B5BA0',
              fontSize: 14, fontWeight: 600, color: '#FFFFFF',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

// Field definitions for badge → edit modal mapping
const BADGE_FIELD_MAP: Record<string, InlineEditState> = {
  'check-in:time': { moduleId: 'check-in', fieldName: 'time', label: 'Check-in time', placeholder: 'e.g. 3:00 PM', inputType: 'text' },
  'check-in:instructions': { moduleId: 'check-in', fieldName: 'instructions', label: 'Check-in instructions', placeholder: 'e.g. Take elevator to floor 3, apartment 3B on the left', inputType: 'textarea' },
  'arrival-info:content': { moduleId: 'arrival-info', fieldName: 'content', label: 'Address & arrival info', placeholder: 'e.g. 12 Rue de la Paix, 75002 Paris', inputType: 'textarea' },
  'wifi:networkName': { moduleId: 'wifi', fieldName: 'networkName', label: 'WiFi network name', placeholder: 'e.g. MyHomeWiFi', inputType: 'text' },
  'wifi:password': { moduleId: 'wifi', fieldName: 'password', label: 'WiFi password', placeholder: 'e.g. MySecurePass123', inputType: 'text' },
  'useful-numbers:hostPhone': { moduleId: 'useful-numbers', fieldName: 'hostPhone', label: 'Your phone number', placeholder: 'e.g. +33 6 12 34 56 78', inputType: 'text' },
  'useful-numbers:hostEmail': { moduleId: 'useful-numbers', fieldName: 'hostEmail', label: 'Your email address', placeholder: 'e.g. host@example.com', inputType: 'text' },
  'digicode:content': { moduleId: 'digicode', fieldName: 'content', label: 'Access code / key location', placeholder: 'e.g. Door code: 1234, Lockbox on the left', inputType: 'textarea' },
  'check-out:time': { moduleId: 'check-out', fieldName: 'time', label: 'Check-out time', placeholder: 'e.g. 11:00 AM', inputType: 'text' },
  'check-out:keyReturn': { moduleId: 'check-out', fieldName: 'keyReturn', label: 'Key return instructions', placeholder: 'e.g. Leave keys on the kitchen table', inputType: 'text' },
}

// ============================================================================
// Section Groups (Shopify-style tree structure)
// ============================================================================

interface SectionGroupDef {
  id: string
  label: string
  items: SectionItemDef[]
}

interface SectionItemDef {
  moduleId: GuideModuleId
  label: string
  iconName: string
  fields: SectionFieldDef[]
}

type PreviewTab = 'home' | 'info' | 'map' | 'ai'

interface SectionFieldDef {
  fieldName: string
  label: string
  inputType: 'text' | 'textarea'
  placeholder: string
  infoCardId: InfoCardId
  targetTab?: PreviewTab
  isMissing?: (guide: DigitalGuide, modules: GuideModuleState[]) => boolean
  /** If set, show as single-choice buttons instead of text input. Use { value: '', label: 'Other' } for custom text. */
  choices?: { value: string; label: string; allowsDetail?: boolean; detailPlaceholder?: string }[]
  /** Optional: use previous answers to build a contextual question (e.g. "Your place is at X. How do guests get there?") */
  getLabel?: (guide: DigitalGuide, modules: GuideModuleState[]) => string
}

/** Short editable v1 for welcome message so the host can tweak instead of writing from scratch. */
const WELCOME_MESSAGE_V1 = "Welcome! We're so glad you're here. You'll find check-in, WiFi, and everything you need in this guide — make yourself at home."

const SECTION_GROUPS: SectionGroupDef[] = [
  {
    id: 'header',
    label: 'Header',
    items: [
      {
        moduleId: 'welcome-message',
        label: 'Welcome message',
        iconName: 'house',
        fields: [
          {
            fieldName: 'message',
            label: 'Short welcome message (1–2 sentences)',
            inputType: 'textarea',
            placeholder: 'e.g. Welcome! Make yourself at home.',
            infoCardId: 'arrival',
            targetTab: 'home',
          },
        ],
      },
    ],
  },
  {
    id: 'essentials',
    label: 'Essentials',
    items: [
      {
        moduleId: 'wifi',
        label: 'WiFi',
        iconName: 'wifi',
        fields: [
          {
            fieldName: 'networkName',
            label: 'WiFi network name?',
            inputType: 'text',
            placeholder: 'e.g. MyHomeWiFi',
            infoCardId: 'wifi',
            isMissing: (g) => !g.essentials.wifi.networkName || g.essentials.wifi.networkName.includes('['),
          },
          {
            fieldName: 'password',
            label: 'WiFi password?',
            inputType: 'text',
            placeholder: 'e.g. MySecurePass123',
            infoCardId: 'wifi',
            isMissing: (g) => !g.essentials.wifi.password || g.essentials.wifi.password.includes('['),
          },
        ],
      },
      {
        moduleId: 'digicode',
        label: 'Access code',
        iconName: 'key',
        fields: [
          {
            fieldName: 'content',
            label: 'How do guests get the keys?',
            inputType: 'textarea',
            placeholder: 'e.g. Door: 1234. Lockbox left of door.',
            infoCardId: 'arrival',
            isMissing: (_g, modules) => {
              const mod = modules.find(m => m.id === 'digicode')
              const content = (mod?.data?.content as string) || ''
              return !content || content.includes('[')
            },
            choices: [
              { value: 'Key handed over in person', label: 'In person' },
              { value: 'Under the mat or flowerpot', label: 'Under the mat / flowerpot', allowsDetail: true, detailPlaceholder: 'e.g. Left of the door' },
              { value: 'Lockbox by the door (code in message)', label: 'Lockbox' },
              { value: 'Keypad / door code (sent before arrival)', label: 'Keypad / door code' },
              { value: '', label: 'Other (specify below)' },
            ],
          },
        ],
      },
      {
        moduleId: 'check-in',
        label: 'Check-in',
        iconName: 'key',
        fields: [
          {
            fieldName: 'time',
            label: 'What time is check-in?',
            inputType: 'text',
            placeholder: 'e.g. 3:00 PM',
            infoCardId: 'arrival',
            isMissing: (_g, modules) => {
              const mod = modules.find(m => m.id === 'check-in')
              const t = (mod?.data?.time as string) || ''
              return !t || t.trim() === ''
            },
          },
          {
            fieldName: 'instructions',
            label: 'How do guests get in? (1–2 short lines)',
            inputType: 'textarea',
            placeholder: 'e.g. Elevator to floor 3, apartment 3B on the left',
            infoCardId: 'arrival',
            isMissing: (_g, modules) => {
              const mod = modules.find(m => m.id === 'check-in')
              const instr = (mod?.data?.instructions as string) || ''
              return !instr || instr.includes('[')
            },
            getLabel: (_guide, modules) => {
              const digi = modules.find(m => m.id === 'digicode')
              const keyWhere = (digi?.data?.content as string) || ''
              const hasKey = keyWhere && !keyWhere.includes('[')
              return hasKey
                ? `You said keys are at: ${keyWhere}. Add any extra access steps (e.g. elevator to floor 3, apartment 3B)`
                : 'How do guests get in? (1–2 short lines)'
            },
          },
        ],
      },
      {
        moduleId: 'check-out',
        label: 'Check-out',
        iconName: 'exit',
        fields: [
          {
            fieldName: 'time',
            label: 'What time is check-out?',
            inputType: 'text',
            placeholder: 'e.g. 11:00 AM',
            infoCardId: 'farewell',
            isMissing: (_g, modules) => {
              const mod = modules.find(m => m.id === 'check-out')
              const t = (mod?.data?.time as string) || ''
              return !t || t.trim() === ''
            },
          },
          {
            fieldName: 'keyReturn',
            label: 'Where do guests leave the keys?',
            inputType: 'text',
            placeholder: 'e.g. Kitchen table / lockbox',
            infoCardId: 'farewell',
            isMissing: (_g, modules) => {
              const mod = modules.find(m => m.id === 'check-out')
              const v = (mod?.data?.keyReturn as string) || ''
              return !v || v.trim() === ''
            },
            choices: [
              { value: 'Same as check-in', label: 'Same as check-in' },
              { value: 'Kitchen table', label: 'Kitchen table' },
              { value: 'Lockbox', label: 'Lockbox' },
              { value: 'Mail slot / through the door', label: 'Mail slot' },
              { value: '', label: 'Other (specify below)' },
            ],
          },
          {
            fieldName: 'content',
            label: 'Any check-out steps? (optional)',
            inputType: 'textarea',
            placeholder: 'e.g. Strip beds, take out trash',
            infoCardId: 'farewell',
            getLabel: (_guide, modules) => {
              const mod = modules.find(m => m.id === 'check-out')
              const time = ((mod?.data?.time as string) || '').trim()
              return time && !time.includes('[')
                ? `Check-out is at ${time}. Any extra steps for guests? (optional)`
                : 'Any check-out steps? (optional)'
            },
          },
        ],
      },
    ],
  },
  {
    id: 'travel',
    label: 'Travel',
    items: [
      {
        moduleId: 'arrival-info',
        label: 'Arrival info',
        iconName: 'mapPin',
        fields: [
          {
            fieldName: 'content',
            label: 'How do guests get there? (transport, address)',
            inputType: 'textarea',
            placeholder: 'e.g. Metro line 4, station X. 5 min walk.',
            infoCardId: 'arrival',
            getLabel: (guide) => {
              const a = guide.checkIn?.address
              const shortAddr = a ? [a.street, a.city].filter(Boolean).join(', ') : ''
              return shortAddr
                ? `Your place is at ${shortAddr}. How do guests get there? (transport from airport/station)`
                : 'How do guests get there? (transport, address)'
            },
          },
          {
            fieldName: 'parking',
            label: 'Where can guests park?',
            inputType: 'textarea',
            placeholder: 'e.g. Free street parking on Rue X',
            infoCardId: 'arrival',
            isMissing: (g) => !g.checkIn.parking?.available,
            choices: [
              { value: 'Free street parking nearby', label: 'Free street parking' },
              { value: 'Paid street parking nearby', label: 'Paid street parking' },
              { value: 'Private garage / driveway', label: 'Garage / private' },
              { value: 'No dedicated parking', label: 'No parking' },
              { value: '', label: 'Other (specify below)' },
            ],
          },
        ],
      },
      {
        moduleId: 'departure-info',
        label: 'Departure info',
        iconName: 'exit',
        fields: [
          {
            fieldName: 'content',
            label: 'Tips for departure day? (e.g. taxi to airport, luggage storage)',
            inputType: 'textarea',
            placeholder: 'e.g. Taxi to airport ~30 min. Luggage can stay in the hallway until 6pm.',
            infoCardId: 'farewell',
          },
        ],
      },
    ],
  },
  {
    id: 'local',
    label: 'Local area',
    items: [
      {
        moduleId: 'around-me',
        label: 'Around me',
        iconName: 'mapPin',
        fields: [
          {
            fieldName: 'content',
            label: 'Best nearby spots? (cafes, restaurants)',
            inputType: 'textarea',
            placeholder: 'e.g. Café X 2 min, bakery on the corner',
            infoCardId: 'area',
            targetTab: 'map',
          },
        ],
      },
    ],
  },
  {
    id: 'contacts-rules',
    label: 'Contacts & Rules',
    items: [
      {
        moduleId: 'useful-numbers',
        label: 'Useful numbers',
        iconName: 'phone',
        fields: [
          {
            fieldName: 'hostPhone',
            label: 'Your phone number for guests?',
            inputType: 'text',
            placeholder: 'e.g. +33 6 12 34 56 78',
            infoCardId: 'contacts',
            isMissing: (g) => !g.emergency.hostContact.phone,
          },
          {
            fieldName: 'content',
            label: 'Emergency numbers? (optional)',
            inputType: 'textarea',
            placeholder: 'e.g. Doctor, hospital, police',
            infoCardId: 'contacts',
          },
        ],
      },
      {
        moduleId: 'practical-info',
        label: 'House rules',
        iconName: 'shield',
        fields: [
          {
            fieldName: 'content',
            label: 'House rules? (no smoking, quiet hours, etc.)',
            inputType: 'textarea',
            placeholder: 'e.g. No smoking. Quiet 10PM–8AM.',
            infoCardId: 'rules',
            isMissing: (g) => g.houseRules.rules.length === 0,
          },
        ],
      },
      {
        moduleId: 'guestbook',
        label: 'Guestbook',
        iconName: 'clipboard',
        fields: [
          {
            fieldName: 'content',
            label: 'Guestbook / review message? (optional)',
            inputType: 'textarea',
            placeholder: 'e.g. We’d love a review when you leave!',
            infoCardId: 'rules',
          },
        ],
      },
    ],
  },
]

// Helper: count missing fields for a section item
function countMissingFields(item: SectionItemDef, guide: DigitalGuide, modules: GuideModuleState[]): number {
  return item.fields.filter(f => f.isMissing?.(guide, modules)).length
}

// ============================================================================
// Main Component
// ============================================================================

interface GuideReviewStepProps {
  state: OnboardingState
  onContinue: () => void
  isSubmitting: boolean
  onUpdateModuleData: (id: GuideModuleId, data: Record<string, unknown>) => void
}

export function GuideReviewStep({ state, onContinue, isSubmitting, onUpdateModuleData }: GuideReviewStepProps) {
  const guide = buildPreviewGuide(state)
  const [highlightCard, setHighlightCard] = useState<InfoCardId | null>(null)
  const [navigateToTab, setNavigateToTab] = useState<PreviewTab | null>(null)
  const [selectedModuleId, setSelectedModuleId] = useState<GuideModuleId | null>(null)
  const [inlineEdit, setInlineEdit] = useState<InlineEditState | null>(null)
  const [expandedGroups, setExpandedGroups] = useState<string[]>(
    SECTION_GROUPS.map(g => g.id) // all expanded by default
  )
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [reviewIssues, setReviewIssues] = useState<ReviewGuideIssue[] | null>(null)
  const [showQuestionsPanel, setShowQuestionsPanel] = useState(true)

  const handleSelectModule = (moduleId: GuideModuleId, firstInfoCardId?: InfoCardId, targetTab?: PreviewTab) => {
    setSelectedModuleId(moduleId)
    if (firstInfoCardId) setHighlightCard(firstInfoCardId)
    setNavigateToTab(targetTab ?? null)
  }

  // Open inline edit modal for a specific field
  const handleInlineEdit = (fieldKey: string) => {
    const fieldDef = BADGE_FIELD_MAP[fieldKey]
    if (fieldDef) setInlineEdit(fieldDef)
  }

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev =>
      prev.includes(groupId) ? prev.filter(id => id !== groupId) : [...prev, groupId]
    )
  }

  // Find selected section item
  const selectedItem = selectedModuleId
    ? SECTION_GROUPS.flatMap(g => g.items).find(i => i.moduleId === selectedModuleId) ?? null
    : null

  const handleContinueClick = () => {
    setReviewModalOpen(true)
    if (reviewIssues === null && !isScanning) {
      setIsScanning(true)
      reviewGuide(state.modules)
        .then((r) => {
          setReviewIssues(r.issues)
          setIsScanning(false)
        })
        .catch(() => setIsScanning(false))
    }
  }

  const handleReviewContinue = () => {
    setReviewModalOpen(false)
    onContinue()
  }

  return (
    <div className="flex-1 flex" style={{ backgroundColor: THEME.mainBg, minHeight: 0 }}>
      {/* LEFT SIDEBAR: Section Navigator */}
      <SectionNavigator
        guide={guide}
        modules={state.modules}
        selectedModuleId={selectedModuleId}
        expandedGroups={expandedGroups}
        onSelectModule={handleSelectModule}
        onToggleGroup={toggleGroup}
      />

      {/* CENTER: Phone Preview */}
      <div className="flex-1 flex flex-col items-center py-8 overflow-y-auto">
        <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <PhoneFrame guide={guide} highlightCard={highlightCard} onHighlightCard={setHighlightCard} navigateToTab={navigateToTab} onEditField={handleInlineEdit} />

          {/* Inline edit modal */}
          {inlineEdit && (
            <InlineEditModal
              editState={inlineEdit}
              modules={state.modules}
              onSave={onUpdateModuleData}
              onClose={() => setInlineEdit(null)}
            />
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-center gap-3 mt-6">
            <button
              onClick={handleContinueClick}
              disabled={isSubmitting || isScanning}
              className="px-6 py-2.5 rounded-lg text-white text-sm font-medium transition-all disabled:opacity-60"
              style={{ backgroundColor: '#2563EB' }}
              onMouseEnter={(e) => { if (!isSubmitting && !isScanning) e.currentTarget.style.backgroundColor = '#1D4ED8' }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#2563EB' }}
            >
              {isSubmitting ? 'Continuing...' : isScanning ? 'Scanning guide…' : 'Continue →'}
            </button>
          </div>

          {/* Global AI review indicator */}
          {isScanning && !isSubmitting && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs font-medium text-[#0713FA]">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0713FA]/40" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#0713FA]" />
              </span>
              <span>AI is reviewing your guide…</span>
            </div>
          )}
        </div>
      </div>

      {/* Guide review modal: AI scan results after answering all questions */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Guide review</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {isScanning ? (
              <p className="text-sm text-muted-foreground">Scanning your guide for unclear sentences, missing details, and placeholders…</p>
            ) : reviewIssues !== null ? (
              reviewIssues.length === 0 ? (
                <p className="text-sm text-muted-foreground">No issues found. Your guide looks good!</p>
              ) : (
                <ul className="space-y-3 max-h-[280px] overflow-y-auto">
                  {reviewIssues.map((issue, i) => (
                    <li key={i} className="text-sm border-l-2 pl-3" style={{ borderColor: THEME.warning }}>
                      <span className="font-medium text-muted-foreground capitalize">{issue.type}</span>
                      {issue.location && <span className="text-muted-foreground"> · {issue.location}</span>}
                      {issue.excerpt && <p className="mt-0.5 text-foreground">{issue.excerpt}</p>}
                      {issue.suggestion && <p className="mt-0.5 text-muted-foreground italic">{issue.suggestion}</p>}
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={handleReviewContinue}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-60"
              style={{ backgroundColor: '#2563EB' }}
            >
              Continue to next step
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* RIGHT SIDEBAR: Editor Panel (questions) — closes when user clicks Continue on last question */}
      {showQuestionsPanel && (
        <EditorPanel
          guide={guide}
          modules={state.modules}
          selectedItem={selectedItem}
          onUpdateModule={onUpdateModuleData}
          onHighlight={setHighlightCard}
          onLastQuestionContinue={() => {
            setShowQuestionsPanel(false)
            setReviewModalOpen(true)
            if (reviewIssues === null && !isScanning) {
              setIsScanning(true)
              reviewGuide(state.modules)
                .then((r) => {
                  setReviewIssues(r.issues)
                  setIsScanning(false)
                })
                .catch(() => setIsScanning(false))
            }
          }}
        />
      )}
    </div>
  )
}

// ============================================================================
// Left Sidebar: Section Navigator
// ============================================================================

function SectionNavigator({
  guide,
  modules,
  selectedModuleId,
  expandedGroups,
  onSelectModule,
  onToggleGroup,
}: {
  guide: DigitalGuide
  modules: GuideModuleState[]
  selectedModuleId: GuideModuleId | null
  expandedGroups: string[]
  onSelectModule: (moduleId: GuideModuleId, firstInfoCardId?: InfoCardId, targetTab?: PreviewTab) => void
  onToggleGroup: (groupId: string) => void
}) {
  return (
    <div style={{
      width: 280,
      flexShrink: 0,
      backgroundColor: THEME.white,
      borderRight: `1px solid ${THEME.border}`,
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
    }}>
      <div style={{
        padding: '14px 16px',
        borderBottom: `1px solid ${THEME.borderLight}`,
      }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: THEME.textTertiary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Sections
        </span>
      </div>

      <div style={{ padding: '6px 0', flex: 1 }}>
        {SECTION_GROUPS.map(group => {
          const isExpanded = expandedGroups.includes(group.id)
          const groupMissing = group.items.reduce(
            (sum, item) => sum + countMissingFields(item, guide, modules), 0
          )

          return (
            <div key={group.id} style={{ marginBottom: 2 }}>
              <button
                onClick={() => onToggleGroup(group.id)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 16px',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  borderRadius: 0,
                }}
              >
                <svg
                  width="10" height="10" viewBox="0 0 24 24" fill="none"
                  stroke={THEME.textSecondary} strokeWidth={2}
                  style={{
                    flexShrink: 0,
                    transition: 'transform 0.2s',
                    transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                  }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
                <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: THEME.textPrimary }}>
                  {group.label}
                </span>
                {groupMissing > 0 && (
                  <span style={{
                    fontSize: 11,
                    fontWeight: 500,
                    color: THEME.textSecondary,
                    backgroundColor: THEME.borderLight,
                    padding: '2px 8px',
                    borderRadius: 6,
                  }}>
                    {groupMissing} to do
                  </span>
                )}
              </button>

              {isExpanded && (
                <div style={{ paddingLeft: 4 }}>
                  {group.items.map(item => {
                    const isSelected = selectedModuleId === item.moduleId
                    const missing = countMissingFields(item, guide, modules)
                    const totalTracked = item.fields.filter(f => f.isMissing).length
                    const isComplete = totalTracked > 0 && missing === 0
                    const firstCardId = item.fields[0]?.infoCardId
                    const targetTab = item.fields[0]?.targetTab

                    return (
                      <button
                        key={item.moduleId}
                        onClick={() => onSelectModule(item.moduleId, firstCardId, targetTab)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 12px 8px 28px',
                          backgroundColor: isSelected ? '#DBEAFE' : 'transparent',
                          border: 'none',
                          borderLeft: isSelected ? `3px solid ${THEME.accent}` : '3px solid transparent',
                          cursor: 'pointer',
                          textAlign: 'left',
                          borderRadius: 0,
                          transition: 'background-color 0.15s',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) e.currentTarget.style.backgroundColor = THEME.hoverBg
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent'
                        }}
                      >
                        <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                          <SvgIcon
                            name={item.iconName as Parameters<typeof SvgIcon>[0]['name']}
                            size={16}
                            color={isSelected ? THEME.accent : THEME.textSecondary}
                          />
                        </span>
                        <span style={{
                          flex: 1,
                          fontSize: 13,
                          fontWeight: isSelected ? 600 : 400,
                          color: isSelected ? THEME.textPrimary : THEME.textSecondary,
                        }}>
                          {item.label}
                        </span>
                        {missing > 0 && (
                          <span style={{
                            fontSize: 11,
                            color: THEME.textTertiary,
                            fontWeight: 500,
                          }}>
                            {missing} left
                          </span>
                        )}
                        {isComplete && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={THEME.success} strokeWidth={2.5} style={{ flexShrink: 0 }}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// Right Sidebar: Editor Panel
// ============================================================================

function EditorPanel({
  guide,
  modules,
  selectedItem,
  onUpdateModule,
  onHighlight,
  onLastQuestionContinue,
}: {
  guide: DigitalGuide
  modules: GuideModuleState[]
  selectedItem: SectionItemDef | null
  onUpdateModule: (id: GuideModuleId, data: Record<string, unknown>) => void
  onHighlight: (card: InfoCardId | null) => void
  onLastQuestionContinue?: () => void
}) {
  type StepItem = { groupLabel: string; itemLabel: string; moduleId: GuideModuleId; field: SectionFieldDef }
  const steps: StepItem[] = SECTION_GROUPS.flatMap(g =>
    g.items.flatMap(i =>
      i.fields.map(f => ({ groupLabel: g.label, itemLabel: i.label, moduleId: i.moduleId, field: f }))
    )
  )
  const totalSteps = steps.length
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const hasAutoFilledArrival = useRef(false)
  const [nearbyPlacesForPicker, setNearbyPlacesForPicker] = useState<NearbyPlace[]>([])
  const [loadingNearbyForPicker, setLoadingNearbyForPicker] = useState(false)

  const current = steps[currentStepIndex]
  const stepNumber = currentStepIndex + 1
  const isFirst = currentStepIndex === 0
  const isLast = currentStepIndex === totalSteps - 1
  const isRequired = current?.field.isMissing?.(guide, modules) ?? false

  const handleInputChange = (moduleId: GuideModuleId, fieldName: string, value: string) => {
    const mod = modules.find(m => m.id === moduleId)
    const currentData = mod?.data || {}
    onUpdateModule(moduleId, { ...currentData, [fieldName]: value })
  }

  const getFieldValue = (moduleId: GuideModuleId, fieldName: string): string => {
    const mod = modules.find(m => m.id === moduleId)
    return (mod?.data[fieldName] as string) || ''
  }

  // Auto-fill arrival/transport from address when host lands on this step (AI-assisted)
  useEffect(() => {
    if (!current || current.moduleId !== 'arrival-info' || current.field.fieldName !== 'content') return
    const raw = getFieldValue('arrival-info', 'content')
    const addr = guide.checkIn?.address
    if ((!raw || !raw.trim()) && addr && (addr.street || addr.city) && !hasAutoFilledArrival.current) {
      const fullAddr = [addr.street, addr.city, addr.postalCode, addr.country].filter(Boolean).join(', ')
      const draft = fullAddr
        ? `Address: ${fullAddr}. Guests can use the map in this guide for directions. Add transport from airport/station here if you like.`
        : ''
      if (draft) {
        handleInputChange('arrival-info', 'content', draft)
        hasAutoFilledArrival.current = true
      }
    }
  }, [current?.moduleId, current?.field.fieldName, guide.checkIn?.address, guide.checkIn?.address?.street, guide.checkIn?.address?.city, modules])

  // Fetch nearby places (restaurant, cafe) for "Best nearby spots?" when on that step
  const isAroundMeContent = current?.moduleId === 'around-me' && current?.field.fieldName === 'content'
  useEffect(() => {
    if (!isAroundMeContent || !guide.checkIn?.address?.coordinates) {
      setNearbyPlacesForPicker([])
      return
    }
    const { lat, lng } = guide.checkIn.address.coordinates
    setLoadingNearbyForPicker(true)
    fetchNearbyPlaces(lat, lng, 1500)
      .then((fetched) => {
        const foodPlaces = fetched.filter((p) => p.category === 'restaurant' || p.category === 'cafe')
        setNearbyPlacesForPicker(foodPlaces.slice(0, 50))
      })
      .finally(() => setLoadingNearbyForPicker(false))
  }, [isAroundMeContent, guide.checkIn?.address?.coordinates?.lat, guide.checkIn?.address?.coordinates?.lng])

  /** Treat long default template prose as empty so the host sees a blank field and can write their own format. */
  const isDefaultTemplateContent = (moduleId: string, fieldName: string, val: string) => {
    if (!val || typeof val !== 'string') return false
    const t = val.trim()
    if (t.length < 180) return false
    if (moduleId === 'check-out' && fieldName === 'content') {
      return (
        t.includes('departure checklist') ||
        t.includes('Late check-out') ||
        t.includes('We kindly ask you to respect this time') ||
        (t.includes('Luggage storage:') && t.includes('Safe travels'))
      )
    }
    const looksLikeTemplate =
      t.includes('**') ||
      /\[[A-Z][A-Z0-9_\s]+\]/.test(t) ||
      (t.split(/\n/).length >= 3 && t.length > 300)
    return looksLikeTemplate
  }

  const goPrev = () => { if (!isFirst) setCurrentStepIndex(i => i - 1) }
  const goNext = () => {
    if (current) {
      const raw = getFieldValue(current.moduleId, current.field.fieldName)
      if (current.moduleId === 'welcome-message' && current.field.fieldName === 'message') {
        if (isDefaultTemplateContent(current.moduleId, current.field.fieldName, raw) || !raw?.trim()) {
          handleInputChange(current.moduleId, current.field.fieldName, WELCOME_MESSAGE_V1)
        }
      } else if (isDefaultTemplateContent(current.moduleId, current.field.fieldName, raw)) {
        handleInputChange(current.moduleId, current.field.fieldName, '')
      }
    }
    if (isLast) {
      onLastQuestionContinue?.()
    } else {
      setCurrentStepIndex(i => i + 1)
    }
  }
  const skip = () => {
    if (current) {
      const raw = getFieldValue(current.moduleId, current.field.fieldName)
      if (current.moduleId === 'welcome-message' && current.field.fieldName === 'message') {
        if (isDefaultTemplateContent(current.moduleId, current.field.fieldName, raw) || !raw?.trim()) {
          handleInputChange(current.moduleId, current.field.fieldName, WELCOME_MESSAGE_V1)
        }
      } else if (isDefaultTemplateContent(current.moduleId, current.field.fieldName, raw)) {
        handleInputChange(current.moduleId, current.field.fieldName, '')
      }
    }
    if (isLast) {
      onLastQuestionContinue?.()
    } else {
      setCurrentStepIndex(i => i + 1)
    }
  }

  const inputStyles = (isMissing: boolean) => ({
    width: '100%' as const,
    padding: '12px 14px',
    borderRadius: 12,
    border: `1px solid ${isMissing ? THEME.warning : THEME.inputBorder}`,
    fontSize: 14,
    fontFamily: 'inherit',
    outline: 'none',
    backgroundColor: THEME.white,
    color: THEME.textPrimary,
    transition: 'border-color 0.2s, box-shadow 0.2s',
  })

  if (!current) {
    return (
      <div style={{ width: 320, flexShrink: 0, backgroundColor: THEME.panelBg, borderLeft: `1px solid ${THEME.border}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <p style={{ fontSize: 13, color: THEME.textSecondary }}>No questions to show.</p>
      </div>
    )
  }

  const rawValue = getFieldValue(current.moduleId, current.field.fieldName)
  const isPlaceholderValue = (val: string) => /^\[[^\]]+\]$/.test((val || '').trim())
  const isWelcomeMessageTemplate =
    current.moduleId === 'welcome-message' &&
    current.field.fieldName === 'message' &&
    (isDefaultTemplateContent(current.moduleId, current.field.fieldName, rawValue) || !rawValue?.trim())
  const value =
    isWelcomeMessageTemplate
      ? WELCOME_MESSAGE_V1
      : isDefaultTemplateContent(current.moduleId, current.field.fieldName, rawValue) || isPlaceholderValue(rawValue)
        ? ''
        : rawValue
  const hasChoiceMatch = current.field.choices?.some(c => c.value && c.value === rawValue)
  const showOtherInput = current.field.choices && (rawValue === '' || !hasChoiceMatch)

  const adjustTextareaHeight = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, 4 * 22)}px`
  }, [])

  useEffect(() => {
    if (current?.field.inputType === 'textarea') adjustTextareaHeight(textareaRef.current)
  }, [current?.moduleId, current?.field.fieldName, value, current?.field.inputType, adjustTextareaHeight])

  return (
    <div style={{
      width: 320,
      flexShrink: 0,
      backgroundColor: THEME.panelBg,
      borderLeft: `1px solid ${THEME.border}`,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{ padding: '16px 20px 12px', borderBottom: `1px solid ${THEME.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: THEME.textTertiary, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Question {stepNumber} of {totalSteps}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: THEME.accent }}>{stepNumber}/{totalSteps}</span>
        </div>
        <div style={{ height: 6, borderRadius: 3, backgroundColor: THEME.borderLight, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${(stepNumber / totalSteps) * 100}%`, backgroundColor: THEME.accent, borderRadius: 3, transition: 'width 0.3s ease' }} />
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '20px 20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: THEME.textTertiary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{current.groupLabel}</div>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: THEME.textPrimary, margin: 0, lineHeight: 1.35 }}>{current.field.getLabel ? current.field.getLabel(guide, modules) : current.field.label}</h3>
        {isRequired && <span style={{ fontSize: 12, fontWeight: 600, color: THEME.warning, backgroundColor: THEME.warningBg, padding: '4px 10px', borderRadius: 8, alignSelf: 'flex-start' }}>Required</span>}

        {isAroundMeContent ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <p style={{ fontSize: 12, color: THEME.textSecondary, margin: 0 }}>
              Same list as in the Map tab — select the spots you want to recommend to guests.
            </p>
            {loadingNearbyForPicker ? (
              <p style={{ fontSize: 13, color: THEME.textTertiary }}>Loading nearby places…</p>
            ) : !guide.checkIn?.address?.coordinates ? (
              <p style={{ fontSize: 13, color: THEME.textTertiary }}>Add your property address first so we can find nearby spots.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {nearbyPlacesForPicker.map((place) => {
                  const contentStr = getFieldValue('around-me', 'content')
                  const selectedNames = contentStr
                    .split(/\s*\.\s*/)
                    .map((s) => s.replace(/,.*$/, '').trim())
                    .filter(Boolean)
                  const isSelected = selectedNames.some((n) => n === place.name)
                  const toggle = () => {
                    const nextNames = isSelected
                      ? selectedNames.filter((n) => n !== place.name)
                      : [...selectedNames, place.name]
                    const nextPlaces = nextNames
                      .map((name) => {
                        const p = nearbyPlacesForPicker.find((x) => x.name === name)
                        return p ? `${p.name}, ${p.distance}` : name
                      })
                      .filter(Boolean)
                    handleInputChange('around-me', 'content', nextPlaces.join('. '))
                    onHighlight(current.field.infoCardId)
                  }
                  return (
                    <li key={place.id}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, color: THEME.textPrimary }}>
                        <input type="checkbox" checked={isSelected} onChange={toggle} style={{ width: 18, height: 18, accentColor: THEME.accent }} />
                        <span style={{ flex: 1 }}>{place.name}</span>
                        <span style={{ fontSize: 11, color: THEME.textTertiary }}>{place.distance}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
            {nearbyPlacesForPicker.length === 0 && !loadingNearbyForPicker && guide.checkIn?.address?.coordinates && (
              <p style={{ fontSize: 13, color: THEME.textTertiary }}>No restaurants or cafés found nearby. You can type recommendations in the Map tab.</p>
            )}
          </div>
        ) : current.field.choices ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {current.field.choices.map((choice) => {
              const isChoiceSelected = choice.value
                ? rawValue === choice.value || (rawValue.startsWith(choice.value) && (rawValue.length === choice.value.length || rawValue[choice.value.length] === ' '))
                : (value === '' || !hasChoiceMatch)
              const isOther = choice.value === ''
              const detailSuffix = choice.value && choice.allowsDetail && rawValue.startsWith(choice.value)
                ? rawValue.slice(choice.value.length).replace(/^\s+/, '')
                : ''
              return (
                <div key={choice.label}>
                  <button
                    type="button"
                    onClick={() => {
                      if (isOther) {
                        handleInputChange(current.moduleId, current.field.fieldName, '')
                        onHighlight(current.field.infoCardId)
                      } else {
                        handleInputChange(current.moduleId, current.field.fieldName, choice.value)
                        onHighlight(current.field.infoCardId)
                      }
                    }}
                    style={{
                      width: '100%', textAlign: 'left', padding: '14px 16px', borderRadius: 12,
                      border: `2px solid ${isChoiceSelected ? THEME.accent : THEME.border}`,
                      backgroundColor: isChoiceSelected ? '#DBEAFE' : THEME.white, color: THEME.textPrimary, fontSize: 14, fontWeight: 500, cursor: 'pointer',
                      transition: 'border-color 0.2s, background-color 0.2s',
                    }}
                  >
                    {choice.label}
                  </button>
                  {isOther && (value === '' || !hasChoiceMatch) && (
                    <div style={{ marginTop: 10 }}>
                      <input
                        type="text"
                        value={hasChoiceMatch ? '' : value}
                        onChange={(e) => { handleInputChange(current.moduleId, current.field.fieldName, e.target.value); onHighlight(current.field.infoCardId) }}
                        placeholder={current.field.placeholder}
                        style={{ ...inputStyles(false), marginTop: 4 }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = THEME.inputFocus; e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.inputFocus}22` }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = THEME.inputBorder; e.currentTarget.style.boxShadow = 'none' }}
                      />
                    </div>
                  )}
                  {!isOther && choice.allowsDetail && isChoiceSelected && (
                    <div style={{ marginTop: 10 }}>
                      <input
                        type="text"
                        value={detailSuffix}
                        onChange={(e) => {
                          const v = e.target.value.trim()
                          handleInputChange(current.moduleId, current.field.fieldName, v ? `${choice.value} ${v}` : choice.value)
                          onHighlight(current.field.infoCardId)
                        }}
                        placeholder={choice.detailPlaceholder ?? current.field.placeholder}
                        style={{ ...inputStyles(false), marginTop: 4 }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = THEME.inputFocus; e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.inputFocus}22` }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = THEME.inputBorder; e.currentTarget.style.boxShadow = 'none' }}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : current.field.inputType === 'textarea' ? (
          <>
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => {
                handleInputChange(current.moduleId, current.field.fieldName, e.target.value)
                onHighlight(current.field.infoCardId)
                adjustTextareaHeight(e.currentTarget)
              }}
              placeholder={current.field.placeholder}
              rows={4}
              style={{ ...inputStyles(isRequired && !value), lineHeight: 1.5, resize: 'none', minHeight: 88 }}
              onFocus={(e) => { e.currentTarget.style.borderColor = THEME.inputFocus; e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.inputFocus}22` }}
              onBlur={(e) => { e.currentTarget.style.borderColor = (isRequired && !value) ? THEME.warning : THEME.inputBorder; e.currentTarget.style.boxShadow = 'none' }}
            />
            {current.moduleId === 'arrival-info' && current.field.fieldName === 'content' && guide.checkIn?.address && (guide.checkIn.address.street || guide.checkIn.address.city) && (
              <div style={{ marginTop: 8 }}>
                <p style={{ fontSize: 12, color: THEME.textSecondary, marginBottom: 8 }}>
                  We have your address — the map in the guide already shows the location. Add transport tips from airport or station below, or use the draft.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const a = guide.checkIn.address
                    const fullAddr = [a.street, a.city, a.postalCode, a.country].filter(Boolean).join(', ')
                    const draft = fullAddr
                      ? `Address: ${fullAddr}. Guests can use the map in this guide for directions. Add transport from airport/station here if you like.`
                      : current.field.placeholder
                    handleInputChange(current.moduleId, current.field.fieldName, draft)
                    onHighlight(current.field.infoCardId)
                  }}
                  style={{
                    fontSize: 12, fontWeight: 500, color: THEME.accent, background: 'none', border: `1px solid ${THEME.accent}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
                  }}
                >
                  Auto-fill from address
                </button>
              </div>
            )}
          </>
        ) : (
          <input
            type="text"
            value={value}
            onChange={(e) => { handleInputChange(current.moduleId, current.field.fieldName, e.target.value); onHighlight(current.field.infoCardId) }}
            placeholder={current.field.placeholder}
            style={inputStyles(isRequired && !value)}
            onFocus={(e) => { e.currentTarget.style.borderColor = THEME.inputFocus; e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.inputFocus}22` }}
            onBlur={(e) => { e.currentTarget.style.borderColor = (isRequired && !value) ? THEME.warning : THEME.inputBorder; e.currentTarget.style.boxShadow = 'none' }}
          />
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto', paddingTop: 20 }}>
          <button type="button" onClick={goPrev} disabled={isFirst} style={{ padding: '10px 16px', borderRadius: 10, border: 'none', backgroundColor: isFirst ? THEME.borderLight : '#DC2626', color: isFirst ? THEME.textTertiary : '#fff', fontSize: 13, fontWeight: 600, cursor: isFirst ? 'default' : 'pointer' }}>← Previous</button>
          <button type="button" onClick={skip} style={{ padding: '10px 14px', borderRadius: 10, border: 'none', backgroundColor: 'transparent', color: THEME.textTertiary, fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>Skip</button>
          <button type="button" onClick={goNext} style={{ flex: 1, padding: '10px 18px', borderRadius: 10, border: 'none', backgroundColor: '#2563EB', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{isLast ? 'Continue →' : 'Next →'}</button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Missing Items Sidebar
// ============================================================================

interface MissingItemDef {
  id: string
  label: string
  iconName: string
  moduleId: GuideModuleId
  fieldName: string
  inputType: 'text' | 'textarea'
  placeholder: string
  infoCardId: InfoCardId
  isMissing: (guide: DigitalGuide, modules: GuideModuleState[]) => boolean
}

const MISSING_ITEM_DEFS: MissingItemDef[] = [
  {
    id: 'wifi-name',
    label: 'WiFi Network',
    iconName: 'wifi',
    moduleId: 'wifi',
    fieldName: 'networkName',
    inputType: 'text',
    placeholder: 'e.g. MyHomeWiFi',
    infoCardId: 'wifi',
    isMissing: (g) => !g.essentials.wifi.networkName || g.essentials.wifi.networkName.includes('['),
  },
  {
    id: 'wifi-password',
    label: 'WiFi Password',
    iconName: 'wifi',
    moduleId: 'wifi',
    fieldName: 'password',
    inputType: 'text',
    placeholder: 'e.g. MySecurePass123',
    infoCardId: 'wifi',
    isMissing: (g) => !g.essentials.wifi.password || g.essentials.wifi.password.includes('['),
  },
  {
    id: 'access-code',
    label: 'Access Code',
    iconName: 'key',
    moduleId: 'digicode',
    fieldName: 'content',
    inputType: 'textarea',
    placeholder: 'e.g. Door code: 1234\nBuilding code: A567',
    infoCardId: 'arrival',
    isMissing: (_g, modules) => {
      const mod = modules.find(m => m.id === 'digicode')
      const content = (mod?.data?.content as string) || ''
      return !content || content.includes('[')
    },
  },
  {
    id: 'checkin-instructions',
    label: 'Check-in Instructions',
    iconName: 'key',
    moduleId: 'check-in',
    fieldName: 'instructions',
    inputType: 'textarea',
    placeholder: 'e.g. Take the elevator to floor 3, apartment 3B on the left',
    infoCardId: 'arrival',
    isMissing: (_g, modules) => {
      const mod = modules.find(m => m.id === 'check-in')
      const instr = (mod?.data?.instructions as string) || ''
      return !instr || instr.includes('[')
    },
  },
  {
    id: 'host-phone',
    label: 'Host Phone',
    iconName: 'phone',
    moduleId: 'useful-numbers',
    fieldName: 'hostPhone',
    inputType: 'text',
    placeholder: 'e.g. +33 6 12 34 56 78',
    infoCardId: 'contacts',
    isMissing: (g) => !g.emergency.hostContact.phone,
  },
  {
    id: 'parking',
    label: 'Parking Info',
    iconName: 'mapPin',
    moduleId: 'arrival-info',
    fieldName: 'parking',
    inputType: 'textarea',
    placeholder: 'e.g. Free street parking on Rue Victor Hugo',
    infoCardId: 'arrival',
    isMissing: (g) => !g.checkIn.parking?.available,
  },
  {
    id: 'house-rules',
    label: 'House Rules',
    iconName: 'shield',
    moduleId: 'practical-info',
    fieldName: 'content',
    inputType: 'textarea',
    placeholder: 'e.g. No smoking inside\nQuiet hours 10PM-8AM\nNo parties',
    infoCardId: 'rules',
    isMissing: (g) => g.houseRules.rules.length === 0,
  },
]

function MissingSidebar({
  guide,
  modules,
  onUpdateModule,
  onHighlight,
}: {
  guide: DigitalGuide
  modules: GuideModuleState[]
  onUpdateModule: (id: GuideModuleId, data: Record<string, unknown>) => void
  onHighlight: (card: InfoCardId | null) => void
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const missingItems = MISSING_ITEM_DEFS.filter(item => item.isMissing(guide, modules))
  const filledItems = MISSING_ITEM_DEFS.filter(item => !item.isMissing(guide, modules))
  const filledCount = filledItems.length
  const totalCount = MISSING_ITEM_DEFS.length
  const progressPct = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 100

  const handleToggle = (item: MissingItemDef) => {
    if (expandedId === item.id) {
      setExpandedId(null)
      onHighlight(null)
    } else {
      setExpandedId(item.id)
      onHighlight(item.infoCardId)
    }
  }

  const handleInputChange = (item: MissingItemDef, value: string) => {
    const mod = modules.find(m => m.id === item.moduleId)
    const currentData = mod?.data || {}
    onUpdateModule(item.moduleId, { ...currentData, [item.fieldName]: value })
  }

  const getModuleValue = (item: MissingItemDef): string => {
    const mod = modules.find(m => m.id === item.moduleId)
    return (mod?.data[item.fieldName] as string) || ''
  }

  // Dark editor panel colors
  const panelBg = '#2B2D31'
  const cardBg = '#35363C'
  const cardBorder = '#43444B'
  const textPrimary = '#E4E5E8'
  const textSecondary = '#8B8D93'
  const accentBlue = '#60A5FA'
  const accentOrange = '#FAA61A'

  return (
    <div style={{
      width: 300, flexShrink: 0, backgroundColor: panelBg,
      borderLeft: `1px solid ${cardBorder}`,
      display: 'flex', flexDirection: 'column',
      overflowY: 'auto', height: '100%',
    }}>
      {/* Panel header */}
      <div style={{
        padding: '20px 20px 16px', borderBottom: `1px solid ${cardBorder}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: textPrimary }}>Editor</span>
      </div>

      <div style={{ padding: '16px 16px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Guide Score card */}
        <div style={{
          backgroundColor: cardBg, borderRadius: 10, border: `1px solid ${cardBorder}`,
          padding: '16px 18px',
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: textSecondary }}>Guide Score</span>
            <span style={{
              fontSize: 36, fontWeight: 700, color: accentBlue,
              lineHeight: 1, letterSpacing: '-0.02em',
            }}>
              {progressPct}<span style={{ fontSize: 16, fontWeight: 600 }}>%</span>
            </span>
          </div>
          <div style={{
            height: 5, borderRadius: 3, backgroundColor: '#1E1F23', overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', width: `${progressPct}%`,
              backgroundColor: accentBlue,
              borderRadius: 3, transition: 'width 0.4s ease',
            }} />
          </div>
        </div>

        {/* Missing items section */}
        {missingItems.length > 0 && (
          <div>
            <span style={{ fontSize: 13, fontWeight: 700, color: textPrimary, display: 'block', marginBottom: 10 }}>
              Missing Items
            </span>
            <div style={{
              backgroundColor: cardBg, borderRadius: 10, border: `1px solid ${cardBorder}`,
              overflow: 'hidden',
            }}>
              {missingItems.map((item, idx) => {
                const isExpanded = expandedId === item.id
                const currentValue = getModuleValue(item)
                return (
                  <div key={item.id} style={{
                    borderTop: idx > 0 ? `1px solid ${cardBorder}` : 'none',
                  }}>
                    <button
                      onClick={() => handleToggle(item)}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                        padding: '12px 16px', backgroundColor: 'transparent',
                        border: 'none', cursor: 'pointer', textAlign: 'left',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#3D3E44' }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent' }}
                    >
                      <div style={{
                        width: 7, height: 7, borderRadius: '50%', backgroundColor: accentOrange, flexShrink: 0,
                      }} />
                      <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: textPrimary }}>
                        {item.label}
                      </span>
                      <svg
                        width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={textSecondary} strokeWidth={2.5}
                        style={{ flexShrink: 0, transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </button>

                    {isExpanded && (
                      <div style={{ padding: '0 16px 14px' }}>
                        {item.inputType === 'textarea' ? (
                          <textarea
                            value={currentValue}
                            onChange={(e) => handleInputChange(item, e.target.value)}
                            placeholder={item.placeholder}
                            rows={3}
                            style={{
                              width: '100%', padding: '10px 12px', borderRadius: 8,
                              border: `1.5px solid ${cardBorder}`, fontSize: 13, fontFamily: 'inherit',
                              resize: 'vertical', outline: 'none', backgroundColor: '#1E1F23',
                              color: textPrimary, transition: 'border-color 0.2s',
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = accentBlue }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = cardBorder }}
                          />
                        ) : (
                          <input
                            type={item.id === 'host-phone' ? 'tel' : 'text'}
                            value={currentValue}
                            onChange={(e) => handleInputChange(item, e.target.value)}
                            placeholder={item.placeholder}
                            style={{
                              width: '100%', padding: '10px 12px', borderRadius: 8,
                              border: `1.5px solid ${cardBorder}`, fontSize: 13, fontFamily: 'inherit',
                              outline: 'none', backgroundColor: '#1E1F23',
                              color: textPrimary, transition: 'border-color 0.2s',
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = accentBlue }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = cardBorder }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Completed section */}
        {filledItems.length > 0 && (
          <div>
            <span style={{ fontSize: 13, fontWeight: 700, color: textPrimary, display: 'block', marginBottom: 10 }}>
              Completed
            </span>
            <div style={{
              backgroundColor: cardBg, borderRadius: 10, border: `1px solid ${cardBorder}`,
              overflow: 'hidden',
            }}>
              {filledItems.map((item, idx) => {
                const val = getModuleValue(item)
                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '11px 16px',
                      borderTop: idx > 0 ? `1px solid ${cardBorder}` : 'none',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={accentBlue} strokeWidth={2.5} style={{ flexShrink: 0 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: textPrimary, display: 'block' }}>{item.label}</span>
                      {val && (
                        <span style={{ fontSize: 11, color: textSecondary, display: 'block', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {val.length > 35 ? val.slice(0, 35) + '...' : val}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Phone Frame with Guide Preview
// ============================================================================

function PhoneFrame({ guide, highlightCard, onHighlightCard, navigateToTab, onEditField }: { guide: DigitalGuide; highlightCard: InfoCardId | null; onHighlightCard?: (card: InfoCardId | null) => void; navigateToTab?: PreviewTab | null; onEditField?: (fieldKey: string) => void }) {
  return (
    <div
      className="overflow-hidden shadow-2xl"
      style={{ width: 375, height: 780, borderRadius: 42 }}
    >
      <GuidePreviewContent guide={guide} highlightCard={highlightCard} onHighlightCard={onHighlightCard} navigateToTab={navigateToTab} onEditField={onEditField} />
    </div>
  )
}

// ============================================================================
// Simplified Guide Preview Content
// ============================================================================

const PREVIEW_TABS: { id: PreviewTab; label: string; icon: React.ReactNode }[] = [
  {
    id: 'home',
    label: 'Home',
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    id: 'info',
    label: 'Info',
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'map',
    label: 'Map',
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
  },
  {
    id: 'ai',
    label: 'AI',
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
  },
]

function GuidePreviewContent({ guide, highlightCard, onHighlightCard, navigateToTab, onEditField }: { guide: DigitalGuide; highlightCard: InfoCardId | null; onHighlightCard?: (card: InfoCardId | null) => void; navigateToTab?: PreviewTab | null; onEditField?: (fieldKey: string) => void }) {
  type PreviewView = 'cover' | 'guide'
  const [view, setView] = useState<PreviewView>('guide')
  const [activeTab, setActiveTab] = useState<PreviewTab>('home')
  const [pendingAIMessage, setPendingAIMessage] = useState<string | null>(null)

  const handleNavigate = useCallback((tab: PreviewTab, initialMessage?: string, highlightCardId?: InfoCardId) => {
    if (tab === 'ai' && initialMessage?.trim()) setPendingAIMessage(initialMessage.trim())
    if (tab === 'info' && highlightCardId) onHighlightCard?.(highlightCardId)
    setActiveTab(tab)
  }, [onHighlightCard])

  // Auto-navigate to the correct tab when a sidebar item is selected
  useEffect(() => {
    if (navigateToTab) {
      setView('guide')
      setActiveTab(navigateToTab)
    } else if (highlightCard) {
      setView('guide')
      setActiveTab('info')
    }
  }, [highlightCard])

  const handleCoverTabSelect = (tab: PreviewTab) => {
    setActiveTab(tab)
    setView('guide')
  }

  if (view === 'cover') {
    return <CoverPreview guide={guide} onEnter={() => setView('guide')} onTabSelect={handleCoverTabSelect} />
  }

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: activeTab === 'home' ? '#F5F5F7' : activeTab === 'info' ? '#F7F8FA' : '#FFFFFF' }}>
      {/* Header — hidden on Home, Info, Map, AI tabs */}
      {activeTab !== 'home' && activeTab !== 'info' && activeTab !== 'map' && activeTab !== 'ai' && (
        <div className="px-4 flex items-center justify-between shrink-0" style={{ height: 48 }}>
          <div>
            <h1 style={{ fontSize: 14, fontWeight: 800, color: '#1A1A2E' }}>{guide.propertyName}</h1>
            <p style={{ fontSize: 10, fontWeight: 500, color: '#9D9DA8' }}>Hosted by {guide.welcome.hostName}</p>
          </div>
          <div className="w-7 h-7 rounded-full bg-red-50 flex items-center justify-center">
            <span className="text-[8px] font-bold text-red-600">SOS</span>
          </div>
        </div>
      )}

      {/* Content */}
      {activeTab === 'home' ? (
        <div className="flex-1 flex flex-col min-h-0">
          <HomePreview guide={guide} onNavigate={handleNavigate} />
        </div>
      ) : activeTab === 'ai' ? (
        <div className="flex-1 flex flex-col min-h-0">
          <AiPreview guide={guide} initialMessage={pendingAIMessage} onInitialMessageConsumed={() => setPendingAIMessage(null)} />
        </div>
      ) : activeTab === 'map' ? (
        <div className="flex-1 flex flex-col min-h-0">
          <MapPreview guide={guide} />
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <div className={activeTab === 'info' ? '' : 'p-3'}>
            {activeTab === 'info' && <InfoPreview guide={guide} highlightCard={highlightCard} onEditField={onEditField} />}
          </div>
        </div>
      )}

      {/* Bottom Tab Bar — same hero3 style on all tabs */}
      <nav className="hero3-phone-tab-bar" aria-label="Main navigation">
        <div
          className={activeTab === 'home' ? 'hero3-phone-tab hero3-phone-tab--active' : 'hero3-phone-tab'}
          onClick={() => setActiveTab('home')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') setActiveTab('home') }}
        >
          <HomeIcon size={22} strokeWidth={1.8} />
          <span>Home</span>
        </div>
        <div
          className={activeTab === 'info' ? 'hero3-phone-tab hero3-phone-tab--active' : 'hero3-phone-tab'}
          onClick={() => setActiveTab('info')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') setActiveTab('info') }}
        >
          <Info size={22} strokeWidth={1.8} />
          <span>Info</span>
        </div>
        <div
          className={activeTab === 'map' ? 'hero3-phone-tab hero3-phone-tab--active' : 'hero3-phone-tab'}
          onClick={() => setActiveTab('map')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') setActiveTab('map') }}
        >
          <Map size={22} strokeWidth={1.8} />
          <span>Map</span>
        </div>
        <div
          className={activeTab === 'ai' ? 'hero3-phone-tab hero3-phone-tab--active' : 'hero3-phone-tab'}
          onClick={() => setActiveTab('ai')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') setActiveTab('ai') }}
        >
          <MessageCircle size={22} strokeWidth={1.8} />
          <span>AI</span>
        </div>
      </nav>
    </div>
  )
}

// ============================================================================
// Cover Page Preview (inside phone frame)
// ============================================================================

function CoverPreview({
  guide,
  onEnter,
  onTabSelect,
}: {
  guide: DigitalGuide
  onEnter: () => void
  onTabSelect: (tab: PreviewTab) => void
}) {
  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden">
      {/* Full-bleed property photo */}
      <div className="absolute inset-0">
        {guide.propertyPhotoUrl ? (
          <img src={guide.propertyPhotoUrl} alt={guide.propertyName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-[#0713FA]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-[#0f3d32]/40 to-[#0f3d32]" />
      </div>

      {/* Content layer */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Close button */}
        <div className="absolute top-5 left-4 z-10 w-7 h-7 rounded-full bg-white flex items-center justify-center shadow">
          <svg className="w-3.5 h-3.5 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>

        {/* Check-in time — large, bold, upper focal point */}
        <div className="pt-20 px-5">
          <h1 className="text-white text-xl font-extrabold leading-tight tracking-tight">
            Your stay will be<br />ready at {guide.checkIn.time}
          </h1>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Floating white card */}
        <div className="mx-3 mb-2 overflow-auto" style={{ borderRadius: 28 }}>
          <div className="bg-white shadow-2xl" style={{ borderRadius: 28, padding: '20px 18px' }}>
            {/* Property thumbnail + name */}
            <div className="flex items-center gap-3 pb-3.5">
              <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                {guide.propertyPhotoUrl ? (
                  <img src={guide.propertyPhotoUrl} alt={guide.propertyName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-200" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-gray-900 text-sm leading-snug">{guide.propertyName}</p>
                <p className="text-xs text-gray-400 mt-0.5">{guide.checkIn.address.city}, {guide.checkIn.address.country}</p>
              </div>
            </div>

            <div className="border-t border-gray-100 ml-14" />

            {/* Getting there */}
            <div className="flex items-center gap-3 py-3.5">
              <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                </svg>
              </div>
              <div>
                <p className="font-semibold text-gray-900 text-sm">Getting there</p>
                <p className="text-xs text-gray-400 mt-0.5">{guide.checkIn.address.street}</p>
              </div>
            </div>

            <div className="border-t border-gray-100 ml-14" />

            {/* How to get inside */}
            <div className="flex items-center gap-3 py-3.5">
              <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>
                </svg>
              </div>
              <div>
                <p className="font-semibold text-gray-900 text-sm">How to get inside</p>
                <p className="text-xs text-gray-400 mt-0.5">Details for an easy check-in</p>
              </div>
            </div>

            <div className="border-t border-gray-100 ml-14" />

            {/* Host + Message */}
            <div className="flex items-center gap-3 pt-3.5">
              <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-gray-200">
                {guide.welcome.hostPhotoUrl ? (
                  <img src={guide.welcome.hostPhotoUrl} alt={guide.welcome.hostName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                    <span className="text-xs">👤</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900 text-sm">{guide.welcome.hostName}</p>
                <p className="text-xs text-gray-400">Your host</p>
              </div>
              <span className="px-4 py-1.5 rounded-lg border border-black text-xs font-bold text-gray-900">
                Message
              </span>
            </div>

            {/* Access Guide button */}
            <button
              onClick={onEnter}
              className="w-full mt-4 py-3 rounded-full bg-black text-white font-bold text-sm"
            >
              Access Guide
            </button>
          </div>
        </div>

        {/* Dark blue bottom tabs */}
        <div className="bg-[#1a1a2e] flex justify-around items-center h-12 shrink-0">
          {PREVIEW_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabSelect(tab.id)}
              className={cn(
                'flex flex-col items-center justify-center min-w-[48px] h-full px-2 transition-colors',
                tab.id === 'home' ? 'text-white' : 'text-white/60 hover:text-white',
              )}
            >
              <div className="[&>svg]:w-4 [&>svg]:h-4">{tab.icon}</div>
              <span className="text-[9px] mt-0.5 font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Arrival Page Preview (inside phone frame)
// ============================================================================

// ============================================================================
// Tab Content Components
// ============================================================================

function HomePreview({ guide, onNavigate }: { guide: DigitalGuide; onNavigate: (tab: PreviewTab, initialMessage?: string, highlightCardId?: InfoCardId) => void }) {
  const heroPhoto = guide.propertyPhotos?.[0] || guide.propertyPhotoUrl
  const allPhotos = guide.propertyPhotos?.length
    ? guide.propertyPhotos
    : guide.propertyPhotoUrl ? [guide.propertyPhotoUrl] : []
  const [slideIndex, setSlideIndex] = useState(0)
  const [promptInput, setPromptInput] = useState('')

  const handleSendToAi = () => {
    const text = promptInput.trim()
    onNavigate('ai', text || undefined)
    setPromptInput('')
  }

  useEffect(() => {
    if (allPhotos.length < 2) return
    const id = setInterval(() => setSlideIndex((i) => (i + 1) % allPhotos.length), 3500)
    return () => clearInterval(id)
  }, [allPhotos.length])

  return (
    <div className="guide-preview-phone-screen">
      <div className="hero3-phone-screen-scroll">
        <div className="hero3-guide-header">
          <div className="hero3-guide-header-left">
            <div className="hero3-guide-header-icon">
              <HomeIcon size={13} strokeWidth={1.5} />
            </div>
            <span className="hero3-guide-header-title">
              <strong>NEEDS</strong> Digital Guide
            </span>
          </div>
          <div className="hero3-guide-header-bell">
            <Bell size={15} />
            <span className="hero3-bell-dot" />
          </div>
        </div>

        <div className="hero3-guide-hero" onClick={() => onNavigate('info', undefined, 'arrival')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate('info', undefined, 'arrival') }}>
          {heroPhoto ? (
            <img src={heroPhoto} alt="" className="hero3-guide-hero-img" />
          ) : (
            <div className="hero3-guide-hero-img" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }} />
          )}
          <div className="hero3-guide-hero-overlay">
            <h3>Your Stay</h3>
            <p>Key info to your accommodation</p>
            <button type="button" className="hero3-guide-hero-btn" onClick={(e) => { e.stopPropagation(); onNavigate('info', undefined, 'arrival') }}>
              Key info <ArrowRight size={10} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="hero3-guide-grid">
          <div className="hero3-guide-card" onClick={() => onNavigate('info')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate('info') }}>
            <div className="hero3-guide-card-icon"><Wifi size={18} strokeWidth={1.5} /></div>
            <span className="hero3-guide-card-title">WiFi & Check-in</span>
            <span className="hero3-guide-card-desc">Connect and check in easily</span>
          </div>
          <div className="hero3-guide-card" onClick={() => onNavigate('info')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate('info') }}>
            <div className="hero3-guide-card-icon"><Info size={18} strokeWidth={1.5} /></div>
            <span className="hero3-guide-card-title">Info</span>
            <span className="hero3-guide-card-desc">Key details about your stay</span>
          </div>
          <div className="hero3-guide-card" onClick={() => onNavigate('map')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate('map') }}>
            <div className="hero3-guide-card-icon"><Map size={18} strokeWidth={1.5} /></div>
            <span className="hero3-guide-card-title">Map</span>
            <span className="hero3-guide-card-desc">Explore the area</span>
          </div>
          <div className="hero3-guide-card hero3-guide-card--image" onClick={() => onNavigate('map')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate('map') }}>
            {allPhotos.length > 0 ? (
              <>
                <div className="hero3-guide-card-slides">
                  {allPhotos.map((src, i) => (
                    <div
                      key={src}
                      className={`hero3-guide-card-slide ${i === slideIndex ? 'hero3-guide-card-slide--active' : ''}`}
                      aria-hidden={i !== slideIndex}
                    >
                      <img src={src} alt="" className="hero3-guide-card-photo" />
                    </div>
                  ))}
                </div>
                {allPhotos.length > 1 && (
                  <div className="hero3-guide-card-dots" role="tablist" aria-label="Slide index">
                    {allPhotos.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        role="tab"
                        aria-selected={i === slideIndex}
                        aria-label={`Slide ${i + 1}`}
                        className={`hero3-guide-card-dot ${i === slideIndex ? 'hero3-guide-card-dot--active' : ''}`}
                        onClick={(e) => { e.stopPropagation(); setSlideIndex(i) }}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #CDDDD3, #BACDC2)', borderRadius: 21 }} />
            )}
          </div>
        </div>

        <div className="hero3-guide-prompt">
          <div className="hero3-guide-prompt-label">
            <div className="hero3-guide-prompt-icon">
              <MessageCircle size={20} strokeWidth={1.5} />
            </div>
            <div className="hero3-guide-prompt-label-text">
              <span className="hero3-guide-prompt-title">AI Chat</span>
              <span className="hero3-guide-prompt-sub">Ask me anything. 24/7</span>
            </div>
          </div>
          <div className="hero3-guide-prompt-input-row">
            <input
              type="text"
              className="hero3-guide-prompt-input"
              placeholder="Type your question..."
              aria-label="Ask the AI assistant"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSendToAi() } }}
            />
            <button type="button" className="hero3-guide-prompt-send" aria-label="Send" onClick={handleSendToAi}>
              <ArrowRight size={18} strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
      {/* Tab bar is rendered once in GuidePreviewContent with hero3-phone-tab-bar for all tabs */}
    </div>
  )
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

// ============================================================================
// Map Tab Preview — "Around" view (scaled for phone frame)
// ============================================================================

type MapCategory = 'all' | PlaceCategory

const CATEGORY_COLORS: Record<PlaceCategory, { bg: string; iconBg: string; iconColor: string }> = {
  restaurant:    { bg: '#C8EDDF', iconBg: '#A0D6C0', iconColor: '#2A8B5E' },
  cafe:          { bg: '#DCD0F8', iconBg: '#BFB0E8', iconColor: '#6B4FA8' },
  entertainment: { bg: '#C8EDE5', iconBg: '#9DD8C8', iconColor: '#2A8B70' },
  grocery:       { bg: '#F8E8C8', iconBg: '#E8D0A0', iconColor: '#A07820' },
  attraction:    { bg: '#CCDAF5', iconBg: '#A8BFE5', iconColor: '#3558A0' },
  transport:     { bg: '#D8D8E8', iconBg: '#B8B8D0', iconColor: '#505070' },
  pharmacy:      { bg: '#F5CCE2', iconBg: '#E5A8CA', iconColor: '#A82868' },
  studio:        { bg: '#E0D8F0', iconBg: '#C0B0E0', iconColor: '#6040A0' },
}

const CATEGORY_PILL_COLORS: Record<PlaceCategory, string> = {
  restaurant:    'linear-gradient(135deg, #60A5FA, #3B82F6)',
  cafe:          'linear-gradient(135deg, #A78BFA, #7C3AED)',
  grocery:       'linear-gradient(135deg, #FBBF24, #D97706)',
  attraction:    'linear-gradient(135deg, #60A5FA, #2563EB)',
  transport:     'linear-gradient(135deg, #94A3B8, #475569)',
  pharmacy:      'linear-gradient(135deg, #F472B6, #DB2777)',
  entertainment: 'linear-gradient(135deg, #2DD4BF, #0D9488)',
  studio:        'linear-gradient(135deg, #C084FC, #9333EA)',
}

const propertyMarkerIcon = L.divIcon({
  className: '',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  html: '<div style="width:14px;height:14px;border-radius:50%;background:#1A1A2E;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>',
})

function MapPreview({ guide }: { guide: DigitalGuide }) {
  const [activeCategory, setActiveCategory] = useState<MapCategory>('all')
  const [selectedPlace, setSelectedPlace] = useState<NearbyPlace | null>(null)
  const [places, setPlaces] = useState<NearbyPlace[]>([])
  const [loading, setLoading] = useState(false)
  const addr = guide.checkIn.address
  const lat = addr.coordinates?.lat ?? 48.85
  const lng = addr.coordinates?.lng ?? 2.35

  useEffect(() => {
    if (!addr.coordinates) return
    setLoading(true)
    fetchNearbyPlaces(addr.coordinates.lat, addr.coordinates.lng, 1500)
      .then(fetched => {
        setPlaces(fetched)
        setLoading(false)
        // Enrich with Google Places data (ratings, descriptions)
        enrichPlacesBatch(
          fetched,
          p => ({ lat: p.lat, lng: p.lng }),
          addr.city,
          updates => {
            setPlaces(prev => {
              const next = [...prev]
              for (const [idx, data] of updates) {
                next[idx] = {
                  ...next[idx],
                  ...(data.rating > 0 && { rating: data.rating }),
                  ...(data.userRatingCount > 0 && { reviewCount: data.userRatingCount }),
                  ...(data.editorialSummary && { description: data.editorialSummary }),
                  ...(data.priceLevel !== null && { priceLevel: data.priceLevel }),
                  ...(data.googleMapsUri && { googleMapsUri: data.googleMapsUri }),
                }
              }
              return next
            })
          },
        )
      })
      .catch(() => setLoading(false))
  }, [addr.coordinates?.lat, addr.coordinates?.lng])

  const availableCategories: { id: MapCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    ...Array.from(new Set(places.map(p => p.category))).map(cat => ({
      id: cat as MapCategory,
      label: cat.charAt(0).toUpperCase() + cat.slice(1),
    })),
  ]

  const filteredPlaces = activeCategory === 'all'
    ? places
    : places.filter(p => p.category === activeCategory)

  if (selectedPlace) {
    const cs = CATEGORY_COLORS[selectedPlace.category] || { bg: '#E8E8E8', iconBg: '#D0D0D0', iconColor: '#666' }
    const categoryLabel = selectedPlace.category.charAt(0).toUpperCase() + selectedPlace.category.slice(1)
    const googleSearchUrl = selectedPlace.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedPlace.name + ' ' + (addr.city || ''))}`

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#FAFAFA' }}>
        {/* Header */}
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', padding: '10px 14px', background: '#fff', borderBottom: '1px solid #F0F0F0' }}>
          <button
            onClick={() => setSelectedPlace(null)}
            style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <p style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#1A1A2E', margin: 0, paddingRight: 24 }}>
            {selectedPlace.name}
          </p>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto' }}>
          {/* Category hero banner */}
          <div style={{
            margin: '10px 10px 0', borderRadius: 14, overflow: 'hidden',
            background: `linear-gradient(135deg, ${cs.bg}, ${cs.iconBg}40)`,
            padding: '14px 12px', display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            }}>
              <SvgIcon name={categoryIconName(selectedPlace.category)} size={18} color={cs.iconColor} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 7, fontWeight: 700, color: cs.iconColor, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.7 }}>
                {categoryLabel}
              </p>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#1A1A2E', margin: '1px 0 0', lineHeight: 1.2 }}>
                {selectedPlace.name}
              </p>
              <p style={{ fontSize: 8, color: '#6B7280', margin: '2px 0 0' }}>
                {selectedPlace.distance} from your stay
              </p>
            </div>
          </div>

          {/* Info card */}
          <div style={{ margin: '8px 10px 0', borderRadius: 14, background: '#fff', padding: '10px 12px' }}>
            {/* Rating + Price row */}
            {(selectedPlace.rating && selectedPlace.rating > 0 || selectedPlace.priceLevel) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid #F3F4F6' }}>
                {selectedPlace.rating && selectedPlace.rating > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ display: 'flex', gap: 1 }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <SvgIcon
                          key={i}
                          name="star"
                          size={9}
                          color={i <= Math.round(selectedPlace.rating!) ? '#F59E0B' : '#E5E7EB'}
                        />
                      ))}
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#1A1A2E' }}>{selectedPlace.rating.toFixed(1)}</span>
                    {selectedPlace.reviewCount && selectedPlace.reviewCount > 0 && (
                      <span style={{ fontSize: 8, color: '#9CA3AF' }}>({selectedPlace.reviewCount.toLocaleString()})</span>
                    )}
                  </div>
                )}
                {selectedPlace.priceLevel && selectedPlace.priceLevel > 0 && (
                  <span style={{ fontSize: 9, fontWeight: 600, marginLeft: 'auto' }}>
                    <span style={{ color: '#374151' }}>{'€'.repeat(selectedPlace.priceLevel)}</span>
                    <span style={{ color: '#E5E7EB' }}>{'€'.repeat(4 - selectedPlace.priceLevel)}</span>
                  </span>
                )}
              </div>
            )}

            {/* Address */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 8 }}>
              <div style={{ width: 20, height: 20, borderRadius: 6, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                <SvgIcon name="mapPin" size={10} color="#6B7280" />
              </div>
              <p style={{ fontSize: 9, color: '#374151', margin: 0, lineHeight: 1.5 }}>
                {selectedPlace.address}{addr.city ? `, ${addr.city}` : ''}
              </p>
            </div>

            {/* Description */}
            {selectedPlace.description && (
              <p style={{ fontSize: 9, color: '#6B7280', margin: '0 0 8px', lineHeight: 1.6 }}>
                {selectedPlace.description}
              </p>
            )}

            {/* Tags pills */}
            {selectedPlace.tags && selectedPlace.tags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                {selectedPlace.tags.slice(0, 4).map(tag => (
                  <span
                    key={tag}
                    style={{
                      padding: '2px 7px', borderRadius: 20,
                      background: `${cs.bg}80`, color: cs.iconColor,
                      fontSize: 7, fontWeight: 600,
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Hours */}
            {selectedPlace.hours && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 8 }}>
                <div style={{ width: 20, height: 20, borderRadius: 6, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                  <SvgIcon name="clock" size={10} color="#6B7280" />
                </div>
                <p style={{ fontSize: 9, color: '#374151', margin: 0, lineHeight: 1.5 }}>{selectedPlace.hours}</p>
              </div>
            )}

            {/* Website & Phone */}
            {(selectedPlace.website || selectedPlace.phone) && (
              <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                {selectedPlace.website && (
                  <a
                    href={selectedPlace.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 3,
                      padding: '4px 8px', borderRadius: 8, background: '#F3F4F6',
                      textDecoration: 'none', fontSize: 8, fontWeight: 600, color: '#374151',
                    }}
                  >
                    <SvgIcon name="globe" size={9} color="#6B7280" />
                    Website
                  </a>
                )}
                {selectedPlace.phone && (
                  <a
                    href={`tel:${selectedPlace.phone}`}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 3,
                      padding: '4px 8px', borderRadius: 8, background: '#F3F4F6',
                      textDecoration: 'none', fontSize: 8, fontWeight: 600, color: '#374151',
                    }}
                  >
                    <SvgIcon name="phone" size={9} color="#6B7280" />
                    Call
                  </a>
                )}
              </div>
            )}

            {/* View on Google link */}
            <a
              href={googleSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 8px', borderRadius: 8, background: '#F0F7FF',
                textDecoration: 'none', marginTop: 4,
              }}
            >
              <div style={{ width: 20, height: 20, borderRadius: 6, background: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <SvgIcon name="globe" size={10} color="#2563EB" />
              </div>
              <span style={{ fontSize: 9, fontWeight: 600, color: '#2563EB' }}>View on Google Maps</span>
              <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth={2.5} style={{ marginLeft: 'auto' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
              </svg>
            </a>
          </div>

          {/* Mini map */}
          <div style={{ margin: '8px 10px 0', borderRadius: 14, overflow: 'hidden', height: 90, backgroundColor: '#EEF0F4' }}>
            <MapContainer
              center={[selectedPlace.lat, selectedPlace.lng]}
              zoom={16}
              style={{ height: '100%', width: '100%' }}
              zoomControl={false}
              attributionControl={false}
            >
              <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
              <Marker position={[selectedPlace.lat, selectedPlace.lng]} icon={propertyMarkerIcon} />
            </MapContainer>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 6, margin: '8px 10px 14px' }}>
            <button
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                padding: '8px 0', borderRadius: 12,
                backgroundColor: cs.iconColor, color: 'white',
                fontSize: 9, fontWeight: 700, border: 'none', cursor: 'pointer',
                boxShadow: `0 2px 8px ${cs.iconColor}40`,
              }}
            >
              <SvgIcon name="navigate" size={10} color="white" />
              Directions
            </button>
            <button
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3,
                padding: '8px 14px', borderRadius: 12,
                backgroundColor: '#fff', color: cs.iconColor,
                fontSize: 9, fontWeight: 700,
                border: `1.5px solid ${cs.iconColor}25`, cursor: 'pointer',
              }}
            >
              <SvgIcon name="copy" size={10} color={cs.iconColor} />
              Copy
            </button>
          </div>
        </div>
      </div>
    )
  }

  const cityName = addr.city || 'your area'

  return (
    <div style={{ position: 'relative', height: '100%', overflow: 'hidden', backgroundColor: '#FAF8F5' }}>
      {/* ── Full-screen map ── */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <MapContainer
          center={[lat, lng]}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
          <Marker position={[lat, lng]} icon={L.divIcon({
            className: '',
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            html: `<div style="position:relative;width:28px;height:28px;">
              <div style="position:absolute;inset:0;border-radius:50%;background:hsl(230 100% 64%);opacity:0.2;animation:pulse-ring 2s ease-out infinite;"></div>
              <div style="position:absolute;inset:5px;border-radius:50%;background:hsl(230 100% 64%);border:2px solid white;box-shadow:0 2px 8px rgba(75,114,255,0.4);display:flex;align-items:center;justify-content:center;">
                ${svgIconHtml('house', 8, 'white')}
              </div>
            </div>`,
          })} />
          {filteredPlaces.map(place => (
            <Marker
              key={place.id}
              position={[place.lat, place.lng]}
              icon={L.divIcon({
                className: '',
                iconSize: [24, 24],
                iconAnchor: [12, 12],
                html: `<div style="width:24px;height:24px;border-radius:50%;background:${CATEGORY_COLORS[place.category]?.bg ?? '#eee'};border:2px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.15);">${svgIconHtml(categoryIconName(place.category), 11, CATEGORY_COLORS[place.category]?.iconColor ?? '#666')}</div>`,
              })}
              eventHandlers={{ click: () => setSelectedPlace(place) }}
            />
          ))}
        </MapContainer>
      </div>

      {/* ── Floating search bar ── */}
      <div style={{ position: 'absolute', top: 10, left: 10, right: 10, zIndex: 500 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '7px 10px', borderRadius: 12,
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255,255,255,0.6)',
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.5" strokeLinecap="round">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <span style={{ fontSize: 9, color: '#9CA3AF', fontFamily: "'Outfit', sans-serif", fontWeight: 500 }}>
            Search restaurants, cafes, parks...
          </span>
        </div>
      </div>

      {/* ── Floating category pills ── */}
      <div style={{
        position: 'absolute', left: 0, right: 0, zIndex: 500,
        bottom: loading ? 130 : (filteredPlaces.length > 0 ? 130 : 10),
        display: 'flex', gap: 4, overflowX: 'auto',
        padding: '0 10px 2px',
      }}>
        {availableCategories.map(cat => {
          const isActive = activeCategory === cat.id
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              style={{
                flexShrink: 0, padding: '4px 10px', borderRadius: 14, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 3,
                background: isActive
                  ? (cat.id === 'all' ? 'linear-gradient(135deg, #1A1A2E, #2D2D4E)' : (CATEGORY_PILL_COLORS[cat.id as PlaceCategory] || '#1A1A2E'))
                  : 'rgba(255,255,255,0.85)',
                color: isActive ? 'white' : '#6B6B7B',
                fontSize: 8, fontWeight: 600,
                backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.15)' : '0 1px 6px rgba(0,0,0,0.06)',
              }}
            >
              {cat.id !== 'all' && <SvgIcon name={categoryIconName(cat.id)} size={9} color={isActive ? 'white' : '#808088'} />}
              {cat.label}
            </button>
          )
        })}
      </div>

      {/* ── Bottom sheet ── */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 400,
        background: '#FAF8F5',
        borderRadius: '16px 16px 0 0',
        boxShadow: '0 -2px 16px rgba(0,0,0,0.06)',
        padding: '0 0 6px',
      }}>
        {/* Drag handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 4px' }}>
          <div style={{ width: 24, height: 3, borderRadius: 2, background: '#D1D5DB' }} />
        </div>

        {/* Sheet header */}
        <div style={{ padding: '0 12px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 1 }}>
            <h2 style={{
              fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 800,
              color: '#1A1A2E', letterSpacing: '-0.02em', margin: 0,
            }}>
              Your neighborhood
            </h2>
            <span style={{
              fontFamily: "'Outfit', sans-serif", fontSize: 7, fontWeight: 600,
              padding: '2px 6px', borderRadius: 8,
              background: '#F0EDE8', color: '#808088',
            }}>
              {filteredPlaces.length} places
            </span>
          </div>
          <p style={{
            fontFamily: "'Outfit', sans-serif", fontSize: 8, fontWeight: 500,
            color: '#808088', margin: 0,
          }}>
            {loading ? 'Finding places nearby...' : `Discover what's around you in ${cityName}`}
          </p>
        </div>

        {/* Horizontal carousel */}
        <div style={{
          display: 'flex', gap: 6, overflowX: 'auto',
          padding: '0 12px 6px',
        }}>
          {filteredPlaces.slice(0, 12).map(place => {
            const colors = CATEGORY_COLORS[place.category] ?? { bg: '#eee', iconBg: '#ddd', iconColor: '#666' }
            return (
              <button
                key={place.id}
                onClick={() => setSelectedPlace(place)}
                style={{
                  flexShrink: 0, width: 90, borderRadius: 14, padding: 8,
                  display: 'flex', flexDirection: 'column', gap: 4,
                  border: 'none', textAlign: 'left', cursor: 'pointer',
                  backgroundColor: colors.bg,
                  boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{
                  width: 26, height: 26, borderRadius: '50%',
                  backgroundColor: colors.iconBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <SvgIcon name={categoryIconName(place.category)} size={12} color={colors.iconColor} />
                </div>
                <p style={{ fontSize: 8, fontWeight: 700, color: '#1A1A2E', lineHeight: 1.2, margin: 0,
                  overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const,
                }}>{place.name}</p>
                <p style={{ fontSize: 7, fontWeight: 500, color: '#6B6B7B', margin: 0, display: 'flex', alignItems: 'center', gap: 2 }}>
                  {place.distance}{place.rating && place.rating > 0 ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}> · <SvgIcon name="star" size={6} color="#F59E0B" /> {place.rating.toFixed(1)}</span> : ''}
                </p>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Info Tab Preview
// ============================================================================

type InfoCardId = 'arrival' | 'accommodation' | 'wifi' | 'rules' | 'contacts' | 'area' | 'farewell'

const INFO_CARDS: { id: InfoCardId; title: string; subtitle: string; cardBg: string; circleBg: string; iconName: string; iconColor: string }[] = [
  { id: 'arrival',       title: 'Arrival',        subtitle: 'Check-in details', cardBg: '#DED8EE', circleBg: '#CCC5E3', iconName: 'key',      iconColor: '#6B5BA0' },
  { id: 'accommodation', title: 'Accommodation',  subtitle: 'Your space',       cardBg: '#CCDDD9', circleBg: '#B8CEC9', iconName: 'house',    iconColor: '#3D7A6B' },
  { id: 'wifi',          title: 'WiFi',           subtitle: 'Internet access',  cardBg: '#D4D8E7', circleBg: '#C1C6D9', iconName: 'wifi',     iconColor: '#4E5A8A' },
  { id: 'rules',         title: 'Rules & Safety', subtitle: 'House policies',   cardBg: '#E3E1E0', circleBg: '#D4D1D0', iconName: 'shield',   iconColor: '#7A7270' },
  { id: 'contacts',      title: 'Contacts',       subtitle: 'Useful numbers',   cardBg: '#EADBD8', circleBg: '#DCC9C5', iconName: 'phone',    iconColor: '#A35A50' },
  { id: 'area',          title: 'Local Area',     subtitle: 'Explore around',   cardBg: '#CDDDD3', circleBg: '#BACDC2', iconName: 'mapPin',   iconColor: '#3D7A60' },
  { id: 'farewell',      title: 'Farewell',       subtitle: 'Check-out info',   cardBg: '#DDDAD0', circleBg: '#CCC8BD', iconName: 'exit',     iconColor: '#7A7260' },
]

function InfoSectionDetail({ section, guide, onEditField }: { section: InfoCardId; guide: DigitalGuide; onEditField?: (fieldKey: string) => void }) {
  const card = INFO_CARDS.find(c => c.id === section)!
  const font: React.CSSProperties = { fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", letterSpacing: '-0.01em' }

  // Reusable box styles
  const keyBox: React.CSSProperties = {
    background: card.cardBg, borderRadius: 12, padding: '10px 12px', marginBottom: 8,
  }
  const contentBox: React.CSSProperties = {
    background: '#F5F5F7', borderRadius: 12, padding: '10px 12px', marginBottom: 8,
  }
  const label: React.CSSProperties = {
    ...font, fontSize: 9, fontWeight: 600, color: card.iconColor, textTransform: 'uppercase' as const,
    letterSpacing: '0.05em', margin: '0 0 2px',
  }
  const value: React.CSSProperties = {
    ...font, fontSize: 13, fontWeight: 700, color: '#1A1A2E', margin: 0, lineHeight: 1.3,
  }
  const body: React.CSSProperties = {
    ...font, fontSize: 11.5, color: '#374151', lineHeight: 1.65, margin: 0,
  }

  const v = (val: string | undefined | null) => val && val.trim() ? val.trim() : null

  switch (section) {
    case 'arrival': {
      const wifi = guide.essentials.wifi
      const phone = guide.emergency.hostContact.phone
      const email = guide.emergency.hostContact.email

      // Helper: detect if value is a [PLACEHOLDER] or real data
      const isMissing = (s: string | undefined | null) => !s || !s.trim() || /\[[A-Z][A-Z0-9_]+/.test(s)

      const proseStyle: React.CSSProperties = {
        ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9,
      }

      // Placeholder → badge mapping (label shown when missing, fieldKey for click-to-edit)
      const placeholderMap: Record<string, { label: string; fieldKey: string }> = {
        'YOUR_CHECK_IN_TIME': { label: 'check-in time', fieldKey: 'check-in:time' },
        'KEY_LOCATION': { label: 'key location', fieldKey: 'check-in:instructions' },
        'FULL_ADDRESS': { label: 'address', fieldKey: 'arrival-info:content' },
        'TRANSPORTATION_INSTRUCTIONS': { label: 'transportation instructions', fieldKey: 'arrival-info:content' },
        'YOUR_PHONE': { label: 'phone number', fieldKey: 'useful-numbers:hostPhone' },
      }

      // Render a prose string with [PLACEHOLDER] tokens replaced by inline badges
      const renderProse = (text: string) => {
        // Split on [PLACEHOLDER...] tokens
        const parts = text.split(/(\[[A-Z][A-Z0-9_ -]*(?:\s*-\s*e\.?g\.?[^\]]*)?\])/g)
        return parts.map((part, i) => {
          const placeholderMatch = part.match(/^\[([A-Z][A-Z0-9_]+)/)
          if (placeholderMatch) {
            const key = placeholderMatch[1]
            const mapping = placeholderMap[key]
            if (mapping) {
              return <InfoBadge key={i} variant="missing" onClick={onEditField ? () => onEditField(mapping.fieldKey) : undefined}>{mapping.label}</InfoBadge>
            }
            // Unknown placeholder — still show as missing badge
            const cleanLabel = key.replace(/_/g, ' ').toLowerCase()
            return <InfoBadge key={i} variant="missing">{cleanLabel}</InfoBadge>
          }
          // Strip leftover markdown bold markers
          return <span key={i}>{part.replace(/\*\*/g, '')}</span>
        })
      }

      // Get the raw checkin content from instructions (joined back into paragraphs)
      const steps = guide.checkIn.instructions
      const rawContent = steps.map(s => s.description).join('\n')

      // Split into paragraphs on double-newline
      const paragraphs = rawContent.split(/\n\n+/).map(p => p.replace(/\n/g, ' ').trim()).filter(Boolean)

      return (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          padding: '16px 14px',
          border: '1px solid #F0F0F3',
        }}>
          <div style={proseStyle}>
            {paragraphs.map((para, i) => (
              <p key={i} style={{ margin: i < paragraphs.length - 1 ? '0 0 12px' : '0' }}>
                {renderProse(para)}
              </p>
            ))}

            {/* WiFi — always shown separately since it comes from essentials, not the AI block */}
            <p style={{ margin: '12px 0' }}>
              The WiFi network is {isMissing(wifi.networkName)
                ? <InfoBadge variant="missing" onClick={onEditField ? () => onEditField('wifi:networkName') : undefined}>wifi network</InfoBadge>
                : <InfoBadge variant="filled">{wifi.networkName}</InfoBadge>
              } and the password is {isMissing(wifi.password)
                ? <InfoBadge variant="missing" onClick={onEditField ? () => onEditField('wifi:password') : undefined}>wifi password</InfoBadge>
                : <InfoBadge variant="filled">{wifi.password}</InfoBadge>
              }. You should be connected in no time.
            </p>

            {/* Contact — only if not already in the AI prose (check for YOUR_PHONE) */}
            {!rawContent.includes('[YOUR_PHONE]') && !rawContent.includes('Call/text') && !rawContent.includes('reach out') && (
              <p style={{ margin: 0 }}>
                If you need anything, don't hesitate to reach out
                {!isMissing(phone) ? <> — call or text us at <InfoBadge variant="filled">{phone!}</InfoBadge></> : <> — <InfoBadge variant="missing" onClick={onEditField ? () => onEditField('useful-numbers:hostPhone') : undefined}>phone number</InfoBadge></>}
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
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }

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
            acContent.split('\n\n').filter(Boolean).map((paragraph, i) => (
              <p key={i} style={{ margin: '0 0 10px' }}>
                {renderProse(paragraph)}
              </p>
            ))
          ) : apps.length > 0 ? (
            <>
              <p style={{ margin: '0 0 12px' }}>Make yourself at home! Here's what you'll find in the space.</p>
              {apps.map((a, i) => (
                <p key={i} style={{ margin: '0 0 8px' }}>
                  <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{a.name}{a.brandModel ? ` (${a.brandModel})` : ''}:</strong>{' '}
                  {a.instructions}{a.tips ? ` ${a.tips}` : ''}
                </p>
              ))}
            </>
          ) : (
            <p style={{ margin: '0 0 8px', color: '#9CA3AF', fontStyle: 'italic' }}>Appliance details will appear here once added.</p>
          )}
          {items.length > 0 && (
            <p style={{ margin: '12px 0 0' }}>
              You'll find {items.map(it => `${it.name} in the ${it.location}`).join(', ')}. Everything is here for you — feel free to use it all.
            </p>
          )}
        </div></div>
      )
    }
    case 'wifi': {
      const w = guide.essentials.wifi
      const isMissing = (s: string | undefined | null) => !s || !s.trim() || /\[[A-Z]/.test(s)
      const wifiBadge = (val: string | undefined | null, missingLabel: string, fieldKey: string) => {
        if (isMissing(val)) return <InfoBadge variant="missing" onClick={onEditField ? () => onEditField(fieldKey) : undefined}>{missingLabel}</InfoBadge>
        return <InfoBadge variant="filled">{val!}</InfoBadge>
      }
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 12px' }}>
            The WiFi network is {wifiBadge(w.networkName, 'wifi network', 'wifi:networkName')} and the password is {wifiBadge(w.password, 'wifi password', 'wifi:password')}.
          </p>
          {(w.speed || w.routerLocation) && (
            <p style={{ margin: '0 0 12px' }}>
              {w.speed ? `Speed is around ${w.speed}. ` : ''}
              {w.routerLocation ? `The router is in the ${w.routerLocation}.` : ''}
            </p>
          )}
          <p style={{ margin: 0 }}>
            If you have any trouble connecting, try restarting your device or moving closer to the router.
          </p>
        </div></div>
      )
    }
    case 'rules': {
      const rules = guide.houseRules.rules
      const quiet = guide.houseRules.quietHours
      const allRules = rules.map(r => r.text)
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 12px' }}>A few guidelines to keep things running smoothly for everyone.</p>
          {allRules.length > 0 ? allRules.map((rule, i) => (
            <p key={i} style={{ margin: '0 0 6px' }}>{highlightPlaceholders(rule.replace(/^\*\*/g, '').replace(/\*\*/g, ':'))}</p>
          )) : (
            <p style={{ margin: '0 0 8px', color: '#9CA3AF', fontStyle: 'italic' }}>House rules will appear here once added.</p>
          )}
          {quiet && (
            <p style={{ margin: '10px 0 0' }}>
              Quiet hours are from <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{quiet.start}</strong> to <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{quiet.end}</strong>.{quiet.description ? ` ${quiet.description}` : ''}
            </p>
          )}
        </div></div>
      )
    }
    case 'contacts': {
      const h = guide.emergency.hostContact
      const nums = guide.emergency.emergencyNumbers
      const isMissing = (s: string | undefined | null) => !s || !s.trim() || /\[[A-Z]/.test(s)
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 12px' }}>
            Your host is <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{v(h.name) || 'You'}</strong>.
            {' '}Reach them at {!isMissing(h.phone)
              ? <InfoBadge variant="filled">{h.phone!}</InfoBadge>
              : <InfoBadge variant="missing" onClick={onEditField ? () => onEditField('useful-numbers:hostPhone') : undefined}>phone number</InfoBadge>
            }.{h.email ? <> Email: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{h.email}</strong>.</> : ''}
            {h.availableHours ? ` Available ${h.availableHours}.` : ''}
          </p>
          {guide.emergency.backupContact && (
            <p style={{ margin: '0 0 12px' }}>
              Backup: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{guide.emergency.backupContact.name}</strong> — {guide.emergency.backupContact.phone}.
            </p>
          )}
          {nums.length > 0 && (
            <p style={{ margin: '0 0 12px' }}>
              Emergency: {nums.map(n => `${n.service} ${n.number}`).join(', ')}. European emergency line: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>112</strong>.
            </p>
          )}
          <p style={{ margin: 0 }}>In a serious emergency, call 112 first, then notify your host.</p>
        </div></div>
      )
    }
    case 'area': {
      const dirs = guide.checkIn.directions
      const city = v(guide.checkIn.address.city) || 'the area'
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 12px' }}>
            You're staying in <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{city}</strong> — great restaurants, cafés, and shops are all within walking distance.
          </p>
          {dirs && dirs.length > 0 && dirs.map((d, i) => (
            <p key={i} style={{ margin: '0 0 6px' }}>
              <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>From {d.from}:</strong> {d.instructions}{d.estimatedTime ? ` (~${d.estimatedTime}).` : '.'}
            </p>
          ))}
          <p style={{ margin: '12px 0 0' }}>
            Check the <strong style={{ fontWeight: 700 }}>Map</strong> tab for curated recommendations nearby.
          </p>
        </div></div>
      )
    }
    case 'farewell': {
      const tasks = guide.checkOut.tasks
      const allTasks = tasks.map(t => t.task)
      const isMissing = (s: string | undefined | null) => !s || !s.trim() || /\[[A-Z]/.test(s)
      const pb: React.CSSProperties = { background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3' }
      const ps: React.CSSProperties = { ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }
      return (
        <div style={pb}><div style={ps}>
          <p style={{ margin: '0 0 12px' }}>
            Check-out is at {!isMissing(guide.checkOut.time)
              ? <InfoBadge variant="filled">{guide.checkOut.time}</InfoBadge>
              : <InfoBadge variant="missing" onClick={onEditField ? () => onEditField('check-out:time') : undefined}>check-out time</InfoBadge>
            }. Here's a quick checklist before you go.
          </p>
          {allTasks.length > 0 && (
            <div style={{ margin: '0 0 12px' }}>
              {allTasks.map((task, i) => (
                <p key={i} style={{ margin: '0 0 4px' }}>• {highlightPlaceholders(task)}</p>
              ))}
            </div>
          )}
          {guide.checkOut.keyReturn && (
            <p style={{ margin: '0 0 12px' }}>Keys: {highlightPlaceholders(guide.checkOut.keyReturn!)}.</p>
          )}
          <p style={{ margin: 0 }}>
            Thank you for staying with us — safe travels!
          </p>
        </div></div>
      )
    }
  }
}

function InfoPreview({ guide, highlightCard, onEditField }: { guide: DigitalGuide; highlightCard: InfoCardId | null; onEditField?: (fieldKey: string) => void }) {
  const [activeSection, setActiveSection] = useState<InfoCardId | null>(null)

  // Auto-open the highlighted section when sidebar selection changes
  useEffect(() => {
    if (highlightCard) {
      setActiveSection(highlightCard)
    }
  }, [highlightCard])

  // Detail view
  if (activeSection) {
    const card = INFO_CARDS.find(c => c.id === activeSection)!
    const showHeroImage = activeSection === 'arrival' && guide.propertyPhotoUrl
    return (
      <div style={{ backgroundColor: '#F7F8FA', minHeight: '100%' }}>
        {/* Hero property image for arrival */}
        {showHeroImage && (
          <div style={{ position: 'relative', width: '100%', height: 140, overflow: 'hidden' }}>
            <img
              src={guide.propertyPhotoUrl}
              alt={guide.propertyName}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, transparent 40%, transparent 55%, rgba(247,248,250,0.85) 88%, #F7F8FA 100%)',
            }} />
            <button
              onClick={() => setActiveSection(null)}
              style={{
                position: 'absolute', top: 10, left: 12,
                width: 30, height: 30, borderRadius: 10,
                backgroundColor: 'rgba(255,255,255,0.85)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
          </div>
        )}
        {/* Header with icon + title */}
        {showHeroImage ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 16px 6px' }}>
            <div style={{
              width: 30, height: 30, borderRadius: '50%', backgroundColor: card.circleBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <SvgIcon name={card.iconName} size={14} color={card.iconColor} />
            </div>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 16, fontWeight: 700, color: '#1A1A2E', margin: 0, letterSpacing: '-0.02em' }}>{card.title}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px 10px' }}>
            <button
              onClick={() => setActiveSection(null)}
              style={{
                width: 30, height: 30, borderRadius: 10,
                backgroundColor: '#FFFFFF', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1A1A2E" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
            <div style={{
              width: 30, height: 30, borderRadius: '50%', backgroundColor: card.circleBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <SvgIcon name={card.iconName} size={14} color={card.iconColor} />
            </div>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 15, fontWeight: 700, color: '#1A1A2E', margin: 0, letterSpacing: '-0.02em' }}>{card.title}</p>
          </div>
        )}
        <div style={{ padding: '4px 16px 18px' }}>
          <InfoSectionDetail section={activeSection} guide={guide} onEditField={onEditField} />
        </div>
      </div>
    )
  }

  // Card grid — Apple-style Widgets
  return (
    <div style={{ backgroundColor: '#F7F8FA', minHeight: '100%' }}>
      {/* Centered greeting with profile photo */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 24, paddingBottom: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', backgroundColor: '#E8E4F0', marginBottom: 8 }}>
          {guide.propertyPhotoUrl ? (
            <img src={guide.propertyPhotoUrl} alt={guide.propertyName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#D8D0E8' }}>
              <SvgIcon name="house" size={18} color="#6B5BA0" />
            </div>
          )}
        </div>
        <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 13, fontWeight: 400, color: '#9D9DA8', marginBottom: 2 }}>
          {getTimeGreeting().replace('.', '')}
        </p>
        <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 21, fontWeight: 700, color: '#1A1A1A', lineHeight: 1.2, textAlign: 'center', padding: '0 32px', wordBreak: 'break-word' }}>
          {getDisplayName(guide.propertyName)}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, padding: 20 }}>
        {INFO_CARDS.map((card) => {
          const isHighlighted = highlightCard === card.id
          return (
          <button
            key={card.id}
            onClick={() => setActiveSection(card.id)}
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
              boxShadow: isHighlighted
                ? '0 0 0 3px #455CFF, 0 10px 25px -5px rgba(69, 92, 255, 0.25)'
                : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
              border: 'none',
              cursor: 'pointer',
              transition: 'box-shadow 0.3s ease',
              animation: isHighlighted ? 'highlight-pulse 2s ease-in-out infinite' : undefined,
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
              <SvgIcon name={card.iconName} size={22} color={card.iconColor} />
            </div>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 16, fontWeight: 600, color: '#1A1A1A', lineHeight: 1.2, marginTop: 12, marginBottom: 0 }}>{card.title}</p>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 13, fontWeight: 400, color: '#71717A', marginTop: 4, marginBottom: 0 }}>{card.subtitle}</p>
          </button>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// AI Tab — Fully functional inline chat
// ============================================================================

function getAiResponse(question: string, guide: DigitalGuide): string {
  const q = question.toLowerCase()
  if (/^(hi|hello|hey|bonjour|salut|good morning|good afternoon|good evening)/i.test(q))
    return `Hello! Welcome to ${guide.propertyName}. I know everything about your stay — feel free to ask about WiFi, check-in, house rules, or anything else!`
  if (/thank|thanks|merci|appreciate/i.test(q))
    return "You're welcome! Don't hesitate to ask if you need anything else during your stay."
  if (q.includes('wifi') || q.includes('password') || q.includes('internet') || q.includes('wi-fi'))
    return `The WiFi network is "${guide.essentials.wifi.networkName}" and the password is "${guide.essentials.wifi.password}". You should be able to connect right away!`
  if (q.includes('check-in') || q.includes('check in') || q.includes('arrive') || q.includes('arrival') || q.includes('get in')) {
    const steps = guide.checkIn.instructions.map((s: { description: string }, i: number) => `${i + 1}. ${s.description}`).join('\n')
    return `Check-in is at ${guide.checkIn.time}.\n\nThe address is ${guide.checkIn.address.street}, ${guide.checkIn.address.city}.${steps ? '\n\nHere\'s how to get in:\n' + steps : ''}`
  }
  if (q.includes('check-out') || q.includes('check out') || q.includes('checkout') || q.includes('leaving')) {
    const tasks = guide.checkOut.tasks.map((t: { task: string }) => `• ${t.task}`).join('\n')
    return `Check-out is by ${guide.checkOut.time}.${tasks ? '\n\nBefore you leave:\n' + tasks : ''}${guide.checkOut.keyReturn ? '\n\nKeys: ' + guide.checkOut.keyReturn : ''}`
  }
  if (q.includes('rule') || q.includes('quiet') || q.includes('noise') || q.includes('smoking') || q.includes('pet') || q.includes('party')) {
    const rules = guide.houseRules.rules.map((r: { icon?: string; text: string }) => `${r.icon || '•'} ${r.text}`).join('\n')
    let response = `Here are the house rules:\n\n${rules}`
    if (guide.houseRules.quietHours) response += `\n\nQuiet hours: ${guide.houseRules.quietHours.start} – ${guide.houseRules.quietHours.end}`
    return response
  }
  if (q.includes('parking') || q.includes('car') || q.includes('drive')) {
    if (guide.checkIn.parking?.available)
      return `Parking: ${guide.checkIn.parking.location}${guide.checkIn.parking.instructions ? '\n' + guide.checkIn.parking.instructions : ''}${guide.checkIn.parking.cost ? '\nCost: ' + guide.checkIn.parking.cost : ''}`
    return "Parking information isn't available in the guide. Check with your host."
  }
  if (q.includes('address') || q.includes('location') || q.includes('where is') || q.includes('directions'))
    return `The property is at ${guide.checkIn.address.street}, ${guide.checkIn.address.city} ${guide.checkIn.address.postalCode}, ${guide.checkIn.address.country}.`
  if (q.includes('host') || q.includes('contact') || q.includes('call') || q.includes('message'))
    return `Your host is ${guide.welcome.hostName}. You can reach them via the Home tab — look for the "Message" button.`
  if (q.includes('emergency') || q.includes('help') || q.includes('urgent') || q.includes('hospital') || q.includes('police')) {
    const nums = guide.emergency.emergencyNumbers.map((n: { service: string; number: string }) => `${n.service}: ${n.number}`).join('\n')
    return `Emergency contacts:\n\n${nums}\n\nYour host: ${guide.emergency.hostContact.name} (${guide.emergency.hostContact.phone})`
  }
  if (q.includes('nearby') || q.includes('around') || q.includes('restaurant') || q.includes('store') || q.includes('area') || q.includes('grocery') || q.includes('eat') || q.includes('food'))
    return "Check out the Map tab — it shows all the nearby restaurants, shops, and attractions around the property!"
  return `I can help with:\n\n• WiFi & internet access\n• Check-in & check-out details\n• House rules & policies\n• Nearby places & restaurants\n• Emergency contacts\n• Parking information\n\nTry asking about any of these!`
}

interface ChatMessage { id: string; role: 'user' | 'ai'; content: string }

function AiPreview({ guide, initialMessage, onInitialMessageConsumed }: { guide: DigitalGuide; initialMessage?: string | null; onInitialMessageConsumed?: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const handledInitialRef = useRef<string | null>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // When navigated from Home with a message, show it and the AI reply
  useEffect(() => {
    const msg = initialMessage?.trim()
    if (!msg || handledInitialRef.current === msg) return
    handledInitialRef.current = msg
    setMessages(prev => [...prev, { id: `u${Date.now()}`, role: 'user', content: msg }])
    setIsTyping(true)
    const t = setTimeout(() => {
      const response = getAiResponse(msg, guide)
      setMessages(prev => [...prev, { id: `a${Date.now()}`, role: 'ai', content: response }])
      setIsTyping(false)
      onInitialMessageConsumed?.()
    }, 600 + Math.random() * 400)
    return () => clearTimeout(t)
  }, [initialMessage, guide, onInitialMessageConsumed])

  const handleSend = useCallback(async (text?: string) => {
    const msg = (text || input).trim()
    if (!msg || isTyping) return
    setMessages(prev => [...prev, { id: `u${Date.now()}`, role: 'user', content: msg }])
    setInput('')
    setIsTyping(true)
    await new Promise(r => setTimeout(r, 600 + Math.random() * 800))
    const response = getAiResponse(msg, guide)
    setMessages(prev => [...prev, { id: `a${Date.now()}`, role: 'ai', content: response }])
    setIsTyping(false)
  }, [input, guide, isTyping])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); handleSend() }
  }

  const suggestions = [
    { text: "What's the WiFi password?", iconName: 'wifi' },
    { text: 'How do I check in?', iconName: 'key' },
    { text: 'What are the house rules?', iconName: 'clipboard' },
    { text: "What's nearby?", iconName: 'mapPin' },
  ]

  const sparkle = (size: number) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={1.5}>
      <path d="M12 2L14.4 9.2L22 12L14.4 14.8L12 22L9.6 14.8L2 12L9.6 9.2L12 2Z" stroke="#6B4FA8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#FFFFFF' }}>
      {messages.length === 0 ? (
        <>
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '0 16px', overflow: 'auto',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'linear-gradient(135deg, #EDE8F5 0%, #DCD0F8 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
            }}>
              {sparkle(20)}
            </div>
            <p style={{ fontSize: 16, fontWeight: 700, color: '#1A1A2E', textAlign: 'center', margin: 0 }}>
              Ask me anything
            </p>
            <p style={{ fontSize: 11, fontWeight: 500, color: '#9D9DA8', marginTop: 4, textAlign: 'center' }}>
              I know everything about your stay
            </p>
            <div style={{ marginTop: 18, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              {suggestions.map(s => (
                <button
                  key={s.text}
                  onClick={() => handleSend(s.text)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '9px 12px', borderRadius: 12, border: 'none',
                    backgroundColor: '#F5F5F8', fontSize: 11, fontWeight: 500, color: '#1A1A2E',
                    width: '100%', cursor: 'pointer',
                  }}
                >
                  <SvgIcon name={s.iconName} size={13} color="#6B4FA8" />
                  {s.text}
                </button>
              ))}
            </div>
          </div>
          <div style={{ padding: '6px 14px 10px' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              backgroundColor: '#F5F5F8', borderRadius: 16, padding: '4px 4px 4px 12px',
            }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message..."
                style={{
                  flex: 1, border: 'none', backgroundColor: 'transparent', outline: 'none',
                  fontSize: 11, color: '#1A1A2E', padding: '6px 0',
                }}
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isTyping}
                style={{
                  width: 24, height: 24, borderRadius: '50%', border: 'none',
                  backgroundColor: input.trim() && !isTyping ? '#1A1A2E' : '#D0D0D8',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: input.trim() && !isTyping ? 'pointer' : 'default', flexShrink: 0,
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3}>
                  <path d="M12 19V5m0 0l-6 6m6-6l6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 12px 6px' }}>
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  alignItems: 'flex-start', marginBottom: 10, gap: 6,
                }}
              >
                {msg.role === 'ai' && (
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                    background: 'linear-gradient(135deg, #EDE8F5 0%, #DCD0F8 100%)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {sparkle(10)}
                  </div>
                )}
                <div style={{
                  maxWidth: '78%', padding: '8px 12px',
                  borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  backgroundColor: msg.role === 'user' ? '#1A1A2E' : '#F5F5F8',
                  color: msg.role === 'user' ? '#FFFFFF' : '#1A1A2E',
                  fontSize: 11, fontWeight: 400, lineHeight: 1.5, whiteSpace: 'pre-wrap',
                }}>
                  {msg.content}
                </div>
              </div>
            ))}
            {isTyping && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 10 }}>
                <div style={{
                  width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(135deg, #EDE8F5 0%, #DCD0F8 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {sparkle(10)}
                </div>
                <div style={{
                  padding: '10px 14px', borderRadius: '14px 14px 14px 4px',
                  backgroundColor: '#F5F5F8', display: 'flex', gap: 4, alignItems: 'center',
                }}>
                  <span className="animate-bounce" style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#B0B0B8', display: 'inline-block', animationDelay: '0ms' }} />
                  <span className="animate-bounce" style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#B0B0B8', display: 'inline-block', animationDelay: '150ms' }} />
                  <span className="animate-bounce" style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#B0B0B8', display: 'inline-block', animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div style={{ padding: '6px 14px 10px' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              backgroundColor: '#F5F5F8', borderRadius: 16, padding: '4px 4px 4px 12px',
            }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message..."
                style={{
                  flex: 1, border: 'none', backgroundColor: 'transparent', outline: 'none',
                  fontSize: 11, color: '#1A1A2E', padding: '6px 0',
                }}
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isTyping}
                style={{
                  width: 24, height: 24, borderRadius: '50%', border: 'none',
                  backgroundColor: input.trim() && !isTyping ? '#1A1A2E' : '#D0D0D8',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: input.trim() && !isTyping ? 'pointer' : 'default', flexShrink: 0,
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3}>
                  <path d="M12 19V5m0 0l-6 6m6-6l6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
