/**
 * AI Generation Service Interface
 *
 * Service for generating guide content using AI (Claude API).
 */

import type {
  AIGenerationContext,
  AIGenerationResult,
  AIGenerationProgress,
  GuideSectionType,
} from '@/types/aiGeneration'

export interface AIGenerationService {
  /**
   * Generate complete guide content from property data
   *
   * @param context - Property and host information
   * @param onProgress - Optional callback for progress updates
   * @returns Complete generation result with all sections
   */
  generateGuide(
    context: AIGenerationContext,
    onProgress?: (progress: AIGenerationProgress) => void
  ): Promise<AIGenerationResult>

  /**
   * Regenerate a single section
   *
   * @param section - Which section to regenerate
   * @param context - Property and host information
   * @returns Updated section content
   */
  regenerateSection(
    section: GuideSectionType,
    context: AIGenerationContext
  ): Promise<string>

  /**
   * Validate generated content for quality/safety
   *
   * @param content - Content to validate
   * @returns true if content passes validation
   */
  validateContent(content: string): Promise<boolean>
}
