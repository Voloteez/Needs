import { useState, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useRecommendations } from '@/hooks/useRecommendations'
import { useChat } from '@/hooks/useChat'
import { SvgIcon, categoryIconName } from '@/utils/icons'
import type { Recommendation, RecommendationCategory, Coordinates, RecommendationsData } from '@/types/recommendations'

// Helper to generate Google Maps directions URL
function getDirectionsUrl(from: Coordinates, to: Coordinates): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=walking`
}


function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`w-3.5 h-3.5 ${star <= Math.round(rating) ? 'text-amber-400' : 'text-gray-200'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className="text-xs text-muted-foreground ml-1">
        {rating.toFixed(1)}
      </span>
    </div>
  )
}

function PriceLevel({ level }: { level?: 1 | 2 | 3 | 4 }) {
  if (!level) return null
  return (
    <span className="text-xs text-muted-foreground">
      {'€'.repeat(level)}
      <span className="text-gray-200">{'€'.repeat(4 - level)}</span>
    </span>
  )
}

function DistanceBadge({ distance }: { distance: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
      {distance}
    </span>
  )
}

function FeaturedBadge() {
  return (
    <span className="absolute top-3 left-3 inline-flex items-center gap-1 text-xs font-medium bg-gradient-to-r from-amber-500 to-orange-500 text-white px-2.5 py-1 rounded-full shadow-lg">
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
      Host Pick
    </span>
  )
}

function HostNote({ note }: { note: string }) {
  return (
    <div className="mt-3 p-3 bg-gradient-to-r from-primary/5 to-primary/10 rounded-xl border border-primary/20">
      <div className="flex gap-2">
        <svg className="w-5 h-5 text-primary shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
          </svg>
        <div>
          <p className="text-xs font-medium text-primary mb-0.5">Host tip</p>
          <p className="text-sm text-foreground/80">{note}</p>
        </div>
      </div>
    </div>
  )
}

