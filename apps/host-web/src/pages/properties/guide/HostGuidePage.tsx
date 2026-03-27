/**
 * Host Digital Guide Editor
 *
 * Allows hosts to edit all sections of their property's digital guide.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { Home as HomeIcon, Info, Map, MessageCircle, Bell, ArrowRight, Wifi } from 'lucide-react'
import { MapContainer, TileLayer, Marker } from 'react-leaflet'
import L from 'leaflet'
import { fetchNearbyPlaces, type NearbyPlace, type PlaceCategory } from '@/api/nearbyPlaces'
import { enrichPlacesBatch } from '@/api/googlePlaces'
import { SvgIcon, svgIconHtml, categoryIconName } from '@/utils/icons'
import { useParams, Link } from 'react-router-dom'
import { useHostGuide, useUpdateGuide } from '@/hooks/useGuide'
import { Skeleton } from '@/components/ui/skeleton'
import { highlightPlaceholders, InfoBadge } from '@/components/ui/rich-text'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { GUIDE_SECTIONS, type GuideSectionId } from '@/types/guide'
import type {
  DigitalGuide,
  WelcomeSection,
  CheckInSection,
  CheckInStep,
  EssentialsSection,
  HouseManualSection,
  ApplianceGuide,
  RoomInfo,
  HouseRulesSection,
  CheckOutSection,
  EmergencySection,
  UpsellsSection,
  UpsellItem,
} from '@/types/guide'

// ============================================================================
// AI Content Hint — shown above AI-generated textareas to signal editability
// ============================================================================

function AIContentHint({ isEdited }: { isEdited?: boolean }) {
  return (
    <div className={`flex items-center gap-2 mb-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
      isEdited
        ? 'bg-[#E7F3FF] text-[#0713FA] border border-[#0713FA]/30'
        : 'bg-violet-50 text-violet-600 border border-violet-200/60'
    }`}>
      {isEdited ? (
        <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13.25 4.75l-7.5 7.5-3-3" />
        </svg>
      ) : (
        <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 1l1.286 3.953h4.157L10.078 7.39l1.287 3.953L8 8.905l-3.365 2.438L5.922 7.39 2.557 4.953h4.157L8 1z" />
        </svg>
      )}
      <span>{isEdited ? 'Edited by you' : 'AI-generated — click to customize'}</span>
    </div>
  )
}

// ============================================================================
// Tab Navigation
// ============================================================================

function TabNav({
  activeTab,
  onSelect,
}: {
  activeTab: GuideSectionId
  onSelect: (id: GuideSectionId) => void
}) {
  const tabs = GUIDE_SECTIONS.filter(s => s.id !== 'local') // Local is separate page

  return (
    <div className="border-b bg-white sticky top-0 z-10">
      <div className="flex overflow-x-auto scrollbar-hide">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 ${
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            style={{ outline: 'none', boxShadow: 'none' }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ============================================================================
// Section Editors
// ============================================================================

function WelcomeEditor({
  data,
  onChange,
}: {
  data: WelcomeSection
  onChange: (updates: Partial<WelcomeSection>) => void
}) {
  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">Host Name</label>
        <Input
          value={data.hostName}
          onChange={(e) => onChange({ hostName: e.target.value })}
          placeholder="Your name(s)"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Tagline</label>
        <Input
          value={data.tagline || ''}
          onChange={(e) => onChange({ tagline: e.target.value })}
          placeholder="e.g., Your home in the heart of Paris"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Welcome Message</label>
        <AIContentHint />
        <textarea
          value={data.message}
          onChange={(e) => onChange({ message: e.target.value })}
          className="w-full h-40 px-3 py-2 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm cursor-text hover:border-primary/30 transition-colors"
          placeholder="Write a warm welcome message for your guests..."
        />
        <p className="text-xs text-muted-foreground mt-1">
          This is the first thing guests see. Make it personal and welcoming!
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Host Photo URL</label>
        <Input
          value={data.hostPhotoUrl || ''}
          onChange={(e) => onChange({ hostPhotoUrl: e.target.value })}
          placeholder="https://..."
        />
        {data.hostPhotoUrl && (
          <img
            src={data.hostPhotoUrl}
            alt="Preview"
            className="w-16 h-16 rounded-full object-cover mt-2"
          />
        )}
      </div>
    </div>
  )
}

function CheckInEditor({
  data,
  onChange,
}: {
  data: CheckInSection
  onChange: (updates: Partial<CheckInSection>) => void
}) {
  const updateStep = (index: number, updates: Partial<CheckInStep>) => {
    const newSteps = [...data.instructions]
    newSteps[index] = { ...newSteps[index], ...updates }
    onChange({ instructions: newSteps })
  }

  const addStep = () => {
    const newStep: CheckInStep = {
      id: `step-${Date.now()}`,
      order: data.instructions.length + 1,
      title: '',
      description: '',
    }
    onChange({ instructions: [...data.instructions, newStep] })
  }

  const removeStep = (index: number) => {
    const newSteps = data.instructions.filter((_, i) => i !== index)
    onChange({ instructions: newSteps })
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Check-in Time</label>
          <Input
            value={data.time}
            onChange={(e) => onChange({ time: e.target.value })}
            placeholder="3:00 PM"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Address</label>
        <div className="grid gap-3">
          <Input
            value={data.address.street}
            onChange={(e) => onChange({ address: { ...data.address, street: e.target.value } })}
            placeholder="Street address"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              value={data.address.postalCode}
              onChange={(e) => onChange({ address: { ...data.address, postalCode: e.target.value } })}
              placeholder="Postal code"
            />
            <Input
              value={data.address.city}
              onChange={(e) => onChange({ address: { ...data.address, city: e.target.value } })}
              placeholder="City"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium">Check-in Steps</label>
          <Button size="sm" variant="outline" onClick={addStep}>
            + Add Step
          </Button>
        </div>

        <div className="space-y-3">
          {data.instructions.map((step, index) => (
            <div key={step.id} className="bg-slate-50 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-sm font-bold text-primary">
                  {index + 1}
                </div>
                <div className="flex-1 space-y-2">
                  <Input
                    value={step.title}
                    onChange={(e) => updateStep(index, { title: e.target.value })}
                    placeholder="Step title"
                    className="font-medium"
                  />
                  <textarea
                    value={step.description}
                    onChange={(e) => updateStep(index, { description: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg resize-none text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Step description"
                    rows={2}
                  />
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={step.isImportant || false}
                        onChange={(e) => updateStep(index, { isImportant: e.target.checked })}
                        className="rounded"
                      />
                      Mark as important
                    </label>
                  </div>
                </div>
                <button
                  onClick={() => removeStep(index)}
                  className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function EssentialsEditor({
  data,
  onChange,
}: {
  data: EssentialsSection
  onChange: (updates: Partial<EssentialsSection>) => void
}) {
  return (
    <div className="space-y-6">
      <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
        <h3 className="font-bold text-blue-900 mb-4 flex items-center gap-2">
          <SvgIcon name="wifi" size={18} color="#1E40AF" /> WiFi Settings
        </h3>
        <div className="grid gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Network Name</label>
            <Input
              value={data.wifi.networkName}
              onChange={(e) => onChange({ wifi: { ...data.wifi, networkName: e.target.value } })}
              placeholder="WiFi network name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <Input
              value={data.wifi.password}
              onChange={(e) => onChange({ wifi: { ...data.wifi, password: e.target.value } })}
              placeholder="WiFi password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Speed (optional)</label>
            <Input
              value={data.wifi.speed || ''}
              onChange={(e) => onChange({ wifi: { ...data.wifi, speed: e.target.value } })}
              placeholder="e.g., 100 Mbps"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium">Access Codes</label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const codes = data.accessCodes || []
              onChange({
                accessCodes: [...codes, { name: '', code: '' }],
              })
            }}
          >
            + Add Code
          </Button>
        </div>
        <div className="space-y-2">
          {(data.accessCodes || []).map((code, index) => (
            <div key={index} className="flex gap-2">
              <Input
                value={code.name}
                onChange={(e) => {
                  const codes = [...(data.accessCodes || [])]
                  codes[index] = { ...codes[index], name: e.target.value }
                  onChange({ accessCodes: codes })
                }}
                placeholder="Name (e.g., Front Door)"
                className="flex-1"
              />
              <Input
                value={code.code}
                onChange={(e) => {
                  const codes = [...(data.accessCodes || [])]
                  codes[index] = { ...codes[index], code: e.target.value }
                  onChange({ accessCodes: codes })
                }}
                placeholder="Code"
                className="w-32"
              />
              <button
                onClick={() => {
                  const codes = (data.accessCodes || []).filter((_, i) => i !== index)
                  onChange({ accessCodes: codes })
                }}
                className="p-2 text-muted-foreground hover:text-destructive"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium">Essential Items</label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onChange({
                items: [...data.items, { name: '', location: '', icon: '' }],
              })
            }}
          >
            + Add Item
          </Button>
        </div>
        <div className="space-y-2">
          {data.items.map((item, index) => (
            <div key={index} className="flex gap-2">
              <Input
                value={item.icon || ''}
                onChange={(e) => {
                  const items = [...data.items]
                  items[index] = { ...items[index], icon: e.target.value }
                  onChange({ items })
                }}
                placeholder="Icon"
                className="w-16 text-center"
              />
              <Input
                value={item.name}
                onChange={(e) => {
                  const items = [...data.items]
                  items[index] = { ...items[index], name: e.target.value }
                  onChange({ items })
                }}
                placeholder="Item name"
                className="flex-1"
              />
              <Input
                value={item.location}
                onChange={(e) => {
                  const items = [...data.items]
                  items[index] = { ...items[index], location: e.target.value }
                  onChange({ items })
                }}
                placeholder="Location"
                className="flex-1"
              />
              <button
                onClick={() => {
                  const items = data.items.filter((_, i) => i !== index)
                  onChange({ items })
                }}
                className="p-2 text-muted-foreground hover:text-destructive"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function RulesEditor({
  data,
  onChange,
}: {
  data: HouseRulesSection
  onChange: (updates: Partial<HouseRulesSection>) => void
}) {
  return (
    <div className="space-y-6">
      <AIContentHint />

      <div>
        <label className="block text-sm font-medium mb-3">Quiet Hours</label>
        <div className="flex items-center gap-3">
          <Input
            value={data.quietHours?.start || ''}
            onChange={(e) => onChange({ quietHours: { ...data.quietHours!, start: e.target.value, end: data.quietHours?.end || '' } })}
            placeholder="22:00"
            className="w-24"
          />
          <span className="text-muted-foreground">to</span>
          <Input
            value={data.quietHours?.end || ''}
            onChange={(e) => onChange({ quietHours: { ...data.quietHours!, end: e.target.value, start: data.quietHours?.start || '' } })}
            placeholder="08:00"
            className="w-24"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium">House Rules</label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onChange({
                rules: [...data.rules, { id: `rule-${Date.now()}`, text: '', icon: '•' }],
              })
            }}
          >
            + Add Rule
          </Button>
        </div>
        <div className="space-y-2">
          {data.rules.map((rule, index) => (
            <div key={rule.id} className="flex gap-2 items-center">
              <Input
                value={rule.icon || ''}
                onChange={(e) => {
                  const rules = [...data.rules]
                  rules[index] = { ...rules[index], icon: e.target.value }
                  onChange({ rules })
                }}
                placeholder="Icon"
                className="w-16 text-center"
              />
              <Input
                value={rule.text}
                onChange={(e) => {
                  const rules = [...data.rules]
                  rules[index] = { ...rules[index], text: e.target.value }
                  onChange({ rules })
                }}
                placeholder="Rule description"
                className="flex-1"
              />
              <label className="flex items-center gap-1 text-sm whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={rule.isStrict || false}
                  onChange={(e) => {
                    const rules = [...data.rules]
                    rules[index] = { ...rules[index], isStrict: e.target.checked }
                    onChange({ rules })
                  }}
                  className="rounded"
                />
                Strict
              </label>
              <button
                onClick={() => {
                  const rules = data.rules.filter((_, i) => i !== index)
                  onChange({ rules })
                }}
                className="p-2 text-muted-foreground hover:text-destructive"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <PolicyEditor
          label="Smoking"
          value={data.policies.smoking}
          onChange={(val) => onChange({ policies: { ...data.policies, smoking: val } })}
        />
        <PolicyEditor
          label="Pets"
          value={data.policies.pets}
          onChange={(val) => onChange({ policies: { ...data.policies, pets: val } })}
        />
        <PolicyEditor
          label="Parties"
          value={data.policies.parties}
          onChange={(val) => onChange({ policies: { ...data.policies, parties: val } })}
        />
        <PolicyEditor
          label="Additional Guests"
          value={data.policies.additionalGuests}
          onChange={(val) => onChange({ policies: { ...data.policies, additionalGuests: val } })}
        />
      </div>
    </div>
  )
}

function PolicyEditor({
  label,
  value,
  onChange,
}: {
  label: string
  value: { allowed: boolean; details?: string }
  onChange: (val: { allowed: boolean; details?: string }) => void
}) {
  return (
    <div className="bg-slate-50 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium text-sm">{label}</span>
        <button
          onClick={() => onChange({ ...value, allowed: !value.allowed })}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
            value.allowed
              ? 'bg-[#E7F3FF] text-[#0713FA]'
              : 'bg-red-100 text-red-700'
          }`}
        >
          {value.allowed ? 'Allowed' : 'Not Allowed'}
        </button>
      </div>
      <Input
        value={value.details || ''}
        onChange={(e) => onChange({ ...value, details: e.target.value })}
        placeholder="Additional details..."
        className="text-sm"
      />
    </div>
  )
}

function CheckOutEditor({
  data,
  onChange,
}: {
  data: CheckOutSection
  onChange: (updates: Partial<CheckOutSection>) => void
}) {
  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">Check-out Time</label>
        <Input
          value={data.time}
          onChange={(e) => onChange({ time: e.target.value })}
          placeholder="11:00 AM"
          className="w-40"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium">Check-out Tasks</label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onChange({
                tasks: [...data.tasks, { id: `task-${Date.now()}`, task: '', required: true }],
              })
            }}
          >
            + Add Task
          </Button>
        </div>
        <div className="space-y-2">
          {data.tasks.map((task, index) => (
            <div key={task.id} className="flex gap-2 items-center">
              <input
                type="checkbox"
                checked={task.required}
                onChange={(e) => {
                  const tasks = [...data.tasks]
                  tasks[index] = { ...tasks[index], required: e.target.checked }
                  onChange({ tasks })
                }}
                className="rounded"
              />
              <Input
                value={task.task}
                onChange={(e) => {
                  const tasks = [...data.tasks]
                  tasks[index] = { ...tasks[index], task: e.target.value }
                  onChange({ tasks })
                }}
                placeholder="Task description"
                className="flex-1"
              />
              <button
                onClick={() => {
                  const tasks = data.tasks.filter((_, i) => i !== index)
                  onChange({ tasks })
                }}
                className="p-2 text-muted-foreground hover:text-destructive"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Checked = required task
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Key Return Instructions</label>
        <Input
          value={data.keyReturn || ''}
          onChange={(e) => onChange({ keyReturn: e.target.value })}
          placeholder="Where to leave the keys"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Goodbye Message</label>
        <textarea
          value={data.message || ''}
          onChange={(e) => onChange({ message: e.target.value })}
          className="w-full h-24 px-3 py-2 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
          placeholder="Thank your guests for their stay..."
        />
      </div>
    </div>
  )
}

function EmergencyEditor({
  data,
  onChange,
}: {
  data: EmergencySection
  onChange: (updates: Partial<EmergencySection>) => void
}) {
  return (
    <div className="space-y-6">
      <div className="bg-red-50 rounded-xl p-5 border border-red-100">
        <h3 className="font-bold text-red-900 mb-4">Primary Contact</h3>
        <div className="grid gap-3">
          <Input
            value={data.hostContact.name}
            onChange={(e) => onChange({ hostContact: { ...data.hostContact, name: e.target.value } })}
            placeholder="Your name"
          />
          <Input
            value={data.hostContact.phone}
            onChange={(e) => onChange({ hostContact: { ...data.hostContact, phone: e.target.value } })}
            placeholder="Phone number"
          />
          <Input
            value={data.hostContact.availableHours || ''}
            onChange={(e) => onChange({ hostContact: { ...data.hostContact, availableHours: e.target.value } })}
            placeholder="Available hours (e.g., 8am - 10pm)"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-3">Property Emergency Locations</label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Fire Extinguisher</label>
            <Input
              value={data.propertyEmergency?.fireExtinguisher || ''}
              onChange={(e) => onChange({
                propertyEmergency: { ...data.propertyEmergency!, fireExtinguisher: e.target.value }
              })}
              placeholder="Location"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">First Aid Kit</label>
            <Input
              value={data.propertyEmergency?.firstAidKit || ''}
              onChange={(e) => onChange({
                propertyEmergency: { ...data.propertyEmergency!, firstAidKit: e.target.value }
              })}
              placeholder="Location"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Circuit Breaker</label>
            <Input
              value={data.propertyEmergency?.circuitBreaker || ''}
              onChange={(e) => onChange({
                propertyEmergency: { ...data.propertyEmergency!, circuitBreaker: e.target.value }
              })}
              placeholder="Location"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Water Shutoff</label>
            <Input
              value={data.propertyEmergency?.waterShutoff || ''}
              onChange={(e) => onChange({
                propertyEmergency: { ...data.propertyEmergency!, waterShutoff: e.target.value }
              })}
              placeholder="Location"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

const APPLIANCE_CATEGORIES = [
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'climate', label: 'Climate' },
  { value: 'laundry', label: 'Laundry' },
  { value: 'outdoor', label: 'Outdoor' },
  { value: 'other', label: 'Other' },
] as const

function HouseManualEditor({
  data,
  onChange,
}: {
  data: HouseManualSection
  onChange: (updates: Partial<HouseManualSection>) => void
}) {
  const [expandedAppliance, setExpandedAppliance] = useState<string | null>(null)

  const updateAppliance = (index: number, updates: Partial<ApplianceGuide>) => {
    const newAppliances = [...data.appliances]
    newAppliances[index] = { ...newAppliances[index], ...updates }
    onChange({ appliances: newAppliances })
  }

  const addAppliance = () => {
    const newAppliance: ApplianceGuide = {
      id: `app-${Date.now()}`,
      name: '',
      icon: '',
      category: 'other',
      instructions: '',
    }
    onChange({ appliances: [...data.appliances, newAppliance] })
    setExpandedAppliance(newAppliance.id)
  }

  const removeAppliance = (index: number) => {
    const newAppliances = data.appliances.filter((_, i) => i !== index)
    onChange({ appliances: newAppliances })
  }

  const updateRoom = (index: number, updates: Partial<RoomInfo>) => {
    const rooms = data.rooms || []
    const newRooms = [...rooms]
    newRooms[index] = { ...newRooms[index], ...updates }
    onChange({ rooms: newRooms })
  }

  const addRoom = () => {
    const rooms = data.rooms || []
    onChange({
      rooms: [...rooms, { name: '', description: '', features: [] }],
    })
  }

  const removeRoom = (index: number) => {
    const newRooms = (data.rooms || []).filter((_, i) => i !== index)
    onChange({ rooms: newRooms })
  }

  return (
    <div className="space-y-8">
      {/* Accommodation Description */}
      <div>
        <h3 className="font-semibold text-lg mb-1">Accommodation Description</h3>
        <p className="text-sm text-muted-foreground mb-3">
          Describes your property's key amenities to guests. Customize it to match your space.
        </p>
        <AIContentHint isEdited={!!data.accommodationContent && !data.accommodationContent.includes('Make yourself at home!')} />
        <textarea
          value={data.accommodationContent || ''}
          onChange={(e) => onChange({ accommodationContent: e.target.value })}
          className="w-full h-48 px-3 py-2 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm cursor-text hover:border-primary/30 transition-colors"
          placeholder="Describe what guests will find in your property — kitchen equipment, entertainment, climate controls, laundry, outdoor spaces, etc. This is shown in the Accommodation section of your guest guide."
        />
        <p className="text-xs text-muted-foreground mt-1">
          Use **bold** around words to highlight them (e.g. **Nespresso machine**).
        </p>
      </div>

      {/* Appliances Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-lg">Appliances & Equipment</h3>
            <p className="text-sm text-muted-foreground">How to use things around the property</p>
          </div>
          <Button size="sm" onClick={addAppliance}>
            + Add Appliance
          </Button>
        </div>

        <div className="space-y-3">
          {data.appliances.map((appliance, index) => (
            <div
              key={appliance.id}
              className="border rounded-lg overflow-hidden bg-white"
            >
              {/* Collapsed Header */}
              <button
                onClick={() => setExpandedAppliance(
                  expandedAppliance === appliance.id ? null : appliance.id
                )}
                className="w-full flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors text-left"
              >
                <span className="text-2xl">{appliance.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">
                    {appliance.name || 'New Appliance'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {APPLIANCE_CATEGORIES.find(c => c.value === appliance.category)?.label || 'Other'}
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-muted-foreground transition-transform ${
                    expandedAppliance === appliance.id ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Expanded Content */}
              {expandedAppliance === appliance.id && (
                <div className="border-t p-4 bg-slate-50 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Icon</label>
                      <Input
                        value={appliance.icon}
                        onChange={(e) => updateAppliance(index, { icon: e.target.value })}
                        placeholder="Icon"
                        className="w-20 text-center text-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Category</label>
                      <select
                        value={appliance.category}
                        onChange={(e) => updateAppliance(index, {
                          category: e.target.value as ApplianceGuide['category']
                        })}
                        className="w-full h-10 px-3 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        {APPLIANCE_CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Name</label>
                    <Input
                      value={appliance.name}
                      onChange={(e) => updateAppliance(index, { name: e.target.value })}
                      placeholder="e.g., Coffee Machine, Smart TV"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Brand/Model (optional)</label>
                    <Input
                      value={appliance.brandModel || ''}
                      onChange={(e) => updateAppliance(index, { brandModel: e.target.value })}
                      placeholder="e.g., Nespresso Vertuo, Samsung 55"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Instructions</label>
                    <textarea
                      value={appliance.instructions}
                      onChange={(e) => updateAppliance(index, { instructions: e.target.value })}
                      className="w-full h-28 px-3 py-2 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                      placeholder="Step-by-step instructions for using this appliance..."
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Tip: Use numbered steps like "1. Turn on power 2. Press button"
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Tips from Host (optional)</label>
                    <Input
                      value={appliance.tips || ''}
                      onChange={(e) => updateAppliance(index, { tips: e.target.value })}
                      placeholder="e.g., Our favorite setting is..."
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={appliance.isImportant || false}
                        onChange={(e) => updateAppliance(index, { isImportant: e.target.checked })}
                        className="rounded"
                      />
                      Mark as important/safety related
                    </label>
                    <button
                      onClick={() => removeAppliance(index)}
                      className="text-sm text-destructive hover:underline"
                    >
                      Delete Appliance
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {data.appliances.length === 0 && (
            <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
              <p>No appliances added yet.</p>
              <Button size="sm" variant="outline" className="mt-2" onClick={addAppliance}>
                Add your first appliance
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Rooms Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-lg">Rooms</h3>
            <p className="text-sm text-muted-foreground">Describe each room and its features</p>
          </div>
          <Button size="sm" variant="outline" onClick={addRoom}>
            + Add Room
          </Button>
        </div>

        <div className="space-y-3">
          {(data.rooms || []).map((room, index) => (
            <div key={index} className="border rounded-lg p-4 bg-white">
              <div className="grid gap-3">
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Room Name</label>
                    <Input
                      value={room.name}
                      onChange={(e) => updateRoom(index, { name: e.target.value })}
                      placeholder="e.g., Living Room, Master Bedroom"
                    />
                  </div>
                  <button
                    onClick={() => removeRoom(index)}
                    className="self-end p-2 text-muted-foreground hover:text-destructive"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <Input
                    value={room.description || ''}
                    onChange={(e) => updateRoom(index, { description: e.target.value })}
                    placeholder="Brief description of the room"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Features (comma-separated)</label>
                  <Input
                    value={room.features.join(', ')}
                    onChange={(e) => updateRoom(index, {
                      features: e.target.value.split(',').map(f => f.trim()).filter(Boolean)
                    })}
                    placeholder="e.g., King bed, Ensuite bathroom, Balcony"
                  />
                </div>
              </div>
            </div>
          ))}

          {(!data.rooms || data.rooms.length === 0) && (
            <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-lg">
              <p className="text-sm">No rooms added. Optional but helpful!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const UPSELL_CATEGORIES = [
  { value: 'checkin', label: 'Check-in' },
  { value: 'checkout', label: 'Check-out' },
  { value: 'service', label: 'Service' },
  { value: 'experience', label: 'Experience' },
  { value: 'rental', label: 'Rental' },
] as const

function UpsellsEditor({
  data,
  onChange,
}: {
  data: UpsellsSection | undefined
  onChange: (updates: Partial<UpsellsSection>) => void
}) {
  const items = data?.items || []
  const promo = data?.directBookingPromo

  const updateItem = (index: number, updates: Partial<UpsellItem>) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], ...updates }
    onChange({ items: newItems })
  }

  const addItem = () => {
    const newItem: UpsellItem = {
      id: `upsell-${Date.now()}`,
      name: '',
      description: '',
      price: '',
      icon: '',
      category: 'service',
      contactToBook: true,
    }
    onChange({ items: [...items, newItem] })
  }

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index)
    onChange({ items: newItems })
  }

  return (
    <div className="space-y-8">
      {/* Upsell Items */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-lg">Paid Upgrades & Services</h3>
            <p className="text-sm text-muted-foreground">Additional services guests can request</p>
          </div>
          <Button size="sm" onClick={addItem}>
            + Add Upsell
          </Button>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={item.id} className="border rounded-lg p-4 bg-white">
              <div className="grid gap-3">
                <div className="flex gap-3">
                  <div className="w-20">
                    <label className="block text-sm font-medium mb-1">Icon</label>
                    <Input
                      value={item.icon}
                      onChange={(e) => updateItem(index, { icon: e.target.value })}
                      placeholder="Icon"
                      className="text-center text-xl"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Name</label>
                    <Input
                      value={item.name}
                      onChange={(e) => updateItem(index, { name: e.target.value })}
                      placeholder="e.g., Late Check-out, Airport Transfer"
                    />
                  </div>
                  <div className="w-32">
                    <label className="block text-sm font-medium mb-1">Price</label>
                    <Input
                      value={item.price}
                      onChange={(e) => updateItem(index, { price: e.target.value })}
                      placeholder="€30"
                    />
                  </div>
                  <button
                    onClick={() => removeItem(index)}
                    className="self-end p-2 text-muted-foreground hover:text-destructive"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <Input
                      value={item.description}
                      onChange={(e) => updateItem(index, { description: e.target.value })}
                      placeholder="Brief description of what's included"
                    />
                  </div>
                  <div className="w-40">
                    <label className="block text-sm font-medium mb-1">Category</label>
                    <select
                      value={item.category}
                      onChange={(e) => updateItem(index, {
                        category: e.target.value as UpsellItem['category']
                      })}
                      className="w-full h-10 px-3 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                    >
                      {UPSELL_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={item.contactToBook || false}
                      onChange={(e) => updateItem(index, { contactToBook: e.target.checked })}
                      className="rounded"
                    />
                    Contact host to book
                  </label>
                </div>
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
              <p>No upsells added yet.</p>
              <p className="text-sm mt-1">Offer late checkout, transfers, or experiences!</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={addItem}>
                Add your first upsell
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Direct Booking Promo */}
      <div>
        <h3 className="font-semibold text-lg mb-2">Direct Booking Promo</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Encourage guests to book directly next time
        </p>

        <div className="bg-[#E7F3FF]/50 rounded-xl p-5 border border-[#0713FA]/20">
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Promo Code</label>
                <Input
                  value={promo?.code || ''}
                  onChange={(e) => onChange({
                    directBookingPromo: { ...promo!, code: e.target.value }
                  })}
                  placeholder="e.g., GUEST15"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Discount</label>
                <Input
                  value={promo?.discount || ''}
                  onChange={(e) => onChange({
                    directBookingPromo: { ...promo!, discount: e.target.value }
                  })}
                  placeholder="e.g., 15% off"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Message to Guests</label>
              <Input
                value={promo?.message || ''}
                onChange={(e) => onChange({
                  directBookingPromo: { ...promo!, message: e.target.value }
                })}
                placeholder="e.g., Book directly next time and save!"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Main Page
// ============================================================================

type PreviewMode = 'edit' | 'phone' | 'desktop'

export function HostGuidePage() {
  const { id: propertyId } = useParams<{ id: string }>()
  const { data: guide, isLoading, error } = useHostGuide(propertyId || '')
  const updateGuide = useUpdateGuide()

  const [activeTab, setActiveTab] = useState<GuideSectionId>('welcome')
  const [localGuide, setLocalGuide] = useState<DigitalGuide | null>(null)
  const [hasChanges, setHasChanges] = useState(false)
  const [previewMode, setPreviewMode] = useState<PreviewMode>('edit')

  // Initialize local state when guide loads
  useEffect(() => {
    if (guide) {
      setLocalGuide(guide)
    }
  }, [guide])

  const handleSectionChange = <K extends keyof DigitalGuide>(
    section: K,
    updates: Partial<DigitalGuide[K]>
  ) => {
    if (!localGuide) return

    setLocalGuide({
      ...localGuide,
      [section]: { ...(localGuide[section] as object), ...updates },
    })
    setHasChanges(true)
  }

  const handleSave = async () => {
    if (!localGuide || !propertyId) return

    try {
      await updateGuide.mutateAsync({
        propertyId,
        updates: localGuide,
      })
      setHasChanges(false)
    } catch (err) {
      console.error('Failed to save:', err)
    }
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !guide) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">Guide Not Found</h1>
          <p className="text-muted-foreground mb-4">This property doesn't have a guide yet.</p>
          <Link to={`/properties/${propertyId}`} className="text-primary hover:underline">
            ← Back to Property
          </Link>
        </div>
      </div>
    )
  }

  if (!localGuide) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="bg-white border-b p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <Link to={`/properties/${propertyId}`} className="hover:text-foreground">
                ← Back to Property
              </Link>
            </div>
            <h1 className="text-xl font-bold">{localGuide.propertyName} - Digital Guide</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Preview Mode Toggle */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1">
              <button
                onClick={() => setPreviewMode('edit')}
                className={`p-2 rounded-md transition-all ${
                  previewMode === 'edit'
                    ? 'bg-white shadow-sm text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Edit mode"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                onClick={() => setPreviewMode('phone')}
                className={`p-2 rounded-md transition-all ${
                  previewMode === 'phone'
                    ? 'bg-white shadow-sm text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Phone preview"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </button>
              <button
                onClick={() => setPreviewMode('desktop')}
                className={`p-2 rounded-md transition-all ${
                  previewMode === 'desktop'
                    ? 'bg-white shadow-sm text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Desktop preview"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <rect x="2" y="3" width="20" height="14" rx="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8M12 17v4" />
                </svg>
              </button>
            </div>

            <Button
              onClick={handleSave}
              disabled={!hasChanges || updateGuide.isPending}
            >
              {updateGuide.isPending ? 'Saving...' : hasChanges ? 'Save Changes' : 'Saved'}
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs - only show in edit mode */}
      {previewMode === 'edit' && (
        <TabNav activeTab={activeTab} onSelect={setActiveTab} />
      )}

      {/* Content */}
      {previewMode === 'edit' ? (
        <div className="flex-1 overflow-auto p-6 bg-slate-50">
          {/* AI content hint — shown once at the top for AI-generated sections */}
          {(activeTab === 'welcome' || activeTab === 'manual' || activeTab === 'checkin' || activeTab === 'rules' || activeTab === 'checkout') && (
            <div className="max-w-2xl mx-auto mb-3 flex items-center gap-2 rounded-lg bg-violet-50 border border-violet-200/60 px-4 py-2.5 text-xs text-violet-700">
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1l1.286 3.953h4.157L10.078 7.39l1.287 3.953L8 8.905l-3.365 2.438L5.922 7.39 2.557 4.953h4.157L8 1z" />
              </svg>
              <span>This content was generated by AI from your property details. <strong className="font-semibold">Edit any field</strong> to make it your own.</span>
            </div>
          )}
          <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm p-6">
            {activeTab === 'welcome' && (
              <WelcomeEditor
                data={localGuide.welcome}
                onChange={(updates) => handleSectionChange('welcome', updates)}
              />
            )}
            {activeTab === 'checkin' && (
              <CheckInEditor
                data={localGuide.checkIn}
                onChange={(updates) => handleSectionChange('checkIn', updates)}
              />
            )}
            {activeTab === 'essentials' && (
              <EssentialsEditor
                data={localGuide.essentials}
                onChange={(updates) => handleSectionChange('essentials', updates)}
              />
            )}
            {activeTab === 'manual' && (
              <HouseManualEditor
                data={localGuide.houseManual}
                onChange={(updates) => handleSectionChange('houseManual', updates)}
              />
            )}
            {activeTab === 'rules' && (
              <RulesEditor
                data={localGuide.houseRules}
                onChange={(updates) => handleSectionChange('houseRules', updates)}
              />
            )}
            {activeTab === 'checkout' && (
              <CheckOutEditor
                data={localGuide.checkOut}
                onChange={(updates) => handleSectionChange('checkOut', updates)}
              />
            )}
            {activeTab === 'emergency' && (
              <EmergencyEditor
                data={localGuide.emergency}
                onChange={(updates) => handleSectionChange('emergency', updates)}
              />
            )}
            {activeTab === 'upsells' && (
              <UpsellsEditor
                data={localGuide.upsells}
                onChange={(updates) => handleSectionChange('upsells', updates)}
              />
            )}
          </div>
        </div>
      ) : (
        <DevicePreview mode={previewMode} guide={localGuide} onEditSection={(tab) => {
          setPreviewMode('edit')
          setActiveTab(tab)
        }} />
      )}
    </div>
  )
}

// ============================================================================
// Device Preview Component
// ============================================================================

function DevicePreview({ mode, guide, onEditSection }: { mode: 'phone' | 'desktop'; guide: DigitalGuide; onEditSection?: (tab: GuideSectionId) => void }) {
  // Desktop mode - full width browser preview
  if (mode === 'desktop') {
    return (
      <div className="flex-1 overflow-auto p-6 bg-white flex items-start justify-center">
        <div className="relative mt-4 w-full max-w-5xl">
          {/* Monitor frame */}
          <div className="bg-gray-800 rounded-xl p-2 shadow-2xl">
            {/* Browser chrome */}
            <div className="bg-gray-700 rounded-t-lg px-4 py-2 flex items-center gap-3">
              {/* Traffic lights */}
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-[#FFDFD4]" />
                <div className="w-3 h-3 rounded-full bg-[#0713FA]" />
              </div>
              {/* URL bar */}
              <div className="flex-1 bg-gray-600 rounded-md px-3 py-1 text-xs text-gray-300 font-mono">
                https://guide.needs.com/{guide.propertyName.toLowerCase().replace(/\s+/g, '-')}
              </div>
            </div>

            {/* Screen content */}
            <div className="bg-white rounded-b-lg overflow-hidden" style={{ height: 600 }}>
              <div className="h-full overflow-auto">
                <GuidePreviewContent guide={guide} isDesktop onEditSection={onEditSection} />
              </div>
            </div>
          </div>

          {/* Monitor stand */}
          <div className="flex flex-col items-center">
            <div className="w-20 h-8 bg-gray-700 rounded-b-lg" />
            <div className="w-32 h-2 bg-gray-600 rounded-full mt-1" />
          </div>

          {/* Label */}
          <div className="text-center mt-4 text-sm text-muted-foreground">
            Desktop Preview
          </div>
        </div>
      </div>
    )
  }

  // Phone mode - Using realistic iPhone frame image
  // The frame has the status bar (9:41, signal, etc) visible - content goes below it
  const screenPosition = {
    top: 4,        // % from top - just below the status bar
    left: 20.5,    // % from left
    right: 20.5,   // % from right
    bottom: 3.5,   // % from bottom
  }
  const screenBorderRadius = 38  // Corner radius to match iPhone screen

  return (
    <div className="flex-1 overflow-auto p-6 bg-white flex items-start justify-center">
      <div className="relative mt-2">
        {/* Container - phone frame with content layered */}
        <div className="relative">
          {/* iPhone frame image - maintains natural aspect ratio */}
          <img
            src="/iphone-frame.png"
            alt="iPhone frame"
            className="relative z-10 pointer-events-none drop-shadow-2xl"
            style={{
              height: 700,
              width: 'auto',
              display: 'block',
            }}
          />

          {/* Screen content - positioned inside the phone's screen area */}
          <div
            className="absolute overflow-hidden"
            style={{
              top: `${screenPosition.top}%`,
              left: `${screenPosition.left}%`,
              right: `${screenPosition.right}%`,
              bottom: `${screenPosition.bottom}%`,
              borderRadius: screenBorderRadius,
              zIndex: 5,
              backgroundColor: '#000',
            }}
          >
            <GuidePreviewContent guide={guide} onEditSection={onEditSection} />
          </div>
        </div>

        {/* Device label */}
        <div className="text-center mt-3 text-sm text-muted-foreground">
          iPhone 14 Pro
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Guide Preview Content (Guest View) — matches GuideReviewStep exactly
// ============================================================================

type PreviewTab = 'home' | 'info' | 'map' | 'ai'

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

function GuidePreviewContent({ guide, isDesktop: _isDesktop = false, onEditSection }: { guide: DigitalGuide; isDesktop?: boolean; onEditSection?: (tab: GuideSectionId) => void }) {
  const [activeTab, setActiveTab] = useState<PreviewTab>('home')

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: activeTab === 'home' ? '#F5F5F7' : activeTab === 'info' ? '#F7F8FA' : '#FFFFFF' }}>
      {/* Content */}
      {activeTab === 'home' ? (
        <div className="flex-1 flex flex-col min-h-0">
          <HomePreview guide={guide} onNavigate={setActiveTab} />
        </div>
      ) : activeTab === 'ai' ? (
        <div className="flex-1 flex flex-col min-h-0">
          <AiPreview guide={guide} />
        </div>
      ) : activeTab === 'map' ? (
        <div className="flex-1 flex flex-col min-h-0">
          <GuideMapPreview guide={guide} />
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <div className={activeTab === 'info' ? '' : 'p-3'}>
            {activeTab === 'info' && <InfoPreview guide={guide} onNavigate={setActiveTab} onEditSection={onEditSection} />}
          </div>
        </div>
      )}

      {/* Floating Bottom Tab Bar — hidden on home tab */}
      {activeTab !== 'home' && (
        <div className="shrink-0" style={{ padding: '0 10px 6px' }}>
          <div
            className="flex justify-around items-center"
            style={{
              height: 48,
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              boxShadow: '0 -2px 16px rgba(0,0,0,0.05)',
            }}
          >
            {PREVIEW_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex flex-col items-center justify-center min-w-[42px] h-full px-1 transition-colors"
                style={{ color: activeTab === tab.id ? '#1A1A2E' : '#B0B0B8' }}
              >
                <div className="[&>svg]:w-4 [&>svg]:h-4">{tab.icon}</div>
                <span style={{ fontSize: 9, marginTop: 2, fontWeight: activeTab === tab.id ? 700 : 500 }}>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Home Tab — Photo carousel hero with Get Started CTA
// ============================================================================

function HomePreview({ guide, onNavigate }: { guide: DigitalGuide; onNavigate: (tab: PreviewTab) => void }) {
  const heroPhoto = guide.propertyPhotos?.[0] || guide.propertyPhotoUrl
  const allPhotos = guide.propertyPhotos?.length
    ? guide.propertyPhotos
    : guide.propertyPhotoUrl ? [guide.propertyPhotoUrl] : []
  const [slideIndex, setSlideIndex] = useState(0)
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

        <div className="hero3-guide-hero" onClick={() => onNavigate('info')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate('info') }}>
          {heroPhoto ? (
            <img src={heroPhoto} alt="" className="hero3-guide-hero-img" />
          ) : (
            <div className="hero3-guide-hero-img" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }} />
          )}
          <div className="hero3-guide-hero-overlay">
            <h3>Your Stay</h3>
            <p>Key info to your accommodation</p>
            <button type="button" className="hero3-guide-hero-btn" onClick={(e) => { e.stopPropagation(); onNavigate('info') }}>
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

        <div className="hero3-guide-prompt" onClick={() => onNavigate('ai')} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigate('ai') }}>
          <div className="hero3-guide-prompt-label">
            <div className="hero3-guide-prompt-icon">
              <MessageCircle size={20} strokeWidth={1.5} />
            </div>
            <div className="hero3-guide-prompt-label-text">
              <span className="hero3-guide-prompt-title">AI Chat</span>
              <span className="hero3-guide-prompt-sub">Ask me anything. 24/7</span>
            </div>
          </div>
          <div className="hero3-guide-prompt-input-row" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              className="hero3-guide-prompt-input"
              placeholder="Type your question..."
              aria-label="Ask the AI assistant"
              readOnly
            />
            <button type="button" className="hero3-guide-prompt-send" aria-label="Send" onClick={(e) => { e.stopPropagation(); onNavigate('ai') }}>
              <ArrowRight size={18} strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>

      <nav className="hero3-phone-tab-bar" aria-label="Main navigation">
        <div className="hero3-phone-tab hero3-phone-tab--active">
          <HomeIcon size={22} strokeWidth={1.8} />
          <span>Home</span>
        </div>
        <div className="hero3-phone-tab" onClick={() => onNavigate('info')} role="button" tabIndex={0}>
          <Info size={22} strokeWidth={1.8} />
          <span>Info</span>
        </div>
        <div className="hero3-phone-tab" onClick={() => onNavigate('map')} role="button" tabIndex={0}>
          <Map size={22} strokeWidth={1.8} />
          <span>Map</span>
        </div>
        <div className="hero3-phone-tab" onClick={() => onNavigate('ai')} role="button" tabIndex={0}>
          <MessageCircle size={22} strokeWidth={1.8} />
          <span>AI</span>
        </div>
      </nav>
    </div>
  )
}

// ============================================================================
// Info Tab — Apple-style widget card grid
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

const AREA_CATEGORY_LABELS: Record<PlaceCategory, string> = {
  restaurant: 'Restaurants',
  cafe: 'Cafés & Bakeries',
  entertainment: 'Bars & Nightlife',
  grocery: 'Grocery & Shopping',
  attraction: 'Things to Do',
  transport: 'Getting Around',
  pharmacy: 'Essentials',
  studio: 'Fitness & Wellness',
}

const AREA_CATEGORY_ORDER: PlaceCategory[] = ['restaurant', 'cafe', 'entertainment', 'grocery', 'attraction', 'transport', 'pharmacy', 'studio']

function AreaSectionDetail({ guide }: { guide: DigitalGuide }) {
  const [places, setPlaces] = useState<NearbyPlace[]>([])
  const [loading, setLoading] = useState(true)
  const addr = guide.checkIn.address
  const city = addr.city || 'the area'

  useEffect(() => {
    if (!addr.coordinates) { setLoading(false); return }
    fetchNearbyPlaces(addr.coordinates.lat, addr.coordinates.lng, 1500)
      .then(fetched => {
        setPlaces(fetched)
        setLoading(false)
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

  const font: React.CSSProperties = { fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", letterSpacing: '-0.01em' }

  // Group places by category in display order
  const grouped = AREA_CATEGORY_ORDER
    .map(cat => ({ category: cat, places: places.filter(p => p.category === cat) }))
    .filter(g => g.places.length > 0)

  return (
    <div>
      {/* Intro */}
      <div style={{
        background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3', marginBottom: 12,
      }}>
        <p style={{ ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9, margin: 0 }}>
          The property is in <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{city}</strong> — a great base for exploring. Here's what's nearby.
        </p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 0', gap: 10 }}>
          <div style={{ width: 24, height: 24, border: '2.5px solid #E5E7EB', borderTopColor: '#6B5BA0', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <p style={{ ...font, fontSize: 11, color: '#9CA3AF', margin: 0 }}>Finding nearby places…</p>
        </div>
      ) : grouped.length === 0 ? (
        <div style={{ background: '#FFFFFF', borderRadius: 16, padding: '20px 14px', border: '1px solid #F0F0F3', textAlign: 'center' }}>
          <p style={{ ...font, fontSize: 12, color: '#9CA3AF', margin: 0 }}>No nearby places found for this location.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {grouped.map(({ category, places: catPlaces }) => {
            const cs = GUIDE_CATEGORY_COLORS[category]
            return (
              <div key={category} style={{
                background: '#FFFFFF', borderRadius: 16, border: '1px solid #F0F0F3', overflow: 'hidden',
              }}>
                {/* Category header */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '12px 14px 8px',
                  background: `linear-gradient(135deg, ${cs.bg}40, ${cs.bg}20)`,
                  borderBottom: '1px solid #F0F0F3',
                }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: 8,
                    background: cs.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <SvgIcon name={categoryIconName(category)} size={13} color={cs.iconColor} />
                  </div>
                  <span style={{ ...font, fontSize: 12, fontWeight: 700, color: '#1A1A2E' }}>
                    {AREA_CATEGORY_LABELS[category]}
                  </span>
                  <span style={{ ...font, fontSize: 10, color: '#9CA3AF', marginLeft: 'auto' }}>
                    {catPlaces.length}
                  </span>
                </div>

                {/* Place list */}
                <div>
                  {catPlaces.slice(0, 5).map((place, i) => (
                    <div
                      key={place.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '9px 14px',
                        borderBottom: i < Math.min(catPlaces.length, 5) - 1 ? '1px solid #F5F5F7' : 'none',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ ...font, fontSize: 11.5, fontWeight: 600, color: '#1A1A2E', margin: 0, lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {place.name}
                        </p>
                        {place.description && (
                          <p style={{ ...font, fontSize: 9.5, color: '#6B7280', margin: '2px 0 0', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {place.description}
                          </p>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        {place.rating && place.rating > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <SvgIcon name="star" size={9} color="#F59E0B" />
                            <span style={{ ...font, fontSize: 9, fontWeight: 600, color: '#1A1A2E' }}>{place.rating.toFixed(1)}</span>
                          </div>
                        )}
                        <span style={{
                          ...font, fontSize: 9, color: '#9CA3AF', fontWeight: 500,
                          background: '#F3F4F6', borderRadius: 6, padding: '2px 6px',
                        }}>
                          {place.distance}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function InfoSectionDetail({ section, guide }: { section: InfoCardId; guide: DigitalGuide }) {
  const font: React.CSSProperties = { fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", letterSpacing: '-0.01em' }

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

      // Placeholder → badge mapping
      const placeholderMap: Record<string, { label: string }> = {
        'YOUR_CHECK_IN_TIME': { label: 'check-in time' },
        'KEY_LOCATION': { label: 'key location' },
        'FULL_ADDRESS': { label: 'address' },
        'TRANSPORTATION_INSTRUCTIONS': { label: 'transportation instructions' },
        'YOUR_PHONE': { label: 'phone number' },
      }

      // Render a prose string with [PLACEHOLDER] tokens replaced by inline badges
      const renderProse = (text: string) => {
        const parts = text.split(/(\[[A-Z][A-Z0-9_ -]*(?:\s*-\s*e\.?g\.?[^\]]*)?\])/g)
        return parts.map((part, i) => {
          const placeholderMatch = part.match(/^\[([A-Z][A-Z0-9_]+)/)
          if (placeholderMatch) {
            const key = placeholderMatch[1]
            const mapping = placeholderMap[key]
            if (mapping) {
              return <InfoBadge key={i} variant="missing">{mapping.label}</InfoBadge>
            }
            // Unknown placeholder — still show as missing badge
            const cleanLabel = key.replace(/_/g, ' ').toLowerCase()
            return <InfoBadge key={i} variant="missing">{cleanLabel}</InfoBadge>
          }
          // Strip leftover markdown bold markers
          return <span key={i}>{part.replace(/\*\*/g, '')}</span>
        })
      }

      // Each instruction step is its own line/paragraph
      const steps = guide.checkIn.instructions
      const paragraphs = steps.map(s => s.description.trim()).filter(Boolean)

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
                ? <InfoBadge variant="missing">wifi network</InfoBadge>
                : <InfoBadge variant="filled">{wifi.networkName}</InfoBadge>
              } and the password is {isMissing(wifi.password)
                ? <InfoBadge variant="missing">wifi password</InfoBadge>
                : <InfoBadge variant="filled">{wifi.password}</InfoBadge>
              }. You should be connected in no time.
            </p>

            {/* Contact — only if not already in the AI prose (check for YOUR_PHONE) */}
            {!rawContent.includes('[YOUR_PHONE]') && !rawContent.includes('Call/text') && !rawContent.includes('reach out') && (
              <p style={{ margin: 0 }}>
                If you need anything, don't hesitate to reach out
                {!isMissing(phone) ? <> — call or text us at <InfoBadge variant="filled">{phone!}</InfoBadge></> : <> — <InfoBadge variant="missing">phone number</InfoBadge></>}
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
      const proseBox: React.CSSProperties = {
        background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3',
      }

      const renderProse = (text: string) => {
        const parts = text.split(/(\*\*[^*]+\*\*)/)
        return parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <span key={i} style={{ fontWeight: 600, color: '#1A1A2E' }}>{part.slice(2, -2)}</span>
          }
          return <span key={i}>{part}</span>
        })
      }

      return (
        <div style={proseBox}>
          <div style={{ ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }}>
            {acContent ? (
              acContent.split('\n\n').filter(Boolean).map((paragraph, i) => (
                <p key={i} style={{ margin: '0 0 10px' }}>
                  {renderProse(paragraph)}
                </p>
              ))
            ) : apps.length > 0 ? (
              <>
                <p style={{ margin: '0 0 12px' }}>
                  Make yourself completely at home! Here's a quick rundown of the amenities and how to get the most out of them.
                </p>
                {apps.map((a, i) => (
                  <p key={i} style={{ margin: '0 0 10px' }}>
                    <span style={{ fontWeight: 600, color: '#1A1A2E' }}>{a.name}{a.brandModel ? ` (${a.brandModel})` : ''}:</span>{' '}
                    {a.instructions}{a.tips ? ` ${a.tips}` : ''}
                  </p>
                ))}
              </>
            ) : (
              <p style={{ margin: '0 0 10px', color: '#9CA3AF', fontStyle: 'italic' }}>Appliance details will appear here once added.</p>
            )}
            {items.length > 0 && (
              <p style={{ margin: '0 0 10px' }}>
                You'll also find the essentials ready for you: {items.map(it => `${it.name} in the ${it.location}`).join(', ')}. If anything is missing or you need extra supplies, just let us know.
              </p>
            )}
          </div>
        </div>
      )
    }
    case 'wifi': {
      const w = guide.essentials.wifi
      const proseBox: React.CSSProperties = {
        background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3',
      }
      return (
        <div style={proseBox}>
          <div style={{ ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }}>
            <p style={{ margin: '0 0 12px' }}>
              Staying connected is easy. The WiFi network name is <strong style={{ fontWeight: 700, color: '#1A1A2E' }}>{v(w.networkName) || '[to be added]'}</strong> and the password is <strong style={{ fontWeight: 700, color: '#1A1A2E', fontFamily: "'SF Mono', 'Fira Code', monospace", letterSpacing: '0.02em' }}>{v(w.password) || '[to be added]'}</strong>. You should be connected in just a few seconds.
            </p>
            {(w.speed || w.routerLocation) && (
              <p style={{ margin: '0 0 12px' }}>
                {w.speed ? `The connection speed is approximately ${w.speed}, which should be plenty for streaming, video calls, and general browsing. ` : ''}
                {w.routerLocation ? `The router is located in the ${w.routerLocation} — staying closer to it will give you the best signal.` : ''}
              </p>
            )}
            <p style={{ margin: 0 }}>
              If you experience any connectivity issues, try restarting your device or toggling airplane mode on and off. For the best streaming experience, closing other bandwidth-heavy apps can help. If the problem persists, feel free to reach out and we'll sort it out.
            </p>
          </div>
        </div>
      )
    }
    case 'rules': {
      const rules = guide.houseRules.rules
      const quiet = guide.houseRules.quietHours
      const allRules = rules.map(r => r.text)
      const proseBox: React.CSSProperties = {
        background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3',
      }
      return (
        <div style={proseBox}>
          <div style={{ ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }}>
            <p style={{ margin: '0 0 12px' }}>
              We want every guest to have a wonderful stay, and keeping a few simple guidelines in mind helps us make that happen. These rules are in place to protect the property, respect the neighbours, and ensure a great experience for everyone.
            </p>
            {allRules.length > 0 ? allRules.map((rule, i) => (
              <p key={i} style={{ margin: '0 0 8px' }}>
                {rule.replace(/^\*\*/g, '').replace(/\*\*/g, ':')}
              </p>
            )) : (
              <p style={{ margin: '0 0 10px', color: '#9CA3AF', fontStyle: 'italic' }}>House rules will appear here once added.</p>
            )}
            {quiet && (
              <p style={{ margin: '10px 0' }}>
                Please be mindful of quiet hours between <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{quiet.start}</strong> and <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{quiet.end}</strong>.{quiet.description ? ` ${quiet.description}` : ' This is especially important as the building has shared walls with neighbours who appreciate a peaceful environment.'}
              </p>
            )}
            <p style={{ margin: 0 }}>
              Thank you for helping us keep the property welcoming and in great shape for all our guests. We truly appreciate your consideration!
            </p>
          </div>
        </div>
      )
    }
    case 'contacts': {
      const h = guide.emergency.hostContact
      const nums = guide.emergency.emergencyNumbers
      const proseBox: React.CSSProperties = {
        background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3',
      }
      return (
        <div style={proseBox}>
          <div style={{ ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }}>
            <p style={{ margin: '0 0 12px' }}>
              Your host is <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{v(h.name) || '[Host name]'}</strong>.
              {v(h.phone) ? <> You can reach them by phone or text at <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{h.phone}</strong>.</> : ''}
              {h.email ? <> You can also send an email to <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{h.email}</strong>.</> : ''}
              {h.availableHours ? ` They're generally available ${h.availableHours}, but don't worry — for urgent matters, they'll always get back to you as quickly as possible.` : ' Don\'t hesitate to reach out with any questions, big or small — they\'re happy to help.'}
            </p>
            {guide.emergency.backupContact && (
              <p style={{ margin: '0 0 12px' }}>
                If for any reason you can't reach your host, there's a backup contact available: <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{guide.emergency.backupContact.name}</strong> at <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{guide.emergency.backupContact.phone}</strong>. They're familiar with the property and can assist you.
              </p>
            )}
            {nums.length > 0 && (
              <p style={{ margin: '0 0 12px' }}>
                For emergencies, here are the important numbers to know: {nums.map(n => `${n.service} at ${n.number}`).join(', ')}, and the European emergency number is <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>112</strong> (works everywhere in Europe, free from any phone).
              </p>
            )}
            <p style={{ margin: 0 }}>
              In a serious emergency, always call <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>112</strong> first, then let your host know as soon as possible. We hope you won't need any of these numbers, but it's always good to have them handy!
            </p>
          </div>
        </div>
      )
    }
    case 'area':
      return <AreaSectionDetail guide={guide} />
    case 'farewell': {
      const tasks = guide.checkOut.tasks
      const allTasks = tasks.map(t => t.task)
      const proseBox: React.CSSProperties = {
        background: '#FFFFFF', borderRadius: 16, padding: '16px 14px', border: '1px solid #F0F0F3',
      }
      return (
        <div style={proseBox}>
          <div style={{ ...font, fontSize: 12.5, color: '#374151', lineHeight: 1.9 }}>
            <p style={{ margin: '0 0 12px' }}>
              We hope you've had a wonderful stay! Check-out is at <strong style={{ fontWeight: 600, color: '#1A1A2E' }}>{v(guide.checkOut.time) || '[to be added]'}</strong>. We understand that packing up can be a bit of a rush, so here's a simple checklist to help you get out the door smoothly.
            </p>
            {allTasks.length > 0 && (
              <div style={{ margin: '0 0 12px' }}>
                <p style={{ margin: '0 0 6px' }}>Before you head out, we'd appreciate it if you could:</p>
                {allTasks.map((task, i) => (
                  <p key={i} style={{ margin: '0 0 4px' }}>
                    • {task}
                  </p>
                ))}
              </div>
            )}
            {guide.checkOut.keyReturn && (
              <p style={{ margin: '0 0 12px' }}>
                For the keys: {guide.checkOut.keyReturn}. Please make sure the door is properly locked behind you.
              </p>
            )}
            <p style={{ margin: 0 }}>
              Thank you so much for staying with us — it's been a pleasure having you. We hope you take home some wonderful memories, and we'd love to welcome you back anytime. Safe travels, and don't forget to leave a review if you enjoyed your stay!
            </p>
          </div>
        </div>
      )
    }
  }
}

// Map info card IDs to editor tab IDs
const INFO_CARD_TO_TAB: Partial<Record<InfoCardId, GuideSectionId>> = {
  arrival: 'checkin',
  accommodation: 'manual',
  wifi: 'essentials',
  rules: 'rules',
  farewell: 'checkout',
  contacts: 'emergency',
}

function InfoPreview({ guide, onNavigate, onEditSection }: { guide: DigitalGuide; onNavigate?: (tab: PreviewTab) => void; onEditSection?: (tab: GuideSectionId) => void }) {
  const [activeSection, setActiveSection] = useState<InfoCardId | null>(null)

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
          <InfoSectionDetail section={activeSection} guide={guide} />
          {/* Edit button — navigates to the editor for this section */}
          {onEditSection && INFO_CARD_TO_TAB[activeSection] && (
            <button
              onClick={() => onEditSection(INFO_CARD_TO_TAB[activeSection]!)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                width: '100%', marginTop: 12, padding: '8px 0',
                borderRadius: 12, border: '1px dashed #C4B5FD',
                backgroundColor: '#F5F3FF', color: '#7C3AED',
                fontSize: 11, fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11.333 2A1.886 1.886 0 0 1 14 4.667L5.333 13.333 2 14l.667-3.333L11.333 2z" />
              </svg>
              Edit this section
            </button>
          )}
        </div>
      </div>
    )
  }

  // Card grid — Apple-style Widgets
  return (
    <div style={{ backgroundColor: '#F7F8FA', minHeight: '100%' }}>
      {/* Centered greeting with profile photo */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 16, paddingBottom: 8 }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', overflow: 'hidden', backgroundColor: '#E8E4F0', marginBottom: 6 }}>
          {guide.propertyPhotoUrl ? (
            <img src={guide.propertyPhotoUrl} alt={guide.propertyName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#D8D0E8' }}>
              <SvgIcon name="house" size={14} color="#6B5BA0" />
            </div>
          )}
        </div>
        <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 11, fontWeight: 400, color: '#9D9DA8', marginBottom: 1 }}>
          {getTimeGreeting().replace('.', '')}
        </p>
        <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 16, fontWeight: 700, color: '#1A1A1A', lineHeight: 1.2, textAlign: 'center', padding: '0 20px', wordBreak: 'break-word' }}>
          {getDisplayName(guide.propertyName)}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '8px 14px 20px' }}>
        {INFO_CARDS.map((card) => (
          <button
            key={card.id}
            onClick={() => setActiveSection(card.id)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              backgroundColor: card.cardBg,
              borderRadius: 28,
              paddingTop: 16,
              paddingBottom: 14,
              paddingLeft: 6,
              paddingRight: 6,
              aspectRatio: '1 / 1.1',
              boxShadow: '0 6px 16px -3px rgba(0, 0, 0, 0.05)',
              border: 'none',
              cursor: 'pointer',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                backgroundColor: card.circleBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <SvgIcon name={card.iconName} size={18} color={card.iconColor} />
            </div>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 12, fontWeight: 600, color: '#1A1A1A', lineHeight: 1.2, marginTop: 8, marginBottom: 0 }}>{card.title}</p>
            <p style={{ fontFamily: "'Outfit', 'SF Pro Display', system-ui, sans-serif", fontSize: 10, fontWeight: 400, color: '#71717A', marginTop: 2, marginBottom: 0 }}>{card.subtitle}</p>
          </button>
        ))}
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

