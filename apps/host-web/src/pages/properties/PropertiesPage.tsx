import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { useProperties, useTogglePropertySelection, useTogglePropertyEnabled } from '@/hooks/useProperties'
import { cn } from '@/lib/utils'
import type { Property } from '@/types'

function PropertyCard({ property }: { property: Property }) {
  const toggleSelection = useTogglePropertySelection()
  const toggleEnabled = useTogglePropertyEnabled()

  const handleSelectionChange = (checked: boolean) => {
    toggleSelection.mutate({ id: property.id, isSelected: checked })
  }

  const handleEnabledChange = (checked: boolean) => {
    toggleEnabled.mutate({ id: property.id, isEnabled: checked })
  }

  const isLoading = toggleSelection.isPending || toggleEnabled.isPending

  return (
    <Card className={cn('relative transition-opacity', isLoading && 'opacity-70')}>
      <Link to={`/properties/${property.id}`} className="block">
        <div className="aspect-video overflow-hidden rounded-t-lg bg-muted">
          {property.photoUrl ? (
            <img
              src={property.photoUrl}
              alt={property.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <svg className="h-16 w-16 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </div>
          )}
        </div>
      </Link>

      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/properties/${property.id}`} className="flex-1 min-w-0">
            <CardTitle className="text-lg truncate">
              {property.displayName || property.name}
            </CardTitle>
            <p className="text-sm text-muted-foreground truncate">
              {property.addressCity}, {property.addressCountry}
            </p>
          </Link>
          <Badge
            variant={property.status === 'activated' ? 'success' : 'secondary'}
            className="shrink-0"
          >
            {property.status === 'activated' ? 'Active' : 'Setup Required'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Stats row */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
          {property.bedrooms !== undefined && (
            <span>{property.bedrooms} bed{property.bedrooms !== 1 ? 's' : ''}</span>
          )}
          {property.bathrooms !== undefined && (
            <span>{property.bathrooms} bath{property.bathrooms !== 1 ? 's' : ''}</span>
          )}
          {property.maxGuests !== undefined && (
            <span>{property.maxGuests} guest{property.maxGuests !== 1 ? 's' : ''}</span>
          )}
        </div>

        {/* Knowledge completeness */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-muted-foreground">Knowledge</span>
            <span className="font-medium">{property.knowledgeCompleteness}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full transition-all',
                property.knowledgeCompleteness >= 80 ? 'bg-[#0713FA]' :
                property.knowledgeCompleteness >= 50 ? 'bg-[#E7F3FF]' :
                'bg-[#FFDFD4]'
              )}
              style={{ width: `${property.knowledgeCompleteness}%` }}
            />
          </div>
        </div>

        {/* Toggle controls */}
        <div className="flex items-center justify-between border-t pt-4">
          <div className="flex items-center gap-2">
            <Switch
              id={`selected-${property.id}`}
              checked={property.isSelected}
              onCheckedChange={handleSelectionChange}
              disabled={isLoading}
            />
            <label
              htmlFor={`selected-${property.id}`}
              className="text-sm cursor-pointer"
            >
              Use with NEEDS
            </label>
          </div>

          {property.isSelected && (
            <div className="flex items-center gap-2">
              <Switch
                id={`enabled-${property.id}`}
                checked={property.isEnabled}
                onCheckedChange={handleEnabledChange}
                disabled={isLoading}
              />
              <label
                htmlFor={`enabled-${property.id}`}
                className="text-sm cursor-pointer"
              >
                Enabled
              </label>
            </div>
          )}
        </div>

        {/* Stats if property is selected */}
        {property.isSelected && property.totalQuestions > 0 && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3 pt-3 border-t">
            <span>{property.totalQuestions} questions answered</span>
            <span>{property.aiConfidenceAvg}% avg confidence</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function PropertySkeleton() {
  return (
    <Card>
      <Skeleton className="aspect-video rounded-t-lg" />
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Skeleton className="h-5 w-20" />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <Skeleton className="h-4 w-1/2 mb-4" />
        <Skeleton className="h-2 w-full mb-4" />
        <Skeleton className="h-8 w-full" />
      </CardContent>
    </Card>
  )
}

export function PropertiesPage() {
  const { data: properties, isLoading, error } = useProperties()

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-destructive">Failed to load properties</p>
          <p className="text-sm text-muted-foreground mt-2">{String(error)}</p>
        </div>
      </div>
    )
  }

  const selectedCount = properties?.filter(p => p.isSelected).length ?? 0
  const activeCount = properties?.filter(p => p.status === 'activated').length ?? 0

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Properties</h1>
        <p className="text-muted-foreground mt-1">
          Manage your vacation rental properties
        </p>
      </div>

      {/* Summary stats */}
      {!isLoading && properties && properties.length > 0 && (
        <div className="flex gap-6 mb-6 text-sm">
          <div>
            <span className="text-muted-foreground">Total: </span>
            <span className="font-medium">{properties.length}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Using NEEDS: </span>
            <span className="font-medium">{selectedCount}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Active: </span>
            <span className="font-medium text-[#0713FA]">{activeCount}</span>
          </div>
        </div>
      )}

      {/* Properties grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          <>
            <PropertySkeleton />
            <PropertySkeleton />
            <PropertySkeleton />
          </>
        ) : properties?.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <svg className="mx-auto h-16 w-16 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
            <h3 className="text-lg font-medium mt-4">No properties found</h3>
            <p className="text-muted-foreground mt-2">
              Properties will appear here once synced from Hospitable.
            </p>
          </div>
        ) : (
          properties?.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))
        )}
      </div>
    </div>
  )
}
