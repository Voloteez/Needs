import { NavLink, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { usePendingEscalationCount } from '@/hooks/useEscalations'

export function IconSidebar() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const pendingCount = usePendingEscalationCount()
  return (
    <div className="group/sidebar w-16 hover:w-48 shrink-0 flex flex-col py-5 gap-6 transition-all duration-300 overflow-hidden z-10" style={{ background: 'linear-gradient(180deg, #FCFBF8 0%, #F5F0F8 100%)' }}>
      {/* Logo — icon always visible; "NEEDS" text only when sidebar expanded */}
      <div className="px-3">
        <button
          onClick={() => navigate('/dashboard')}
          className="h-10 rounded-xl flex items-center gap-3 px-2.5 whitespace-nowrap transition-colors"
        >
          <img src="/logo-icon.png" alt="NEEDS" className="h-6 w-6 shrink-0" />
          <span className="text-[15px] font-bold text-[#1a1a2e] tracking-tight opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">NEEDS</span>
        </button>
      </div>

      {/* Top nav icons */}
      <div className="flex flex-col gap-1 px-3">
        {/* Dashboard */}
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            cn(
              'h-10 rounded-xl flex items-center gap-3 px-2.5 whitespace-nowrap transition-colors',
              isActive
                ? 'bg-[#EDE9FE] text-[#6D28D9]'
                : 'bg-[#F5F3FF] text-[#6B7280] hover:bg-[#EDE9FE] hover:text-[#5B21B6]',
            )
          }
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
          <span className="text-[13px] font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">Dashboard</span>
        </NavLink>

        {/* New Guide */}
        <NavLink
          to="/onboarding"
          className={({ isActive }) =>
            cn(
              'h-10 rounded-xl flex items-center gap-3 px-2.5 whitespace-nowrap transition-colors',
              isActive
                ? 'bg-[#EDE9FE] text-[#6D28D9]'
                : 'bg-[#F5F3FF] text-[#6B7280] hover:bg-[#EDE9FE] hover:text-[#5B21B6]',
            )
          }
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <span className="text-[13px] font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">New Guide</span>
        </NavLink>

        {/* Escalations */}
        <NavLink
          to="/escalations"
          className={({ isActive }) =>
            cn(
              'h-10 rounded-xl flex items-center gap-3 px-2.5 whitespace-nowrap transition-colors relative',
              isActive
                ? 'bg-[#EDE9FE] text-[#6D28D9]'
                : 'bg-[#F5F3FF] text-[#6B7280] hover:bg-[#EDE9FE] hover:text-[#5B21B6]',
            )
          }
        >
          <div className="relative shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
            )}
          </div>
          <span className="text-[13px] font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">Escalations</span>
        </NavLink>

        {/* Settings */}
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              'h-10 rounded-xl flex items-center gap-3 px-2.5 whitespace-nowrap transition-colors',
              isActive
                ? 'bg-[#EDE9FE] text-[#6D28D9]'
                : 'bg-[#F5F3FF] text-[#6B7280] hover:bg-[#EDE9FE] hover:text-[#5B21B6]',
            )
          }
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-[13px] font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">Settings</span>
        </NavLink>

      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Footer */}
      <div className="flex flex-col gap-1 px-3">
        <div className="mx-2.5 h-px bg-[#e5e7eb] mb-2" />
        {/* Logout */}
        <button
          onClick={() => logout()}
          className="h-10 rounded-xl bg-[#f3f4f6] text-[#98a2b3] hover:bg-red-50 hover:text-red-500 flex items-center gap-3 px-2.5 whitespace-nowrap transition-colors"
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
          </svg>
          <span className="text-[13px] font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">Logout</span>
        </button>
      </div>
    </div>
  )
}

// Keep backward compat export names
export const TopNav = IconSidebar
export const Sidebar = IconSidebar
