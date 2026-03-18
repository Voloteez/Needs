/**
 * Properties API
 *
 * Endpoints per 04-architecture.md:
 * - GET /v1/properties - List host's properties
 * - GET /v1/properties/{id} - Get property detail
 * - PATCH /v1/properties/{id} - Update property settings
 * - POST /v1/properties/{id}/activate - Activate property for guests
 * - POST /v1/properties/sync - Manual Hospitable sync
 */

import { get, post, patch, del } from './client'
import type { Property } from '@/types/property'

// =============================================================================
// Backend Response Types (snake_case from backend)
// =============================================================================

interface BackendProperty {
  id: string
  host_id: string
  hospitable_property_id?: string
  name: string
  display_name?: string
  description?: string
  property_type?: string
  address_street?: string
  address_city?: string
  address_state?: string
  address_country: string
  address_postal_code?: string
  latitude?: number
  longitude?: number
  bedrooms?: number
  bathrooms?: number
  max_guests?: number
  amenities?: string[]
  house_rules?: string
  photo_url?: string
  photos?: string[]
  check_in_time?: string
  check_out_time?: string
  check_in_instructions?: string
  check_out_instructions?: string
  guest_link_code?: string
  qr_code_url?: string
  is_selected: boolean
  status: 'not_activated' | 'activated'
  is_enabled: boolean
  ai_tone: 'friendly' | 'professional' | 'casual'
  confidence_threshold: number
  always_escalate_topics?: string[]
  knowledge_completeness?: number
  ai_confidence_avg?: number
  total_questions?: number
  last_synced_at?: string
  sync_error?: string
  created_at: string
  updated_at: string
}

interface SyncResponse {
  synced_count: number
  new_count: number
}

interface ActivateResponse {
  status: string
  guest_link_code: string
}

interface BackendPropertyStats {
  total_knowledge_items: number
  answered_items: number
  required_items: number
  required_answered: number
  completeness_percent: number
  can_activate: boolean
  open_gaps: number
}

// Frontend PropertyStats (camelCase)
export interface PropertyStats {
  totalKnowledgeItems: number
  answeredItems: number
  requiredItems: number
  requiredAnswered: number
  completenessPercent: number
  canActivate: boolean
  openGaps: number
}

function mapPropertyStats(s: BackendPropertyStats): PropertyStats {
  return {
    totalKnowledgeItems: s.total_knowledge_items,
    answeredItems: s.answered_items,
    requiredItems: s.required_items,
    requiredAnswered: s.required_answered,
    completenessPercent: s.completeness_percent,
    canActivate: s.can_activate,
    openGaps: s.open_gaps,
  }
}

// =============================================================================
// Type Mappers
// =============================================================================

