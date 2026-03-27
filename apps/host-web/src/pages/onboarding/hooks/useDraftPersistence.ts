import { useEffect, useRef, useState, useCallback } from 'react'
import type { OnboardingState } from '../types'

const DRAFT_KEY = 'needs-onboarding-draft'
const SESSION_KEY = 'needs-onboarding-session'

export function loadDraft(): OnboardingState | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as OnboardingState
    // Basic validation: must have property.name to be a meaningful draft
    if (!parsed.property?.name) return null
    return parsed
  } catch {
    return null
  }
}

export function saveDraft(state: OnboardingState) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(state))
  } catch { /* ignore quota errors */ }
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch { /* ignore */ }
}

/** True only if a draft exists from a previous page visit (user left and came back) */
export function isReturningWithDraft(): boolean {
  const hasDraft = !!loadDraft()
  const isActiveSession = !!sessionStorage.getItem(SESSION_KEY)
  return hasDraft && !isActiveSession
}

export function markSessionActive() {
  sessionStorage.setItem(SESSION_KEY, '1')
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
}

interface UseDraftPersistenceOptions {
  state: OnboardingState
  initialState: OnboardingState
  onStateChange: (state: OnboardingState) => void
}

interface UseDraftPersistenceResult {
  resumedFromDraft: boolean
  discardDraft: () => void
}

/**
 * Hook to manage draft persistence for onboarding state.
 * Handles auto-save, session tracking, and draft resume detection.
 */
export function useDraftPersistence({
  state,
  initialState,
  onStateChange,
}: UseDraftPersistenceOptions): UseDraftPersistenceResult {
  const [resumedFromDraft] = useState(() => isReturningWithDraft())
  const saveTimer = useRef<ReturnType<typeof setTimeout>>()

  // Mark this browser session as active so the draft banner won't show again
  // until the user closes the tab/browser and returns
  useEffect(() => {
    markSessionActive()
  }, [])

  // Auto-save draft on state changes (debounced)
  useEffect(() => {
    // Only save if there's meaningful data
    if (!state.property.name) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => saveDraft(state), 500)
    return () => clearTimeout(saveTimer.current)
  }, [state])

  const discardDraft = useCallback(() => {
    clearDraft()
    clearSession()
    onStateChange(initialState)
  }, [initialState, onStateChange])

  return {
    resumedFromDraft,
    discardDraft,
  }
}
