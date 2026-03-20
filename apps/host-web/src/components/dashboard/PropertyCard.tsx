import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import type { PropertyWithBooking } from '@/types'

interface PropertyCardProps {
  property: PropertyWithBooking
  onToggle?: (propertyId: string, enabled: boolean) => void
  className?: string
}

export function PropertyCard({ property, onToggle, className }: PropertyCardProps) {
  const isActive = property.status === 'activated'

  return (
    <div className={cn('rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden transition-opacity', className)}>
      {/* Image */}
      <div className="relative h-32">
        {property.photoUrl ? (
          <img
            src={property.photoUrl}
            alt={property.displayName || property.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted">
            <svg className="h-8 w-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
          </div>
        )}

        {/* Status badge */}
        <div className="absolute top-2 right-2">
          <Badge variant={isActive ? 'success' : 'secondary'}>
            {isActive ? 'Active' : 'Setup'}
          </Badge>
        </div>

        {/* Guest indicator */}
        {property.hasActiveGuest && (
          <div className="absolute top-2 left-2">
            <Badge variant="info" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
              Guest
            </Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-medium text-sm text-foreground truncate">
              {property.displayName || property.name}
            </h3>
            <p className="text-xs text-muted-foreground truncate">
              {property.addressCity}, {property.addressCountry}
            </p>
          </div>
          {isActive && (
            <Switch
              checked={property.isEnabled}
              onCheckedChange={(checked) => onToggle?.(property.id, checked)}
              aria-label={`Toggle ${property.displayName || property.name}`}
              className="shrink-0"
            />
          )}
        </div>

        {/* Current or upcoming booking */}
        {property.currentBooking && (
          <div className="mt-3 flex items-center gap-2 p-2 rounded-md bg-primary/5">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
              <svg className="h-3.5 w-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-primary truncate">
                {property.currentBooking.guestName}
              </p>
              <p className="text-xs text-primary">
                Until {new Date(property.currentBooking.checkOutDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
        )}

        {!property.currentBooking && property.upcomingBooking && (
          <div className="mt-3 flex items-center gap-2 p-2 rounded-md bg-blue-50">
            <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
              <svg className="h-3.5 w-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-blue-700 truncate">
                {property.upcomingBooking.guestName}
              </p>
              <p className="text-xs text-blue-600">
                Arrives {new Date(property.upcomingBooking.checkInDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="mt-3 pt-3 border-t border-border grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-sm font-medium text-foreground tabular-nums">{property.knowledgeCompleteness}%</p>
            <p className="text-xs text-muted-foreground">Knowledge</p>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground tabular-nums">{property.aiConfidenceAvg}%</p>
            <p className="text-xs text-muted-foreground">Confidence</p>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground tabular-nums">{property.totalQuestions}</p>
            <p className="text-xs text-muted-foreground">Questions</p>
          </div>
        </div>
      </div>
    </div>
  )
}
