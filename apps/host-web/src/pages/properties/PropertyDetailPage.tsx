import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { KnowledgeItemCard } from '@/components/property/KnowledgeItemCard'
import { KnowledgeGapCard } from '@/components/property/KnowledgeGapCard'
import { KnowledgeEditDialog } from '@/components/property/KnowledgeEditDialog'
import {
  useProperty,
  usePropertyStats,
  useKnowledgeItems,
  useKnowledgeGaps,
  useTogglePropertySelection,
  useTogglePropertyEnabled,
  useCreateKnowledgeItem,
  useUpdateKnowledgeItem,
  useDeleteKnowledgeItem,
  useResolveKnowledgeGap,
} from '@/hooks/useProperties'
import { cn } from '@/lib/utils'
import { CATEGORY_ORDER, getCategoryLabel } from '@/constants/knowledge'
import type { KnowledgeItem, KnowledgeGap } from '@/types'

type DialogMode = 'add' | 'edit' | 'resolve' | null

export function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const propertyId = id!

  const { data: property, isLoading: propertyLoading } = useProperty(propertyId)
  const { data: stats, isLoading: statsLoading } = usePropertyStats(propertyId)
  const { data: knowledgeItems, isLoading: itemsLoading } = useKnowledgeItems(propertyId)
  const { data: knowledgeGaps } = useKnowledgeGaps(propertyId)

  const toggleSelection = useTogglePropertySelection()
  const toggleEnabled = useTogglePropertyEnabled()
  const createItem = useCreateKnowledgeItem()
  const updateItem = useUpdateKnowledgeItem()
  const deleteItem = useDeleteKnowledgeItem()
  const resolveGap = useResolveKnowledgeGap()

  const [dialogMode, setDialogMode] = useState<DialogMode>(null)
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null)
  const [resolvingGap, setResolvingGap] = useState<KnowledgeGap | null>(null)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const openGaps = knowledgeGaps?.filter(g => !g.resolved) || []
  const unansweredItems = knowledgeItems?.filter(i => i.answer === null) || []

  const handleEditItem = (item: KnowledgeItem) => {
    setEditingItem(item)
    setDialogMode('edit')
  }

  const handleDeleteItem = async (item: KnowledgeItem) => {
    if (confirm('Are you sure you want to delete this knowledge item?')) {
      await deleteItem.mutateAsync({ propertyId, itemId: item.id })
    }
  }

  const handleResolveGap = (gap: KnowledgeGap) => {
    setResolvingGap(gap)
    setDialogMode('resolve')
  }

  const handleDialogSave = async (data: { question: string; answer: string; category: string }) => {
    if (dialogMode === 'add') {
      await createItem.mutateAsync({
        propertyId,
        data: { question: data.question, answer: data.answer, category: data.category }
      })
    } else if (dialogMode === 'edit' && editingItem) {
      await updateItem.mutateAsync({
        propertyId,
        itemId: editingItem.id,
        data: { answer: data.answer }
      })
    } else if (dialogMode === 'resolve' && resolvingGap) {
      await resolveGap.mutateAsync({
        propertyId,
        gapId: resolvingGap.id,
        answer: data.answer
      })
    }

    setDialogMode(null)
    setEditingItem(null)
    setResolvingGap(null)
  }

  const filteredItems = activeCategory
    ? knowledgeItems?.filter(i => i.category === activeCategory)
    : knowledgeItems

  const categories = CATEGORY_ORDER

  if (propertyLoading) {
    return (
      <div className="p-6">
        <Skeleton className="h-8 w-64 mb-2" />
        <Skeleton className="h-4 w-48 mb-8" />
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="p-6 text-center">
        <h1 className="text-2xl font-bold text-destructive">Property Not Found</h1>
        <Link to="/properties" className="text-primary hover:underline mt-4 inline-block">
          Back to Properties
        </Link>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <Link to="/properties" className="hover:text-foreground">
              Properties
            </Link>
            <span>/</span>
            <span>{property.displayName || property.name}</span>
          </div>
          <h1 className="text-3xl font-bold">{property.displayName || property.name}</h1>
          <p className="text-muted-foreground mt-1">
            {property.addressCity}, {property.addressCountry}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch
              id="property-selected"
              checked={property.isSelected}
              onCheckedChange={(checked) =>
                toggleSelection.mutate({ id: propertyId, isSelected: checked })
              }
              disabled={toggleSelection.isPending}
            />
            <label htmlFor="property-selected" className="text-sm cursor-pointer">
              Use with NEEDS
            </label>
          </div>

          {property.isSelected && (
            <div className="flex items-center gap-2">
              <Switch
                id="property-enabled"
                checked={property.isEnabled}
                onCheckedChange={(checked) =>
                  toggleEnabled.mutate({ id: propertyId, isEnabled: checked })
                }
                disabled={toggleEnabled.isPending}
              />
              <label htmlFor="property-enabled" className="text-sm cursor-pointer">
                Enabled
              </label>
            </div>
          )}

          <Badge variant={property.status === 'activated' ? 'success' : 'secondary'}>
            {property.status === 'activated' ? 'Active' : 'Setup Required'}
          </Badge>

          <Link to={`/properties/${propertyId}/guide`}>
            <Button variant="outline">
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              Edit Guide
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.completenessPercent || 0}%
            </div>
            <p className="text-sm text-muted-foreground">Knowledge Complete</p>
            <div className="h-2 bg-muted rounded-full mt-2 overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all',
                  (stats?.completenessPercent || 0) >= 80 ? 'bg-[#0713FA]' :
                  (stats?.completenessPercent || 0) >= 50 ? 'bg-[#E7F3FF]' :
                  'bg-[#FFDFD4]'
                )}
                style={{ width: `${stats?.completenessPercent || 0}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {statsLoading ? <Skeleton className="h-8 w-16" /> : `${stats?.requiredAnswered || 0}/${stats?.requiredItems || 0}`}
            </div>
            <p className="text-sm text-muted-foreground">Required Answered</p>
            {stats && !stats.canActivate && stats.requiredItems > 0 && (
              <p className="text-xs text-[#0713FA] mt-2">
                Answer all required to activate
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalKnowledgeItems || 0}
            </div>
            <p className="text-sm text-muted-foreground">Total Questions</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-[#0713FA]">
              {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.openGaps || 0}
            </div>
            <p className="text-sm text-muted-foreground">Guest Questions</p>
            {(stats?.openGaps || 0) > 0 && (
              <p className="text-xs text-[#0713FA] mt-2">
                Needs your attention
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Knowledge Gaps Alert */}
      {openGaps.length > 0 && (
        <Card className="mb-8 border-[#FFDFD4] bg-[#FFDFD4]/30">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <svg className="h-5 w-5 text-[#0713FA]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Guest Questions Need Answers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {openGaps.slice(0, 3).map((gap) => (
              <KnowledgeGapCard
                key={gap.id}
                gap={gap}
                onResolve={handleResolveGap}
              />
            ))}
            {openGaps.length > 3 && (
              <p className="text-sm text-muted-foreground text-center">
                +{openGaps.length - 3} more questions
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Knowledge Items */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Knowledge Base</CardTitle>
            <Button onClick={() => setDialogMode('add')}>
              <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add Question
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {/* Category filters */}
          <div className="flex gap-2 mb-4 flex-wrap">
            <Button
              variant={activeCategory === null ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveCategory(null)}
            >
              All
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat}
                variant={activeCategory === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveCategory(cat)}
              >
                {getCategoryLabel(cat)}
                {knowledgeItems && (
                  <span className="ml-1 opacity-60">
                    ({knowledgeItems.filter(i => i.category === cat).length})
                  </span>
                )}
              </Button>
            ))}
          </div>

          {/* Unanswered alert */}
          {unansweredItems.length > 0 && !activeCategory && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-orange-50 border border-orange-200 rounded-md">
              <svg className="h-4 w-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-sm text-orange-800">
                {unansweredItems.length} question{unansweredItems.length !== 1 ? 's' : ''} still need answers
              </span>
            </div>
          )}

          <Separator className="mb-4" />

          {/* Items list */}
          {itemsLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : filteredItems?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {activeCategory ? (
                <p>No questions in this category</p>
              ) : (
                <p>No knowledge items yet. Add your first question!</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems?.map((item) => (
                <KnowledgeItemCard
                  key={item.id}
                  item={item}
                  onEdit={handleEditItem}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <KnowledgeEditDialog
        open={dialogMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDialogMode(null)
            setEditingItem(null)
            setResolvingGap(null)
          }
        }}
        item={editingItem}
        gap={resolvingGap}
        onSave={handleDialogSave}
        isLoading={createItem.isPending || updateItem.isPending || resolveGap.isPending}
      />
    </div>
  )
}
