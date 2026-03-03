import { Routes, Route } from 'react-router-dom'
import { GuestGuidePage } from '@/pages/guide/GuestGuidePage'
import { GuestChatPage } from '@/pages/chat/GuestChatPage'
import { GuestRecommendationsPage } from '@/pages/recommendations/GuestRecommendationsPage'

function App() {
  return (
    <Routes>
      {/* Guest Routes - Guide is the main landing page */}
      <Route path="/:accessCode" element={<GuestGuidePage />} />
      <Route path="/:accessCode/chat" element={<GuestChatPage />} />
      <Route path="/:accessCode/recommendations" element={<GuestRecommendationsPage />} />

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-foreground mb-2">404</h1>
        <p className="text-muted-foreground">Page not found</p>
      </div>
    </div>
  )
}

export default App