function mapBackendProperty(p: BackendProperty): Property {
  return {
    id: p.id,
    hostId: p.host_id,
    hospitablePropertyId: p.hospitable_property_id || '',
    name: p.name,
    displayName: p.display_name,
    description: p.description,
    propertyType: p.property_type,
    addressStreet: p.address_street,
    addressCity: p.address_city,
    addressState: p.address_state,
    addressCountry: p.address_country,
    addressPostalCode: p.address_postal_code,
    latitude: p.latitude,
    longitude: p.longitude,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    maxGuests: p.max_guests,
    amenities: p.amenities || [],
    houseRules: p.house_rules,
    photoUrl: p.photo_url,
    photos: p.photos || [],
    checkInTime: p.check_in_time,
    checkOutTime: p.check_out_time,
    checkInInstructions: p.check_in_instructions,
    checkOutInstructions: p.check_out_instructions,
    guestLinkCode: p.guest_link_code,
    qrCodeUrl: p.qr_code_url,
    isSelected: p.is_selected,
    status: p.status,
    isEnabled: p.is_enabled,
    aiTone: p.ai_tone,
    confidenceThreshold: p.confidence_threshold,
    alwaysEscalateTopics: p.always_escalate_topics || [],
    knowledgeCompleteness: p.knowledge_completeness || 0,
    aiConfidenceAvg: p.ai_confidence_avg || 0,
    totalQuestions: p.total_questions || 0,
    lastSyncedAt: p.last_synced_at,
    syncError: p.sync_error,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * List all properties for the current host
 */
export async function listProperties(): Promise<Property[]> {
  const properties = await get<BackendProperty[]>('/properties')
  return properties.map(mapBackendProperty)
}

/**
 * Get a single property by ID
 */
export async function getProperty(id: string): Promise<Property> {
  const property = await get<BackendProperty>(`/properties/${id}`)
  return mapBackendProperty(property)
}

/**
 * Update property settings
 */
export async function updateProperty(
  id: string,
  updates: Partial<{
    status: string
    confidence_threshold: number
    ai_tone: string
    is_enabled: boolean
    display_name: string
  }>
): Promise<Property> {
  const property = await patch<BackendProperty>(`/properties/${id}`, updates)
  return mapBackendProperty(property)
}

/**
 * Activate property for guests
 */
export async function activateProperty(id: string): Promise<ActivateResponse> {
  return post<ActivateResponse>(`/properties/${id}/activate`)
}

/**
 * Manual Hospitable sync
 */
export async function syncProperties(): Promise<SyncResponse> {
  return post<SyncResponse>('/properties/sync')
}

/**
 * Get property stats (knowledge completion, etc.)
 */
export async function getPropertyStats(id: string): Promise<PropertyStats> {
  const stats = await get<BackendPropertyStats>(`/properties/${id}/stats`)
  return mapPropertyStats(stats)
}

/**
 * Toggle property selection (enabled in NEEDS)
 */
export async function toggleSelection(id: string, isSelected: boolean): Promise<Property> {
  const property = await post<BackendProperty>(`/properties/${id}/toggle-selection`, { is_selected: isSelected })
  return mapBackendProperty(property)
}

/**
 * Toggle property enabled state
 */
export async function toggleEnabled(id: string, isEnabled: boolean): Promise<Property> {
  const property = await post<BackendProperty>(`/properties/${id}/toggle-enabled`, { is_enabled: isEnabled })
  return mapBackendProperty(property)
}

/**
 * Import property from Airbnb URL
 */
export async function importFromAirbnb(url: string): Promise<{
  success: boolean
  property: {
    name: string
    propertyType?: string
    addressCity?: string
    addressCountry?: string
    bedrooms?: number
    bathrooms?: number
    maxGuests?: number
    photoUrl?: string
    photos?: string[]
    amenities?: string[]
    description?: string
    houseRules?: string
    checkInTime?: string
    checkOutTime?: string
  }
}> {
  return post('/properties/import-airbnb', { url })
}

/**
 * Create a new property
 */
export async function createProperty(data: {
  name: string
  displayName?: string
  propertyType?: string
  addressCity?: string
  addressCountry?: string
  bedrooms?: number
  bathrooms?: number
  maxGuests?: number
  photoUrl?: string
  photos?: string[]
  amenities?: string[]
  description?: string
  houseRules?: string
  checkInTime?: string
  checkOutTime?: string
  checkInInstructions?: string
}): Promise<Property> {
  const property = await post<BackendProperty>('/properties', {
    name: data.name,
    display_name: data.displayName,
    property_type: data.propertyType || 'apartment',
    address_city: data.addressCity,
    address_country: data.addressCountry || 'Unknown',
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    max_guests: data.maxGuests,
    photo_url: data.photoUrl,
    photos: data.photos,
    amenities: data.amenities,
    description: data.description,
    house_rules: data.houseRules,
    check_in_time: data.checkInTime,
    check_out_time: data.checkOutTime,
    check_in_instructions: data.checkInInstructions,
  })
  return mapBackendProperty(property)
}

/**
 * Delete a property (soft delete)
 */
export async function deleteProperty(id: string): Promise<void> {
  await del(`/properties/${id}`)
}

// =============================================================================
// Service Object Export (for compatibility)
// =============================================================================

// Import knowledge functions from guides service
import {
  listKnowledgeItems,
  createKnowledgeItem,
  updateKnowledgeItem,
  deleteKnowledgeItem,
  listKnowledgeGaps,
  resolveKnowledgeGap,
  getKnowledgeSummary,
} from './guides'

export const propertyService = {
  list: listProperties,
  getProperties: listProperties,  // Alias for compatibility
  get: getProperty,
  getProperty,  // Alias for compatibility
  update: updateProperty,
  updateProperty,  // Alias for compatibility
  activate: activateProperty,
  sync: syncProperties,
  getStats: getPropertyStats,
  getPropertyStats,  // Alias for compatibility
  toggleSelection,
  toggleEnabled,
  importFromAirbnb,
  create: createProperty,
  createProperty,  // Alias for compatibility
  deleteProperty,
  // Knowledge methods (delegated to guides service)
  getKnowledgeItems: listKnowledgeItems,
  createKnowledgeItem,
  updateKnowledgeItem,
  deleteKnowledgeItem,
  getKnowledgeGaps: listKnowledgeGaps,
  resolveKnowledgeGap,
  getKnowledgeSummary,
}