function RecommendationCard({ rec, expanded, onToggle, propertyCoordinates }: {
  rec: Recommendation
  expanded: boolean
  onToggle: () => void
  propertyCoordinates: Coordinates
}) {
  const directionsUrl = getDirectionsUrl(propertyCoordinates, rec.coordinates)

  return (
    <div
      className={`group relative bg-white rounded-2xl border border-slate-100 overflow-hidden transition-all duration-300 ${
        expanded ? 'shadow-xl ring-2 ring-primary/20' : 'shadow-sm hover:shadow-md'
      }`}
    >
      {rec.isFeatured && <FeaturedBadge />}

      {/* Image */}
      {rec.photoUrl && (
        <div className="aspect-[16/10] overflow-hidden">
          <img
            src={rec.photoUrl}
            alt={rec.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-foreground leading-tight">{rec.name}</h3>
          <DistanceBadge distance={rec.distance} />
        </div>

        <div className="flex items-center gap-3 mb-2">
          <StarRating rating={rec.rating} />
          <span className="text-xs text-muted-foreground">
            ({rec.reviewCount.toLocaleString()})
          </span>
          <PriceLevel level={rec.priceLevel} />
        </div>

        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
          {rec.description}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {rec.tags.slice(0, 3).map(tag => (
            <span
              key={tag}
              className="text-xs px-2 py-0.5 bg-slate-50 text-slate-500 rounded-full"
            >
              {tag.replace(/-/g, ' ')}
            </span>
          ))}
        </div>

        {/* Go There Button - Always visible */}
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-2.5 rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 transition-all shadow-sm hover:shadow-md mb-3"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Go there
        </a>

        {/* Expandable details */}
        {expanded && (
          <div className="pt-3 border-t border-slate-100 space-y-2 animate-in slide-in-from-top-2">
            <div className="flex items-start gap-2 text-sm">
              <svg className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="text-muted-foreground">{rec.address}</span>
            </div>

            {rec.hours && (
              <div className="flex items-start gap-2 text-sm">
                <svg className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-muted-foreground">{rec.hours}</span>
              </div>
            )}

            {rec.phone && (
              <div className="flex items-start gap-2 text-sm">
                <svg className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <a href={`tel:${rec.phone}`} className="text-primary hover:underline">{rec.phone}</a>
              </div>
            )}

            {rec.website && (
              <div className="flex items-start gap-2 text-sm">
                <svg className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
                <a
                  href={`https://${rec.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {rec.website}
                </a>
              </div>
            )}
          </div>
        )}

        {rec.hostNote && expanded && <HostNote note={rec.hostNote} />}

        {/* Toggle button */}
        <button
          onClick={onToggle}
          className="mt-3 w-full flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          {expanded ? (
            <>
              Show less
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </>
          ) : (
            <>
              More info
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

function CategorySection({
  category,
  label,
  icon,
  recommendations,
  expandedId,
  onToggle,
  propertyCoordinates,
}: {
  category: RecommendationCategory
  label: string
  icon: string
  recommendations: Recommendation[]
  expandedId: string | null
  onToggle: (id: string) => void
  propertyCoordinates: Coordinates
}) {
  return (
    <section className="mb-10" id={category}>
      <div className="flex items-center gap-3 mb-4">
        <SvgIcon name={categoryIconName(icon)} size={24} color="#6B7280" />
        <h2 className="text-xl font-bold text-foreground">{label}</h2>
        <span className="text-sm text-muted-foreground bg-slate-100 px-2 py-0.5 rounded-full">
          {recommendations.length}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations.map(rec => (
          <RecommendationCard
            key={rec.id}
            rec={rec}
            expanded={expandedId === rec.id}
            onToggle={() => onToggle(rec.id)}
            propertyCoordinates={propertyCoordinates}
          />
        ))}
      </div>
    </section>
  )
}

// Interactive Map Component
function InteractiveMap({
  recommendations,
  propertyCoordinates,
  propertyName,
  selectedId,
  onSelect,
}: {
  recommendations: RecommendationsData
  propertyCoordinates: Coordinates
  propertyName: string
  selectedId: string | null
  onSelect: (id: string | null) => void
}) {
  // Get all recommendations flattened
  const allRecs = useMemo(() => {
    return recommendations.categories.flatMap(cat => cat.recommendations)
  }, [recommendations])

  // Create Google Maps embed URL with all locations
  const mapUrl = useMemo(() => {
    // Using Google Maps embed with place search centered on property
    return `https://www.google.com/maps/embed/v1/view?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&center=${propertyCoordinates.lat},${propertyCoordinates.lng}&zoom=15`
  }, [propertyCoordinates])

  // Open full map with all locations
  const openFullMap = () => {
    const baseUrl = `https://www.google.com/maps/search/?api=1&query=${propertyCoordinates.lat},${propertyCoordinates.lng}`
    window.open(baseUrl, '_blank')
  }

  return (
    <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200 mb-6">
      {/* Map */}
      <div className="aspect-[16/9] sm:aspect-[21/9] bg-slate-100 relative">
        <iframe
          src={mapUrl}
          className="w-full h-full border-0"
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title="Map of recommendations"
        />

        {/* Property marker overlay indicator */}
        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
          <span className="text-sm font-medium">{propertyName}</span>
        </div>
      </div>

      {/* Scrollable location chips */}
      <div className="bg-white p-3 border-t">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {allRecs.slice(0, 8).map(rec => (
            <button
              key={rec.id}
              onClick={() => {
                onSelect(rec.id)
                // Scroll to the recommendation
                const element = document.getElementById(rec.category)
                if (element) {
                  element.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                selectedId === rec.id
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-current opacity-60" />
              <span>{rec.name}</span>
            </button>
          ))}
          <button
            onClick={openFullMap}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Open Maps
          </button>
        </div>
      </div>
    </div>
  )
}

function CategoryNav({
  categories,
  activeCategory,
  onSelect,
}: {
  categories: Array<{ category: RecommendationCategory; label: string; icon: string }>
  activeCategory: RecommendationCategory | null
  onSelect: (cat: RecommendationCategory) => void
}) {
  return (
    <div className="sticky top-[73px] z-10 bg-background/95 backdrop-blur-sm border-b -mx-4 px-4 py-3 mb-6 overflow-x-auto scrollbar-hide">
      <div className="flex gap-2 min-w-max">
        {categories.map(cat => (
          <button
            key={cat.category}
            onClick={() => onSelect(cat.category)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              activeCategory === cat.category
                ? 'bg-primary text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <SvgIcon name={categoryIconName(cat.icon)} size={16} color="currentColor" />
            <span>{cat.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function GuestRecommendationsPage() {
  const { accessCode } = useParams<{ accessCode: string }>()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState<RecommendationCategory | null>(null)

  const { isLoadingContext, contextError } = useChat(accessCode || '')
  const { data: recommendations, isLoading: isLoadingRecs, error: recsError } = useRecommendations(accessCode || '')

  const handleToggle = (id: string) => {
    setExpandedId(prev => prev === id ? null : id)
  }

  const handleCategorySelect = (cat: RecommendationCategory) => {
    setActiveCategory(cat)
    const element = document.getElementById(cat)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // Error state
  if (contextError || recsError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold mb-2">Recommendations Not Available</h1>
          <p className="text-muted-foreground mb-4">
            We couldn't load the local recommendations. Please try again later.
          </p>
          <Link
            to={`/${accessCode}`}
            className="text-primary hover:underline"
          >
            ← Back to chat
          </Link>
        </div>
      </div>
    )
  }

  // Loading state
  if (isLoadingContext || isLoadingRecs) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="border-b p-4">
          <Skeleton className="h-12 w-48" />
        </div>
        <div className="p-4 space-y-6 max-w-5xl mx-auto">
          <Skeleton className="h-10 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Skeleton key={i} className="h-72 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur-sm">
        <div className="flex items-center gap-4 p-4 max-w-5xl mx-auto">
          <Link
            to={`/${accessCode}`}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>

          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg">Local Guide</h1>
            <p className="text-sm text-muted-foreground truncate">
              {recommendations?.propertyName} · {recommendations?.propertyCity}
            </p>
          </div>

          <Link
            to={`/${accessCode}`}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 transition-colors"
          >
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </Link>
        </div>
      </header>

      {/* Hero section */}
      <div className="bg-gradient-to-br from-primary/5 via-primary/10 to-transparent py-8 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 mb-4 shadow-sm">
            <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            <span className="font-medium text-foreground">{recommendations?.propertyCity}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            Discover the neighborhood
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Hand-picked recommendations from your host to make your stay unforgettable
          </p>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 pb-8">
        {recommendations?.categories && (
          <>
            {/* Interactive Map */}
            <InteractiveMap
              recommendations={recommendations}
              propertyCoordinates={recommendations.propertyCoordinates}
              propertyName={recommendations.propertyName}
              selectedId={expandedId}
              onSelect={setExpandedId}
            />

            <CategoryNav
              categories={recommendations.categories}
              activeCategory={activeCategory}
              onSelect={handleCategorySelect}
            />

            {recommendations.categories.map(cat => (
              <CategorySection
                key={cat.category}
                category={cat.category}
                label={cat.label}
                icon={cat.icon}
                recommendations={cat.recommendations}
                expandedId={expandedId}
                onToggle={handleToggle}
                propertyCoordinates={recommendations.propertyCoordinates}
              />
            ))}
          </>
        )}
      </main>

      {/* Floating chat button */}
      <Link
        to={`/${accessCode}`}
        className="fixed bottom-6 right-6 flex items-center gap-2 bg-primary text-white px-5 py-3 rounded-full shadow-lg hover:shadow-xl hover:bg-primary/90 transition-all"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        <span className="font-medium">Ask AI</span>
      </Link>
    </div>
  )
}
