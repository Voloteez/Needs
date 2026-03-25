import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export function LoginPage() {
  const { host, isAuthenticated, isLoading, emailLogin, logout, isLoggingIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!email || !password) {
      setError('Please fill in all fields')
      return
    }

    const result = await emailLogin(email, password)
    if (result.success) {
      navigate('/dashboard', { replace: true })
    } else {
      setError(result.error || 'Login failed')
    }
  }

  const bgLayerStyle = {
    position: 'fixed' as const,
    inset: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#e8eef4',
    backgroundImage: 'url(/blabla.jpeg)',
    backgroundSize: '125% 125%',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    zIndex: 0,
  }

  const contentWrapStyle = {
    position: 'relative' as const,
    zIndex: 1,
    minHeight: '100vh',
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0 1rem',
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ position: 'relative' }}>
        <div style={bgLayerStyle} aria-hidden />
        <div style={contentWrapStyle}>
          <div className="w-6 h-6 border-2 border-[#d0d5dd] border-t-[#455CFF] rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  if (isAuthenticated && host) {
    return (
      <div className="min-h-screen" style={{ position: 'relative' }}>
        <div style={bgLayerStyle} aria-hidden />
        <div style={contentWrapStyle}>
        <div className="relative w-full max-w-md bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-[#1a1a2e]/5 border border-white/60 p-8">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-2">
              <img src="/logo-icon.png" alt="" className="h-9 w-9" />
              <h1 className="text-2xl font-bold text-[#1a1a2e] tracking-tight">NEEDS</h1>
            </div>
            <p className="text-[#667085]">You're already signed in</p>
          </div>

          <div className="p-4 bg-[#f5f5f7] rounded-xl border border-[#eaecf0] mb-6 text-center">
            <p className="text-sm text-[#98a2b3]">Signed in as</p>
            <p className="text-lg font-medium text-[#1a1a2e]">{host.name}</p>
            <p className="text-sm text-[#667085]">{host.email}</p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => navigate('/dashboard', { replace: true })}
              className="w-full h-12 bg-[#455CFF] hover:bg-[#3548DB] text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#455CFF]/20 hover:shadow-xl hover:shadow-[#455CFF]/30"
            >
              Continue
            </button>
            <button
              onClick={() => logout()}
              className="w-full h-12 bg-white hover:bg-[#f9fafb] border border-[#eaecf0] rounded-xl font-medium text-[#667085] transition-all flex items-center justify-center gap-2 hover:border-[#d0d5dd]"
            >
              Sign in with a different account
            </button>
          </div>
        </div>
      </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen" style={{ position: 'relative' }}>
      <div style={bgLayerStyle} aria-hidden />
      <div style={contentWrapStyle}>
      {/* Glass panel */}
      <div className="relative w-full max-w-md bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-[#1a1a2e]/5 border border-white/60 p-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <img src="/logo-icon.png" alt="" className="h-9 w-9" />
            <h1 className="text-2xl font-bold text-[#1a1a2e] tracking-tight">NEEDS</h1>
          </div>
          <p className="text-[#667085]">Sign in to your account</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#1a1a2e] mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoggingIn}
              className="w-full h-12 px-4 bg-white/80 border border-[#eaecf0] rounded-xl text-[#1a1a2e] placeholder:text-[#98a2b3] focus:outline-none focus:ring-2 focus:ring-[#455CFF]/20 focus:border-[#455CFF] disabled:opacity-50 transition-all"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[#1a1a2e] mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoggingIn}
              className="w-full h-12 px-4 bg-white/80 border border-[#eaecf0] rounded-xl text-[#1a1a2e] placeholder:text-[#98a2b3] focus:outline-none focus:ring-2 focus:ring-[#455CFF]/20 focus:border-[#455CFF] disabled:opacity-50 transition-all"
              placeholder="Your password"
              autoComplete="current-password"
            />
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-sm text-[#667085] hover:text-[#455CFF] transition-colors">
              Forgot password?
            </Link>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full h-12 bg-[#455CFF] hover:bg-[#3548DB] text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-[#455CFF]/20 hover:shadow-xl hover:shadow-[#455CFF]/30"
          >
            {isLoggingIn ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        {/* Sign up link */}
        <p className="text-center text-[#667085] mt-8">
          Don't have an account?{' '}
          <Link to="/register" className="text-[#455CFF] font-medium hover:text-[#3548DB] transition-colors">
            Sign up
          </Link>
        </p>

        {/* Demo credentials */}
        <div className="mt-6 p-4 bg-[#f5f5f7] rounded-xl border border-[#eaecf0]">
          <p className="text-xs font-medium text-[#98a2b3] mb-2">Demo accounts</p>
          <div className="space-y-1.5 text-xs text-[#667085]">
            <button
              type="button"
              onClick={() => { setEmail('gaspard@needs.ai'); setPassword('Needs2026!') }}
              className="w-full text-left hover:text-[#1a1a2e] transition-colors flex justify-between"
            >
              <span className="font-medium text-[#1a1a2e]">Existing host</span>
              <span>gaspard@needs.ai</span>
            </button>
            <button
              type="button"
              onClick={() => { setEmail('new@needs.ai'); setPassword('Needs2026!') }}
              className="w-full text-left hover:text-[#1a1a2e] transition-colors flex justify-between"
            >
              <span className="font-medium text-[#1a1a2e]">New customer</span>
              <span>new@needs.ai</span>
            </button>
            <p className="text-[#98a2b3] pt-1">Password: Needs2026!</p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-[#eaecf0]">
          <div className="flex items-center justify-center gap-4 text-xs text-[#98a2b3]">
            <a href="#" className="hover:text-[#667085] transition-colors">
              Privacy Policy
            </a>
            <span>·</span>
            <a href="#" className="hover:text-[#667085] transition-colors">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}
