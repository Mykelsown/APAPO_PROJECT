// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { session } from '../api/session'
import { ToastProvider } from '../components/ui'
import { MoneyMovementCard } from '../components/dashboard/MoneyMovementCard'
import { RecentActivityCard } from '../components/dashboard/RecentActivityCard'
import { BalancePrivacyProvider } from '../context/BalancePrivacyContext'
import { ResultStep } from '../pages/pay/ResultStep'
import { installMockBackendFetch } from './mockFetch'
import { renderApp, SLOW } from './renderApp'

beforeEach(() => {
  session.set('test-token')
  installMockBackendFetch()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  session.clear()
})

describe('Dashboard', () => {
  it('filters the activity feed by bank and by search, and toggles runway breakdown', async () => {
    const user = userEvent.setup()
    renderApp('/')
    expect(await screen.findByText(/money map/i, {}, SLOW)).toBeInTheDocument()
    const entries = () => Number(/^(\d+) transactions$/.exec(screen.getByText(/^\d+ transactions$/).textContent ?? '')?.[1])
    const total = entries()
    expect(total).toBeGreaterThan(4)

    await user.selectOptions(screen.getByLabelText(/filter by bank/i), 'Delta Trust Bank')
    const deltaCount = entries()
    expect(deltaCount).toBeGreaterThan(0)
    expect(deltaCount).toBeLessThan(total)
    await user.selectOptions(screen.getByLabelText(/filter by bank/i), 'all')
    expect(entries()).toBe(total)

    await user.type(screen.getByLabelText(/search transactions/i), 'bolt')
    expect(entries()).toBe(1)
    await user.type(screen.getByLabelText(/search transactions/i), 'zzz')
    expect(screen.getByText(/no transactions in this period/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'How Long Your Money Lasts' }))
    expect(screen.getAllByText(/days safe/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/average spend/i)).toBeInTheDocument()
  }, 40_000)

  it('can hide and show the combined balance', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByText(/total combined balance/i, {}, SLOW)
    await user.click(screen.getByRole('button', { name: /hide balance/i }))
    expect(screen.getAllByText(/₦ ••••••••/).length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: /show balance/i }))
    expect(screen.queryByText(/₦ ••••••••/)).not.toBeInTheDocument()
  }, 30_000)

  it('excludes transactions older than 30 days, paginates after 12 rows, and filters own transfers', async () => {
    const user = userEvent.setup()
    const now = new Date('2026-12-26T12:00:00Z').getTime()
    const daysAgoIso = (d: number) => new Date(now - d * 86_400_000).toISOString()

    const rows = [
      ...Array.from({ length: 19 }, (_, i) => ({
        id: `tx_${i}`,
        bank_name: 'Apex Bank',
        amount_kobo: 100_000,
        direction: 'incoming' as const,
        category: 'Income',
        verification: 'confirmed' as const,
        counterparty: `Sender ${i + 1}`,
        created_at: daysAgoIso(1 + (i % 10)),
      })),
      {
        id: 'tx_internal',
        bank_name: 'Apex Bank',
        amount_kobo: -50_000,
        direction: 'outgoing' as const,
        category: 'Transfer',
        verification: 'confirmed' as const,
        counterparty: 'Split-Receive to Delta Trust Bank',
        created_at: daysAgoIso(2),
        is_internal: true,
      },
      {
        id: 'tx_old',
        bank_name: 'Apex Bank',
        amount_kobo: 500_000,
        direction: 'incoming' as const,
        category: 'Salary',
        verification: 'confirmed' as const,
        counterparty: 'Old Payroll',
        created_at: daysAgoIso(45),
      },
    ]

    render(
      <BalancePrivacyProvider>
        <MoneyMovementCard transactions={rows} nowMs={now} />
        <RecentActivityCard
          transactions={rows}
          nowMs={now}
          onOpenShield={() => {}}
          onEditCategory={() => {}}
        />
      </BalancePrivacyProvider>,
    )

    // 45-day-old ₦5,000 inflow must be excluded (19 * ₦1,000 = ₦19,000.00 in, ₦500.00 out)
    expect(screen.getByText('+₦19,000.00')).toBeInTheDocument()
    expect(screen.getByText('-₦500.00')).toBeInTheDocument()
    expect(screen.queryByText('Old Payroll')).not.toBeInTheDocument()

    // Initial page capped at 12 of 20 recent rows
    expect(screen.getByText('Showing 12 of 20')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show more' }))
    expect(screen.getByText('Showing 20 of 20')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument()

    // Own transfers filter isolates internal move
    await user.click(screen.getByRole('button', { name: 'Own transfers' }))
    expect(screen.getByText('Showing 1 of 1')).toBeInTheDocument()
    expect(screen.getByText('Split-Receive to Delta Trust Bank')).toBeInTheDocument()
  })

  it('redirects to sign-in when unauthenticated or when the session expires', async () => {
    session.clear()
    const first = renderApp('/')
    expect(await screen.findByRole('heading', { name: /welcome back/i }, SLOW)).toBeInTheDocument()
    expect(screen.queryByText(/your session has ended/i)).not.toBeInTheDocument()
    first.unmount()

    session.set('test-token')
    renderApp('/')
    expect(await screen.findByText(/money map/i, {}, SLOW)).toBeInTheDocument()
    window.dispatchEvent(new CustomEvent('apapo:unauthorized'))
    expect(await screen.findByRole('heading', { name: /welcome back/i }, SLOW)).toBeInTheDocument()
  })
})

