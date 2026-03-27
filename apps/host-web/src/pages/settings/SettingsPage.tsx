import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useSettings, useLanguages, useTimezones } from '@/hooks/useSettings'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { SvgIcon } from '@/utils/icons'
import type { AITone, ConfidenceThreshold } from '@/types/settings'

type SettingsTab = 'account' | 'ai' | 'notifications' | 'integrations' | 'security'

const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: 'account', label: 'Account', icon: <UserIcon /> },
  { id: 'ai', label: 'AI Settings', icon: <SparkleIcon /> },
  { id: 'notifications', label: 'Notifications', icon: <BellIcon /> },
  { id: 'integrations', label: 'Integrations', icon: <PlugIcon /> },
  { id: 'security', label: 'Security', icon: <ShieldIcon /> },
]

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('account')
  const { settings, isLoading } = useSettings()
  const { host } = useAuth()

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="px-6 lg:px-8 py-6">
          <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your account and preferences</p>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 lg:px-8">
          <nav className="flex gap-1 -mb-px overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                )}
              >
                <span className="w-4 h-4">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 lg:p-8 max-w-4xl">
        {isLoading ? (
          <div className="space-y-6">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : (
          <>
            {activeTab === 'account' && <AccountSection settings={settings} host={host} />}
            {activeTab === 'ai' && <AISettingsSection settings={settings} />}
            {activeTab === 'notifications' && <NotificationsSection settings={settings} />}
            {activeTab === 'integrations' && <IntegrationsSection settings={settings} />}
            {activeTab === 'security' && <SecuritySection />}
          </>
        )}
      </div>
    </div>
  )
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024 // 2MB
const ACCEPT_AVATAR = 'image/jpeg,image/png,image/gif'

