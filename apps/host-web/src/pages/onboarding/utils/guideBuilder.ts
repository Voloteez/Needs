import { getTemplate } from '@/templates/registry'
import type { DigitalGuide } from '@/types/guide'
import type { OnboardingState, GuideModuleId, GuideModuleState } from '../types'
import type { AIGenerationResult, GuideSectionType } from '@/types/aiGeneration'

export function getModuleFieldValue(
  modules: GuideModuleState[],
  moduleId: GuideModuleId,
  field: string
): string {
  const mod = modules.find((m) => m.id === moduleId)
  if (!mod || !mod.enabled) return ''
  return (mod.data[field] as string) || ''
}

export function getModuleListValue(
  modules: GuideModuleState[],
  moduleId: GuideModuleId,
  field: string
): string[] {
  const mod = modules.find((m) => m.id === moduleId)
  if (!mod || !mod.enabled) return []
  return (mod.data[field] as string[]) || []
}

function formatTime(time24: string): string {
  if (!time24) return ''
  const parts = time24.split(':').map(Number)
  const h = parts[0]
  const m = parts[1]
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 || 12
  return h12 + ':' + String(m).padStart(2, '0') + ' ' + ampm
}

export function applyAIContentToModules(
  modules: GuideModuleState[],
  aiResult: AIGenerationResult
): GuideModuleState[] {
  const sectionToModuleMap: Partial<Record<GuideSectionType, { moduleId: GuideModuleId; field: string }>> = {
    'welcome': { moduleId: 'welcome-message', field: 'message' },
    'checkin': { moduleId: 'check-in', field: 'instructions' },
    'checkout': { moduleId: 'check-out', field: 'tasks' },
    'rules': { moduleId: 'practical-info', field: 'content' },
    'manual': { moduleId: 'practical-info', field: 'content' },
  }

  return modules.map((module) => {
    const aiSection = aiResult.sections.find((section) => {
      const mapping = sectionToModuleMap[section.section]
      return mapping && mapping.moduleId === module.id
    })

    if (aiSection) {
      const mapping = sectionToModuleMap[aiSection.section]
      if (module.id === 'check-out' && mapping.field === 'tasks') {
        const tasks = aiSection.content.split('\n').filter(line => line.trim())
        return { ...module, enabled: true, data: { ...module.data, [mapping.field]: tasks } }
      }
      return { ...module, enabled: true, data: { ...module.data, [mapping.field]: aiSection.content } }
    }
    return module
  })
}