describe('Analytics (spending charts)', () => {
  it('shows the KPIs, switches chart tabs and time range, and answers a question', async () => {
    const user = userEvent.setup()
    renderApp('/aggregator')
    expect(await screen.findByText(/visual spending charts/i, {}, SLOW)).toBeInTheDocument()
    expect(screen.getAllByText(/money in/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/money out/i).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Daily spending' }))
    expect(screen.getByText(/daily spending \(last 14 days\)/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /money in vs\. out by bank/i }))
    expect(screen.getByText(/inflow vs\. outflow by connected bank/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /by category/i }))
    expect(screen.getByText(/tap or hover on any color slice/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /last 7 days/i }))
    expect(screen.getByRole('button', { name: /last 7 days/i }).className).toContain('bg-[#042f2e]')

    await user.type(screen.getByPlaceholderText(/ask about spending habits/i), 'what are my recurring bills')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText(/recurring commitments/i, {}, SLOW)).toBeInTheDocument()
  }, 40_000)
})

describe('Split-Receive', () => {
  it('moves between rules, runs and the settlement ledger', async () => {
    const user = userEvent.setup()
    renderApp('/receive')
    expect(await screen.findByText(/monthly allocation/i, {}, SLOW)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /edit rule/i }))
    expect(await screen.findByText(/1\. receiving account/i, {}, SLOW)).toBeInTheDocument()
    expect(screen.getByText(/interactive rule simulator/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^runs \(/i }))
    expect(screen.getAllByText(/received/i).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Ledger' }))
    expect(screen.getByText(/settlement summary/i)).toBeInTheDocument()
    expect(screen.getByText(/formula invariant/i)).toBeInTheDocument()
  }, 40_000)

  it('keeps unsaved rule edits when switching tabs, and a confirmed deposit adds a run', async () => {
    const user = userEvent.setup()
    renderApp('/receive')
    expect(await screen.findByText(/monthly allocation/i, {}, SLOW)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /edit rule/i }))
    await screen.findByText(/1\. receiving account/i, {}, SLOW)

    const before = Number(/\((\d+)\)/.exec(screen.getByRole('button', { name: /^runs \(/i }).textContent ?? '')?.[1])
    const targets = screen.getAllByText(/^target #/i).length
    await user.click(screen.getByRole('button', { name: /\+ add target/i }))
    expect(screen.getAllByText(/^target #/i)).toHaveLength(targets + 1)

    await user.click(screen.getByRole('button', { name: 'Ledger' }))
    await user.click(screen.getByRole('button', { name: 'Rules' }))
    expect(screen.getByText(/monthly allocation/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /\+ ₦100,000 confirmed deposit/i }))
    await waitFor(
      () => {
        const after = Number(/\((\d+)\)/.exec(screen.getByRole('button', { name: /^runs \(/i }).textContent ?? '')?.[1])
        expect(after).toBe(before + 1)
      },
      SLOW,
    )
  }, 40_000)

  it('hides simulate credit triggers gracefully when backend returns 404', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    installMockBackendFetch({ simulateCredit404: true })
    renderApp('/receive')
    const btn = await screen.findByRole('button', { name: /\+ ₦100,000 confirmed deposit/i }, SLOW)
    await user.click(btn)
    expect(await screen.findByText(/unavailable in live bank mode/i, {}, SLOW)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /\+ ₦100,000 confirmed deposit/i })).not.toBeInTheDocument()
  }, 30_000)
})

