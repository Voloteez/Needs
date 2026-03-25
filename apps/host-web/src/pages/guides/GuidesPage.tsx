/**
 * Guides Page
 *
 * Lists all digital guides for the host's properties with quick access to edit them.
 */

import { Link } from 'react-router-dom'
import { useProperties } from '@/hooks/useProperties'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function GuidesPage() {
  const { data: properties, isLoading, error } = useProperties()

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-destructive">Failed to load properties</p>
        </div>
      </div>
    )
  }

  // Only show properties that are selected for NEEDS
  const selectedProperties = properties?.filter(p => p.isSelected) || []

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Digital Guides</h1>
        <p className="text-muted-foreground mt-1">
          Create and manage guest guides for your properties
        </p>
      </div>

      {/* Info Card */}
      <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl p-5 mb-8 border border-primary/10">
        <div className="flex items-start gap-4">
          <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
            <svg className="h-5 w-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">What are Digital Guides?</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Digital guides replace traditional welcome books with an interactive, mobile-first experience.
              Guests can access check-in instructions, WiFi details, house rules, and local recommendations
              all from their phone.
            </p>
          </div>
        </div>
      </div>

      {/* Guides Grid */}
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border overflow-hidden">
              <Skeleton className="h-40 w-full" />
              <div className="p-4">
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-4" />
                <Skeleton className="h-9 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : selectedProperties.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border">
          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2">No properties selected</h3>
          <p className="text-muted-foreground mb-4 max-w-md mx-auto">
            Select properties to use with NEEDS first, then you can create digital guides for them.
          </p>
          <Link to="/properties">
            <Button>Go to Properties</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {selectedProperties.map((property) => (
            <GuideCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </div>
  )
}

interface GuideCardProps {
  property: {
    id: string
    name: string
    displayName?: string
    photoUrl?: string
    addressCity?: string
    addressCountry: string
    status: string
    knowledgeCompleteness: number
  }
}

function GuideCard({ property }: GuideCardProps) {
  const isActive = property.status === 'activated'

  // Estimate guide completeness based on knowledge completeness
  const guideCompleteness = Math.min(property.knowledgeCompleteness + 10, 100)

  return (
    <div className="bg-white rounded-xl border overflow-hidden hover:shadow-lg transition-shadow">
      {/* Property Image */}
      <div className="relative h-40 bg-muted">
        {property.photoUrl ? (
          <img
            src={property.photoUrl}
            alt={property.displayName || property.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="h-12 w-12 text-muted-foreground/30" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
          </div>
        )}

        {/* Status badge */}
        <div className="absolute top-3 right-3">
          <span className={cn(
            'px-2 py-1 rounded-full text-xs font-medium',
            isActive
              ? 'bg-[#E7F3FF] text-[#0713FA]'
              : 'bg-[#FFDFD4] text-gray-800'
          )}>
            {isActive ? 'Published' : 'Draft'}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-foreground truncate">
          {property.displayName || property.name}
        </h3>
        <p className="text-sm text-muted-foreground truncate">
          {property.addressCity}, {property.addressCountry}
        </p>

        {/* Completeness */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-muted-foreground">Guide completeness</span>
            <span className="font-medium">{guideCompleteness}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full transition-all',
                guideCompleteness >= 80 ? 'bg-[#0713FA]' :
                guideCompleteness >= 50 ? 'bg-[#E7F3FF]' :
                'bg-[#FFDFD4]'
              )}
              style={{ width: `${guideCompleteness}%` }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex gap-2">
          <Link to={`/properties/${property.id}/guide`} className="flex-1">
            <Button className="w-full" variant="default">
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit Guide
            </Button>
          </Link>
          <Button variant="outline" size="icon" title="Preview guide">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )
}
