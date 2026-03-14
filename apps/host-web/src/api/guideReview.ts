/**
 * Guide review API – scan guide content for issues (nonsense, off, missing).
 * Called after the host has finished answering all questions.
 */

const API_BASE = import.meta.env.VITE_API_URL || '/v1'

export interface ReviewGuideIssue {
  type: string
  location: string
  excerpt: string
  suggestion: string
}

export interface ReviewGuideResponse {
  issues: ReviewGuideIssue[]
}

/** Module payload: id + data only (backend does not need enabled/order). */
interface ReviewModulePayload {
  id: string
  data: Record<string, unknown>
}

/**
 * POST /v1/ai/review-guide
 * Sends current guide modules; returns list of issues found by AI.
 */
export async function reviewGuide(modules: { id: string; data: Record<string, unknown> }[]): Promise<ReviewGuideResponse> {
  const body: { modules: ReviewModulePayload[] } = {
    modules: modules.map((m) => ({ id: m.id, data: m.data })),
  }
  const response = await fetch(`${API_BASE}/ai/review-guide`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Unknown error' }))
    throw new Error(err.detail || `Review failed: ${response.status}`)
  }
  return response.json()
}
