// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { session } from '../api/session'
import { installMockBackendFetch } from './mockFetch'
import { renderApp, SLOW } from './renderApp'

async function startPayment(user: ReturnType<typeof userEvent.setup>, amount: string, payee: RegExp) {
  await user.type(await screen.findByLabelText(/transfer amount/i, {}, SLOW), amount)
  await screen.findByRole('option', { name: /apex bank/i }, SLOW)
  await user.click(screen.getByRole('button', { name: payee }))
  await user.click(screen.getByRole('button', { name: /calculate split-pay plan/i }))
  await screen.findByText(/paid from \d accounts?/i, {}, SLOW)
}

async function enterPinAndPay(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /confirm with pin/i }))
  await user.click(await screen.findByRole('button', { name: /use keyboard/i }))
  await user.type(screen.getByLabelText(/security pin/i), '4821')
  await user.click(screen.getByRole('button', { name: /pay now/i }))
}

describe('demo path (stubbed wire backend)', () => {
  let setFailureMode: (v: boolean) => void

  beforeEach(() => {
    session.set('test-token')
    ;({ setFailureMode } = installMockBackendFetch())
    try {
      localStorage.clear()
    } catch {
      // storage unavailable
    }
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    session.clear()
  })

  it('shows combined balance, Money Map per bank, and flags unverified credit', async () => {
    renderApp('/')
    expect(await screen.findByText(/total combined balance/i, {}, SLOW)).toBeInTheDocument()
    expect((await screen.findAllByText('₦200,000.00')).length).toBeGreaterThan(0)
    for (const bank of ['Apex Bank', 'Delta Trust Bank', 'Savanna Bank', 'Harbor MFB']) {
      expect(screen.getAllByText(bank).length).toBeGreaterThan(0)
    }
    expect(screen.getAllByText(/unverified credit\. potential scam or reversal/i).length).toBeGreaterThan(0)
  }, 30_000)

  it('pays an amount no single account covers, across three banks, and shows a receipt', async () => {
    const user = userEvent.setup()
    renderApp('/pay')
    await startPayment(user, '150000', /ada n\./i)

    expect(screen.getByText(/paid from 3 accounts/i)).toBeInTheDocument()
    expect(screen.getByText(/low risk/i)).toBeInTheDocument()

    await enterPinAndPay(user)
    expect(await screen.findByRole('heading', { name: 'Payment sent' }, { timeout: 30_000 })).toBeInTheDocument()
    expect(screen.getByText(/total charged/i)).toBeInTheDocument()
    for (const bank of ['Apex Bank', 'Delta Trust Bank', 'Savanna Bank']) {
      expect(screen.getAllByText(bank).length).toBeGreaterThan(0)
    }
  }, 60_000)

  it('blocks a high-risk recipient until the user explicitly accepts the risk', async () => {
    const user = userEvent.setup()
    renderApp('/pay')
    await startPayment(user, '5000', /flagged account/i)

    expect(screen.getByText(/high risk recipient detected/i)).toBeInTheDocument()
    const confirm = screen.getByRole('button', { name: /confirm with pin/i })
    expect(confirm).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: /i understand the confirmed fraud reports/i }))
    await waitFor(() => expect(confirm).toBeEnabled())
  }, 30_000)

  it('reverses the earlier steps when a leg fails and tells the user their money is back', async () => {
    setFailureMode(true)
    const user = userEvent.setup()
    renderApp('/pay')
    await startPayment(user, '145000', /ada n\./i)
    await enterPinAndPay(user)

    expect(await screen.findByText(/reversal complete/i, {}, { timeout: 30_000 })).toBeInTheDocument()
    expect(screen.getByText(/your money is back/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  }, 60_000)
})
