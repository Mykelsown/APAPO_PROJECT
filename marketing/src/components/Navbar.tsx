import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ApapoLogo } from './ApapoLogo'
import { ArrowRightIcon, CloseIcon, MenuIcon } from './Icons'

const NAV_LINKS = [
  { to: '/features', label: 'Features' },
  { to: '/about', label: 'About' },
  { to: '/security', label: 'Security' },
  { to: '/faqs', label: 'FAQs' },
] as const

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <header className="relative z-30 w-full bg-[#042f2e]">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-[20px] py-[14px] md:px-[80px] md:py-[16px]">
        <Link to="/" aria-label="Apapo home" className="shrink-0">
          <span className="md:hidden">
            <ApapoLogo tone="dark" size="mobileNav" />
          </span>
          <span className="hidden md:inline-flex">
            <ApapoLogo tone="dark" size="nav" />
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="type-text hidden items-center gap-[36px] md:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive
                  ? 'text-[#c7f9dc] underline decoration-solid underline-offset-4 font-semibold'
                  : 'text-[#e4f2ee] transition-colors hover:text-white font-medium'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-[24px] md:flex">
          <a
            href="/signin"
            className="type-text text-white transition-colors hover:text-[#c7f9dc] font-semibold"
          >
            Log in
          </a>
          <a
            href="/onboarding"
            className="type-text inline-flex items-center gap-[12px] rounded-[28px] bg-[#c7f9dc] px-[21px] py-[14px] text-[#042f2e] transition-colors hover:bg-[#bdf1db] font-semibold"
          >
            <span>Get started</span>
            <ArrowRightIcon className="size-[17px] text-[#042f2e]" />
          </a>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-[15px] md:hidden">
          <a
            href="/signin"
            className="type-support text-white font-semibold"
          >
            Log in
          </a>
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex size-[24px] items-center justify-center text-[#bdf1db]"
          >
            {menuOpen ? <CloseIcon className="size-[24px]" /> : <MenuIcon className="size-[24px]" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="border-t border-[#266058] bg-[#042f2e] px-[20px] pb-[20px] pt-[12px] md:hidden"
        >
          <div className="flex flex-col gap-[4px]">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `type-text rounded-[10px] px-[12px] py-[10px] ${
                    isActive
                      ? 'bg-[#104541] text-[#c7f9dc] font-semibold'
                      : 'text-[#e4f2ee] font-medium'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-[14px] flex flex-col gap-[10px] border-t border-[#266058] pt-[14px]">
            <a
              href="/signin"
              className="type-support inline-flex items-center justify-center rounded-[24px] border border-[#45776c] px-[15px] py-[11px] text-white font-semibold"
            >
              Log in
            </a>
            <a
              href="/onboarding"
              className="type-support inline-flex items-center justify-center gap-[8px] rounded-[24px] bg-[#bdf1db] px-[15px] py-[11px] text-[#042f2e] font-semibold"
            >
              <span>Get started</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </nav>
      )}
    </header>
  )
}
