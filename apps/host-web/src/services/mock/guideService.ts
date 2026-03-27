/**
 * Mock Guide Service
 *
 * Guides are created at runtime via the onboarding flow.
 * Starts empty — no pre-populated guide data.
 */

import type { DigitalGuide } from '@/types/guide'

// ============================================================================
// Guide Service — starts empty, populated at runtime
// ============================================================================

const guides: Record<string, DigitalGuide> = {}

const propertyToAccessCode: Record<string, string> = {}

export async function getGuideByAccessCode(accessCode: string): Promise<DigitalGuide | null> {
  await new Promise(resolve => setTimeout(resolve, 300))

  if (guides[accessCode]) {
    return guides[accessCode]
  }

  // Hydrate from localStorage (survives page refresh)
  try {
    const stored = JSON.parse(localStorage.getItem('needs-guides') || '{}')
    if (stored[accessCode]) {
      guides[accessCode] = stored[accessCode]
      return stored[accessCode]
    }
  } catch { /* ignore storage errors */ }

  return null
}

export async function getGuideByPropertyId(propertyId: string): Promise<DigitalGuide | null> {
  await new Promise(resolve => setTimeout(resolve, 300))

  // Check in-memory first
  const accessCode = propertyToAccessCode[propertyId]
  if (accessCode && guides[accessCode]) {
    return guides[accessCode]
  }

  // Hydrate from localStorage (survives page refresh)
  try {
    const stored = JSON.parse(localStorage.getItem('needs-guides') || '{}')
    if (stored[propertyId]) {
      guides[propertyId] = stored[propertyId]
      propertyToAccessCode[propertyId] = propertyId
      return stored[propertyId]
    }
  } catch { /* ignore storage errors */ }

  return null
}

export async function createGuide(_propertyIdOrGuide: string | DigitalGuide, guideArg?: DigitalGuide): Promise<DigitalGuide> {
  await new Promise(resolve => setTimeout(resolve, 500))

  // Support both createGuide(guide) and createGuide(propertyId, guide)
  const guide = guideArg ?? (_propertyIdOrGuide as DigitalGuide)

  const accessCode = guide.propertyId
  guides[accessCode] = { ...guide, lastUpdated: new Date().toISOString() }
  propertyToAccessCode[guide.propertyId] = accessCode

  // Also persist to localStorage so guest-web (port 3001) can read it
  try {
    const existing = JSON.parse(localStorage.getItem('needs-guides') || '{}')
    existing[accessCode] = guides[accessCode]
    localStorage.setItem('needs-guides', JSON.stringify(existing))
  } catch { /* ignore storage errors */ }

  return guides[accessCode]
}

export async function updateGuide(propertyId: string, updates: Partial<DigitalGuide>): Promise<DigitalGuide> {
  await new Promise(resolve => setTimeout(resolve, 500))

  const accessCode = propertyToAccessCode[propertyId]
  if (accessCode && guides[accessCode]) {
    guides[accessCode] = { ...guides[accessCode], ...updates, lastUpdated: new Date().toISOString() }
    return guides[accessCode]
  }

  throw new Error('Guide not found')
}
