import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useDashboard } from '@/hooks/useDashboard'
import {
  EscalationBanner,
  DashboardEmptyState,
  MyWorkList,
  DetailPanel,
} from '@/components/dashboard'
import type { PropertyWithGuide } from '@/types'

export function DashboardPage() {
  const navigate = useNavigate()
  const { properties, escalations, resolvedEscalations, isLoadingProperties, isLoadingEscalations } = useDashboard()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const effectiveSelectedId = selectedId ?? properties?.[0]?.id ?? null
  const selectedProperty = properties?.find((p) => p.id === effectiveSelectedId) ?? properties?.[0] ?? null

  const propertyEscalations = [
    ...(escalations ?? []),
    ...(resolvedEscalations ?? []),
  ]
    .filter((e) => e.propertyId === selectedProperty?.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6)

  return (
    <div className="min-h-full h-full flex flex-col bg-[#E5E7EB]">
      {!isLoadingEscalations && escalations && escalations.length > 0 && (
        <div className="shrink-0 px-4 pt-4">
          <EscalationBanner escalations={escalations} onViewAll={() => navigate('/escalations')} />
        </div>
      )}

      {isLoadingProperties ? (
        <div className="flex flex-1 min-h-0 gap-px pt-0 pl-0 pr-4 pb-4">
          <div className="w-[320px] max-w-[28%] shrink-0 rounded-xl border border-gray-200 bg-[#F3F4F6] overflow-hidden">
            <Skeleton className="h-14 m-4 rounded-lg" />
            <div className="px-4 space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          </div>
          <div className="flex-1 min-w-0 rounded-xl border border-gray-200 bg-white overflow-hidden">
            <Skeleton className="h-12 m-4 rounded-lg" />
            <Skeleton className="h-48 m-4 rounded-xl" />
          </div>
        </div>
      ) : properties && properties.length > 0 ? (
        <div className="flex flex-1 min-h-0 gap-px pt-0 pl-0 pr-4 pb-4">
          <div className="w-[320px] max-w-[28%] shrink-0 rounded-xl border border-gray-200 bg-[#F3F4F6] overflow-hidden shadow-sm">
            <MyWorkList
              properties={properties}
              selectedId={effectiveSelectedId}
              onSelect={(id) => setSelectedId(id)}
            />
          </div>
          <div className="flex-1 min-w-0 rounded-xl border border-gray-200 overflow-hidden shadow-sm bg-[#F3F4F6]">
            {selectedProperty ? (
              <DetailPanel
                property={selectedProperty}
                escalations={propertyEscalations}
                onOpenGuide={() => navigate(`/properties/${selectedProperty.id}/guide`)}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500 text-sm">Select a property</div>
            )}
          </div>
        </div>
      ) : (
        <div className="min-h-full flex items-center justify-center p-8 bg-[#E5E7EB]">
          <DashboardEmptyState onAdd={() => navigate('/onboarding')} />
        </div>
      )}
    </div>
  )
}