// === Account Section ===
function AccountSection({ settings, host }: { settings: ReturnType<typeof useSettings>['settings'], host: ReturnType<typeof useAuth>['host'] }) {
  const { updateProfile, isUpdatingProfile } = useSettings()
  const { data: languages } = useLanguages()
  const { data: timezones } = useTimezones()
  const [name, setName] = useState(settings?.name || '')
  const [language, setLanguage] = useState(settings?.language || 'en')
  const [timezone, setTimezone] = useState(settings?.timezone || 'Europe/Paris')
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSave = () => {
    updateProfile({ name, language, timezone })
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setAvatarError(null)
    if (!file) return

    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('File must be 2MB or smaller.')
      return
    }
    const type = file.type.toLowerCase()
    if (!['image/jpeg', 'image/png', 'image/gif'].includes(type)) {
      setAvatarError('Please use JPG, PNG or GIF.')
      return
    }

    setIsUploadingAvatar(true)
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      updateProfile({ avatarUrl: dataUrl })
      setIsUploadingAvatar(false)
    }
    reader.onerror = () => {
      setAvatarError('Could not read file.')
      setIsUploadingAvatar(false)
    }
    reader.readAsDataURL(file)
  }

  const initials = (settings?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="space-y-6">
      {/* Profile Card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Profile Information</h2>
          <p className="text-sm text-gray-500">Update your personal details</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-white text-xl font-semibold overflow-hidden">
              {settings?.avatarUrl ? (
                <img src={settings.avatarUrl} alt={settings.name} className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPT_AVATAR}
                onChange={handleAvatarChange}
                className="hidden"
                aria-label="Upload avatar"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                className="text-sm font-medium text-primary hover:text-primary/80 disabled:opacity-50"
              >
                {isUploadingAvatar ? 'Uploading...' : 'Change avatar'}
              </button>
              <p className="text-xs text-gray-500 mt-1">JPG, PNG or GIF. Max 2MB.</p>
              {avatarError && (
                <p className="text-xs text-red-600 mt-1">{avatarError}</p>
              )}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Email (read-only) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
            <input
              type="email"
              value={settings?.email || ''}
              disabled
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1.5">
              Contact support to change your email address
            </p>
          </div>
        </div>
      </div>

      {/* Preferences Card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Preferences</h2>
          <p className="text-sm text-gray-500">Customize your experience</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Language */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {languages?.map((lang) => (
                <option key={lang.code} value={lang.code}>{lang.name}</option>
              ))}
            </select>
          </div>

          {/* Timezone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {timezones?.map((tz) => (
                <option key={tz.value} value={tz.value}>{tz.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Save Button */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={handleSave}
            disabled={isUpdatingProfile}
            className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {isUpdatingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

// === AI Settings Section ===
function AISettingsSection({ settings }: { settings: ReturnType<typeof useSettings>['settings'] }) {
  const { updateAISettings, isUpdatingAISettings } = useSettings()
  const [tone, setTone] = useState<AITone>(settings?.aiSettings.defaultTone || 'friendly')
  const [threshold, setThreshold] = useState<ConfidenceThreshold>(settings?.aiSettings.confidenceThreshold || 80)
  const [escalateRefunds, setEscalateRefunds] = useState<boolean>(settings?.aiSettings.alwaysEscalate.refunds ?? true)
  const [escalateComplaints, setEscalateComplaints] = useState<boolean>(settings?.aiSettings.alwaysEscalate.complaints ?? true)
  const [escalateEarlyCheckIn, setEscalateEarlyCheckIn] = useState<boolean>(settings?.aiSettings.alwaysEscalate.earlyCheckIn ?? false)
  const [escalateLateCheckOut, setEscalateLateCheckOut] = useState<boolean>(settings?.aiSettings.alwaysEscalate.lateCheckOut ?? false)
  const [escalateEmergencies, setEscalateEmergencies] = useState<boolean>(settings?.aiSettings.alwaysEscalate.emergencies ?? true)

  const handleSave = () => {
    updateAISettings({
      defaultTone: tone,
      confidenceThreshold: threshold,
      alwaysEscalate: {
        refunds: escalateRefunds,
        complaints: escalateComplaints,
        earlyCheckIn: escalateEarlyCheckIn,
        lateCheckOut: escalateLateCheckOut,
        emergencies: escalateEmergencies,
      },
    })
  }

  return (
    <div className="space-y-6">
      {/* AI Tone Card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">AI Personality</h2>
          <p className="text-sm text-gray-500">Choose how your AI concierge communicates with guests</p>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { value: 'friendly', label: 'Friendly', description: 'Warm and welcoming tone', iconName: 'house' },
              { value: 'professional', label: 'Professional', description: 'Formal and business-like', iconName: 'shield' },
              { value: 'casual', label: 'Casual', description: 'Relaxed and informal', iconName: 'key' },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setTone(option.value as AITone)}
                className={cn(
                  'p-4 rounded-xl border-2 text-left transition-all',
                  tone === option.value
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-100 hover:border-gray-200'
                )}
              >
                <span className="mb-2 block"><SvgIcon name={option.iconName} size={24} color="#6B7280" /></span>
                <span className="font-medium text-gray-900 block">{option.label}</span>
                <span className="text-xs text-gray-500">{option.description}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Confidence Threshold Card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Confidence Threshold</h2>
          <p className="text-sm text-gray-500">
            Minimum confidence level for AI to respond automatically
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-4">
            {[70, 80, 90].map((value) => (
              <button
                key={value}
                onClick={() => setThreshold(value as ConfidenceThreshold)}
                className={cn(
                  'flex-1 py-3 rounded-lg border-2 font-medium transition-all',
                  threshold === value
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-gray-100 text-gray-600 hover:border-gray-200'
                )}
              >
                {value}%
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-3">
            {threshold === 70 && 'More responses will be automated, but with slightly lower accuracy'}
            {threshold === 80 && 'Balanced between automation and accuracy (recommended)'}
            {threshold === 90 && 'Only high-confidence responses are automated, more escalations'}
          </p>
        </div>
      </div>

      {/* Always Escalate Card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Always Escalate</h2>
          <p className="text-sm text-gray-500">
            Topics that will always be sent to you, regardless of AI confidence
          </p>
        </div>

        <div className="p-6 space-y-4">
          <ToggleRow
            label="Refund requests"
            description="Guest asks about refunds or cancellations"
            checked={escalateRefunds}
            onChange={setEscalateRefunds}
          />
          <ToggleRow
            label="Complaints"
            description="Negative feedback or issues with the property"
            checked={escalateComplaints}
            onChange={setEscalateComplaints}
          />
          <ToggleRow
            label="Early check-in requests"
            description="Guest wants to arrive before check-in time"
            checked={escalateEarlyCheckIn}
            onChange={setEscalateEarlyCheckIn}
          />
          <ToggleRow
            label="Late check-out requests"
            description="Guest wants to leave after check-out time"
            checked={escalateLateCheckOut}
            onChange={setEscalateLateCheckOut}
          />
          <ToggleRow
            label="Emergencies"
            description="Safety issues, medical emergencies, or urgent matters"
            checked={escalateEmergencies}
            onChange={setEscalateEmergencies}
          />
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={handleSave}
            disabled={isUpdatingAISettings}
            className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {isUpdatingAISettings ? 'Saving...' : 'Save AI Settings'}
          </button>
        </div>
      </div>
    </div>
  )
}

// === Notifications Section ===
function NotificationsSection({ settings }: { settings: ReturnType<typeof useSettings>['settings'] }) {
  const { updateNotifications, isUpdatingNotifications } = useSettings()
  const [emailNewEscalation, setEmailNewEscalation] = useState<boolean>(settings?.notifications.emailNewEscalation ?? true)
  const [emailDailySummary, setEmailDailySummary] = useState<boolean>(settings?.notifications.emailDailySummary ?? false)
  const [emailWeeklyReport, setEmailWeeklyReport] = useState<boolean>(settings?.notifications.emailWeeklyReport ?? true)
  const [urgencyThreshold, setUrgencyThreshold] = useState<'all' | 'high' | 'critical'>(settings?.notifications.escalationUrgencyThreshold ?? 'high')

  const handleSave = () => {
    updateNotifications({
      emailNewEscalation,
      emailDailySummary,
      emailWeeklyReport,
      escalationUrgencyThreshold: urgencyThreshold as 'all' | 'high' | 'critical',
    })
  }

  return (
    <div className="space-y-6">
      {/* Email Notifications */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Email Notifications</h2>
          <p className="text-sm text-gray-500">Choose what you want to be notified about</p>
        </div>

        <div className="p-6 space-y-4">
          <ToggleRow
            label="New escalations"
            description="Get notified when a guest question is escalated to you"
            checked={emailNewEscalation}
            onChange={setEmailNewEscalation}
          />
          <ToggleRow
            label="Daily summary"
            description="Receive a daily digest of guest interactions"
            checked={emailDailySummary}
            onChange={setEmailDailySummary}
          />
          <ToggleRow
            label="Weekly report"
            description="Get a weekly analytics report for your properties"
            checked={emailWeeklyReport}
            onChange={setEmailWeeklyReport}
          />
        </div>
      </div>

      {/* Urgency Threshold */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Escalation Urgency</h2>
          <p className="text-sm text-gray-500">Filter which escalations trigger notifications</p>
        </div>

        <div className="p-6">
          <div className="space-y-2">
            {[
              { value: 'all', label: 'All escalations', description: 'Get notified for every escalation' },
              { value: 'high', label: 'High priority only', description: 'Complaints, emergencies, and urgent matters' },
              { value: 'critical', label: 'Critical only', description: 'Only emergencies and safety issues' },
            ].map((option) => (
              <label
                key={option.value}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all',
                  urgencyThreshold === option.value
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-100 hover:border-gray-200'
                )}
              >
                <input
                  type="radio"
                  name="urgency"
                  value={option.value}
                  checked={urgencyThreshold === option.value}
                  onChange={() => setUrgencyThreshold(option.value as 'all' | 'high' | 'critical')}
                  className="w-4 h-4 text-primary focus:ring-primary"
                />
                <div>
                  <span className="font-medium text-gray-900 block">{option.label}</span>
                  <span className="text-xs text-gray-500">{option.description}</span>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={handleSave}
            disabled={isUpdatingNotifications}
            className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {isUpdatingNotifications ? 'Saving...' : 'Save Notification Settings'}
          </button>
        </div>
      </div>
    </div>
  )
}

// === Integrations Section ===
function IntegrationsSection({ settings }: { settings: ReturnType<typeof useSettings>['settings'] }) {
  const navigate = useNavigate()
  const { triggerSync, isSyncing, syncResult } = useSettings()

  return (
    <div className="space-y-6">
      {/* Hospitable Integration */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Hospitable</h2>
          <p className="text-sm text-gray-500">Manage your property management connection</p>
        </div>

        <div className="p-6">
          {settings?.hospitableConnected ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-primary/5 border border-primary/20 rounded-xl">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckIcon className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">Connected</p>
                  <p className="text-sm text-primary">
                    {settings.hospitableConnectedAt && (
                      <>Connected on {new Date(settings.hospitableConnectedAt).toLocaleDateString()}</>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => triggerSync()}
                  disabled={isSyncing}
                  className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {isSyncing ? (
                    <span className="flex items-center gap-2">
                      <Spinner /> Syncing...
                    </span>
                  ) : (
                    'Sync Now'
                  )}
                </button>
              </div>

              {syncResult?.success && (
                <p className="text-sm text-primary">
                  Successfully synced {syncResult.propertiesSynced} properties
                </p>
              )}

              <p className="text-xs text-gray-500">
                Your properties are automatically synced every hour. Use "Sync Now" to manually trigger a sync.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-[#FFDFD4]/40 border border-[#FFDFD4] rounded-xl">
                <div className="w-10 h-10 rounded-full bg-[#FFDFD4] flex items-center justify-center">
                  <AlertIcon className="w-5 h-5 text-[#0713FA]" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">Not Connected</p>
                  <p className="text-sm text-gray-700">
                    Connect your Hospitable account to import properties
                  </p>
                </div>
                <button
                  onClick={() => navigate('/settings/hospitable')}
                  className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Connect
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Future Integrations */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden opacity-60">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Other Integrations</h2>
          <p className="text-sm text-gray-500">Coming soon</p>
        </div>

        <div className="p-6 space-y-3">
          <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
            <div className="w-8 h-8 rounded bg-gray-200 flex items-center justify-center">
              <span className="text-xs font-bold text-gray-400">G</span>
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-500">Guesty</p>
            </div>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">Coming Soon</span>
          </div>
          <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
            <div className="w-8 h-8 rounded bg-gray-200 flex items-center justify-center">
              <span className="text-xs font-bold text-gray-400">L</span>
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-500">Lodgify</p>
            </div>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">Coming Soon</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// === Security Section ===
function SecuritySection() {
  const { changePassword, isChangingPassword } = useSettings()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleChangePassword = () => {
    setError('')
    setSuccess(false)

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    changePassword(
      { currentPassword, newPassword },
      {
        onSuccess: (result) => {
          if (result.success) {
            setSuccess(true)
            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')
          } else {
            setError(result.error || 'Failed to change password')
          }
        },
      }
    )
  }

  return (
    <div className="space-y-6">
      {/* Change Password */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Change Password</h2>
          <p className="text-sm text-gray-500">Update your password regularly for security</p>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>
          )}

          {success && (
            <p className="text-sm text-primary bg-primary/5 p-3 rounded-lg">
              Password changed successfully
            </p>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={handleChangePassword}
            disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
            className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {isChangingPassword ? 'Changing...' : 'Change Password'}
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-red-100 bg-red-50">
          <h2 className="font-semibold text-red-900">Danger Zone</h2>
          <p className="text-sm text-red-700">Irreversible actions</p>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">Delete Account</p>
              <p className="text-sm text-gray-500">Permanently delete your account and all data</p>
            </div>
            <button className="px-4 py-2 border border-red-300 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors">
              Delete Account
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// === Helper Components ===
function ToggleRow({ label, description, checked, onChange }: {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <p className="font-medium text-gray-900">{label}</p>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

// === Icons ===
function UserIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function SparkleIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  )
}

function PlugIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
