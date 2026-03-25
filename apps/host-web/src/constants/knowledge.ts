/**
 * Knowledge category constants - single source of truth for labels and colors.
 *
 * Previously these were duplicated in:
 * - components/property/KnowledgeItemCard.tsx
 * - pages/properties/PropertyDetailPage.tsx
 *
 * With inconsistent values (e.g., "House Rules" vs "Rules")
 */

export const KNOWLEDGE_CATEGORIES = {
  labels: {
    critical: 'Critical',
    amenity: 'Amenity',
    local: 'Local',
    house_rules: 'House Rules',
    other: 'Other',
  },
  colors: {
    critical: 'bg-red-100 text-red-800 border-red-200',
    amenity: 'bg-blue-100 text-blue-800 border-blue-200',
    local: 'bg-primary/10 text-primary border-primary/20',
    house_rules: 'bg-[#FFDFD4]/50 text-gray-800 border-[#FFDFD4]',
    other: 'bg-gray-100 text-gray-800 border-gray-200',
  },
} as const

export const CATEGORY_ORDER = ['critical', 'amenity', 'local', 'house_rules', 'other'] as const

export type KnowledgeCategoryKey = keyof typeof KNOWLEDGE_CATEGORIES.labels

/**
 * Get label for a category key.
 * Returns 'Other' for unknown categories.
 */
export function getCategoryLabel(category: string): string {
  return KNOWLEDGE_CATEGORIES.labels[category as KnowledgeCategoryKey] ?? 'Other'
}

/**
 * Get color classes for a category key.
 * Returns gray styling for unknown categories.
 */
export function getCategoryColor(category: string): string {
  return KNOWLEDGE_CATEGORIES.colors[category as KnowledgeCategoryKey] ?? KNOWLEDGE_CATEGORIES.colors.other
}