describe('Auth & Linked Accounts', () => {
  it('renders Auth split-screen without demo bypass and shows PIN/OTP toggle', async () => {
    const user = userEvent.setup()
    session.clear()
    renderApp('/signin')
    expect(await screen.findByText(/all your banks\./i, {}, SLOW)).toBeInTheDocument()
    expect(screen.queryByText(/quick demo sign-in/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /one-time code/i }))
    expect(screen.getByRole('button', { name: /send sign-in code/i })).toBeInTheDocument()
  }, 20_000)

  it('walks Linked Accounts and opens the 4-step Bank Link wizard', async () => {
    const user = userEvent.setup()
    renderApp('/banks')
    expect(await screen.findByText(/your connections/i, {}, SLOW)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /\+ link bank/i }))
    expect(await screen.findByText(/choose a bank/i, {}, SLOW)).toBeInTheDocument()
    expect(screen.getByText(/02/i)).toBeInTheDocument()
  }, 20_000)
})

describe('Safe Send Scam Shield on /pay & CategoryOverrideModal state sync', () => {
  it('calls GET /api/shield/check on /pay, renders Wrong-transfer alert, and clears it on Dismiss alert', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    const { stub } = installMockBackendFetch({
      shieldAlert: {
        credit_id: 'cr_unverified_80k',
        message: 'This money has not been confirmed by the bank yet. Wait for confirmation before sending it on.',
        amount_kobo: 8_000_000,
        sender: 'Unknown Transfer',
      },
    })

    renderApp('/pay')
    await user.type(await screen.findByLabelText(/transfer amount/i, {}, SLOW), '80000')
    await user.selectOptions(screen.getByLabelText(/recipient bank/i), 'apex')
    await user.type(screen.getByLabelText(/recipient account number/i), '1000000001')
    await user.click(screen.getByRole('button', { name: /calculate split-pay plan/i }))

    expect(await screen.findByRole('heading', { name: /review split/i }, SLOW)).toBeInTheDocument()
    expect(screen.getByText(/wrong-transfer alert/i)).toBeInTheDocument()
    expect(screen.getByText(/not been confirmed by the bank yet/i)).toBeInTheDocument()

    const shieldCheckCalls = stub.mock.calls.filter(([url]) => String(url).includes('/api/shield/check?amount_kobo=8000000'))
    expect(shieldCheckCalls.length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /review alert/i }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/wrong-transfer scam shield/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /dismiss alert/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByText(/wrong-transfer alert/i)).not.toBeInTheDocument()
    }, SLOW)

    const dismissCalls = stub.mock.calls.filter(([url]) => String(url).includes('/api/shield/dismiss'))
    expect(dismissCalls).toHaveLength(1)
  }, 40_000)

  it('still opens Split-Pay preview if GET /api/shield/check fails', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    installMockBackendFetch({ failShieldCheck: true })

    renderApp('/pay')
    await user.type(await screen.findByLabelText(/transfer amount/i, {}, SLOW), '5000')
    await user.selectOptions(screen.getByLabelText(/recipient bank/i), 'apex')
    await user.type(screen.getByLabelText(/recipient account number/i), '1000000001')
    await user.click(screen.getByRole('button', { name: /calculate split-pay plan/i }))

    expect(await screen.findByRole('heading', { name: /review split/i }, SLOW)).toBeInTheDocument()
    expect(screen.queryByText(/wrong-transfer alert/i)).not.toBeInTheDocument()
  }, 40_000)

  it('syncs CategoryOverrideModal selected category when reopened for a second transaction row', async () => {
    const user = userEvent.setup()
    renderApp('/aggregator')
    expect(await screen.findByText(/visual spending charts/i, {}, SLOW)).toBeInTheDocument()

    // Open for Bolt Ride (Transport), override to Shopping, save
    await user.click(screen.getByRole('button', { name: 'Transport' }))
    const dialog1 = await screen.findByRole('dialog')
    expect(dialog1).toHaveTextContent(/for bolt ride/i)
    expect(within(dialog1).getByRole('button', { name: 'Transport' }).getAttribute('aria-pressed')).toBe('true')

    await user.click(within(dialog1).getByRole('button', { name: 'Shopping' }))
    await user.click(within(dialog1).getByRole('button', { name: 'Save rule' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), SLOW)

    // Reopen for FoodCo Lagos (Food & Dining) — must NOT stay stuck on Shopping
    await user.click(screen.getByRole('button', { name: 'Food & Dining' }))
    const dialog2 = await screen.findByRole('dialog')
    expect(dialog2).toHaveTextContent(/for foodco lagos/i)
    expect(within(dialog2).getByRole('button', { name: 'Food & Dining' }).getAttribute('aria-pressed')).toBe('true')
    expect(within(dialog2).getByRole('button', { name: 'Shopping' }).getAttribute('aria-pressed')).toBe('false')
    expect(within(dialog2).getByRole('button', { name: 'Food & Dining' }).className).toContain('bg-[#042f2e]')
  }, 40_000)

  it('does not pre-fill sender name in ScamShieldModal Report, validates 10 digits client-side, and submits 10-digit NUBAN cleanly', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    const { stub } = installMockBackendFetch({
      shieldAlert: {
        credit_id: 'cr_unverified_45k',
        message: 'This money has not been confirmed by the bank yet.',
        amount_kobo: 4_500_000,
        sender: 'Suspicious Caller',
      },
    })

    renderApp('/pay')
    await user.type(await screen.findByLabelText(/transfer amount/i, {}, SLOW), '45000')
    await user.selectOptions(screen.getByLabelText(/recipient bank/i), 'apex')
    await user.type(screen.getByLabelText(/recipient account number/i), '1000000001')
    await user.click(screen.getByRole('button', { name: /calculate split-pay plan/i }))

    expect(await screen.findByRole('heading', { name: /review split/i }, SLOW)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /review alert/i }))

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent(/from suspicious caller/i)
    await user.click(within(dialog).getByRole('button', { name: /report scam account/i }))

    const accountInput = within(dialog).getByLabelText(/scammer account number/i) as HTMLInputElement
    expect(accountInput.value).toBe('')
    expect(accountInput.value).not.toBe('Suspicious Caller')

    await user.type(accountInput, '12345')
    await user.type(within(dialog).getByLabelText(/evidence or narration reference/i), 'Caller asked for urgent refund')
    await user.click(within(dialog).getByRole('button', { name: /submit report/i }))

    expect(within(dialog).getByRole('alert')).toHaveTextContent(/10-digit/i)
    expect(stub.mock.calls.filter(([url]) => String(url).includes('/api/reports'))).toHaveLength(0)

    await user.clear(accountInput)
    await user.type(accountInput, '9000000002')
    await user.click(within(dialog).getByRole('button', { name: /submit report/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByText(/wrong-transfer alert/i)).not.toBeInTheDocument()
    }, SLOW)

    const reportCalls = stub.mock.calls.filter(([url]) => String(url).includes('/api/reports'))
    expect(reportCalls).toHaveLength(1)
    expect(JSON.parse(String(reportCalls[0][1]?.body))).toMatchObject({
      recipient: { bank_code: 'access', account_number: '9000000002' },
      evidence_ref: 'Caller asked for urgent refund',
    })
    const dismissCalls = stub.mock.calls.filter(([url]) => String(url).includes('/api/shield/dismiss'))
    expect(dismissCalls).toHaveLength(1)
  }, 40_000)
})

