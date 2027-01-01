import { describe, expect, it, vi } from 'vitest'
import type { TokenStorage } from './client.ts'
import { ApiError, toApiError } from './errors.ts'
import { REASON_TEXT, createRealApi } from './real.ts'

function makeStorage(initial?: { access?: string; refresh?: string }): TokenStorage & { clears: number } {
  let access: string | null = initial?.access ?? null
  let refresh: string | null = initial?.refresh ?? null
  const storage: TokenStorage & { clears: number } = {
    clears: 0,
    get: () => access,
    set: (t) => {
      access = t
    },
    getRefresh: () => refresh,
    setRefresh: (t) => {
      refresh = t
    },
    clear: () => {
      access = null
      refresh = null
      storage.clears += 1
    },
  }
  return storage
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('ApiError & toApiError', () => {
  it('preserves ApiError instances and normalizes unknown errors to NETWORK_ERROR', () => {
    const original = new ApiError({ code: 'INVALID_PIN', message: 'Wrong PIN' }, 401)
    expect(toApiError(original)).toBe(original)

    const fallback = toApiError(new TypeError('Failed to fetch'))
    expect(fallback).toBeInstanceOf(ApiError)
    expect(fallback.code).toBe('NETWORK_ERROR')
  })
})

describe('createRealApi', () => {
  it('strips trailing slash from baseUrl and attaches Bearer token from storage', async () => {
    const calls: { url: string; init?: RequestInit }[] = []
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      calls.push({ url: String(input), init })
      return jsonResponse(200, { recipients: [] })
    })
    const storage = makeStorage({ access: 'tok_abc' })
    const api = createRealApi({ baseUrl: 'http://127.0.0.1:8080/', storage, fetchFn })

    await api.recipients.recent(10)

    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('http://127.0.0.1:8080/api/recipients/recent?limit=10')
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe('Bearer tok_abc')
  })

  it('performs single-flight token refresh on concurrent 401 invalid_token responses and retries with new token', async () => {
    const storage = makeStorage({ access: 'expired_tok', refresh: 'ref_1' })
    const onUnauthorized = vi.fn()
    let refreshCount = 0

    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = String(input)
      const headers = (init?.headers ?? {}) as Record<string, string>
      if (url.endsWith('/api/auth/refresh')) {
        refreshCount += 1
        expect(JSON.parse(String(init?.body))).toEqual({ refresh_token: 'ref_1' })
        return jsonResponse(200, { access_token: 'fresh_tok', refresh_token: 'ref_2' })
      }
      if (headers.Authorization === 'Bearer expired_tok') {
        return jsonResponse(401, { error: { code: 'invalid_token', message: 'Expired' } })
      }
      if (headers.Authorization === 'Bearer fresh_tok') {
        if (url.endsWith('/api/accounts')) {
          return jsonResponse(200, { accounts: [], unavailable: [] })
        }
        return jsonResponse(200, { shifts: [] })
      }
      return jsonResponse(500, { error: { code: 'unexpected', message: 'unexpected auth header' } })
    })

    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })
    const [accts, shifts] = await Promise.all([api.accounts.list(), api.insights.shifts()])

    expect(accts).toEqual({ accounts: [] })
    expect(shifts).toEqual({ shifts: [] })
    expect(refreshCount).toBe(1)
    expect(storage.get()).toBe('fresh_tok')
    expect(storage.getRefresh()).toBe('ref_2')
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('clears storage and invokes onUnauthorized when refresh fails', async () => {
    const storage = makeStorage({ access: 'expired_tok', refresh: 'bad_ref' })
    const onUnauthorized = vi.fn()

    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
      const url = String(input)
      if (url.endsWith('/api/auth/refresh')) {
        return jsonResponse(401, { error: { code: 'invalid_token', message: 'Refresh expired' } })
      }
      return jsonResponse(401, { error: { code: 'invalid_token', message: 'Access expired' } })
    })

    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })

    await expect(api.accounts.list()).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
    expect(storage.get()).toBeNull()
    expect(storage.getRefresh()).toBeNull()
    expect(storage.clears).toBe(1)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('does not trigger refresh on auth.login 401 invalid_credentials', async () => {
    const storage = makeStorage({ refresh: 'ref_1' })
    const onUnauthorized = vi.fn()
    const fetchFn = vi.fn(async () =>
      jsonResponse(401, { error: { code: 'invalid_credentials', message: 'Wrong phone or PIN.' } }),
    )

    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })
    await expect(api.auth.login({ phone: '08012345678', pin: '0000' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
      status: 401,
    })
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('forwards Idempotency-Key on splitPay.execute', async () => {
    const storage = makeStorage({ access: 'tok_1' })
    const fetchFn = vi.fn(async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>
      expect(headers['Idempotency-Key']).toBe('idem-key-12345')
      return jsonResponse(202, { id: 'pay_1', state: 'planned', message: 'Queued', legs: [] })
    })
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn })
    const res = await api.splitPay.execute(
      { amount_kobo: 500_000, recipient: { apapo_phone: '08098765432' }, pin: '4821' },
      'idem-key-12345',
    )
    expect(res).toEqual({ payment_id: 'pay_1', status: 'planned' })
  })

  it('forwards display_name in auth.setPin and rejects mismatched PINs locally', async () => {
    const storage = makeStorage({ access: 'tok_1' })
    const bodies: unknown[] = []
    const fetchFn = vi.fn(async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)))
      return jsonResponse(200, { user: { id: 'u1', phone: '+2348012345678', bvn_verified: true, pin_set: true } })
    })
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn })

    await expect(api.auth.setPin({ pin: '4821', confirm_pin: '1111' })).rejects.toMatchObject({ code: 'PIN_MISMATCH' })
    expect(fetchFn).not.toHaveBeenCalled()

    await api.auth.setPin({ pin: '4821', confirm_pin: '4821', display_name: 'Samuel Okon' })
    await api.auth.setPin({ pin: '4821', confirm_pin: '4821' })

    expect(bodies).toEqual([{ pin: '4821', display_name: 'Samuel Okon' }, { pin: '4821' }])
  })

  it('implements payments.list with optional pagination query parameters', async () => {
    const storage = makeStorage({ access: 'tok_1' })
    const urls: string[] = []
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
      urls.push(String(input))
      return jsonResponse(200, {
        payments: [
          {
            id: 'pay_2',
            state: 'completed',
            amount_kobo: 250_000,
            fee_kobo: 5_000,
            recipient: { recipient_type: 'apapo', masked_display_name: 'Bola A.' },
            created_at: '2026-12-15T10:00:00Z',
            updated_at: '2026-12-15T10:00:05Z',
          },
        ],
        next_before: null,
      })
    })
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn })

    const page1 = await api.payments.list()
    const page2 = await api.payments.list({ limit: 10, before: 'pay_9' })

    expect(urls).toEqual([
      'http://localhost:8080/api/payments',
      'http://localhost:8080/api/payments?limit=10&before=pay_9',
    ])
    expect(page1.payments[0].id).toBe('pay_2')
    expect(page2.next_before).toBeNull()
  })

  it('implements accounts.listWithStatus preserving unavailable banks and accounts.list backwards-compatibly', async () => {
    const storage = makeStorage({ access: 'tok_1' })
    const fetchFn = vi.fn(async () =>
      jsonResponse(200, {
        accounts: [
          {
            id: 'acc_1',
            link_id: 'lnk_1',
            bank_code: 'apex',
            bank_name: 'Apex Bank',
            account_name: 'Samuel Okon',
            account_number: '******3241',
            balance_kobo: 7_000_000,
          },
        ],
        unavailable: [{ bank_code: 'harbor', link_id: 'lnk_4' }],
      }),
    )
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn })

    const compat = await api.accounts.list()
    const full = await api.accounts.listWithStatus()

    expect(compat.accounts).toHaveLength(1)
    expect(compat.accounts[0].account_id).toBe('acc_1')
    expect(full.unavailable).toEqual([{ bank_code: 'harbor', link_id: 'lnk_4' }])
  })

  it('clears storage and invokes onUnauthorized on security.logoutAll', async () => {
    const storage = makeStorage({ access: 'tok_1', refresh: 'ref_1' })
    const onUnauthorized = vi.fn()
    const fetchFn = vi.fn(async () => jsonResponse(200, { status: 'ok' }))
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })

    const res = await api.security.logoutAll()

    expect(res).toEqual({ status: 'logged_out' })
    expect(storage.get()).toBeNull()
    expect(storage.getRefresh()).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('scopes banksCache per client instance and translates wire mappers & error normalization', async () => {
    let bankCalls = 0
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
      const url = String(input)
      if (url.endsWith('/api/banks/supported')) {
        bankCalls += 1
        return jsonResponse(200, {
          banks: [{ code: 'apex', name: 'Apex Bank', supported: true }],
          consent: { duration_days: 90, required: ['accounts'], scopes: [{ id: 'accounts', label: 'Accounts' }] },
        })
      }
      if (url.endsWith('/api/risk/check')) {
        return jsonResponse(200, {
          tier: 'high',
          reasons: ['reported_by_multiple_people'],
          flags: ['high_risk'],
        })
      }
      throw new Error('offline')
    })

    const apiA = createRealApi({ baseUrl: 'http://localhost:8080', storage: makeStorage({ access: 'a' }), fetchFn })
    const apiB = createRealApi({ baseUrl: 'http://localhost:8080', storage: makeStorage({ access: 'b' }), fetchFn })

    await apiA.banks.supported()
    await apiA.banks.supported()
    expect(bankCalls).toBe(1)

    await apiB.banks.supported()
    expect(bankCalls).toBe(2)

    const risk = await apiA.safeSend.riskCheck({ amount_kobo: 100_000, recipient: {} })
    expect(risk.risk_tier).toBe('high')
    expect(risk.reasons).toEqual([REASON_TEXT.reported_by_multiple_people])

    await expect(apiA.dashboard.get()).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
  })

  it('clears local session on logoutAll even when server returns 401 and maps wire responses accurately', async () => {
    const storage = makeStorage({ access: 'tok_1', refresh: 'ref_1' })
    const onUnauthorized = vi.fn()
    const deletedPaths: string[] = []
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/api/sessions/logout-all')) {
        return jsonResponse(401, { error: { code: 'invalid_token', message: 'Already revoked' } })
      }
      if (url.endsWith('/api/dashboard?limit=100')) {
        return jsonResponse(200, {
          total_balance_kobo: 7_000_000,
          banks: [{ bank_code: 'apex', bank_name: 'Apex Bank', balance_kobo: 7_000_000, unavailable: false }],
          feed: {
            items: [
              {
                id: 'tx_1',
                bank_name: 'Apex Bank',
                direction: 'debit',
                amount_kobo: 150_000,
                counterparty: 'Bolt',
                category: 'transport',
                verification: 'confirmed',
                posted_at: '2026-12-15T09:00:00Z',
              },
            ],
          },
        })
      }
      if (url.endsWith('/api/insights/shifts')) {
        return jsonResponse(200, {
          shifts: [
            {
              category: 'food',
              direction: 'down',
              change_pct: 18,
              current: { total_kobo: 200_000, count: 4, average_kobo: 50_000, weekend_share_pct: 25 },
              previous: { total_kobo: 244_000, count: 5, average_kobo: 48_800, weekend_share_pct: 30 },
              top_counterparties: [{ name: 'Mama Put' }],
              supporting_transaction_ids: ['tx_2'],
            },
          ],
        })
      }
      if (url.endsWith('/api/audit?limit=50')) {
        return jsonResponse(200, {
          entries: [{ id: 'a1', event: 'pin_changed', subject_id: 'usr_1', at: '2026-12-15T08:00:00Z', detail: { ip_mask: '127.0' } }],
        })
      }
      if (url.endsWith('/api/security/limits')) {
        return jsonResponse(200, {
          daily_limit_kobo: 5_000_000,
          spent_today_kobo: 500_000,
          remaining_kobo: 4_500_000,
          min_kobo: 100_000,
          max_kobo: 50_000_000,
        })
      }
      if (url.endsWith('/api/me')) {
        return jsonResponse(200, {
          user: { id: 'usr_1', phone: '+2348012345678', bvn_verified: true, pin_set: true },
          onboarding: { bvn_verified: true, pin_set: true, complete: true },
          display_name: 'Samuel Okon',
          receiving_account: {
            id: 'acc_1',
            link_id: 'lnk_1',
            bank_code: 'apex',
            bank_name: 'Apex Bank',
            account_number: '******3241',
            balance_kobo: 7_000_000,
          },
        })
      }
      if (url.endsWith('/api/accounts')) {
        return jsonResponse(200, {
          accounts: [
            {
              id: 'acc_1',
              link_id: 'lnk_1',
              bank_code: 'apex',
              bank_name: 'Apex Bank',
              account_number: '******3241',
              balance_kobo: 7_000_000,
            },
          ],
        })
      }
      if (url.includes('/api/banks/lnk_1') && init?.method === 'DELETE') {
        deletedPaths.push(url)
        return jsonResponse(200, { status: 'revoked' })
      }
      return jsonResponse(404, { error: { code: 'not_found', message: 'Not found' } })
    })

    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })

    const dash = await api.dashboard.get()
    expect(dash.transaction_feed[0].amount_kobo).toBe(-150_000)
    expect(dash.transaction_feed[0].direction).toBe('outgoing')
    expect(dash.transaction_feed[0].category).toBe('Transport')

    const { shifts } = await api.insights.shifts()
    expect(shifts[0].category).toBe('Food & Dining')
    expect(shifts[0].percent_change).toBe(-18)
    expect(shifts[0].top_counterparties).toEqual(['Mama Put'])

    const audit = await api.security.audit()
    expect(audit[0]).toEqual({
      action: 'pin_changed',
      resource: 'usr_1',
      timestamp: '2026-12-15T08:00:00Z',
      details: 'ip mask: 127.0',
    })

    const limits = await api.security.getLimits()
    expect(limits.min_limit_kobo).toBe(100_000)
    expect(limits.max_limit_kobo).toBe(50_000_000)

    const me = await api.me.get()
    expect(me.display_name).toBe('Samuel Okon')
    expect(me.receiving_account?.account_id).toBe('acc_1')

    await api.banks.revoke('acc_1')
    expect(deletedPaths).toEqual(['http://localhost:8080/api/banks/lnk_1'])

    await expect(api.security.logoutAll()).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
    expect(storage.get()).toBeNull()
    expect(storage.getRefresh()).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('strips multiple trailing slashes from baseUrl', async () => {
    const urls: string[] = []
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
      urls.push(String(input))
      return jsonResponse(200, { recipients: [] })
    })
    const api = createRealApi({ baseUrl: 'http://127.0.0.1:8080///', storage: makeStorage({ access: 'tok' }), fetchFn })
    await api.recipients.recent(5)
    expect(urls).toEqual(['http://127.0.0.1:8080/api/recipients/recent?limit=5'])
  })

  it('treats malformed 200 refresh JSON as failed refresh without storing undefined', async () => {
    const storage = makeStorage({ access: 'expired_tok', refresh: 'ref_1' })
    const onUnauthorized = vi.fn()
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
      if (String(input).endsWith('/api/auth/refresh')) {
        return jsonResponse(200, {})
      }
      return jsonResponse(401, { error: { code: 'invalid_token', message: 'Expired' } })
    })
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })

    await expect(api.accounts.list()).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
    expect(storage.get()).toBeNull()
    expect(storage.getRefresh()).toBeNull()
    expect(storage.clears).toBe(1)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('throws ApiError HTTP_ERROR on 200 OK non-JSON body instead of raw SyntaxError', async () => {
    const fetchFn = vi.fn(async () => new Response('<html>SPA fallback</html>', { status: 200 }))
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage: makeStorage({ access: 'tok' }), fetchFn })

    await expect(api.accounts.list()).rejects.toSatisfy(
      (err: unknown) => err instanceof ApiError && err.code === 'HTTP_ERROR' && err.status === 200,
    )
  })

  it('skips redundant refresh on staggered 401 when token was already rotated in storage', async () => {
    const storage = makeStorage({ access: 'tok_1', refresh: 'ref_1' })
    let refreshCount = 0
    let releaseSlow401!: () => void
    const slow401Gate = new Promise<void>((resolve) => {
      releaseSlow401 = resolve
    })

    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = String(input)
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization
      if (url.endsWith('/api/auth/refresh')) {
        refreshCount += 1
        return jsonResponse(200, { access_token: 'tok_2', refresh_token: 'ref_2' })
      }
      if (url.endsWith('/api/accounts')) {
        if (auth === 'Bearer tok_1') return jsonResponse(401, { error: { code: 'invalid_token', message: 'Expired' } })
        return jsonResponse(200, { accounts: [] })
      }
      if (url.endsWith('/api/insights/shifts')) {
        if (auth === 'Bearer tok_1') {
          await slow401Gate
          return jsonResponse(401, { error: { code: 'invalid_token', message: 'Expired' } })
        }
        return jsonResponse(200, { shifts: [] })
      }
      return jsonResponse(404, { error: { code: 'not_found', message: 'Not found' } })
    })

    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn })
    const pSlow = api.insights.shifts()
    const accts = await api.accounts.list()
    expect(accts).toEqual({ accounts: [] })
    expect(refreshCount).toBe(1)

    releaseSlow401()
    const shifts = await pSlow
    expect(shifts).toEqual({ shifts: [] })
    expect(refreshCount).toBe(1)
  })

  it('guards null accounts in banks.link and forwards recipient in splitPay.preview', async () => {
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
      const url = String(input)
      if (url.endsWith('/api/banks/supported')) {
        return jsonResponse(200, {
          banks: [{ code: 'apex', name: 'Apex Bank', supported: true }],
          consent: { duration_days: 90, required: ['accounts'], scopes: [{ id: 'accounts', label: 'Accounts' }] },
        })
      }
      if (url.endsWith('/api/banks/link')) {
        return jsonResponse(200, { accounts: null })
      }
      if (url.endsWith('/api/splitpay/preview')) {
        return jsonResponse(200, {
          legs: [{ account_id: 'a1', bank_name: 'Apex Bank', amount_kobo: 50_000, fee_kobo: 0 }],
          amount_kobo: 50_000,
          total_fee_kobo: 0,
          risk: { tier: 'low', reasons: ['no_reports_and_no_warning_signs'] },
          recipient: { recipient_type: 'apapo', masked_display_name: 'Bola A.' },
        })
      }
      return jsonResponse(404, { error: { code: 'not_found', message: 'Not found' } })
    })

    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage: makeStorage({ access: 'tok' }), fetchFn })
    const linked = await api.banks.link({ bank_name: 'Apex Bank', consent: true })
    expect(linked).toEqual({ account_id: '', masked_number: '' })

    const preview = await api.splitPay.preview({ amount_kobo: 50_000, recipient: { apapo_phone: '08098765432' } })
    expect(preview.recipient).toEqual({ recipient_type: 'apapo', masked_display_name: 'Bola A.' })
  })

  it('normalizes non-JSON 502/504 gateway errors to ApiError HTTP_ERROR', async () => {
    for (const status of [502, 504] as const) {
      const fetchFn = vi.fn(async () => new Response(`<html>${status} Gateway Error</html>`, { status }))
      const api = createRealApi({ baseUrl: 'http://localhost:8080', storage: makeStorage({ access: 'tok' }), fetchFn })

      await expect(api.dashboard.get()).rejects.toSatisfy(
        (err: unknown) =>
          err instanceof ApiError &&
          err.code === 'HTTP_ERROR' &&
          err.status === status &&
          err.message === `Request failed (${status}).`,
      )
    }
  })

  it('skips token refresh on 401 with code unauthorized', async () => {
    const storage = makeStorage({ access: 'tok', refresh: 'ref_1' })
    const onUnauthorized = vi.fn()
    const fetchFn = vi.fn(async () =>
      jsonResponse(401, { error: { code: 'unauthorized', message: 'Sign in to continue.' } }),
    )
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })

    await expect(api.accounts.list()).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('clears storage and invokes onUnauthorized on 401 invalid_token when no refresh token is stored', async () => {
    const storage = makeStorage({ access: 'expired_tok' })
    const onUnauthorized = vi.fn()
    const fetchFn = vi.fn(async () =>
      jsonResponse(401, { error: { code: 'invalid_token', message: 'Your session has expired.' } }),
    )
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn, onUnauthorized })

    await expect(api.accounts.list()).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(storage.clears).toBe(1)
    expect(storage.get()).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('forwards custom legs in splitPay.preview/execute and preserves fees in splitPay.status', async () => {
    const storage = makeStorage({ access: 'tok_1' })
    const sent: { url: string; body?: unknown }[] = []
    const legs = [
      { account_id: 'acc_delta_1', amount_kobo: 6_000_000 },
      { account_id: 'acc_savanna_1', amount_kobo: 4_000_000 },
    ]
    const fetchFn = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = String(input)
      sent.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined })
      if (url.endsWith('/api/banks/supported')) {
        return jsonResponse(200, {
          banks: [
            { code: 'delta', name: 'Delta Trust Bank', supported: true },
            { code: 'savanna', name: 'Savanna Bank', supported: true },
          ],
        })
      }
      if (url.endsWith('/api/splitpay/preview')) {
        return jsonResponse(200, {
          legs: [
            { account_id: 'acc_delta_1', bank_name: 'Delta Trust Bank', amount_kobo: 6_000_000, fee_kobo: 500 },
            { account_id: 'acc_savanna_1', bank_name: 'Savanna Bank', amount_kobo: 4_000_000, fee_kobo: 1000 },
          ],
          amount_kobo: 10_000_000,
          total_fee_kobo: 1500,
          risk: { tier: 'low', reasons: ['no_reports_and_no_warning_signs'] },
        })
      }
      if (url.endsWith('/api/splitpay/execute')) {
        return jsonResponse(202, { id: 'pay_custom', state: 'planned', message: 'Queued', legs: [] })
      }
      return jsonResponse(200, {
        id: 'pay_custom',
        state: 'completed',
        total_fee_kobo: 1500,
        message: 'Payment sent.',
        legs: [
          { account_id: 'acc_delta_1', bank_code: 'delta', amount_kobo: 6_000_000, fee_kobo: 500, state: 'collected' },
          { account_id: 'acc_savanna_1', bank_code: 'savanna', amount_kobo: 4_000_000, fee_kobo: 1000, state: 'collected' },
        ],
      })
    })
    const api = createRealApi({ baseUrl: 'http://localhost:8080', storage, fetchFn })
    await api.splitPay.preview({ amount_kobo: 10_000_000, recipient: { apapo_phone: '08098765432' }, legs })
    await api.splitPay.execute({ amount_kobo: 10_000_000, recipient: { apapo_phone: '08098765432' }, pin: '4821', legs }, 'custom-idem-1234')
    const st = await api.splitPay.status('pay_custom')

    expect(sent.find((s) => s.url.endsWith('/api/splitpay/preview'))?.body).toMatchObject({ legs })
    expect(sent.find((s) => s.url.endsWith('/api/splitpay/execute'))?.body).toMatchObject({ legs })
    expect(st.total_fee_kobo).toBe(1500)
    expect(st.legs.map((l) => l.fee_kobo)).toEqual([500, 1000])
  })
})

