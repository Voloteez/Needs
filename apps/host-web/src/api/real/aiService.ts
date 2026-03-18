/**
 * Real AI Generation Service
 *
 * Calls the FastAPI backend at /v1/ai/generate-guide which uses
 * Claude to generate guide content.
 */

import type { AIGenerationService } from '../aiService'
import type {
  AIGenerationContext,
  AIGenerationResult,
  AIGenerationProgress,
  GuideSectionType,
  GeneratedGuideSection,
} from '@/types/aiGeneration'

// Use the same pattern as client.ts - VITE_API_URL includes /v1
const API_BASE = import.meta.env.VITE_API_URL || '/v1'

class RealAIService implements AIGenerationService {
  async generateGuide(
    context: AIGenerationContext,
    onProgress?: (progress: AIGenerationProgress) => void
  ): Promise<AIGenerationResult> {
    // Step 1: Initializing
    onProgress?.({
      step: 'initializing',
      progress: 0,
      message: 'Preparing property data...',
    })

    // Step 2: Analyzing
    onProgress?.({
      step: 'analyzing',
      progress: 15,
      message: 'Analyzing property and photos...',
    })

    // Build request body matching backend schema
    const body = {
      property_name: context.propertyName,
      property_type: context.propertyType,
      description: context.description,
      amenities: context.amenities,
      house_rules: context.houseRules || null,
      location: {
        city: context.location.city,
        country: context.location.country,
        address: context.location.address || null,
      },
      host_name: context.hostName,
      host_photo: context.hostPhoto || null,
      preferences: context.preferences
        ? {
            guest_profile: context.preferences.guestProfile,
            guest_profile_other: context.preferences.guestProfileOther || null,
            local_focus: context.preferences.localFocus,
            hosting_style: context.preferences.hostingStyle,
            detail_level: context.preferences.detailLevel,
            vibe: context.preferences.vibe,
          }
        : null,
    }

    // Step 3: Generating
    onProgress?.({
      step: 'generating',
      progress: 30,
      message: 'AI is writing your guide...',
    })

    try {
      const response = await fetch(`${API_BASE}/ai/generate-guide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }))
        throw new Error(error.detail || `Server error: ${response.status}`)
      }

      // Step 4: Processing response
      onProgress?.({
        step: 'validating',
        progress: 85,
        message: 'Formatting your guide...',
      })

      const data = await response.json()

      // Map snake_case backend response to camelCase frontend types
      const result = this.mapResponse(data)

      // Step 5: Complete
      onProgress?.({
        step: 'complete',
        progress: 100,
        message: 'Your guide is ready!',
      })

      return result
    } catch (error) {
      onProgress?.({
        step: 'error',
        progress: 0,
        message: error instanceof Error ? error.message : 'Generation failed. Please try again.',
      })
      throw error
    }
  }

  async regenerateSection(
    section: GuideSectionType,
    context: AIGenerationContext
  ): Promise<string> {
    const body = {
      section,
      property_name: context.propertyName,
      property_type: context.propertyType,
      description: context.description,
      amenities: context.amenities,
      house_rules: context.houseRules || null,
      city: context.location.city,
      country: context.location.country,
      host_name: context.hostName,
      vibe: context.preferences?.vibe || 'friendly',
      detail_level: context.preferences?.detailLevel || 'standard',
      hosting_style: context.preferences?.hostingStyle || 'personal',
    }

    const response = await fetch(`${API_BASE}/ai/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      throw new Error(`Regeneration failed: ${response.status}`)
    }

    const data = await response.json()
    return data.content
  }

  async validateContent(content: string): Promise<boolean> {
    // Basic client-side validation
    const badWords = ['fuck', 'shit', 'damn']
    return !badWords.some((word) => content.toLowerCase().includes(word))
  }

  // --- Private helpers ---

  private mapResponse(data: Record<string, unknown>): AIGenerationResult {
    const sections = (data.sections as Array<Record<string, unknown>>).map(
      (s): GeneratedGuideSection => ({
        section: s.section as GuideSectionType,
        content: s.content as string,
        confidence: s.confidence as number,
        needsInput: (s.needs_input as boolean) || false,
        placeholders: (s.placeholders as string[]) || [],
      })
    )

    const customization = data.customization as Record<string, unknown>
    const colors = customization.colors as Record<string, string>

    return {
      sections,
      customization: {
        templateId: customization.template_id as string,
        colors: {
          primary: colors.primary,
          accent: colors.accent,
          background: colors.background,
        },
        bookletTitle: customization.booklet_title as string,
        bookletSubtitle: customization.booklet_subtitle as string,
      },
      enabledModules: data.enabled_modules as string[],
      moduleData: data.module_data as Record<string, Record<string, unknown>>,
      completenessScore: data.completeness_score as number,
    }
  }
}

export const realAIService = new RealAIService()
