import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  description?: string
  trend?: {
    value: number
    isPositive: boolean
  }
  icon?: React.ReactNode
  className?: string
}

export function StatCard({
  title,
  value,
  description,
  trend,
  icon,
  className,
}: StatCardProps) {
  return (
    <div className={cn('rounded-lg border border-border bg-card p-5', className)}>
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        {icon && (
          <div className="text-muted-foreground">{icon}</div>
        )}
      </div>

      <div className="mt-2">
        <p className="text-2xl font-semibold text-foreground tabular-nums">{value}</p>
      </div>

      {(trend || description) && (
        <div className="mt-1">
          {trend ? (
            <p className="text-sm">
              <span
                className={cn(
                  'font-medium tabular-nums',
                  trend.isPositive ? 'text-emerald-600' : 'text-red-500'
                )}
              >
                {trend.isPositive ? '+' : ''}{trend.value}%
              </span>
              <span className="text-muted-foreground ml-1">from last month</span>
            </p>
          ) : description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
      )}
    </div>
  )
}
