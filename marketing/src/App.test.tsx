import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from './App'

function renderAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

describe('Apapo marketing routes and navigation', () => {
  const originalMatchMedia = window.matchMedia
  const originalScrollIntoView = Element.prototype.scrollIntoView

  afterEach(() => {
    window.matchMedia = originalMatchMedia
    Element.prototype.scrollIntoView = originalScrollIntoView
    vi.restoreAllMocks()
  })
  it.each([
    { route: '/', heading: /All your banks\./i, subheading: /See what you have\./i },
    { route: '/features', heading: /See it together\./i, subheading: /Five ways to use Apapo\./i },
    { route: '/security', heading: /You decide what’s/i, subheading: /What you can control\./i },
    { route: '/faqs', heading: /Answers before/i, subheading: /Linking banks/i },
    { route: '/about', heading: /Built for life/i, subheading: /Built for how Nigerians bank\./i },
  ])('renders $route with expected headings and closing CTA', ({ route, heading, subheading }) => {
    renderAt(route)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading)
    expect(screen.getAllByRole('heading', { level: 2, name: subheading }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('heading', { level: 2, name: 'Bring your banks together.' })).toBeInTheDocument()
    expect(screen.getByText('Open banking for Nigeria')).toBeInTheDocument()
  })

  it('uses relative /signin and /onboarding hrefs for all auth CTAs', () => {
    renderAt('/')

    const loginLinks = screen.getAllByRole('link', { name: 'Log in' })
    expect(loginLinks.length).toBeGreaterThanOrEqual(2)
    for (const link of loginLinks) {
      expect(link.getAttribute('href')).toBe('/signin')
    }

    const ctaLinks = screen.getAllByRole('link', { name: /Get started/i })
    expect(ctaLinks.length).toBeGreaterThanOrEqual(3)
    for (const link of ctaLinks) {
      expect(link.getAttribute('href')).toBe('/onboarding')
    }
  })

  it('renders desktop nav links and highlights active route', () => {
    renderAt('/security')

    const primaryNav = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(primaryNav).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '/features')
    expect(within(primaryNav).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    const securityLink = within(primaryNav).getByRole('link', { name: 'Security' })
    expect(securityLink).toHaveAttribute('href', '/security')
    expect(securityLink).toHaveAttribute('aria-current', 'page')
    expect(within(primaryNav).getByRole('link', { name: 'FAQs' })).toHaveAttribute('href', '/faqs')
  })

  it('renders footer links to all marketing subpages', () => {
    renderAt('/')

    const footer = screen.getByRole('contentinfo')
    for (const [label, path] of [
      ['Features', '/features'],
      ['About', '/about'],
      ['Security', '/security'],
      ['FAQs', '/faqs'],
    ] as const) {
      const matches = within(footer).getAllByRole('link', { name: label })
      expect(matches.length).toBeGreaterThanOrEqual(1)
      expect(matches[0]).toHaveAttribute('href', path)
    }
  })

  it('toggles mobile navigation drawer and exposes all route and auth links', async () => {
    const user = userEvent.setup()
    renderAt('/')

    const toggle = screen.getByRole('button', { name: 'Open navigation menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument()

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    const drawer = screen.getByRole('navigation', { name: 'Mobile navigation' })
    expect(within(drawer).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '/features')
    expect(within(drawer).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    expect(within(drawer).getByRole('link', { name: 'Security' })).toHaveAttribute('href', '/security')
    expect(within(drawer).getByRole('link', { name: 'FAQs' })).toHaveAttribute('href', '/faqs')
    expect(within(drawer).getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/signin')
    expect(within(drawer).getByRole('link', { name: /Get started/i })).toHaveAttribute('href', '/onboarding')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument()
  })

  it('renders all 9 FAQs across 3 categories with section anchors on /faqs', () => {
    renderAt('/faqs')

    const guide = screen.getByRole('navigation', { name: 'FAQ categories' })
    expect(within(guide).getByRole('link', { name: /Linking banks/i })).toHaveAttribute('href', '#linking-banks')
    expect(within(guide).getByRole('link', { name: /Payments and incoming money/i })).toHaveAttribute(
      'href',
      '#payments-and-incoming-money',
    )
    expect(within(guide).getByRole('link', { name: /Identity and security/i })).toHaveAttribute(
      'href',
      '#identity-and-security',
    )

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(9)
  })

  it('redirects unknown paths (*) to / LandingPage', () => {
    renderAt('/does-not-exist-404')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/All your banks\./i)
  })

  it('scrolls to hash target when present (e.g. /features#split-pay) and falls back to scrollTo(0,0) when missing', () => {
    const scrollIntoViewMock = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoViewMock
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    renderAt('/features#split-pay')
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' })

    scrollIntoViewMock.mockClear()
    scrollToSpy.mockClear()

    renderAt('/features#nonexistent-anchor')
    expect(scrollIntoViewMock).not.toHaveBeenCalled()
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0)
  })

  it('renders RibbonBackdrop when prefers-reduced-motion is false without crashing', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    renderAt('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/All your banks\./i)
  })

  it('closes mobile drawer when a drawer NavLink is clicked and exposes relative auth CTAs on all 5 pages', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(screen.getByRole('button', { name: 'Open navigation menu' }))
    const drawer = screen.getByRole('navigation', { name: 'Mobile navigation' })
    await user.click(within(drawer).getByRole('link', { name: 'Features' }))

    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/See it together\./i)

    for (const route of ['/', '/features', '/security', '/faqs', '/about']) {
      const { unmount } = renderAt(route)
      for (const link of screen.getAllByRole('link', { name: 'Log in' })) {
        expect(link.getAttribute('href')).toBe('/signin')
      }
      for (const link of screen.getAllByRole('link', { name: /Get started/i })) {
        expect(link.getAttribute('href')).toBe('/onboarding')
      }
      unmount()
    }
  })
})
