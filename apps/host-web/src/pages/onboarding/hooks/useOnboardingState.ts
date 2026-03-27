import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { propertyService } from '@/api'
import { createDigitalGuide } from '@/api/guides'
import type { OnboardingState, OnboardingCustomization, GuideModuleId } from '../types'
import type { AIGenerationResult } from '@/types/aiGeneration'
import { DEFAULT_MODULES } from '../constants'
import { loadDraft, clearDraft, clearSession } from './useDraftPersistence'
import { buildPreviewGuide, getModuleFieldValue, applyAIContentToModules } from '../utils/guideBuilder'

export const INITIAL_STATE: OnboardingState = {
  step: 1,
  property: {
    name: '',
    displayName: '',
    propertyType: 'apartment',
    addressStreet: '',
    addressCity: '',
    addressPostalCode: '',
    addressCountry: 'France',
    bedrooms: 1,
    bathrooms: 1,
    maxGuests: 2,
    photoUrl: '',
    photos: [],
    airbnbListingUrl: '',
    source: '',
  },
  customization: {
    bookletTitle: '',
    bookletSubtitle: '',
    profilePictureUrl: '',
    logoUrl: '',
    useAccountProfilePicture: false,
    templateId: 'modern-essential',
    colorOverrides: {},
    background: { type: 'color', color: '0 0% 100%', imageUrl: '' },
    titleTypography: { fontFamily: 'Inter', fontWeight: 'bold', fontStyle: 'normal', color: '220 65% 46%' },
    subtitleTypography: { fontFamily: 'Inter', fontWeight: 'regular', fontStyle: 'normal', color: '240 4% 46%' },
    moduleStyling: {
      titleFont: 'Inter',
      titleWeight: 'medium',
      titleColor: '220 65% 46%',
      iconColor: '220 65% 46%',
      backgroundColor: '220 30% 97%',
      backgroundOpacity: 100,
      cornerRadius: 'medium',
      shadow: 'low',
      shadowColor: '220 20% 20%',
    },
    welcomeMessageStyling: {
      textColor: '0 0% 100%',
      backgroundColor: '220 65% 46%',
      closeButtonColor: '0 0% 100%',
    },
  },
  modules: DEFAULT_MODULES,
}

export interface HostAnswers {
  wifiName: string
  wifiPassword: string
  accessMethod: string
  accessCode: string
  buildingCode: string
  checkInTime: string
  checkOutTime: string
  checkInInstructions: string
  hostPhone: string
  availability: string
  parking: string
  houseRules: string
}

export interface UseOnboardingStateResult {
  state: OnboardingState
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>
  isSubmitting: boolean
  submitError: string | null
  updateProperty: (updates: Partial<OnboardingState['property']>) => void
  updateCustomization: (updates: Partial<OnboardingCustomization>) => void
  toggleModule: (id: GuideModuleId) => void
  updateModuleData: (id: GuideModuleId, data: Record<string, unknown>) => void
  handleAIGenerated: (result: AIGenerationResult) => void
  handleHostAnswers: (answers: HostAnswers) => void
  reorderModule: (id: GuideModuleId, direction: 'up' | 'down') => void
  canGoNext: () => boolean
  goNext: () => void
  goBack: () => void
  goToStep: (step: 1 | 2 | 3 | 4) => void
  handleFinish: () => Promise<void>
}

