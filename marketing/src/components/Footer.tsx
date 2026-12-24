import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ApapoLogo } from './ApapoLogo'

const FOOTER_LINKS = [
  { to: '/features', label: 'Features' },
  { to: '/about', label: 'About' },
  { to: '/security', label: 'Security' },
  { to: '/faqs', label: 'FAQs' },
] as const

export function Footer() {
  return (
    <footer className="w-full bg-[#042f2e]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-[14px] px-[20px] py-[20px] md:flex-row md:items-center md:justify-between md:px-[80px] md:py-[28px]">
        <Link to="/" aria-label="Apapo home" className="shrink-0">
          <span className="md:hidden">
            <ApapoLogo tone="dark" size="mobileFooter" />
          </span>
          <span className="hidden md:inline-flex">
            <ApapoLogo tone="dark" size="footer" />
          </span>
        </Link>

        {/* Mobile dot-separated links */}
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-[8px] gap-y-[4px] text-[13px] font-semibold leading-[20px] text-white md:hidden">
          {FOOTER_LINKS.map((item, idx) => (
            <Fragment key={item.to}>
              {idx > 0 && (
                <span aria-hidden="true" className="text-[#c5e6d9]">
                  ·
                </span>
              )}
              <Link to={item.to} className="hover:text-[#c7f9dc]">
                {item.label}
              </Link>
            </Fragment>
          ))}
        </nav>

        {/* Desktop spaced links */}
        <nav aria-label="Footer" className="hidden items-center gap-[28px] text-[14px] font-medium leading-[18px] text-[#d6e8e4] md:flex">
          {FOOTER_LINKS.map((item) => (
            <Link key={item.to} to={item.to} className="transition-colors hover:text-white">
              {item.label}
            </Link>
          ))}
        </nav>

        <p className="text-[12px] font-normal leading-[19px] text-[#c5e6d9] md:text-[14px] md:font-medium md:leading-[18px] md:text-[#d6e8e4]">
          Open banking for Nigeria
        </p>
      </div>
    </footer>
  )
}
