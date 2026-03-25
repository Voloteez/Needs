import { useAnalytics } from '@/hooks/useAnalytics'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export function AnalyticsPage() {
  const {
    overview,
    dailyMetrics,
    topQuestions,
    propertyPerformance,
    categoryBreakdown,
    isLoading,
  } = useAnalytics()

  return (
    <div className="min-h-full bg-gray-50">
      <div className="p-6 lg:p-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-xl font-semibold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your AI concierge performance across all properties.
          </p>
        </div>

        {/* Overview Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          {isLoading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="rounded-lg border border-border bg-card p-5">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-7 w-16 mb-2" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))
          ) : (
            <>
              <StatCard
                title="Total Questions"
                value={overview?.totalQuestions ?? 0}
                change={overview?.questionsChange ?? 0}
                subtitle="This month"
              />
              <StatCard
                title="AI Response Rate"
                value={`${overview?.aiResponseRate ?? 0}%`}
                change={overview?.aiResponseRateChange ?? 0}
                subtitle="Answered without escalation"
              />
              <StatCard
                title="Avg Confidence"
                value={`${overview?.avgConfidence ?? 0}%`}
                change={overview?.avgConfidenceChange ?? 0}
                subtitle="AI confidence score"
              />
              <StatCard
                title="Avg Response Time"
                value={`${overview?.avgResponseTime ?? 0}s`}
                change={overview?.responseTimeChange ?? 0}
                subtitle="Time to first response"
                invertChange
              />
            </>
          )}
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-2 mb-6">
          {/* Questions Over Time */}
          <div className="rounded-lg border border-border bg-card">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">Questions Over Time</h2>
              <p className="text-sm text-muted-foreground">Last 30 days</p>
            </div>
            <div className="p-5">
              {isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <SimpleLineChart data={dailyMetrics ?? []} />
              )}
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="rounded-lg border border-border bg-card">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">Questions by Category</h2>
              <p className="text-sm text-muted-foreground">Distribution this month</p>
            </div>
            <div className="p-5">
              {isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <CategoryChart data={categoryBreakdown ?? []} />
              )}
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top Questions */}
          <div className="rounded-lg border border-border bg-card">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">Top Questions</h2>
              <p className="text-sm text-muted-foreground">Most frequently asked</p>
            </div>
            <div className="divide-y divide-border">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <div key={i} className="px-5 py-3">
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                ))
              ) : (
                topQuestions?.slice(0, 6).map((q, i) => (
                  <div key={i} className="px-5 py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-foreground truncate">{q.question}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <CategoryBadge category={q.category} />
                        <span className="text-xs text-muted-foreground">
                          {formatTimeAgo(q.lastAsked)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-foreground tabular-nums">{q.count}</p>
                      <p className="text-xs text-muted-foreground">asks</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Property Performance */}
          <div className="rounded-lg border border-border bg-card">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">Property Performance</h2>
              <p className="text-sm text-muted-foreground">AI performance by property</p>
            </div>
            <div className="divide-y divide-border">
              {isLoading ? (
                [...Array(4)].map((_, i) => (
                  <div key={i} className="px-5 py-3">
                    <Skeleton className="h-4 w-32 mb-2" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                ))
              ) : (
                propertyPerformance?.map((p) => (
                  <div key={p.propertyId} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-foreground">{p.propertyName}</p>
                      <p className="text-xs text-muted-foreground">{p.questions} questions</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-muted-foreground">AI Rate</span>
                          <span className="font-medium text-foreground">{p.aiRate}%</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${p.aiRate}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Confidence</span>
                          <span className="font-medium text-foreground">{p.avgConfidence}%</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              p.avgConfidence >= 85 ? 'bg-primary' :
                              p.avgConfidence >= 70 ? 'bg-primary/70' : 'bg-red-500'
                            )}
                            style={{ width: `${p.avgConfidence}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Stat Card Component
function StatCard({
  title,
  value,
  change,
  subtitle,
  invertChange = false,
}: {
  title: string
  value: string | number
  change: number
  subtitle: string
  invertChange?: boolean
}) {
  const isPositive = invertChange ? change < 0 : change > 0
  const changeAbs = Math.abs(change)

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{title}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="text-2xl font-semibold text-foreground tabular-nums">{value}</p>
        {change !== 0 && (
          <span
            className={cn(
              'text-xs font-medium tabular-nums',
              isPositive ? 'text-primary' : 'text-red-500'
            )}
          >
            {isPositive ? '+' : '-'}{changeAbs}%
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
    </div>
  )
}

// Simple Line Chart Component
function SimpleLineChart({ data }: { data: { date: string; questions: number; aiAnswered: number }[] }) {
  if (!data.length) return null

  const maxValue = Math.max(...data.map((d) => d.questions)) * 1.1
  const width = 100
  const height = 48

  const points = data.map((d, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - (d.questions / maxValue) * height,
    aiY: height - (d.aiAnswered / maxValue) * height,
  }))

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const aiLinePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.aiY}`).join(' ')

  // Calculate totals
  const totalQuestions = data.reduce((sum, d) => sum + d.questions, 0)
  const totalAiAnswered = data.reduce((sum, d) => sum + d.aiAnswered, 0)

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48" preserveAspectRatio="none">
        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map((pct) => (
          <line
            key={pct}
            x1={0}
            y1={(pct / 100) * height}
            x2={width}
            y2={(pct / 100) * height}
            stroke="currentColor"
            strokeOpacity={0.1}
            strokeWidth={0.5}
          />
        ))}

        {/* AI Answered line */}
        <path
          d={aiLinePath}
          fill="none"
          stroke="hsl(142 71% 45%)"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Total questions line */}
        <path
          d={linePath}
          fill="none"
          stroke="hsl(240 6% 70%)"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-muted-foreground rounded" />
          <span className="text-xs text-muted-foreground">Total ({totalQuestions})</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-primary rounded" />
          <span className="text-xs text-muted-foreground">AI Answered ({totalAiAnswered})</span>
        </div>
      </div>
    </div>
  )
}

// Category Chart Component
function CategoryChart({ data }: { data: { category: string; count: number; percentage: number }[] }) {
  const colors = [
    'bg-primary',
    'bg-primary',
    'bg-primary/70',
    'bg-blue-500',
    'bg-purple-500',
  ]

  const total = data.reduce((sum, d) => sum + d.count, 0)

  return (
    <div className="space-y-3">
      {data.map((item, i) => (
        <div key={item.category}>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-foreground">{item.category}</span>
            <span className="text-muted-foreground tabular-nums">{item.count} ({item.percentage}%)</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full', colors[i % colors.length])}
              style={{ width: `${item.percentage}%` }}
            />
          </div>
        </div>
      ))}

      <div className="pt-2 text-center">
        <p className="text-xs text-muted-foreground">Total: {total} questions</p>
      </div>
    </div>
  )
}

// Category Badge
function CategoryBadge({ category }: { category: string }) {
  const variants: Record<string, 'default' | 'success' | 'warning' | 'info'> = {
    amenity: 'info',
    house_rules: 'warning',
    local: 'success',
    critical: 'default',
  }

  const labels: Record<string, string> = {
    amenity: 'Amenity',
    house_rules: 'Rules',
    local: 'Local',
    critical: 'Critical',
  }

  return (
    <Badge variant={variants[category] || 'secondary'} className="text-xs">
      {labels[category] || category}
    </Badge>
  )
}

// Time ago formatter
function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}
