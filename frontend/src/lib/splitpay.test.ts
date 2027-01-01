import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import { session } from '../api/session'
import { installMockBackendFetch } from '../test/mockFetch'
import { demoPayees } from './demoPayees'

const [LOW, , HIGH] = demoPayees('real').map((d) => d.recipient)

describe('Split-Pay Engine & Rollback (wire client)', () => {
  let setFailureMode: (v: boolean) => void

  beforeEach(() => {
    session.set('test-token')
    ;({ setFailureMode } = installMockBackendFetch())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    session.clear()
  })

  it('plans a multi-account payment when no single account covers the total', async () => {
    const preview = await api.splitPay.preview({
      amount_kobo: 15_000_000,
      recipient: LOW,
    })

    expect(preview.legs.length).toBeGreaterThan(1)
    const sumOfLegs = preview.legs.reduce((acc, leg) => acc + leg.amount_kobo, 0)
    expect(sumOfLegs).toBe(15_000_000)
    expect(preview.total_amount_kobo).toBe(15_000_000)
    expect(preview.total_fee_kobo).toBe(preview.legs.reduce((s, l) => s + l.fee_kobo, 0))
    expect(preview.total_fee_kobo).toBe(2_500)
  })

  it('previews and executes custom legs with server-computed fees', async () => {
    const legs = [
      { account_id: 'acc_delta_1', amount_kobo: 5_100_000 },
      { account_id: 'acc_savanna_1', amount_kobo: 3_000_000 },
      { account_id: 'acc_harbor_1', amount_kobo: 1_900_000 },
    ]
    const preview = await api.splitPay.preview({ amount_kobo: 10_000_000, recipient: LOW, legs })
    expect(preview.legs.map((l) => [l.account_id, l.amount_kobo, l.fee_kobo])).toEqual([
      ['acc_delta_1', 5_100_000, 500],
      ['acc_savanna_1', 3_000_000, 1_000],
      ['acc_harbor_1', 1_900_000, 2_500],
    ])
    expect(preview.total_fee_kobo).toBe(4_000)

    const exec = await api.splitPay.execute(
      { amount_kobo: 10_000_000, recipient: LOW, pin: '4821', legs },
      'custom-key-' + Date.now(),
    )
    const status = await api.splitPay.status(exec.payment_id)
    expect(status.total_fee_kobo).toBe(4_000)
    expect(status.legs.map((l) => [l.account_id, l.amount_kobo])).toEqual([
      ['acc_delta_1', 5_100_000],
      ['acc_savanna_1', 3_000_000],
      ['acc_harbor_1', 1_900_000],
    ])
  })

  it('rejects an amount exceeding combined linked balances with INSUFFICIENT_FUNDS', async () => {
    await expect(
      api.splitPay.preview({
        amount_kobo: 100_000_000,
        recipient: LOW,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_FUNDS' })
  })

  it('detects high-risk recipient and flags risk tier correctly', async () => {
    const preview = await api.splitPay.preview({
      amount_kobo: 5_000_000,
      recipient: HIGH,
    })

    expect(preview.risk_tier).toBe('high')
    expect(preview.reasons?.length).toBeGreaterThan(0)
  })

  it('executes two-phase rollback when bank failure is active', async () => {
    setFailureMode(true)
    const exec = await api.splitPay.execute(
      { amount_kobo: 15_000_000, recipient: LOW, pin: '4821' },
      'test-key-' + Date.now(),
    )

    expect(exec.payment_id).toBeDefined()
    expect(exec.status).toBe('planned')

    const status = await api.splitPay.status(exec.payment_id)
    expect(status.state).toBe('rolled_back')
    expect(status.legs.some((l) => l.state === 'reversed')).toBe(true)
  })
})
