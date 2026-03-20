import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useAuth, useRequireAuth } from '@/hooks/useAuth'
import { usePendingEscalationCount } from '@/hooks/useEscalations'
import { Skeleton } from '@/components/ui/skeleton'

/** D365 Sales Hub–style: top bar + expanded sidebar + main content */

const SIDEBAR_WIDTH = 200
const TOP_BAR_HEIGHT = 52

function TopBar() {
  const navigate = useNavigate()
  return (
    <header
      className="shrink-0 flex items-center justify-between px-4 bg-white border-b border-gray-200"
      style={{ height: TOP_BAR_HEIGHT }}
    >
      <div className="flex items-center gap-3 min-w-0" />
      <div className="flex items-center gap-1 shrink-0">
        <button type="button" className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 border border-gray-400" aria-label="Search">
          <SearchIcon />
        </button>
        <button type="button" onClick={() => navigate('/onboarding')} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 border border-gray-400" aria-label="Add">
          <PlusIcon />
        </button>
        <button type="button" onClick={() => navigate('/settings')} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 border border-gray-400" aria-label="Settings">
          <SettingsIcon />
        </button>
        <button type="button" className="w-9 h-9 rounded-full flex items-center justify-center overflow-hidden bg-[#E7F3FF] border border-[#0713FA]/30" aria-label="Profile">
          <UserIcon />
        </button>
      </div>
    </header>
  )
}

function SearchIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}
function PlusIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}
function SettingsIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}
function UserIcon() {
  return (
    <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function NavItem({
  to,
  icon,
  label,
  badge,
}: {
  to: string
  icon: React.ReactNode
  label: string
  badge?: number
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium transition-colors',
          isActive
            ? 'bg-[#E7F3FF] text-[#0713FA]'
            : 'text-gray-700 hover:bg-gray-200'
        )
      }
    >
      <span className="w-5 h-5 flex items-center justify-center shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
      {badge != null && badge > 0 && (
        <span className="ml-auto w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </NavLink>
  )
}

function SidebarBranding() {
  return (
    <div className="shrink-0 flex items-center px-3 py-3 text-gray-900">
      <img
        src="/logo.png"
        alt="Needs"
        className="h-12 w-auto max-w-full object-contain"
      />
    </div>
  )
}

function SalesHubSidebar() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const pendingCount = usePendingEscalationCount() ?? 0

  return (
    <aside
      className="shrink-0 flex flex-col bg-white border-r border-gray-200 overflow-y-auto"
      style={{ width: SIDEBAR_WIDTH }}
    >
      <SidebarBranding />
      <nav className="flex-1 py-2 px-1.5 flex flex-col gap-0.5 pt-3">
        <div className="px-2 mb-0.5">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Main</span>
        </div>
        <NavItem to="/dashboard" label="Dashboard" icon={<HomeIcon />} />
        <NavItem to="/onboarding" label="New Guide" icon={<PlusIcon />} />
        <div className="px-2 mt-3 mb-0.5">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Properties</span>
        </div>
        <NavItem to="/properties" label="Properties" icon={<BuildingIcon />} />
        <div className="px-2 mt-3 mb-0.5">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Alerts</span>
        </div>
        <NavItem to="/escalations" label="Escalations" icon={<AlertIcon />} badge={pendingCount} />
        <div className="px-2 mt-3 mb-0.5">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Settings</span>
        </div>
        <NavItem to="/settings" label="Settings" icon={<SettingsIcon />} />
      </nav>
      <div className="p-2 flex items-center justify-between shrink-0">
        <span className="text-sm font-semibold text-gray-800">Menu</span>
        <button type="button" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 border border-gray-400" aria-label="Collapse">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>
      <div className="p-1.5 border-t border-gray-200 bg-white">
        <button
          type="button"
          onClick={() => logout()}
          className="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-200 transition-colors"
        >
          <LogoutIcon />
          Logout
        </button>
      </div>
    </aside>
  )
}

function HomeIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  )
}
function BuildingIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m10.5-13.5V21M3.75 6.75h4.5m-4.5 3h4.5m-4.5 3h4.5m3-9h3m-2 0h-2m0 7h3" />
    </svg>
  )
}
function AlertIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
function LogoutIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
    </svg>
  )
}

export function SalesHubLayout() {
  const { isLoading } = useRequireAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex bg-[#E5E7EB]">
        <div className="shrink-0 flex flex-col bg-white border-r border-gray-200" style={{ width: SIDEBAR_WIDTH }}>
          <div className="h-[52px] shrink-0" />
          <Skeleton className="h-14 m-3 rounded-lg" />
          <div className="px-3 space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="flex-1 flex flex-col">
          <Skeleton className="h-[52px] rounded-none" />
          <div className="flex-1 p-6 bg-[#E5E7EB]">
            <Skeleton className="h-64 rounded-xl mb-4" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex bg-[#E5E7EB]">
      <SalesHubSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main className="flex-1 min-h-0 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
