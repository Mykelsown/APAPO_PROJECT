import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useTheme } from '../context/useTheme'
import { ApapoLogo } from './ApapoLogo'
import { ErrorBoundary } from './ErrorBoundary'
import { PageFallback } from './PageFallback'
import { cx } from './ui'

interface NavItemDef {
  to: string
  aliases?: string[]
  label: string
  shortLabel: string
  icon: (active: boolean) => React.ReactNode
}

const navItems: NavItemDef[] = [
  {
    to: '/',
    aliases: ['/dashboard'],
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: (active) => (
      <svg className="size-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    to: '/pay',
    label: 'Split-Pay',
    shortLabel: 'Pay',
    icon: (active) => (
      <svg className="size-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.3 : 1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m6 18 12-12m0 0H9m9 0v9" />
      </svg>
    ),
  },
  {
    to: '/receive',
    label: 'Split-Receive',
    shortLabel: 'Receive',
    icon: (active) => (
      <svg className="size-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h7m0 0 5-5m-5 5 5 5m0-10h4m-4 10h4" />
      </svg>
    ),
  },
  {
    to: '/banks',
    label: 'Linked Accounts',
    shortLabel: 'Accounts',
    icon: (active) => (
      <svg className="size-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.1 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M5 10v8m4.5-8v8m5-8v8M19 10v8M2.5 20h19M12 4 3 8h18l-9-4Z" />
      </svg>
    ),
  },
  {
    to: '/aggregator',
    label: 'Analytics',
    shortLabel: 'Analytics',
    icon: (active) => (
      <svg className="size-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 19h16M6 15l4-4 3 3 5-6" />
      </svg>
    ),
  },
  {
    to: '/security',
    aliases: ['/security-privacy'],
    label: 'Security & Privacy',
    shortLabel: 'Security',
    icon: (active) => (
      <svg className="size-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.1 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5 5 6.5v5.3c0 4.6 3 8.5 7 9.7 4-1.2 7-5.1 7-9.7V6.5l-7-3Zm-2.5 8.5 1.8 1.8 3.5-3.6" />
      </svg>
    ),
  },
]

export function Layout() {
  const nav = useNavigate()
  const location = useLocation()
  const { isAuthenticated, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [profileOpen, setProfileOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    if (!profileOpen) return
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [profileOpen])

  const isNavActive = (item: NavItemDef): boolean => {
    if (item.to === '/') {
      return location.pathname === '/' || Boolean(item.aliases?.includes(location.pathname))
    }
    return location.pathname === item.to || Boolean(item.aliases?.some((a) => location.pathname.startsWith(a)))
  }

  const isPublicLayoutRoute =
    location.pathname === '/demo' ||
    location.pathname.startsWith('/demo/') ||
    location.pathname === '/dev' ||
    location.pathname.startsWith('/dev/')

  if (!isAuthenticated && !isPublicLayoutRoute) {
    return <Navigate to="/signin" replace />
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[var(--color-backdrop)] p-0 sm:p-4 lg:p-6 text-[var(--color-ink)] transition-colors duration-200">
      {/* 3 Organic Corner Backdrop Curves (behind main workspace frame) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden select-none">
        <svg
          className="absolute -left-[186px] -top-[155px] h-[274px] w-[420px] opacity-90 dark:opacity-25"
          viewBox="0 0 420 274"
          fill="none"
        >
          <path
            d="M15 240C115 268 242 226 334 152C382 114 404 62 414 10H10V240Z"
            fill="#fae8df"
          />
        </svg>
        <svg
          className="absolute -right-[110px] -top-[140px] h-[244px] w-[596px] opacity-75 dark:opacity-20"
          viewBox="0 0 596 244"
          fill="none"
        >
          <path
            d="M28 18C145 148 310 218 576 226V8H28V18Z"
            fill="#c7f9dc"
          />
        </svg>
        <svg
          className="absolute -bottom-[40px] -left-[170px] h-[248px] w-[465px] opacity-75 dark:opacity-20"
          viewBox="0 0 465 248"
          fill="none"
        >
          <path
            d="M16 14C158 46 314 114 448 232H16V14Z"
            fill="#c7f9dc"
          />
        </svg>
      </div>

      {/* Main Workspace Frame */}
      <div className="relative z-10 mx-auto flex min-h-dvh sm:min-h-[calc(100dvh-2rem)] lg:min-h-[calc(100dvh-3rem)] max-w-[1392px] flex-col sm:rounded-[22px] border-x sm:border border-[var(--color-border-card)] bg-[var(--color-canvas)]">
        {!isOnline && (
          <div role="status" className="type-support bg-[#fae8df] px-4 py-1.5 text-center text-[#743b2e] sm:rounded-t-[21px] font-semibold">
            Network offline. Apapo will automatically reconnect when your network is restored.
          </div>
        )}

        {/* Top Header */}
        <header className="flex items-center justify-between gap-2 px-4 py-3.5 sm:px-[26px] sm:py-[18px]">
          {/* Left: Brand Lockup */}
          <Link to="/" className="shrink-0 focus-visible:rounded-lg">
            <ApapoLogo tone="auto" size="nav" subtitle="Open banking workspace" />
          </Link>

          {/* Center: Floating Dark-Green Pill Navbar */}
          <nav
            aria-label="Desktop Primary"
            className="hidden lg:flex items-center gap-[3px] rounded-[28px] bg-[#042f2e] border border-[#25554e] p-[5px]"
          >
            {navItems.map((item) => {
              const active = isNavActive(item)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'type-support flex items-center gap-[6px] whitespace-nowrap rounded-[22px] px-[11px] py-[8px] transition-colors',
                    active
                      ? 'bg-[#bdf1db] text-[#042f2e] font-semibold'
                      : 'text-[#e0f3eb] hover:bg-[#0d4340] font-medium',
                  )}
                >
                  <span className={active ? 'text-[#042f2e]' : 'text-[#bdf1db]'}>{item.icon(active)}</span>
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>

          {/* Right Controls Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex size-9 items-center justify-center rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
            >
              {isDark ? (
                <svg className="size-4 text-[#f2b7a3]" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
                </svg>
              ) : (
                <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
                </svg>
              )}
            </button>

            {/* Profile Dropdown Pill */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((p) => !p)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="type-support flex items-center gap-2 rounded-[24px] border border-[var(--color-border-card)] bg-[var(--color-surface)] pl-[6px] pr-[10px] py-[4px] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer font-semibold"
              >
                <span className="flex size-7 items-center justify-center rounded-[20px] bg-[var(--color-mint-soft)] text-[var(--color-teal)]">
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.25a7.5 7.5 0 0 1 15 0" />
                  </svg>
                </span>
                <span className="hidden sm:inline">Profile</span>
                <svg className="size-[15px] text-[var(--color-ink-muted)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-52 rounded-[16px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-1.5 z-50"
                >
                  <Link
                    role="menuitem"
                    to="/security"
                    onClick={() => setProfileOpen(false)}
                    className="type-support flex items-center justify-between rounded-[10px] px-3 py-2 text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] font-semibold"
                  >
                    <span>Security & Privacy</span>
                  </Link>
                  <Link
                    role="menuitem"
                    to="/banks"
                    onClick={() => setProfileOpen(false)}
                    className="type-support flex items-center justify-between rounded-[10px] px-3 py-2 text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] font-semibold"
                  >
                    <span>Linked Accounts</span>
                  </Link>
                  <Link
                    role="menuitem"
                    to="/demo"
                    onClick={() => setProfileOpen(false)}
                    className="type-support flex items-center justify-between rounded-[10px] px-3 py-2 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] font-semibold"
                  >
                    <span>Sandbox Toolkit</span>
                  </Link>
                  <div className="my-1 border-t border-[var(--color-border-card)]" />
                  {isAuthenticated ? (
                    <button
                      role="menuitem"
                      type="button"
                      onClick={async () => {
                        setProfileOpen(false)
                        await logout()
                        nav('/signin')
                      }}
                      className="type-support flex w-full items-center rounded-[10px] px-3 py-2 text-left text-[var(--color-danger)] hover:bg-[var(--color-danger-surface)] cursor-pointer font-semibold"
                    >
                      Sign out
                    </button>
                  ) : (
                    <Link
                      role="menuitem"
                      to="/signin"
                      onClick={() => setProfileOpen(false)}
                      className="type-support flex items-center rounded-[10px] px-3 py-2 text-[var(--color-teal)] hover:bg-[var(--color-surface-subtle)] font-semibold"
                    >
                      Sign in
                    </Link>
                  )}
                </div>
              )}
            </div>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={async () => {
                  await logout()
                  nav('/signin')
                }}
                className="type-support hidden sm:inline-flex items-center rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer font-semibold"
              >
                Sign out
              </button>
            ) : (
              <Link
                to="/signin"
                className="type-support hidden sm:inline-flex items-center rounded-[20px] bg-[var(--color-btn-primary-bg)] px-3.5 py-1.5 text-white hover:bg-[var(--color-btn-primary-hover)] transition-colors font-semibold"
              >
                Sign in
              </Link>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-[1340px] flex-1 px-4 pb-24 pt-2 sm:px-[26px] lg:pb-10">
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar — Exposes ALL 6 Workspace Routes */}
      <nav
        aria-label="Mobile Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#25554e] bg-[#042f2e] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid grid-cols-6 gap-0.5 px-1.5 py-1.5">
          {navItems.map((item) => {
            const active = isNavActive(item)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'type-support flex flex-col items-center justify-center gap-0.5 rounded-[14px] py-1.5 font-medium transition-colors',
                  active ? 'bg-[#bdf1db] text-[#042f2e]' : 'text-[#e0f3eb] hover:bg-[#0d4340]',
                )}
              >
                <span className={active ? 'text-[#042f2e]' : 'text-[#bdf1db]'}>{item.icon(active)}</span>
                <span className="truncate max-w-full px-0.5">{item.shortLabel}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
