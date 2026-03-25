import { useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  EscalationCard,
  EscalationDetailPanel,
  ResolveDialog,
} from '@/components/escalations'
import { useEscalations, useEscalationStats, useResolveEscalation } from '@/hooks/useEscalations'
import type { EscalationStatus } from '@/types'

type FilterTab = 'all' | EscalationStatus

export function EscalationsPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false)

  // Fetch data
  const { data: stats, isLoading: isLoadingStats } = useEscalationStats()
  const statusFilter = activeTab === 'all' ? undefined : activeTab
  const { data: escalations, isLoading: isLoadingEscalations } = useEscalations(statusFilter)
  const resolveEscalation = useResolveEscalation()

  // Find selected escalation
  const selectedEscalation = escalations?.find((e) => e.id === selectedId) || null

  // Handle resolve
  const handleResolve = () => {
    setResolveDialogOpen(true)
  }

  const handleResolveSubmit = async (data: Parameters<typeof resolveEscalation.mutateAsync>[0]['data']) => {
    if (!selectedId) return

    try {
      await resolveEscalation.mutateAsync({ id: selectedId, data })
      setResolveDialogOpen(false)
    } catch (error) {
      console.error('Failed to resolve escalation:', error)
    }
  }

  // Tab counts
  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: stats?.total ?? 0 },
    { key: 'pending', label: 'Pending', count: stats?.pending ?? 0 },
    { key: 'resolved', label: 'Resolved', count: stats?.resolved ?? 0 },
  ]

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b">
        <h1 className="text-2xl font-bold">Escalations</h1>
        <p className="text-muted-foreground mt-1">
          Questions that need your attention
        </p>

        {/* Filter tabs */}
        <div className="flex gap-2 mt-4">
          {tabs.map((tab) => (
            <Button
              key={tab.key}
              variant={activeTab === tab.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
              {!isLoadingStats && (
                <span
                  className={cn(
                    'ml-2 text-xs px-1.5 py-0.5 rounded-full',
                    activeTab === tab.key
                      ? 'bg-primary-foreground/20'
                      : 'bg-muted'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </Button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left panel - List */}
        <div className="w-full md:w-1/3 lg:w-1/4 border-r overflow-y-auto p-4">
          {isLoadingEscalations ? (
            <div className="space-y-3">
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
            </div>
          ) : escalations?.length === 0 ? (
            <div className="text-center py-8">
              <svg
                className="mx-auto h-12 w-12 text-muted-foreground/50"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="mt-2 text-muted-foreground">
                {activeTab === 'pending'
                  ? 'No pending escalations'
                  : 'No escalations found'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {escalations?.map((escalation) => (
                <EscalationCard
                  key={escalation.id}
                  escalation={escalation}
                  isSelected={selectedId === escalation.id}
                  onClick={() => setSelectedId(escalation.id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right panel - Detail */}
        <div className="hidden md:block flex-1 p-4 bg-muted/20">
          <EscalationDetailPanel
            escalation={selectedEscalation}
            onResolve={handleResolve}
            isResolving={resolveEscalation.isPending}
          />
        </div>
      </div>

      {/* Resolve Dialog */}
      <ResolveDialog
        open={resolveDialogOpen}
        onOpenChange={setResolveDialogOpen}
        escalation={selectedEscalation}
        onResolve={handleResolveSubmit}
        isLoading={resolveEscalation.isPending}
      />
    </div>
  )
}
