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
    expect(preview.total_fee_kobo).toBe(preview.legs.length * 5000)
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
