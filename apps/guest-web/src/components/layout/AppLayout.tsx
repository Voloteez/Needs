import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useRequireAuth } from '@/hooks/useAuth'
import { Skeleton } from '@/components/ui/skeleton'

export function AppLayout() {
  const { isLoading } = useRequireAuth()

  if (isLoading) {
    return (
      <div className="flex h-screen">
        {/* Sidebar skeleton */}
        <aside className="w-64 border-r bg-card p-4">
          <Skeleton className="h-8 w-24 mb-8" />
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </aside>
        {/* Content skeleton */}
        <main className="flex-1 p-8">
          <Skeleton className="h-8 w-48 mb-4" />
          <div className="grid gap-4 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto bg-muted/30">
        <Outlet />
      </main>
    </div>
  )
}
