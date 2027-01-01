import { vi } from 'vitest'

export interface MockFetchOptions {
  forceFailure?: boolean
  simulateCredit404?: boolean
  unavailableBankCode?: string
  shieldAlert?: {
    credit_id: string
    message: string
    title?: string
    amount_kobo?: number
    sender?: string
  } | null
  failShieldCheck?: boolean
}

export function installMockBackendFetch(opts: MockFetchOptions = {}) {
  let failureMode = Boolean(opts.forceFailure)
  let activeShieldAlert = opts.shieldAlert ?? null
  let runs = [
    {
      id: 'SR-0001',
      credit_id: 'cr_0001',
      account_id: 'acc_apex_1',
      amount_kobo: 10_000_000,
      received_at: new Date(Date.now() - 3600_000).toISOString(),
      state: 'settled',
      legs: [
        {
          id: 'leg_1',
          position: 1,
          destination: { account_id: 'acc_delta_1', percent: 30 },
          amount_kobo: 3_000_000,
          fee_kobo: 2_500,
          state: 'collected',
        },
        {
          id: 'leg_2',
          position: 2,
          destination: { account_id: 'acc_harbor_1', percent: 20 },
          amount_kobo: 2_000_000,
          fee_kobo: 2_500,
          state: 'collected',
        },
      ],
      created_at: new Date(Date.now() - 3600_000).toISOString(),
      updated_at: new Date(Date.now() - 3600_000).toISOString(),
    },
  ]

  let rules: {
    receiving_account_id: string
    destinations: { account_id?: string; percent?: number; fixed_kobo?: number }[]
    standing_consent_at: string
    active: boolean
  } | null = {
    receiving_account_id: 'acc_apex_1',
    destinations: [
      { account_id: 'acc_delta_1', percent: 30 },
      { account_id: 'acc_harbor_1', percent: 20 },
    ],
    standing_consent_at: new Date(Date.now() - 86_400_000).toISOString(),
    active: true,
  }

  const bankFeeKobo: Record<string, number> = { apex: 1_000, delta: 500, savanna: 1_000, harbor: 2_500 }

  interface StoredLeg {
    account_id: string
    bank_code: string
    bank_name: string
    amount_kobo: number
    fee_kobo: number
  }
  const payments = new Map<string, { amount_kobo: number; total_fee_kobo: number; legs: StoredLeg[]; failed: boolean }>()

  const accounts = [
    { id: 'acc_apex_1', link_id: 'lnk_1', bank_code: 'apex', bank_name: 'Apex Bank', account_number: '******3241', balance_kobo: 7_000_000 },
    { id: 'acc_delta_1', link_id: 'lnk_2', bank_code: 'delta', bank_name: 'Delta Trust Bank', account_number: '******8812', balance_kobo: 6_000_000 },
    { id: 'acc_savanna_1', link_id: 'lnk_3', bank_code: 'savanna', bank_name: 'Savanna Bank', account_number: '******4190', balance_kobo: 4_000_000 },
    { id: 'acc_harbor_1', link_id: 'lnk_4', bank_code: 'harbor', bank_name: 'Harbor MFB', account_number: '******7734', balance_kobo: 3_000_000 },
  ]

  function planLegs(
    amount: number,
    customLegs?: { account_id?: string; amount_kobo?: number }[],
  ): { legs: StoredLeg[]; error?: Response } {
    if (customLegs !== undefined) {
      if (!Array.isArray(customLegs) || customLegs.length === 0) {
        return { legs: [], error: json({ error: { code: 'invalid_legs', message: 'Provide at least one funding leg.' } }, 400) }
      }
      const seen = new Set<string>()
      let sum = 0
      const out: StoredLeg[] = []
      for (const reqLeg of customLegs) {
        const id = String(reqLeg.account_id ?? '')
        const amt = Number(reqLeg.amount_kobo ?? 0)
        if (!id || amt <= 0 || seen.has(id)) {
          return { legs: [], error: json({ error: { code: 'invalid_legs', message: 'Each leg must be a unique linked account with a positive amount.' } }, 400) }
        }
        seen.add(id)
        sum += amt
        const acct = accounts.find((a) => a.id === id)
        if (!acct) {
          return { legs: [], error: json({ error: { code: 'invalid_account', message: 'Every chosen account must belong to you and have an active bank link.' } }, 422) }
        }
        const fee = bankFeeKobo[acct.bank_code] ?? 1_000
        const spendable = Math.max(0, acct.balance_kobo - fee)
        if (amt > spendable) {
          return {
            legs: [],
            error: json(
              {
                error: {
                  code: 'insufficient_funds',
                  message: `${acct.bank_name} cannot cover its chosen share plus the transfer fee.`,
                  details: { account_id: acct.id, spendable_kobo: spendable, shortfall_kobo: amt - spendable },
                },
              },
              422,
            ),
          }
        }
        out.push({ account_id: acct.id, bank_code: acct.bank_code, bank_name: acct.bank_name, amount_kobo: amt, fee_kobo: fee })
      }
      if (sum !== amount) {
        return { legs: [], error: json({ error: { code: 'invalid_legs', message: 'The split shares must add up to the exact payment amount.' } }, 400) }
      }
      return { legs: out }
    }

    const available = accounts.reduce((s, a) => s + a.balance_kobo, 0)
    if (amount > available) {
      return { legs: [], error: json({ error: { code: 'INSUFFICIENT_FUNDS', message: 'Combined balance is too low for this transfer.' } }, 422) }
    }
    const auto: StoredLeg[] = []
    let left = amount
    for (const a of accounts) {
      if (left <= 0) break
      const fee = bankFeeKobo[a.bank_code] ?? 1_000
      const spendable = Math.max(0, a.balance_kobo - fee)
      const take = Math.min(spendable, left)
      if (take > 0) {
        auto.push({ account_id: a.id, bank_code: a.bank_code, bank_name: a.bank_name, amount_kobo: take, fee_kobo: fee })
        left -= take
      }
    }
    if (left > 0) {
      return { legs: [], error: json({ error: { code: 'INSUFFICIENT_FUNDS', message: 'Combined balance is too low for this transfer.' } }, 422) }
    }
    return { legs: auto }
  }

  const feedItems = [
    {
      id: 'tx_1',
      bank_name: 'Apex Bank',
      direction: 'credit',
      amount_kobo: 10_000_000,
      counterparty: 'Northwind Tech',
      category: 'income',
      verification: 'confirmed',
      posted_at: new Date(Date.now() - 2 * 3600_000).toISOString(),
    },
    {
      id: 'tx_2',
      bank_name: 'Delta Trust Bank',
      direction: 'debit',
      amount_kobo: 450_000,
      counterparty: 'Bolt Ride',
      category: 'transport',
      verification: 'confirmed',
      posted_at: new Date(Date.now() - 5 * 3600_000).toISOString(),
    },
    {
      id: 'tx_3',
      bank_name: 'Savanna Bank',
      direction: 'debit',
      amount_kobo: 1_250_000,
      counterparty: 'FoodCo Lagos',
      category: 'food',
      verification: 'confirmed',
      posted_at: new Date(Date.now() - 24 * 3600_000).toISOString(),
    },
    {
      id: 'tx_4',
      bank_name: 'Harbor MFB',
      direction: 'credit',
      amount_kobo: 8_000_000,
      counterparty: 'Unknown Transfer',
      category: 'transfer',
      verification: 'unverified',
      posted_at: new Date(Date.now() - 3 * 3600_000).toISOString(),
    },
    {
      id: 'tx_5',
      bank_name: 'Apex Bank',
      direction: 'debit',
      amount_kobo: 1_500_000,
      counterparty: 'IKEDC Electricity',
      category: 'bills',
      verification: 'confirmed',
      posted_at: new Date(Date.now() - 48 * 3600_000).toISOString(),
    },
    {
      id: 'tx_6',
      bank_name: 'Delta Trust Bank',
      direction: 'debit',
      amount_kobo: 800_000,
      counterparty: 'Spar Market',
      category: 'shopping',
      verification: 'confirmed',
      posted_at: new Date(Date.now() - 72 * 3600_000).toISOString(),
    },
  ]

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

  const stub = vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const pathname = new URL(rawUrl, 'http://localhost').pathname
    const method = (init?.method ?? 'GET').toUpperCase()
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}

    if (pathname === '/api/banks/supported') {
      return json({
        banks: [
          { code: 'apex', name: 'Apex Bank', supported: true },
          { code: 'delta', name: 'Delta Trust Bank', supported: true },
          { code: 'savanna', name: 'Savanna Bank', supported: true },
          { code: 'harbor', name: 'Harbor MFB', supported: true },
          { code: 'coral', name: 'Coral Bank', supported: false },
        ],
        consent: {
          duration_days: 90,
          required: ['accounts', 'balances', 'transactions'],
          scopes: [
            { id: 'accounts', label: 'Account names and masked numbers' },
            { id: 'balances', label: 'Real-time balances' },
            { id: 'transactions', label: 'Transaction history' },
          ],
        },
      })
    }

    if (pathname === '/api/banks/linked') {
      const expires = new Date(Date.now() + 89 * 86_400_000).toISOString()
      const at = new Date().toISOString()
      return json({
        links: [
          { id: 'lnk_1', bank_code: 'apex', scopes: ['accounts', 'balances', 'transactions'], consent_at: at, consent_expires_at: expires },
          { id: 'lnk_2', bank_code: 'delta', scopes: ['accounts', 'balances', 'transactions'], consent_at: at, consent_expires_at: expires },
          { id: 'lnk_3', bank_code: 'savanna', scopes: ['accounts', 'balances', 'transactions'], consent_at: at, consent_expires_at: expires },
          { id: 'lnk_4', bank_code: 'harbor', scopes: ['accounts', 'balances', 'transactions'], consent_at: at, consent_expires_at: expires },
        ],
      })
    }

    if (pathname === '/api/accounts') {
      const down = opts.unavailableBankCode
      return json({
        accounts: down ? accounts.filter((a) => a.bank_code !== down) : accounts,
        unavailable: down ? [{ bank_code: down, link_id: 'lnk_3' }] : [],
      })
    }

    if (pathname === '/api/dashboard') {
      const down = opts.unavailableBankCode
      const cards = accounts.map((a) => ({
        bank_code: a.bank_code,
        bank_name: a.bank_name,
        balance_kobo: a.bank_code === down ? 0 : a.balance_kobo,
        unavailable: a.bank_code === down,
      }))
      const total = cards.filter((c) => !c.unavailable).reduce((s, c) => s + c.balance_kobo, 0)
      return json({ total_balance_kobo: total, banks: cards, feed: { items: feedItems } })
    }

    if (pathname === '/api/splitpay/preview') {
      const amount = Number(body.amount_kobo ?? 0)
      const recipient = (body.recipient ?? {}) as { account_number?: string }
      const customLegs = body.legs as { account_id?: string; amount_kobo?: number }[] | undefined
      const { legs, error } = planLegs(amount, customLegs)
      if (error) return error
      const isHigh = recipient.account_number === '9000000001'
      const totalFee = legs.reduce((s, l) => s + l.fee_kobo, 0)
      return json({
        flags: [],
        legs: legs.map((l) => ({ account_id: l.account_id, bank_name: l.bank_name, amount_kobo: l.amount_kobo, fee_kobo: l.fee_kobo })),
        amount_kobo: amount,
        total_fee_kobo: totalFee,
        total_debit_kobo: amount + totalFee,
        risk: {
          tier: isHigh ? 'high' : 'low',
          reasons: isHigh ? ['reported_by_multiple_people'] : ['no_reports_and_no_warning_signs'],
        },
      })
    }

    if (pathname === '/api/splitpay/execute') {
      const amount = Number(body.amount_kobo ?? 0)
      const customLegs = body.legs as { account_id?: string; amount_kobo?: number }[] | undefined
      const { legs, error } = planLegs(amount, customLegs)
      if (error) return error
      const totalFee = legs.reduce((s, l) => s + l.fee_kobo, 0)
      const id = `PAY-${payments.size + 1}`
      payments.set(id, { amount_kobo: amount, total_fee_kobo: totalFee, legs, failed: failureMode })
      return json({ id, state: 'planned', total_fee_kobo: totalFee, message: 'Starting payment', legs: [] })
    }

    if (pathname.startsWith('/api/splitpay/')) {
      const id = pathname.split('/').pop()!
      const fallback = planLegs(15_000_000).legs
      const p = payments.get(id) ?? {
        amount_kobo: 15_000_000,
        total_fee_kobo: fallback.reduce((s, l) => s + l.fee_kobo, 0),
        legs: fallback,
        failed: failureMode,
      }
      if (p.failed) {
        return json({
          id,
          state: 'rolled_back',
          total_fee_kobo: p.total_fee_kobo,
          message: 'We reversed the earlier steps. Your money is back.',
          legs: p.legs.map((l, i) => ({
            account_id: l.account_id,
            bank_code: l.bank_code,
            amount_kobo: l.amount_kobo,
            fee_kobo: l.fee_kobo,
            state: i === p.legs.length - 1 ? 'failed' : 'reversed',
          })),
        })
      }
      return json({
        id,
        state: 'completed',
        total_fee_kobo: p.total_fee_kobo,
        message: 'Payment sent.',
        legs: p.legs.map((l) => ({
          account_id: l.account_id,
          bank_code: l.bank_code,
          amount_kobo: l.amount_kobo,
          fee_kobo: l.fee_kobo,
          state: 'collected',
        })),
      })
    }

    if (pathname === '/api/splitreceive/rules') {
      if (method === 'PUT') {
        const dests = (body.destinations ?? []) as { account_id?: string; percent?: number; fixed_kobo?: number }[]
        const pctSum = dests.reduce((s, d) => s + (d.percent ?? 0), 0)
        if (pctSum > 100) {
          return json({ error: { code: 'INVALID_RULES', message: 'Total percentage cannot exceed 100%.' } }, 422)
        }
        rules = {
          receiving_account_id: String(body.receiving_account_id ?? 'acc_apex_1'),
          destinations: dests,
          standing_consent_at: new Date().toISOString(),
          active: true,
        }
        return json({ rules })
      }
      if (method === 'DELETE') {
        if (rules) rules = { ...rules, active: false }
        return json({ status: 'disabled' })
      }
      return json({ rules })
    }

    if (pathname === '/api/splitreceive/runs') {
      return json({ runs })
    }

    if (pathname === '/api/reconciliation') {
      const credits = runs.map((r) => {
        const sent = r.legs.reduce((s, l) => s + l.amount_kobo, 0)
        const kept = r.amount_kobo - sent
        return {
          run_id: r.id,
          credit_id: r.credit_id,
          received_at: r.received_at,
          amount_kobo: r.amount_kobo,
          run_state: r.state,
          entries: [
            ...r.legs.map((l) => ({ kind: 'sent', amount_kobo: l.amount_kobo, fee_kobo: l.fee_kobo, destination: l.destination })),
            { kind: 'kept', amount_kobo: kept, fee_kobo: 0 },
          ],
          sent_kobo: sent,
          held_kobo: 0,
          kept_kobo: kept,
          balanced: true,
        }
      })
      const totals = credits.reduce(
        (acc, c) => ({
          credits: acc.credits + 1,
          credit_kobo: acc.credit_kobo + c.amount_kobo,
          sent_kobo: acc.sent_kobo + c.sent_kobo,
          held_kobo: 0,
          kept_kobo: acc.kept_kobo + c.kept_kobo,
          fees_kobo: acc.fees_kobo + 5_000,
        }),
        { credits: 0, credit_kobo: 0, sent_kobo: 0, held_kobo: 0, kept_kobo: 0, fees_kobo: 0 },
      )
      return json({ credits, totals })
    }

    if (pathname === '/api/demo/simulate-credit') {
      if (opts.simulateCredit404) {
        return new Response('404 page not found\n', { status: 404 })
      }
      const amt = Number(body.amount_kobo ?? 10_000_000)
      const verified = body.verified !== false
      const runId = `SR-000${runs.length + 1}`
      if (verified) {
        runs = [
          {
            id: runId,
            credit_id: `cr_${runs.length + 1}`,
            account_id: 'acc_apex_1',
            amount_kobo: amt,
            received_at: new Date().toISOString(),
            state: 'settled',
            legs: [
              { id: `l_${runs.length}_1`, position: 1, destination: { account_id: 'acc_delta_1', percent: 30 }, amount_kobo: Math.round(amt * 0.3), fee_kobo: 2_500, state: 'collected' },
              { id: `l_${runs.length}_2`, position: 2, destination: { account_id: 'acc_harbor_1', percent: 20 }, amount_kobo: Math.round(amt * 0.2), fee_kobo: 2_500, state: 'collected' },
            ],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          ...runs,
        ]
      }
      return json({
        credit: { id: 'cr_sim', account_id: 'acc_apex_1', amount_kobo: amt, sender: String(body.sender_name ?? 'Sender'), verified },
        scan: { new_runs: verified ? [runId] : [], ignored_unverified: verified ? 0 : 1 },
      })
    }

    if (pathname === '/api/demo/failure') {
      failureMode = body.mode !== 'none'
      return json({ status: 'ok' })
    }

    if (pathname === '/api/insights/shifts') {
      return json({ shifts: [] })
    }

    if (pathname === '/api/recipients/recent') {
      return json({ recipients: [] })
    }

    if (pathname === '/api/me') {
      return json({
        user: { id: 'usr_1', phone: '+2348012345678', display_name: 'Adaeze', bvn_verified: true, pin_set: true },
        onboarding: { bvn_verified: true, pin_set: true, complete: true },
        display_name: 'Adaeze',
        receiving_account: accounts[0],
      })
    }

    if (pathname === '/api/security/limits') {
      return json({ daily_limit_kobo: 50_000_000, spent_today_kobo: 5_000_000, remaining_kobo: 45_000_000, min_kobo: 100_000, max_kobo: 1_000_000_000 })
    }

    if (pathname === '/api/sessions') {
      return json({ sessions: [{ id: 'sess_1', current: true, expires_at: new Date(Date.now() + 86_400_000).toISOString() }] })
    }

    if (pathname === '/api/audit') {
      return json({ entries: [{ event: 'bank.linked', subject_id: 'lnk_1', at: new Date().toISOString() }] })
    }

    if (pathname === '/api/shield/check') {
      if (opts.failShieldCheck) {
        return json({ error: { code: 'INTERNAL', message: 'Shield check unavailable' } }, 500)
      }
      return json({ alert: activeShieldAlert })
    }

    if (pathname === '/api/shield/dismiss') {
      activeShieldAlert = null
      return json({ status: 'dismissed' })
    }

    if (pathname === '/api/reports') {
      return json({ status: 'recorded', report_id: 'rep_1' }, 201)
    }

    if (pathname === '/api/categories/override' && method === 'PUT') {
      const merchant = String(body.merchant ?? '')
      const cat = String(body.category ?? '')
      for (const item of feedItems) {
        if ((item.counterparty || item.category) === merchant) {
          item.category = cat
        }
      }
      return json({ status: 'ok' })
    }

    return json({})
  })

  vi.stubGlobal('fetch', stub)
  return {
    stub,
    setFailureMode: (v: boolean) => {
      failureMode = v
    },
  }
}