function AiPreview({ guide }: { guide: DigitalGuide }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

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

// ============================================================================
// Map Tab Preview — "Around" view (scaled for phone preview)
// ============================================================================

type GuideMapCategory = 'all' | PlaceCategory

const GUIDE_CATEGORY_COLORS: Record<PlaceCategory, { bg: string; iconBg: string; iconColor: string }> = {
  restaurant:    { bg: '#C8EDDF', iconBg: '#A0D6C0', iconColor: '#2A8B5E' },
  cafe:          { bg: '#DCD0F8', iconBg: '#BFB0E8', iconColor: '#6B4FA8' },
  entertainment: { bg: '#C8EDE5', iconBg: '#9DD8C8', iconColor: '#2A8B70' },
  grocery:       { bg: '#F8E8C8', iconBg: '#E8D0A0', iconColor: '#A07820' },
  attraction:    { bg: '#CCDAF5', iconBg: '#A8BFE5', iconColor: '#3558A0' },
  transport:     { bg: '#D8D8E8', iconBg: '#B8B8D0', iconColor: '#505070' },
  pharmacy:      { bg: '#F5CCE2', iconBg: '#E5A8CA', iconColor: '#A82868' },
  studio:        { bg: '#E0D8F0', iconBg: '#C0B0E0', iconColor: '#6040A0' },
}

const GUIDE_PILL_COLORS: Record<PlaceCategory, string> = {
  restaurant:    'linear-gradient(135deg, #60A5FA, #3B82F6)',
  cafe:          'linear-gradient(135deg, #A78BFA, #7C3AED)',
  grocery:       'linear-gradient(135deg, #FBBF24, #D97706)',
  attraction:    'linear-gradient(135deg, #60A5FA, #2563EB)',
  transport:     'linear-gradient(135deg, #94A3B8, #475569)',
  pharmacy:      'linear-gradient(135deg, #F472B6, #DB2777)',
  entertainment: 'linear-gradient(135deg, #2DD4BF, #0D9488)',
  studio:        'linear-gradient(135deg, #C084FC, #9333EA)',
}

const guidePropertyMarkerIcon = L.divIcon({
  className: '',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  html: '<div style="width:14px;height:14px;border-radius:50%;background:#1A1A2E;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>',
})

function GuideMapPreview({ guide }: { guide: DigitalGuide }) {
  const [activeCategory, setActiveCategory] = useState<GuideMapCategory>('all')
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

  const availableCategories: { id: GuideMapCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    ...Array.from(new Set(places.map(p => p.category))).map(cat => {
      const sample = places.find(p => p.category === cat)
      return { id: cat as GuideMapCategory, label: `${sample?.icon ?? ''} ${cat.charAt(0).toUpperCase() + cat.slice(1)}` }
    }),
  ]

  const filteredPlaces = activeCategory === 'all'
    ? places
    : places.filter(p => p.category === activeCategory)

  if (selectedPlace) {
    const cs = GUIDE_CATEGORY_COLORS[selectedPlace.category] || { bg: '#E8E8E8', iconBg: '#D0D0D0', iconColor: '#666' }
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
              <Marker position={[selectedPlace.lat, selectedPlace.lng]} icon={guidePropertyMarkerIcon} />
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
                html: `<div style="width:24px;height:24px;border-radius:50%;background:${GUIDE_CATEGORY_COLORS[place.category]?.bg ?? '#eee'};border:2px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.15);">${svgIconHtml(categoryIconName(place.category), 11, GUIDE_CATEGORY_COLORS[place.category]?.iconColor ?? '#666')}</div>`,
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
                  ? (cat.id === 'all' ? 'linear-gradient(135deg, #1A1A2E, #2D2D4E)' : (GUIDE_PILL_COLORS[cat.id as PlaceCategory] || '#1A1A2E'))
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
            const colors = GUIDE_CATEGORY_COLORS[place.category] ?? { bg: '#eee', iconBg: '#ddd', iconColor: '#666' }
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

// Preview Section Components
function WelcomePreview({ data }: { data: WelcomeSection }) {
  return (
    // Design tip: space-y-4 (16px) follows 8-point grid
    <div className="space-y-4">
      {/* Welcome Card - Design tip: One card, one topic */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        {/* Design tip: gap-3 (12px) for related content proximity */}
        <div className="flex items-center gap-3 mb-3">
          {data.hostPhotoUrl ? (
            <img
              src={data.hostPhotoUrl}
              alt={data.hostName}
              // Design tip: w-12 h-12 (48px) follows 8-point grid
              className="w-12 h-12 rounded-full object-cover ring-2 ring-slate-100 shadow-sm"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-sm">
              <SvgIcon name="house" size={22} color="#6B5BA0" />
            </div>
          )}
          <div>
            {/* Design tip: Font hierarchy - bold for headings */}
            <h2 className="font-bold text-slate-800">Welcome!</h2>
            <p className="text-xs text-slate-500">From {data.hostName}</p>
          </div>
        </div>
        {/* Design tip: line-height 1.5-1.6 for body text */}
        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{data.message}</p>
      </div>
    </div>
  )
}

function CheckInPreview({ data }: { data: CheckInSection }) {
  return (
    // Design tip: space-y-4 (16px) follows 8-point grid
    <div className="space-y-4">
      {/* Check-in Time - Design tip: 30% secondary color (peach #FFDFD4 accent) */}
      <div className="flex items-center gap-3 bg-[#FFDFD4]/40 rounded-xl p-4 border border-[#FFDFD4] shadow-sm">
        {/* Design tip: w-11 h-11 (44px) meets touch target minimum */}
        <div className="w-11 h-11 rounded-xl bg-[#FFDFD4] flex items-center justify-center shadow-sm">
          <SvgIcon name="key" size={18} color="#FFFFFF" />
        </div>
        <div>
          <p className="text-xs text-gray-700 font-medium uppercase tracking-wide">Check-in after</p>
          {/* Design tip: Hierarchy through size - display text stands out */}
          <p className="text-xl font-bold text-slate-800 -mt-0.5">{highlightPlaceholders(data.time)}</p>
        </div>
      </div>

      {/* Address Card - Design tip: One primary action per card */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-medium text-slate-800 truncate">{highlightPlaceholders(data.address.street)}</p>
            <p className="text-sm text-slate-500 mt-0.5">
              {data.address.postalCode} {data.address.city}
            </p>
          </div>
          {/* Design tip: 10% accent color for primary CTA */}
          <button className="shrink-0 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg text-sm font-medium shadow-sm transition-colors">
            Maps
          </button>
        </div>
      </div>

      {/* Check-in Steps - Design tip: Cards enable comparison */}
      <div>
        <h3 className="font-bold text-slate-800 mb-3 text-sm">How to Check In</h3>
        {/* Design tip: space-y-2 (8px) for tight grouping */}
        <div className="space-y-2">
          {data.instructions.slice(0, 3).map((step, i) => (
            <div
              key={step.id}
              // Design tip: Elevated cards with subtle shadow
              className={`bg-white rounded-xl overflow-hidden shadow-sm border transition-shadow hover:shadow-md ${
                step.isImportant ? 'border-[#FFDFD4] ring-1 ring-[#FFDFD4]/50' : 'border-slate-100'
              }`}
            >
              {/* Design tip: p-3 (12px) inner padding */}
              <div className="flex items-center gap-3 p-3">
                {/* Design tip: w-8 h-8 (32px) step indicator */}
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                    step.isImportant
                      ? 'bg-[#0713FA] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 text-sm">{highlightPlaceholders(step.title)}</p>
                  {/* Design tip: Max 3 lines, truncate for hierarchy */}
                  <p className="text-xs text-slate-500 truncate mt-0.5">{highlightPlaceholders(step.description)}</p>
                </div>
              </div>
            </div>
          ))}
          {data.instructions.length > 3 && (
            <button className="w-full text-center text-xs text-primary font-medium py-2 hover:underline">
              View all {data.instructions.length} steps
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function EssentialsPreview({ data }: { data: EssentialsSection }) {
  return (
    <div className="space-y-4">
      {/* WiFi Card - Blue Gradient */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 p-4 text-white shadow-lg shadow-blue-500/25">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 20% 80%, white 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }} />

        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
              </svg>
            </div>
            <span className="font-bold text-sm">WiFi</span>
            {data.wifi.speed && (
              <span className="ml-auto text-xs text-blue-100 bg-white/10 px-2 py-0.5 rounded-full">{data.wifi.speed}</span>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-blue-200 text-[10px] uppercase tracking-wider font-medium mb-1.5">Network</p>
              <div className="flex items-center justify-between bg-white/15 backdrop-blur-sm rounded-lg px-3 h-10">
                <span className="font-mono text-sm tracking-wide">{highlightPlaceholders(data.wifi.networkName)}</span>
                <button className="p-1.5 hover:bg-white/10 rounded transition-colors">
                  <svg className="w-4 h-4 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
              </div>
            </div>

            <div>
              <p className="text-blue-200 text-[10px] uppercase tracking-wider font-medium mb-1.5">Password</p>
              <div className="flex items-center justify-between bg-white/15 backdrop-blur-sm rounded-lg px-3 h-10">
                <span className="font-mono text-sm tracking-wide">{highlightPlaceholders(data.wifi.password)}</span>
                <button className="p-1.5 hover:bg-white/10 rounded transition-colors">
                  <svg className="w-4 h-4 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Access Codes */}
      {data.accessCodes && data.accessCodes.length > 0 && (
        <div>
          <h3 className="font-bold text-slate-800 text-sm mb-3">Access Codes</h3>
          <div className="space-y-2">
            {data.accessCodes.map((code, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-slate-100 p-3 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-800 text-sm">{code.name}</p>
                  {code.instructions && (
                    <p className="text-xs text-slate-500 truncate mt-0.5">{code.instructions}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 bg-slate-900 text-white px-3 py-1.5 rounded-lg ml-3">
                  <code className="font-mono font-bold text-sm tracking-wider">{code.code}</code>
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Find in Property */}
      {data.items && data.items.length > 0 && (
        <div>
          <h3 className="font-bold text-slate-800 text-sm mb-3">Find in Property</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {data.items.slice(0, 4).map((item, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-2 mb-1">
                  <SvgIcon name="clipboard" size={16} color="#6B7280" />
                  <span className="font-medium text-slate-800 text-xs truncate">{item.name}</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">{item.location}</p>
              </div>
            ))}
          </div>
          {data.items.length > 4 && (
            <button className="w-full text-center text-xs text-primary font-medium py-2 mt-2 hover:underline">
              View all {data.items.length} items
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function ManualPreview({ data }: { data: HouseManualSection }) {
  return (
    // Design tip: space-y-4 (16px) follows 8-point grid
    <div className="space-y-4">
      {/* Header - Design tip: Clear hierarchy with size and weight */}
      <div>
        <h3 className="font-bold text-slate-800 text-sm">How Things Work</h3>
        <p className="text-xs text-slate-500 mt-0.5">Tap any item for instructions</p>
      </div>

      {/* Appliance cards - Design tip: One card, one topic */}
      <div className="space-y-2">
        {data.appliances.slice(0, 3).map((appliance) => (
          <div
            key={appliance.id}
            // Design tip: Elevated cards with shadow for depth perception
            className="bg-white rounded-xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer group"
          >
            {/* Design tip: p-3 (12px) + h-12 gives comfortable touch target */}
            <div className="flex items-center gap-3 p-3">
              {/* Icon container - Design tip: w-10 h-10 (40px) consistent sizing */}
              <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center group-hover:bg-slate-100 transition-colors">
                <span className="text-xl">{appliance.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 text-sm">{appliance.name}</p>
                {appliance.brandModel && (
                  <p className="text-xs text-slate-500 truncate">{appliance.brandModel}</p>
                )}
              </div>
              {/* Chevron indicator */}
              <svg className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
        ))}
      </div>

      {/* More items indicator */}
      {data.appliances.length > 3 && (
        <button className="w-full text-center text-xs text-primary font-medium py-2 hover:underline">
          View all {data.appliances.length} items
        </button>
      )}
    </div>
  )
}

function RulesPreview({ data }: { data: HouseRulesSection }) {
  return (
    // Design tip: space-y-4 (16px) follows 8-point grid
    <div className="space-y-4">
      {/* Quiet Hours - Design tip: 30% secondary color for important info */}
      {data.quietHours && (
        <div className="bg-gradient-to-r from-violet-50 to-purple-50/50 rounded-xl p-4 border border-violet-100/50 shadow-sm">
          <div className="flex items-center gap-3">
            {/* Design tip: Icon container w-11 h-11 (44px) for touch */}
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center shadow-sm">
              <span className="text-lg">🌙</span>
            </div>
            <div>
              <p className="text-xs text-violet-600 font-medium uppercase tracking-wide">Quiet Hours</p>
              {/* Design tip: Large display type for key information */}
              <p className="text-xl font-bold text-slate-800 -mt-0.5">
                {data.quietHours.start} - {data.quietHours.end}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* House Rules - Design tip: Cards with clear visual hierarchy */}
      <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm mb-3">House Rules</h3>
        {/* Design tip: space-y-2 (8px) for tightly grouped related items */}
        <div className="space-y-2.5">
          {data.rules.slice(0, 4).map((rule) => (
            <div
              key={rule.id}
              // Design tip: Proximity groups related content
              className={`flex items-start gap-2.5 text-sm p-2 rounded-lg ${
                rule.isStrict ? 'bg-red-50/50' : ''
              }`}
            >
              <span className="shrink-0 text-sm">{rule.icon || '•'}</span>
              <span className={`flex-1 text-slate-700 ${rule.isStrict ? 'font-medium text-slate-800' : ''}`}>
                {rule.text}
              </span>
              {rule.isStrict && (
                // Design tip: Badge/tag for emphasis, high contrast
                <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded font-semibold shrink-0 uppercase tracking-wide">
                  Required
                </span>
              )}
            </div>
          ))}
          {data.rules.length > 4 && (
            <button className="w-full text-xs text-primary font-medium pt-1 hover:underline">
              View all {data.rules.length} rules
            </button>
          )}
        </div>
      </div>

      {/* Policies - Design tip: Visual contrast for allowed/not allowed states */}
      <div className="grid grid-cols-2 gap-3">
        <div className={`rounded-xl p-3 text-center shadow-sm border transition-colors ${
          data.policies.smoking.allowed
            ? 'bg-[#E7F3FF] border-[#0713FA]/30'
            : 'bg-red-50 border-red-200'
        }`}>
          {/* Design tip: Icon with appropriate size for content */}
          <div className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center mb-1.5 ${
            data.policies.smoking.allowed ? 'bg-[#E7F3FF]' : 'bg-red-100'
          }`}>
            {data.policies.smoking.allowed
              ? <SvgIcon name="shield" size={22} color="#3B82F6" />
              : <SvgIcon name="shield" size={22} color="#DC2626" />
            }
          </div>
          <p className={`text-xs font-semibold ${
            data.policies.smoking.allowed ? 'text-[#0713FA]' : 'text-red-700'
          }`}>
            {data.policies.smoking.allowed ? 'Smoking OK' : 'No Smoking'}
          </p>
        </div>
        <div className={`rounded-xl p-3 text-center shadow-sm border transition-colors ${
          data.policies.pets.allowed
            ? 'bg-[#E7F3FF] border-[#0713FA]/30'
            : 'bg-red-50 border-red-200'
        }`}>
          <div className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center mb-1.5 ${
            data.policies.pets.allowed ? 'bg-[#E7F3FF]' : 'bg-red-100'
          }`}>
            <SvgIcon name={data.policies.pets.allowed ? 'paw' : 'shield'} size={20} color={data.policies.pets.allowed ? '#3B82F6' : '#DC2626'} />
          </div>
          <p className={`text-xs font-semibold ${
            data.policies.pets.allowed ? 'text-[#0713FA]' : 'text-red-700'
          }`}>
            {data.policies.pets.allowed ? 'Pets Welcome' : 'No Pets'}
          </p>
        </div>
      </div>
    </div>
  )
}

function CheckOutPreview({ data }: { data: CheckOutSection }) {
  return (
    // Design tip: space-y-4 (16px) follows 8-point grid
    <div className="space-y-4">
      {/* Check-out Time Card - Design tip: 30% secondary color for key info */}
      <div className="bg-[#FFDFD4]/40 rounded-xl p-4 border border-[#FFDFD4] shadow-sm">
        <div className="flex items-center gap-3">
          {/* Design tip: Icon container w-11 h-11 (44px) for touch */}
          <div className="w-11 h-11 rounded-xl bg-[#FFDFD4] flex items-center justify-center shadow-sm">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-xs text-gray-700 font-medium uppercase tracking-wide">Check-out by</p>
            {/* Design tip: Large display type for key information */}
            <p className="text-xl font-bold text-slate-800 -mt-0.5">{highlightPlaceholders(data.time)}</p>
          </div>
        </div>
      </div>

      {/* Checklist - Design tip: Cards with clear task hierarchy */}
      <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
        <p className="font-bold text-slate-800 text-sm mb-3">Before you leave</p>
        {/* Design tip: space-y-2 (8px) for tightly grouped items */}
        <div className="space-y-2.5">
          {data.tasks.map((task) => (
            <div
              key={task.id}
              // Design tip: Touch-friendly row height
              className="flex items-center gap-3 text-sm p-1.5 rounded-lg hover:bg-slate-50 transition-colors"
            >
              {/* Custom checkbox - Design tip: w-5 h-5 (20px) visible, but container 44px for touch */}
              <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                task.required
                  ? 'border-[#FFDFD4] bg-[#FFDFD4]/40'
                  : 'border-slate-300 bg-slate-50'
              }`}>
                {task.required && (
                  <svg className="w-3 h-3 text-[#0713FA]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                )}
              </div>
              <span className={`flex-1 text-slate-700 ${task.required ? 'font-medium' : ''}`}>{highlightPlaceholders(task.task)}</span>
              {task.required && (
                <span className="text-[10px] text-[#0713FA] font-medium">Required</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Goodbye Message */}
      {data.message && (
        <div className="bg-gradient-to-br from-primary/5 via-violet-50/50 to-transparent rounded-xl p-4 border border-primary/10">
          <p className="text-sm text-slate-600 leading-relaxed">{data.message}</p>
        </div>
      )}
    </div>
  )
}

function EmergencyPreview({ data }: { data: EmergencySection }) {
  return (
    // Design tip: space-y-4 (16px) follows 8-point grid
    <div className="space-y-4">
      {/* Host Contact Card - Design tip: One card, one topic, clear CTA */}
      <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
        {/* Header section */}
        <div className="flex items-center gap-3 mb-4">
          {/* Design tip: w-12 h-12 (48px) avatar follows 8-point grid */}
          <div className="w-12 h-12 rounded-full bg-[#0713FA] flex items-center justify-center shadow-sm">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="font-bold text-slate-800">{data.hostContact.name}</p>
            <p className="text-xs text-slate-500">{data.hostContact.availableHours}</p>
          </div>
          {/* Online indicator */}
          <div className="flex items-center gap-1.5 bg-[#E7F3FF] px-2 py-1 rounded-full">
            <div className="w-2 h-2 rounded-full bg-[#0713FA] animate-pulse" />
            <span className="text-[10px] font-medium text-[#0713FA]">Available</span>
          </div>
        </div>

        {/* Action buttons - Design tip: One primary (Call), one secondary (Text) */}
        <div className="grid grid-cols-2 gap-3">
          {/* Primary CTA - Design tip: 10% accent color, h-11 (44px) touch target */}
          <button className="bg-[#0713FA] hover:opacity-90 text-white rounded-xl h-11 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
            </svg>
            Call
          </button>
          {/* Secondary button */}
          <button className="bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl h-11 text-sm font-semibold flex items-center justify-center gap-2 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
            </svg>
            Message
          </button>
        </div>
      </div>

      {/* Emergency Numbers - Design tip: Grid layout for quick scanning */}
      <div>
        <h3 className="font-bold text-slate-800 text-sm mb-3">Emergency Numbers</h3>
        {/* Design tip: gap-3 (12px) follows 8-point grid */}
        <div className="grid grid-cols-2 gap-3">
          {data.emergencyNumbers.slice(0, 4).map((num, i) => (
            <div
              key={i}
              // Design tip: Elevated card with shadow, touch-friendly padding
              className="bg-white rounded-xl border border-slate-100 p-3 text-center shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            >
              {/* Icon with background */}
              <div className="w-10 h-10 rounded-full bg-[#FFDFD4]/60 flex items-center justify-center mx-auto mb-2">
                <span className="text-xl">{num.icon}</span>
              </div>
              {/* Design tip: Large type for key numbers, easy to read */}
              <p className="font-bold text-lg text-slate-800 tracking-wide">{num.number}</p>
              <p className="text-xs text-slate-500 mt-0.5">{num.service}</p>
            </div>
          ))}
        </div>
      </div>

      {/* AI Assistant Hint */}
      <div className="bg-gradient-to-r from-primary/5 to-violet-50/50 rounded-xl p-4 border border-primary/10">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-violet-500 flex items-center justify-center shadow-sm shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-slate-800 text-sm">Need help?</p>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Ask the AI assistant any question about the property - available 24/7
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function UpsellsPreview({ data }: { data: UpsellsSection }) {
  return (
    // Design tip: space-y-4 (16px) follows 8-point grid
    <div className="space-y-4">
      <div>
        <h3 className="font-bold text-slate-800 text-sm">Available Upgrades</h3>
        <p className="text-xs text-slate-500 mt-0.5">Enhance your stay</p>
      </div>

      {/* Design tip: space-y-3 (12px) for card list */}
      <div className="space-y-3">
        {data.items.map((item) => (
          <div
            key={item.id}
            // Design tip: Elevated card with shadow, hover effect for interactivity
            className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              {/* Design tip: Icon container w-12 h-12 (48px) follows 8-point grid */}
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center group-hover:from-primary/5 group-hover:to-primary/10 transition-colors">
                <span className="text-2xl">{item.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 text-sm">{item.name}</p>
                {/* Design tip: Max 2-3 lines for description */}
                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{item.description}</p>
              </div>
              {/* Design tip: Price as prominent visual anchor */}
              <div className="text-right shrink-0">
                <span className="text-sm font-bold text-primary">{item.price}</span>
                <p className="text-[10px] text-slate-400">per request</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
