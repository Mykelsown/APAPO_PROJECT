import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useTheme } from '../context/useTheme'
import { useBalancePrivacy } from '../context/useBalancePrivacy'
import { DemoWalkthroughModal } from './demo/DemoWalkthroughModal'
import { ErrorBoundary } from './ErrorBoundary'
import { ApapoMark, Icon } from './icons/ApapoIcons'
import { PageFallback } from './PageFallback'
import { cx } from './ui'

interface NavItemDef {
  to: string
  label: string
  shortLabel: string
  icon: (active: boolean) => React.ReactNode
}

const navItems: NavItemDef[] = [
  { to: '/', label: 'Dashboard', shortLabel: 'Home', icon: (a) => <Icon.Home className="size-[18px]" draw={a} /> },
  { to: '/pay', label: 'Split-Pay', shortLabel: 'Pay', icon: (a) => <Icon.SplitPay className="size-[18px]" draw={a} /> },
  { to: '/aggregator', label: 'Aggregator', shortLabel: 'Insights', icon: (a) => <Icon.Insights className="size-[18px]" draw={a} /> },
  { to: '/receive', label: 'Split-Receive', shortLabel: 'Receive', icon: (a) => <Icon.SplitReceive className="size-[18px]" draw={a} /> },
  { to: '/banks', label: 'Linked Banks', shortLabel: 'Banks', icon: (a) => <Icon.Bank className="size-[18px]" draw={a} /> },
  { to: '/security', label: 'Security', shortLabel: 'Security', icon: (a) => <Icon.Shield className="size-[18px]" draw={a} /> },
]

// Mobile dock order: Split-Pay sits in the middle as the raised Apapo ring.
const dockOrder = ['/', '/receive', '/pay', '/aggregator', '/banks']

/** The active pill glides between desktop nav links instead of jumping. */
function useSlidingPill(pathname: string) {
  const navRef = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => {
      const active = navRef.current?.querySelector<HTMLElement>('a[aria-current="page"]')
      setPill(active ? { left: active.offsetLeft, width: active.offsetWidth } : null)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [pathname])
  return { navRef, pill }
}

// The pitch-script walkthrough is hidden for now. Flip this to bring the button and modal back.
const SHOW_DEMO_SCRIPT = false