export function useOnboardingState(): UseOnboardingStateResult {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [state, setState] = useState<OnboardingState>(() => loadDraft() || INITIAL_STATE)
  const stateRef = useRef(state)
  stateRef.current = state
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const updateProperty = useCallback((updates: Partial<OnboardingState['property']>) => {
    setState((prev) => ({ ...prev, property: { ...prev.property, ...updates } }))
  }, [])

  const updateCustomization = useCallback((updates: Partial<OnboardingCustomization>) => {
    setState((prev) => ({ ...prev, customization: { ...prev.customization, ...updates } }))
  }, [])

  const toggleModule = useCallback((id: GuideModuleId) => {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m) => m.id === id ? { ...m, enabled: !m.enabled } : m),
    }))
  }, [])

  const updateModuleData = useCallback((id: GuideModuleId, data: Record<string, unknown>) => {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m) => m.id === id ? { ...m, data } : m),
    }))
  }, [])

  const handleAIGenerated = useCallback((result: AIGenerationResult) => {
    setState((prev) => {
      const newCustomization = {
        ...prev.customization,
        templateId: result.customization.templateId,
        bookletTitle: result.customization.bookletTitle,
        bookletSubtitle: result.customization.bookletSubtitle,
        colorOverrides: {
          primary: result.customization.colors.primary,
          accent: result.customization.colors.accent,
        },
        background: {
          ...prev.customization.background,
          color: result.customization.colors.background,
        },
      }

      const newModules = prev.modules.map((module) => {
        if (result.enabledModules.includes(module.id)) {
          return {
            ...module,
            enabled: true,
            data: { ...module.data, ...(result.moduleData[module.id] || {}) },
          }
        }
        return module
      })

      return {
        ...prev,
        aiGeneration: { result, appliedToGuide: true },
        customization: newCustomization,
        modules: newModules,
      }
    })
  }, [])

  const handleHostAnswers = useCallback((answers: HostAnswers) => {
    setState((prev) => {
      const newModules = prev.modules.map((module) => {
        if (module.id === 'wifi') {
          return { ...module, enabled: true, data: { ...module.data, networkName: answers.wifiName, password: answers.wifiPassword } }
        }
        if (module.id === 'digicode') {
          let accessDesc = ''
          if (answers.accessMethod === 'lockbox') {
            accessDesc = 'Key lockbox code: ' + answers.accessCode + (answers.buildingCode ? '\nBuilding code: ' + answers.buildingCode : '')
          } else if (answers.accessMethod === 'doorcode') {
            accessDesc = 'Door code: ' + answers.accessCode + (answers.buildingCode ? '\nBuilding code: ' + answers.buildingCode : '')
          } else if (answers.accessMethod === 'smartlock') {
            accessDesc = 'Smart lock — ' + (answers.accessCode || 'instructions sent via app') + (answers.buildingCode ? '\nBuilding code: ' + answers.buildingCode : '')
          } else {
            accessDesc = answers.accessCode || 'Your host will meet you in person.'
          }
          return { ...module, enabled: true, data: { ...module.data, content: accessDesc } }
        }
        if (module.id === 'check-in') {
          return { ...module, enabled: true, data: { ...module.data, time: answers.checkInTime, ...(answers.checkInInstructions ? { instructions: answers.checkInInstructions } : {}) } }
        }
        if (module.id === 'check-out') {
          return { ...module, enabled: true, data: { ...module.data, time: answers.checkOutTime } }
        }
        if (module.id === 'useful-numbers') {
          return { ...module, enabled: true, data: { ...module.data, hostPhone: answers.hostPhone, availability: answers.availability } }
        }
        if (module.id === 'arrival-info' && answers.parking) {
          return { ...module, enabled: true, data: { ...module.data, parking: answers.parking } }
        }
        if (module.id === 'practical-info' && answers.houseRules) {
          return { ...module, enabled: true, data: { ...module.data, content: answers.houseRules } }
        }
        return module
      })
      return { ...prev, modules: newModules }
    })
  }, [])

  const reorderModule = useCallback((id: GuideModuleId, direction: 'up' | 'down') => {
    setState((prev) => {
      const sorted = [...prev.modules].sort((a, b) => a.order - b.order)
      const idx = sorted.findIndex((m) => m.id === id)
      if (idx < 0) return prev
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev

      const newModules = prev.modules.map((m) => {
        if (m.id === sorted[idx].id) return { ...m, order: sorted[swapIdx].order }
        if (m.id === sorted[swapIdx].id) return { ...m, order: sorted[idx].order }
        return m
      })
      return { ...prev, modules: newModules }
    })
  }, [])

  const canGoNext = useCallback((): boolean => {
    if (state.step === 1) return !!state.property.name
    if (state.step === 2) return !!state.customization.templateId
    return true
  }, [state.step, state.property.name, state.customization.templateId])

  const goNext = useCallback(() => {
    if (state.step < 3) {
      setState((prev) => {
        const next = { ...prev, step: (prev.step + 1) as 1 | 2 | 3 | 4 }

        if (prev.step === 1) {
          const propName = prev.property.displayName || prev.property.name
          const city = prev.property.addressCity
          if (!prev.customization.bookletTitle && propName) {
            next.customization = { ...next.customization, bookletTitle: propName }
          }
          if (!prev.customization.bookletSubtitle && city) {
            next.customization = { ...next.customization, bookletSubtitle: 'Your home in ' + city }
          }
        }

        if (prev.step === 1 && prev.aiGeneration?.appliedToGuide) {
          next.modules = applyAIContentToModules(prev.modules, prev.aiGeneration.result)
        }

        return next
      })
    }
  }, [state.step])

  const goBack = useCallback(() => {
    if (state.step > 1) setState((prev) => ({ ...prev, step: (prev.step - 1) as 1 | 2 | 3 | 4 }))
  }, [state.step])

  const goToStep = useCallback((step: 1 | 2 | 3 | 4) => {
    setState((prev) => ({ ...prev, step }))
  }, [])

  const handleFinish = useCallback(async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      const currentState = stateRef.current

      const property = await propertyService.createProperty({
        name: currentState.property.name,
        displayName: currentState.property.displayName || undefined,
        propertyType: currentState.property.propertyType,
        addressCity: currentState.property.addressCity,
        addressCountry: currentState.property.addressCountry,
        bedrooms: currentState.property.bedrooms,
        bathrooms: currentState.property.bathrooms,
        maxGuests: currentState.property.maxGuests,
        photoUrl: currentState.property.photoUrl || undefined,
        checkInTime: getModuleFieldValue(currentState.modules, 'check-in', 'time') || '15:00',
        checkOutTime: getModuleFieldValue(currentState.modules, 'check-out', 'time') || '11:00',
        checkInInstructions: getModuleFieldValue(currentState.modules, 'check-in', 'instructions') || '',
      })

      const guide = buildPreviewGuide(currentState)
      guide.propertyId = property.id
      guide.id = 'guide-' + property.id

      await createDigitalGuide(property.id, guide as unknown as Record<string, unknown>)

      clearDraft()
      clearSession()
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      console.error('Failed to create property/guide:', error)
      setSubmitError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }, [isSubmitting, queryClient, navigate])

  return {
    state,
    setState,
    isSubmitting,
    submitError,
    updateProperty,
    updateCustomization,
    toggleModule,
    updateModuleData,
    handleAIGenerated,
    handleHostAnswers,
    reorderModule,
    canGoNext,
    goNext,
    goBack,
    goToStep,
    handleFinish,
  }
}