export function buildPreviewGuide(state: OnboardingState): DigitalGuide {
  const templateId = state.customization.templateId === 'custom' ? 'modern-essential' : state.customization.templateId
  const template = getTemplate(templateId)
  const colors = { ...template.colorScheme, ...state.customization.colorOverrides }
  const { modules } = state

  const checkInInstructions = getModuleFieldValue(modules, 'check-in', 'instructions')
  const digicodeContent = getModuleFieldValue(modules, 'digicode', 'content')

  // Build a universal placeholder resolver from actual module values
  // Only use a value if it's "real" — i.e. doesn't itself contain [BRACKET] placeholders
  const isReal = (val: string) => val && val.trim() && !/\[[A-Z]/.test(val) && !/\[.*code\]/i.test(val) && !/\[.*name\]/i.test(val) && !/\[.*instructions\]/i.test(val) && !/\[.*method\]/i.test(val) && !/\[.*distance\]/i.test(val)

  const checkInTime = formatTime(getModuleFieldValue(modules, 'check-in', 'time') || '15:00')
  const checkOutTime = formatTime(getModuleFieldValue(modules, 'check-out', 'time') || '11:00')
  const hostPhone = getModuleFieldValue(modules, 'useful-numbers', 'hostPhone')
  const addressStreet = state.property.addressStreet || ''
  const addressCity = state.property.addressCity || ''
  const addressPostal = state.property.addressPostalCode || ''
  const fullAddr = [addressStreet, addressCity, addressPostal].filter(Boolean).join(', ')
  const arrivalContent = getModuleFieldValue(modules, 'arrival-info', 'content')
  const digicode = getModuleFieldValue(modules, 'digicode', 'content')
  const wifiNetwork = getModuleFieldValue(modules, 'wifi', 'networkName')
  const wifiPassword = getModuleFieldValue(modules, 'wifi', 'password')
  const keyReturn = getModuleFieldValue(modules, 'check-out', 'keyReturn') || getModuleFieldValue(modules, 'digicode', 'content')

  const resolvePlaceholders = (text: string): string => {
    let resolved = text
    // Don't resolve check-in time — keep as placeholder badge so host can review/change it
    // if (checkInTime) resolved = resolved.replace(/\[YOUR_CHECK_IN_TIME[^\]]*\]/g, checkInTime)
    if (checkOutTime) resolved = resolved.replace(/\[YOUR_CHECK_OUT_TIME[^\]]*\]/g, checkOutTime)
    if (isReal(hostPhone)) resolved = resolved.replace(/\[YOUR_PHONE[^\]]*\]/g, hostPhone)
    if (isReal(fullAddr)) resolved = resolved.replace(/\[FULL_ADDRESS[^\]]*\]/g, fullAddr)
    if (isReal(arrivalContent)) resolved = resolved.replace(/\[TRANSPORTATION_INSTRUCTIONS[^\]]*\]/g, arrivalContent)
    if (isReal(digicode)) resolved = resolved.replace(/\[KEY_LOCATION[^\]]*\]/g, digicode)
    if (isReal(keyReturn)) resolved = resolved.replace(/\[KEY_RETURN_LOCATION[^\]]*\]/g, keyReturn)
    if (isReal(wifiNetwork)) resolved = resolved.replace(/\[YOUR_WIFI_NETWORK[^\]]*\]/g, wifiNetwork)
    if (isReal(wifiPassword)) resolved = resolved.replace(/\[YOUR_WIFI_PASSWORD[^\]]*\]/g, wifiPassword)
    return resolved
  }

  const resolvedInstructions = checkInInstructions ? resolvePlaceholders(checkInInstructions) : checkInInstructions

  const instrSteps = resolvedInstructions
    ? resolvedInstructions.split('\n').filter(Boolean).map((line, i) => ({
        id: 'ci-' + i, order: i + 1,
        title: line.length > 60 ? line.slice(0, 57) + '...' : line,
        description: line,
      }))
    : []

  const digicodeSteps = digicodeContent && !digicodeContent.includes('[')
    ? digicodeContent.split('\n').filter(Boolean).map((line, i) => ({
        id: 'ci-dc-' + i, order: 100 + i, title: line, description: line,
      }))
    : []

  const checkInSteps = [...instrSteps, ...digicodeSteps]
  if (checkInSteps.length === 0) {
    checkInSteps.push({ id: 'ci-1', order: 1, title: 'Check-in instructions', description: 'Details will appear here' })
  }

  const checkOutTasks = getModuleListValue(modules, 'check-out', 'tasks').map(t => resolvePlaceholders(t))
  const practicalContent = getModuleFieldValue(modules, 'practical-info', 'content')
  const houseRules = practicalContent ? practicalContent.split('\n').filter(Boolean).map(r => resolvePlaceholders(r)) : []
  const parkingInfo = getModuleFieldValue(modules, 'arrival-info', 'parking')
  const welcomeMsg = resolvePlaceholders(getModuleFieldValue(modules, 'welcome-message', 'message') || 'Welcome to your stay!')

  return {
    id: 'preview',
    propertyId: 'preview',
    propertyName: state.customization.bookletTitle || state.property.displayName || state.property.name || 'Your Property',
    propertyPhotoUrl: state.property.photoUrl || undefined,
    propertyPhotos: state.property.photos.length > 0 ? state.property.photos : undefined,
    lastUpdated: new Date().toISOString(),
    language: 'en',
    welcome: {
      message: welcomeMsg,
      hostName: 'You',
      tagline: state.customization.bookletSubtitle || (state.property.addressCity ? 'Your home in ' + state.property.addressCity : 'Your home away from home'),
    },
    checkIn: {
      time: checkInTime,
      instructions: checkInSteps,
      address: {
        street: state.property.addressStreet || '',
        city: state.property.addressCity || '',
        postalCode: state.property.addressPostalCode || '',
        country: state.property.addressCountry || '',
        ...(state.property.latitude && state.property.longitude ? { coordinates: { lat: state.property.latitude, lng: state.property.longitude } } : {}),
      },
      ...(parkingInfo ? { parking: { available: true, type: 'street' as const, location: parkingInfo } } : {}),
    },
    essentials: {
      wifi: {
        networkName: wifiNetwork || getModuleFieldValue(modules, 'wifi', 'networkName'),
        password: wifiPassword || getModuleFieldValue(modules, 'wifi', 'password'),
        speed: getModuleFieldValue(modules, 'wifi', 'speed') || undefined,
        instructions: getModuleFieldValue(modules, 'wifi', 'instructions') || undefined,
      },
      items: [],
    },
    houseManual: {
      accommodationContent: state.aiGeneration?.result.sections.find(s => s.section === 'accommodation')?.content || undefined,
      appliances: [],
    },
    houseRules: {
      rules: houseRules.map((text, i) => ({ id: 'rule-' + i, text, isStrict: i < 2 })),
      policies: { smoking: { allowed: false }, pets: { allowed: false }, parties: { allowed: false }, additionalGuests: { allowed: true } },
    },
    checkOut: {
      time: checkOutTime,
      tasks: checkOutTasks.map((task, i) => ({ id: 'co-' + i, task, required: true })),
    },
    emergency: {
      hostContact: {
        name: 'You',
        phone: getModuleFieldValue(modules, 'useful-numbers', 'hostPhone'),
        availableHours: getModuleFieldValue(modules, 'useful-numbers', 'availability') || undefined,
      },
      emergencyNumbers: [{ service: 'General Emergency', number: '112', icon: '' }],
      nearbyServices: [],
    },
    theme: { primaryColor: 'hsl(' + colors.primary + ')', accentColor: 'hsl(' + colors.accent + ')' },
    // @ts-expect-error template property for preview
    template: { templateId: state.customization.templateId, colorOverrides: state.customization.colorOverrides },
  }
}