export function Layout() {
  const nav = useNavigate()
  const location = useLocation()
  const { navRef, pill } = useSlidingPill(location.pathname)
  const { isAuthenticated, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { hideBalance, toggleHideBalance } = useBalancePrivacy()
  const [showDemoModal, setShowDemoModal] = useState(false)
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))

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

  const iconBtn =
    'press flex size-10 sm:size-9 items-center justify-center rounded-2xl bg-white/70 ring-1 ring-slate-200 text-slate-700 hover:ring-teal-300 hover:text-teal-800 dark:bg-slate-800/70 dark:ring-slate-700 dark:text-slate-200 dark:hover:ring-teal-700 dark:hover:text-white'

  return (
    <div className="flex min-h-dvh flex-col text-slate-900 transition-colors duration-300 dark:text-slate-100">
      {!isOnline && (
        <div role="status" className="animate-rise bg-canary-400 px-4 py-1.5 text-center text-xs font-bold text-slate-950">
          Network offline. Apapo will automatically reconnect when your network is restored.
        </div>
      )}

      {/* Floating glass header */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
        <div className="glass surface mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 rounded-[1.4rem] px-3 ring-1 ring-slate-200/70 sm:px-4 dark:ring-slate-800">
          <div className="flex min-w-0 items-center gap-4 lg:gap-6">
            <Link to="/" className="group flex items-center gap-2.5" aria-label="Apapo home">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-slate-950 transition-transform duration-500 ease-[var(--ease-spring)] group-hover:rotate-[18deg] dark:bg-slate-800">
                <ApapoMark className="size-7" />
              </span>
              <span className="font-display text-[1.35rem] font-extrabold tracking-[-0.04em] text-slate-950 dark:text-white">
                apapo<span className="text-teal-600 dark:text-canary-400">.</span>
              </span>
            </Link>

            {/* Desktop navigation with a gliding active pill */}
            <nav ref={navRef} aria-label="Desktop Primary" className="relative hidden md:flex md:items-center md:gap-0.5 rounded-2xl bg-slate-100/80 p-1 dark:bg-slate-800/60">
              {pill && (
                <span
                  aria-hidden
                  className="absolute top-1 bottom-1 rounded-xl bg-slate-950 shadow-[0_6px_16px_-8px_rgb(12_14_10/0.6)] transition-[left,width] duration-500 ease-[var(--ease-out-expo)] dark:bg-teal-700"
                  style={{ left: pill.left, width: pill.width }}
                />
              )}
              {navItems.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  className={({ isActive }) =>
                    cx(
                      'relative z-10 flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold transition-colors duration-300 lg:px-3',
                      isActive
                        ? 'on-dark text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="hidden xl:inline-flex">{n.icon(isActive)}</span>
                      <span>{n.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right side controls */}
          <div className="flex items-center gap-2">
            <Link
              to="/demo"
              className="press flex items-center gap-1.5 rounded-2xl bg-canary-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-canary-300"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal-700 opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-teal-700" />
              </span>
              <span>Demo</span>
            </Link>

            <button
              type="button"
              onClick={toggleHideBalance}
              aria-label={hideBalance ? 'Disable privacy mode' : 'Enable privacy mode'}
              className={iconBtn}
              title={hideBalance ? 'Disable privacy mode' : 'Enable privacy mode'}
            >
              <span key={String(hideBalance)} className="animate-pop">
                {hideBalance ? <Icon.EyeOff className="size-[18px] text-teal-700 dark:text-teal-300" /> : <Icon.Eye className="size-[18px]" />}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={iconBtn}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <span key={String(isDark)} className="animate-pop">
                {isDark ? <Icon.Sun className="size-[18px] text-canary-400" /> : <Icon.Moon className="size-[18px]" />}
              </span>
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={async () => {
                  await logout()
                  nav('/login')
                }}
                className="press hidden items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:text-slate-950 hover:ring-slate-300 sm:flex dark:text-slate-300 dark:ring-slate-700 dark:hover:text-white"
              >
                <Icon.Logout className="size-4" />
                Sign out
              </button>
            ) : (
              <Link
                to="/login"
                className="press rounded-2xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                Log in
              </Link>
            )}

            <Link
              to="/pay"
              className="press sheen on-dark hidden items-center justify-center gap-1.5 rounded-2xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800 lg:inline-flex"
            >
              <Icon.SplitPay className="size-4" />
              <span>Split-Pay</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-32 sm:px-6 md:pb-12 lg:px-8">
        <ErrorBoundary>
          <Suspense fallback={<PageFallback />}>
            <div key={location.pathname} className="animate-rise">
              <Outlet />
            </div>
          </Suspense>
        </ErrorBoundary>
        {isAuthenticated && (
          <button
            type="button"
            onClick={async () => {
              await logout()
              nav('/login')
            }}
            className="mx-auto mt-10 flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 sm:hidden dark:text-slate-400 dark:hover:text-white"
          >
            <Icon.Logout className="size-4" />
            Sign out
          </button>
        )}
      </main>

      {/* Mobile floating dock */}
      <nav
        aria-label="Mobile Primary"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 md:hidden"
      >
        <div className="on-dark flex h-[4.25rem] items-center justify-around rounded-[1.6rem] bg-slate-950/95 px-1.5 shadow-[0_20px_40px_-18px_rgb(0_0_0/0.7)] ring-1 ring-white/10 backdrop-blur-xl">
          {dockOrder.map((to) => {
            const n = navItems.find((i) => i.to === to)!
            const center = to === '/pay'
            return (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                aria-label={center ? n.label : undefined}
                className={({ isActive }) =>
                  cx(
                    'press flex flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[10px] font-bold transition-colors',
                    isActive ? 'text-white' : 'text-slate-400 hover:text-white',
                  )
                }
              >
                {({ isActive }) =>
                  center ? (
                    <span className="relative -mt-7 flex size-15 items-center justify-center rounded-full bg-slate-950 ring-4 ring-slate-50 dark:ring-slate-950">
                      <ApapoMark className="absolute inset-0 size-full p-0.5" spin />
                      <span className="relative flex size-10 items-center justify-center rounded-full bg-teal-700 text-white">
                        <Icon.SplitPay className="size-5" />
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className={cx('flex items-center justify-center rounded-xl px-3 py-1 transition-all duration-300', isActive ? 'bg-teal-700 text-white' : '')}>
                        {n.icon(isActive)}
                      </span>
                      <span className={cx('transition-opacity', isActive ? 'opacity-100' : 'opacity-70')}>{n.shortLabel}</span>
                    </>
                  )
                }
              </NavLink>
            )
          })}
        </div>
      </nav>

      {SHOW_DEMO_SCRIPT && <DemoWalkthroughModal open={showDemoModal} onClose={() => setShowDemoModal(false)} />}
    </div>
  )
}