describe('Tier 5 adversarial regressions (GAP-1 through GAP-5)', () => {
  const jsonRes = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

  it('GAP-1: 1-bank Dashboard mounts ScamShieldModal and CategoryOverrideModal', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const pathname = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost').pathname
        if (pathname === '/api/dashboard') {
          return jsonRes({
            total_balance_kobo: 7_000_000,
            banks: [{ bank_code: 'apex', bank_name: 'Apex Bank', balance_kobo: 7_000_000, unavailable: false }],
            feed: {
              items: [
                {
                  id: 'tx_unverified_1',
                  bank_name: 'Apex Bank',
                  direction: 'credit',
                  amount_kobo: 8_000_000,
                  counterparty: 'Unknown Transfer',
                  category: 'transfer',
                  verification: 'unverified',
                  posted_at: new Date().toISOString(),
                },
              ],
            },
          })
        }
        if (pathname === '/api/accounts') {
          return jsonRes({
            accounts: [
              { id: 'acc_apex_1', link_id: 'lnk_1', bank_code: 'apex', bank_name: 'Apex Bank', account_number: '******3241', balance_kobo: 7_000_000 },
            ],
            unavailable: [],
          })
        }
        return jsonRes({})
      }),
    )

    renderApp('/')
    expect(await screen.findByText(/your first bank is linked/i, {}, SLOW)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /check advice/i }))
    const shieldDialog = await screen.findByRole('dialog')
    expect(shieldDialog).toHaveTextContent(/wrong-transfer scam shield/i)
    await user.click(within(shieldDialog).getByRole('button', { name: /keep my money safe/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), SLOW)

    await user.click(screen.getByRole('button', { name: 'Transfer' }))
    const catDialog = await screen.findByRole('dialog')
    expect(catDialog).toHaveTextContent(/unknown transfer/i)
  }, 30_000)

  it('GAP-2: Split-Receive syncs revoked/self-colliding rules, requires NUBAN re-entry for uncached masked external target, caches on save, and blocks invalid PUTs', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    const putBodies: Array<Record<string, unknown>> = []
    let savedRules: Record<string, unknown> = {
      receiving_account_id: 'acc_revoked_99',
      destinations: [
        { account_id: 'acc_revoked_dst', percent: 20 },
        { account_id: 'acc_delta_1', percent: 25 },
        {
          beneficiary: { bank_code: 'zenith', account_number: '******1003', account_name: 'Vendor Ltd' },
          percent: 30,
        },
      ],
      standing_consent_at: new Date().toISOString(),
      active: true,
    }

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const pathname = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost').pathname
        const method = (init?.method ?? 'GET').toUpperCase()
        if (pathname === '/api/splitreceive/rules' && method === 'GET') {
          return jsonRes({ rules: savedRules })
        }
        if (pathname === '/api/splitreceive/rules' && method === 'PUT') {
          const body = JSON.parse(String(init?.body)) as Record<string, unknown>
          putBodies.push(body)
          const dests = body.destinations as Array<{ beneficiary?: { bank_code: string; account_number: string; account_name: string }; percent?: number }>
          savedRules = {
            receiving_account_id: body.receiving_account_id,
            destinations: dests.map((d) =>
              d.beneficiary
                ? { ...d, beneficiary: { ...d.beneficiary, account_number: `******${d.beneficiary.account_number.slice(-4)}` } }
                : d,
            ),
            standing_consent_at: new Date().toISOString(),
            active: true,
          }
          return jsonRes({ rules: savedRules })
        }
        if (pathname === '/api/accounts') {
          return jsonRes({
            accounts: [
              { id: 'acc_delta_1', link_id: 'lnk_2', bank_code: 'delta', bank_name: 'Delta Trust Bank', account_number: '******8812', balance_kobo: 6_000_000 },
            ],
            unavailable: [],
          })
        }
        if (pathname === '/api/splitreceive/runs') return jsonRes({ runs: [] })
        if (pathname === '/api/reconciliation') {
          return jsonRes({ credits: [], totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 } })
        }
        return jsonRes({})
      }),
    )

    renderApp('/receive')
    expect(await screen.findByText(/monthly allocation/i, {}, SLOW)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/previous receiving account was revoked/i)

    await user.click(screen.getByRole('button', { name: /edit rule/i }))
    const acctInput = (await screen.findByLabelText(/target #1 account number/i, {}, SLOW)) as HTMLInputElement
    expect(acctInput.value).toBe('')
    expect(screen.getAllByText(/re-enter 10-digit nuban/i).length).toBeGreaterThan(0)

    await user.type(screen.getByLabelText(/security pin/i), '4821')
    await user.click(screen.getByRole('button', { name: /save and activate/i }))
    expect(putBodies).toHaveLength(0)

    await user.type(acctInput, '2026111003')
    await user.click(screen.getByRole('button', { name: /save and activate/i }))
    await waitFor(() => expect(putBodies).toHaveLength(1), SLOW)
    expect(putBodies[0].receiving_account_id).toBe('acc_delta_1')
    expect(putBodies[0].destinations).toEqual([
      { beneficiary: { bank_code: 'zenith', account_number: '2026111003', account_name: 'Vendor Ltd' }, percent: 30 },
    ])

    // Same-session reload hydrates masked "******1003" from apapo.webExtAccounts without prompting re-entry
    await waitFor(() => expect(acctInput.value).toBe('2026111003'), SLOW)
    expect(session.getExtAccounts()).toHaveLength(1)
    session.clear()
    expect(session.getExtAccounts()).toHaveLength(0)
  }, 40_000)

  it('GAP-2: + Add target generates unique external defaults and blocks empty or duplicate destinations before PUT', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    let putCount = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const pathname = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost').pathname
        if (pathname === '/api/splitreceive/rules' && init?.method === 'PUT') {
          putCount += 1
          return jsonRes({ rules: null })
        }
        if (pathname === '/api/splitreceive/rules') return jsonRes({ rules: null })
        if (pathname === '/api/accounts') {
          return jsonRes({
            accounts: [
              { id: 'acc_apex_1', link_id: 'lnk_1', bank_code: 'apex', bank_name: 'Apex Bank', account_number: '******3241', balance_kobo: 7_000_000 },
            ],
            unavailable: [],
          })
        }
        if (pathname === '/api/splitreceive/runs') return jsonRes({ runs: [] })
        if (pathname === '/api/reconciliation') {
          return jsonRes({ credits: [], totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 } })
        }
        return jsonRes({})
      }),
    )

    renderApp('/receive')
    expect(await screen.findByText(/1\. receiving account/i, {}, SLOW)).toBeInTheDocument()

    // Empty destinations blocked before PUT
    await user.click(screen.getByRole('checkbox'))
    await user.type(screen.getByLabelText(/security pin/i), '4821')
    await user.click(screen.getByRole('button', { name: /save and activate/i }))
    expect(putCount).toBe(0)
    expect(screen.getByText(/add at least 1 destination target before saving/i)).toBeInTheDocument()

    // Clicking + Add target twice produces distinct external account numbers & banks
    await user.click(screen.getByRole('button', { name: /\+ add target/i }))
    await user.click(screen.getByRole('button', { name: /\+ add target/i }))
    const acct1 = screen.getByLabelText(/target #1 account number/i) as HTMLInputElement
    const acct2 = screen.getByLabelText(/target #2 account number/i) as HTMLInputElement
    expect(acct1.value).not.toBe(acct2.value)

    // Manually making Target #2 duplicate Target #1 is blocked client-side before PUT
    await user.selectOptions(screen.getByLabelText(/target #2 bank/i), 'zenith')
    await user.clear(acct2)
    await user.type(acct2, acct1.value)
    await user.click(screen.getByRole('button', { name: /save and activate/i }))
    expect(putCount).toBe(0)
    expect(screen.getByText(/duplicate external destinations are not allowed/i)).toBeInTheDocument()
  }, 40_000)

  it('GAP-3: clicking "New Split-Pay" clears draft amount and recipient', async () => {
    const user = userEvent.setup()
    renderApp('/pay')

    await user.type(await screen.findByLabelText(/transfer amount/i, {}, SLOW), '50000')
    await screen.findByRole('option', { name: /apex bank/i }, SLOW)
    await user.click(screen.getByRole('button', { name: /ada n\./i }))
    await user.click(screen.getByRole('button', { name: /calculate split-pay plan/i }))
    await screen.findByText(/paid from \d accounts?/i, {}, SLOW)

    await user.click(screen.getByRole('button', { name: /confirm with pin/i }))
    await user.click(await screen.findByRole('button', { name: /use keyboard/i }))
    await user.type(screen.getByLabelText(/security pin/i), '4821')
    await user.click(screen.getByRole('button', { name: /pay now/i }))

    expect(await screen.findByRole('heading', { name: 'Payment sent' }, { timeout: 30_000 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /new split-pay/i }))

    const amountInput = (await screen.findByLabelText(/transfer amount/i, {}, SLOW)) as HTMLInputElement
    const accountInput = screen.getByLabelText(/recipient account number/i) as HTMLInputElement
    expect(amountInput.value).toBe('')
    expect(accountInput.value).toBe('')
  }, 45_000)

  it('GAP-4: pickRecent clears masked account numbers and prompts 10-digit re-entry or Apapo phone', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const pathname = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost').pathname
        if (pathname === '/api/accounts') {
          return jsonRes({
            accounts: [
              { id: 'acc_apex_1', link_id: 'lnk_1', bank_code: 'apex', bank_name: 'Apex Bank', account_number: '******3241', balance_kobo: 7_000_000 },
            ],
            unavailable: [],
          })
        }
        if (pathname === '/api/banks/supported') {
          return jsonRes({ banks: [{ code: 'apex', name: 'Apex Bank', supported: true }] })
        }
        if (pathname === '/api/recipients/recent') {
          return jsonRes({
            recipients: [
              { recipient_type: 'outside', bank_code: 'apex', account_number: '******1001', account_name: 'Ada Okafor' },
              { recipient_type: 'apapo', masked_display_name: 'Bola A.' },
            ],
          })
        }
        return jsonRes({})
      }),
    )

    renderApp('/pay')
    const adaBtn = await screen.findByRole('button', { name: /ada okafor/i }, SLOW)
    await user.click(adaBtn)

    const acctInput = screen.getByLabelText(/recipient account number/i) as HTMLInputElement
    expect(acctInput.value).toBe('')
    expect((screen.getByLabelText(/recipient bank/i) as HTMLSelectElement).value).toBe('apex')
    expect(screen.getByText(/re-enter the 10-digit account number \(ending in 1001\)/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /bola a\./i }))
    expect((screen.getByLabelText(/recipient apapo phone number/i) as HTMLInputElement).value).toBe('')
    expect(screen.getByText(/re-enter the 11-digit apapo phone number for bola a\./i)).toBeInTheDocument()
  }, 30_000)

  it('GAP-5: ResultStep handles reversal status check failure without unhandled rejection', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonRes({ error: { code: 'internal_error', message: 'Backend down' } }, 500)),
    )

    const rejections: unknown[] = []
    const onUnhandled = (reason: unknown) => rejections.push(reason)
    process.on('unhandledRejection', onUnhandled)

    try {
      render(
        <ToastProvider>
          <ResultStep
            status={{
              payment_id: 'pay_1',
              state: 'needs_attention',
              message: 'Reversal pending',
              legs: [{ account_id: 'acc_1', bank_name: 'Apex Bank', amount_kobo: 50_000, state: 'collected' }],
            }}
            preview={{
              risk_tier: 'low',
              legs: [{ account_id: 'acc_1', bank_name: 'Apex Bank', amount_kobo: 50_000, fee_kobo: 1_000 }],
              total_amount_kobo: 50_000,
              total_fee_kobo: 1_000,
              duplicate_warning: false,
              shield_warning: false,
            }}
            recipient="Ada Okafor"
            onRetry={() => {}}
            onNewPayment={() => {}}
            onDone={() => {}}
          />
        </ToastProvider>,
      )

      await user.click(screen.getByRole('button', { name: /check reversal status/i }))
      await waitFor(() => expect(screen.getAllByText(/backend down/i).length).toBeGreaterThan(0), SLOW)
      expect(rejections).toHaveLength(0)
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  }, 20_000)

  it('GAP-5: LedgerTab does not show success toast when reconciliation refresh fails', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    let recCalls = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const pathname = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost').pathname
        if (pathname === '/api/splitreceive/rules') return jsonRes({ rules: null })
        if (pathname === '/api/accounts') {
          return jsonRes({
            accounts: [
              { id: 'acc_apex_1', link_id: 'lnk_1', bank_code: 'apex', bank_name: 'Apex Bank', account_number: '******3241', balance_kobo: 7_000_000 },
            ],
            unavailable: [],
          })
        }
        if (pathname === '/api/splitreceive/runs') return jsonRes({ runs: [] })
        if (pathname === '/api/reconciliation') {
          recCalls += 1
          if (recCalls === 1) {
            return jsonRes({ credits: [], totals: { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 } })
          }
          return jsonRes({ error: { code: 'invalid_query', message: 'from and to must be dates like 2026-11-01.' } }, 400)
        }
        return jsonRes({})
      }),
    )

    renderApp('/receive')
    await user.click(await screen.findByRole('button', { name: 'Ledger' }, SLOW))
    await user.click(screen.getByRole('button', { name: /run reconciliation/i }))

    expect(await screen.findByText(/from and to must be dates/i, {}, SLOW)).toBeInTheDocument()
    expect(screen.queryByText(/reconciliation ledger updated\./i)).not.toBeInTheDocument()
  }, 30_000)

  it('GAP-5: /banks renders ErrorState on initial 500 and recovers on Try again', async () => {
    const user = userEvent.setup()
    vi.unstubAllGlobals()
    let fail = true
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (fail) {
          return jsonRes({ error: { code: 'internal_error', message: 'Service unavailable' } }, 500)
        }
        const pathname = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost').pathname
        if (pathname === '/api/banks/supported') return jsonRes({ banks: [{ code: 'apex', name: 'Apex Bank', supported: true }] })
        if (pathname === '/api/accounts') {
          return jsonRes({
            accounts: [
              { id: 'acc_apex_1', link_id: 'lnk_1', bank_code: 'apex', bank_name: 'Apex Bank', account_number: '******3241', balance_kobo: 7_000_000 },
            ],
            unavailable: [],
          })
        }
        if (pathname === '/api/banks/linked') {
          return jsonRes({
            links: [{ id: 'lnk_1', bank_code: 'apex', scopes: ['accounts'], consent_at: new Date().toISOString(), consent_expires_at: new Date(Date.now() + 86_400_000).toISOString() }],
          })
        }
        if (pathname === '/api/me') {
          return jsonRes({ user: { id: 'u1', phone: '+2348012345678', bvn_verified: true, pin_set: true }, onboarding: { bvn_verified: true, pin_set: true, complete: true } })
        }
        return jsonRes({})
      }),
    )

    renderApp('/banks')
    expect(await screen.findByText(/service unavailable/i, {}, SLOW)).toBeInTheDocument()
    expect(screen.queryByText(/no linked accounts yet/i)).not.toBeInTheDocument()

    fail = false
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText(/your connections/i, {}, SLOW)).toBeInTheDocument()
  }, 30_000)
})
