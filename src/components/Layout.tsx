import React, { useState, useRef, useEffect } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Layers,
  ShoppingBag,
  Truck,
  PieChart,
  Users,
  Tags,
  Settings,
  Activity,
  LogOut,
  Search,
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
  Info,
  Database,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useInventory } from '../context/InventoryContext'

export function BrandLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/40">
        <svg viewBox="0 0 28 24" className="h-5 w-5" fill="none">
          <path d="M2 20V4h5.2l7.6 10.2V4H20v16h-5.2L7.2 9.8V20H2z" fill="#00c86b" />
          <path d="M20 4h6l-6 8V4z" fill="#34d399" />
        </svg>
      </div>
      {!collapsed && (
        <span className="text-[15px] font-bold tracking-[0.14em] text-white">
          INVENTORY
        </span>
      )}
    </div>
  )
}

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Layers },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/shipping', label: 'Shipping', icon: Truck },
  { to: '/reports', label: 'Reports', icon: PieChart },
]

const SECONDARY_NAV = [
  { to: '/suppliers', label: 'Suppliers', icon: Users },
  { to: '/categories', label: 'Categories', icon: Tags },
]

const UTILITY_NAV = [
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/activity', label: 'Activity Log', icon: Activity },
]

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, signOut, isDemoMode } = useAuth()
  const {
    globalSearch,
    setGlobalSearch,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    toasts,
    dismissToast,
  } = useInventory()
  const navigate = useNavigate()
  const location = useLocation()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter((n) => !n.is_read).length

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      if (location.pathname === '/' || location.pathname === '/reports' || location.pathname === '/settings') {
        navigate('/products')
      }
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const renderNavLink = ({ to, label, icon: Icon }: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          isActive
            ? 'bg-gradient-to-r from-[#2c434b] to-[#23353b] text-white shadow-inner ring-1 ring-emerald-500/20'
            : 'text-slate-300/80 hover:bg-[#26383f] hover:text-white'
        } ${collapsed ? 'justify-center px-2' : ''}`
      }
      title={collapsed ? label : undefined}
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-[18px] w-[18px] shrink-0 transition ${
              isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
            }`}
          />
          {!collapsed && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  )

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#1f2e34] border-r border-[#2a3c43]">
      <div>
        <div className={`flex h-16 items-center border-b border-[#27383f] px-4 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <BrandLogo collapsed={collapsed} />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-5 space-y-1 px-3">
          {PRIMARY_NAV.map(renderNavLink)}
        </nav>

        <div className="mx-4 my-4 border-t border-[#2a3e46]" />

        <nav className="space-y-1 px-3">
          {SECONDARY_NAV.map(renderNavLink)}
        </nav>
      </div>

      <div className="border-t border-[#27383f] px-3 py-4 space-y-1">
        {UTILITY_NAV.map(renderNavLink)}
        <button
          type="button"
          onClick={handleLogout}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 ${
            collapsed ? 'justify-center px-2' : ''
          }`}
          title={collapsed ? 'Log Out' : undefined}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#11191d] text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`relative hidden shrink-0 transition-all duration-200 lg:block no-print ${
          collapsed ? 'w-[74px]' : 'w-[232px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="absolute -right-3 top-5 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-[#344b54] bg-[#1a272c] text-slate-300 shadow hover:border-emerald-500/50 hover:text-white"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full w-[250px]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#223238] bg-[#1a272c]/95 px-4 backdrop-blur lg:px-7 no-print">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-300 hover:bg-[#24353c] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search products, SKU, orders, tracking..."
                className="w-full rounded-xl border border-[#2c4048] bg-[#223238] py-2 pl-10 pr-8 text-sm text-slate-100 placeholder-slate-400 outline-none transition focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/settings"
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition sm:inline-flex ${
                isDemoMode
                  ? 'bg-amber-500/10 text-amber-300 ring-amber-500/30 hover:bg-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/30 hover:bg-emerald-500/20'
              }`}
            >
              <Database className="h-3 w-3" />
              {isDemoMode ? 'Demo Mode (NGN)' : 'Supabase Live'}
            </NavLink>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl border border-[#2b3f47] bg-[#213137] p-2 text-slate-200 transition hover:border-emerald-500/40 hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#00c86b] px-1 text-[10px] font-bold text-[#072115]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#25363d] px-4 py-3">
                    <span className="text-sm font-semibold text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-[#223238] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-400">No alerts yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id)
                            setNotifOpen(false)
                            if (n.type === 'new_order') navigate('/orders')
                            else if (n.type === 'shipment') navigate('/shipping')
                            else navigate('/products')
                          }}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#203036] ${
                            n.is_read ? 'opacity-65' : ''
                          }`}
                        >
                          <span
                            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                              n.type === 'out_of_stock'
                                ? 'bg-rose-400'
                                : n.type === 'low_stock'
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-100">{n.title}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{n.message}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-full border border-[#2b3f47] bg-[#213137] p-0.5 pr-3 transition hover:border-emerald-500/40"
              >
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.full_name}
                    className="h-8 w-8 rounded-full object-cover ring-1 ring-emerald-500/40"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300">
                    {(user?.full_name || 'A').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="hidden text-left sm:block">
                  <p className="max-w-[110px] truncate text-xs font-semibold text-white leading-tight">
                    {user?.full_name}
                  </p>
                  <p className="text-[10px] capitalize text-emerald-400 leading-tight">{user?.role}</p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-[#2b3f47] bg-[#182328] p-1.5 shadow-2xl">
                  <div className="border-b border-[#24343b] px-3 py-2 mb-1">
                    <p className="truncate text-xs font-semibold text-white">{user?.full_name}</p>
                    <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
                  </div>
                  <NavLink
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-[#24353c]"
                  >
                    <Settings className="h-3.5 w-3.5" /> Store Settings
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page View */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-7">
          {children}
        </main>
      </div>

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur ${
              t.type === 'error'
                ? 'border-rose-500/40 bg-[#27181b]/95 text-rose-200'
                : t.type === 'info'
                  ? 'border-sky-500/40 bg-[#17242c]/95 text-sky-200'
                  : 'border-emerald-500/40 bg-[#142620]/95 text-emerald-200'
            }`}
          >
            {t.type === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            ) : t.type === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-sky-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="ml-2 text-slate-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
