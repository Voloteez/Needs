interface DashboardEmptyStateProps {
  onAdd: () => void
}

export function DashboardEmptyState({ onAdd }: DashboardEmptyStateProps) {
  return (
    <div className="text-center py-24 animate-in stagger-3">
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center mx-auto mb-6">
        <svg className="w-9 h-9 text-primary/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.25}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
        </svg>
      </div>
      <h3 className="font-bold text-foreground text-xl mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
        Create your first guide
      </h3>
      <p className="text-sm text-muted-foreground/60 max-w-sm mx-auto leading-relaxed mb-8">
        Add a property and we'll build a beautiful digital guide your guests will love.
      </p>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        New Guide
      </button>
    </div>
  )
}
