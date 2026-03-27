/**
 * AI-Powered Onboarding Wizard
 *
 * Single-phase flow: Add Property → auto-generate guide → proceed to review
 */

import { useState, useRef } from 'react'
import { AddPropertyStep } from './AddPropertyStep'
import { AIGenerationLoadingScreen } from '@/components/ai'
import { cn } from '@/lib/utils'
import { aiService } from '@/api'
import { geocodeAddress } from '@/api/geocoding'
import { useAuth } from '@/hooks/useAuth'
import type { OnboardingState } from '../types'
import type {
  AIGenerationResult,
  AIGenerationProgress,
  AIGenerationContext,
  AIGenerationPreferences,
} from '@/types/aiGeneration'

interface AddPropertyWithAIProps {
  state: OnboardingState
  onChange: (updates: Partial<OnboardingState['property']>) => void
  onAIGenerated: (result: AIGenerationResult) => void
  onAutoFinish?: () => void
}

const DEFAULT_PREFERENCES: AIGenerationPreferences = {
  guestProfile: [],
  localFocus: [],
  hostingStyle: 'personal',
  detailLevel: 'standard',
  vibe: 'friendly',
}

export function AddPropertyWithAI({ state, onChange, onAIGenerated, onAutoFinish }: AddPropertyWithAIProps) {
  const { host } = useAuth()
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState<AIGenerationProgress | null>(null)
  const geocodedRef = useRef(false)

  const propertyAdded = !!state.property.name

  // Geocode the address before generating
  const handleGeocode = async () => {
    if (geocodedRef.current) return
    if (state.property.latitude && state.property.longitude) {
      geocodedRef.current = true
      return
    }
    const { addressStreet, addressCity, addressPostalCode, addressCountry } = state.property
    if (!addressStreet && !addressCity) return
    geocodedRef.current = true
    const result = await geocodeAddress(addressStreet, addressCity, addressPostalCode, addressCountry)
    if (result) {
      onChange({ latitude: result.lat, longitude: result.lng })
    }
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    setProgress({ step: 'initializing', progress: 0, message: 'Preparing to generate...' })

    try {
      const context: AIGenerationContext = {
        propertyName: state.property.displayName || state.property.name,
        propertyType: state.property.propertyType || 'apartment',
        description: state.property.description || `Beautiful ${state.property.propertyType} in ${state.property.addressCity}`,
        amenities: state.property.amenities || [],
        houseRules: state.property.houseRules,
        location: {
          city: state.property.addressCity,
          country: state.property.addressCountry,
          address: [state.property.addressStreet, state.property.addressCity, state.property.addressCountry].filter(Boolean).join(', ') || undefined,
        },
        hostName: host?.name || 'Your Host',
        hostPhoto: host?.avatarUrl,
        preferences: DEFAULT_PREFERENCES,
      }

      const result = await aiService.generateGuide(context, (p) => setProgress(p))
      onAIGenerated(result)

      setProgress({ step: 'complete', progress: 100, message: 'Your guide is ready!' })
      await new Promise((resolve) => setTimeout(resolve, 1200))
      setProgress(null)

      // Go straight to review after generation
      if (onAutoFinish) onAutoFinish()
    } catch (error) {
      console.error('AI generation failed:', error)
      setProgress({ step: 'error', progress: 0, message: 'Generation failed. Please try again.' })
      setTimeout(() => { setIsGenerating(false); setProgress(null) }, 3000)
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePropertyNext = async () => {
    handleGeocode()
    await handleGenerate()
  }

  return (
    <>
      {/* Wizard card */}
      <div className="flex-1 flex p-8 min-h-0">
        <div className="flex-1 h-full max-w-[1440px] mx-auto bg-white rounded-2xl shadow-[0_4px_32px_rgba(0,0,0,0.08)] flex overflow-hidden">

            {/* Left sidebar — 30% with soft gradient */}
            <div className="w-[30%] shrink-0 bg-gradient-to-br from-[#f0f3ff] via-[#e8edff] to-[#edf0ff] flex flex-col">
              {/* Subtitle */}
              <div className="px-10 pt-10 pb-6">
                <p className="text-[14px] text-[#667085]">Set up your AI-generated guide</p>
              </div>

              {/* Step indicator */}
              <nav className="flex-1 px-10">
                <div className="flex items-start gap-4">
                  <div className="h-9 w-9 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold bg-[#455CFF] text-white">
                    1
                  </div>
                  <div className="min-w-0 pt-1">
                    <p className="text-[16px] font-semibold leading-snug text-[#1a1a2e]">
                      Add Property
                    </p>
                    <p className="text-[13px] leading-relaxed mt-1 text-[#667085]">
                      Import from Airbnb or enter your property details manually.
                    </p>
                  </div>
                </div>
              </nav>

              <div className="px-10 py-8" />
            </div>

            {/* Right content — 70% white */}
            <div className="flex-1 bg-white flex flex-col overflow-y-auto">
              <div className="flex-1 px-14 pt-14 pb-10">
                <p className="text-[12px] font-bold text-[#455CFF] uppercase tracking-[0.15em] mb-5">
                  Add your property
                </p>
                <h1 className="text-[28px] font-bold text-[#1a1a2e] tracking-tight mb-2">
                  Add Property
                </h1>
                <p className="text-[14px] text-[#667085] leading-relaxed mb-10">
                  Import from Airbnb or enter your property details manually.
                </p>

                <div className="animate-in fade-in duration-200">
                  <AddPropertyStep state={state} onChange={onChange} />
                </div>
              </div>

              {/* Bottom bar */}
              <div className="border-t border-[#eaecf0] px-14 py-5 flex items-center justify-between shrink-0">
                <div />
                <button
                  onClick={handlePropertyNext}
                  disabled={!propertyAdded || isGenerating}
                  className={cn(
                    'px-6 py-3 rounded-md text-[14px] font-semibold transition-all',
                    propertyAdded && !isGenerating
                      ? 'bg-[#455CFF] text-white hover:bg-[#3548DB]'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed',
                  )}
                >
                  Generate Guide
                </button>
              </div>
            </div>

        </div>
      </div>

      {progress && <AIGenerationLoadingScreen progress={progress} isVisible={isGenerating} />}
    </>
  )
}
