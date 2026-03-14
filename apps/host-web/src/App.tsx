import { Component, type ReactNode } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { OAuthCallbackPage } from '@/pages/auth/OAuthCallbackPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { PropertiesPage } from '@/pages/properties/PropertiesPage'
import { PropertyDetailPage } from '@/pages/properties/PropertyDetailPage'
import { HostGuidePage } from '@/pages/properties/guide/HostGuidePage'
import { GuidesPage } from '@/pages/guides/GuidesPage'
import { EscalationsPage } from '@/pages/escalations/EscalationsPage'
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { OnboardingPage } from '@/pages/onboarding/OnboardingPage'

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidCatch(error: Error) { console.error('APP CRASH:', error) }
  render() {
    if (this.state.error) return (
      <div style={{ padding: 40, fontFamily: 'monospace' }}>
        <h1 style={{ color: 'red' }}>Dashboard crashed!</h1>
        <pre style={{ whiteSpace: 'pre-wrap', marginTop: 16 }}>{this.state.error.message}</pre>
        <pre style={{ whiteSpace: 'pre-wrap', marginTop: 8, fontSize: 12, color: '#666' }}>{this.state.error.stack}</pre>
        <button onClick={() => this.setState({ error: null })} style={{ marginTop: 16, padding: '8px 16px' }}>Retry</button>
      </div>
    )
    return this.props.children
  }
}

function App() {
  return (
    <ErrorBoundary>
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
      <Route path="/auth/hospitable/callback" element={<OAuthCallbackPage />} />

      {/* Protected routes (all share the icon sidebar) */}
      <Route element={<AppLayout />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/properties/:id" element={<PropertyDetailPage />} />
        <Route path="/properties/:id/questions" element={<PlaceholderPage title="Questions" />} />
        <Route path="/properties/:id/guide" element={<HostGuidePage />} />
        <Route path="/guides" element={<GuidesPage />} />
        <Route path="/escalations" element={<EscalationsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Landing & Redirects */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/host" element={<Navigate to="/dashboard" replace />} />

      {/* 404 */}
      <Route path="*" element={<PlaceholderPage title="404 - Not Found" />} />
    </Routes>
    </ErrorBoundary>
  )
}

// Temporary placeholder components - replace with real pages
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <p className="text-muted-foreground mt-2">This page is under construction</p>
      </div>
    </div>
  )
}

export default App
