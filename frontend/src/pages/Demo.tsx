import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { toApiError } from '../api/errors'
import { Button, Card, useToast } from '../components/ui'

export function Demo() {
  const nav = useNavigate()
  const toast = useToast()
  const [failureActive, setFailureActive] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleToggleFailure(enable: boolean) {
    setBusy(true)
    try {
      await api.demo.setFailure({
        bank_code: enable ? 'savanna' : undefined,
        mode: enable ? 'bank_down' : 'none',
      })
      setFailureActive(enable)
      toast.show(
        enable
          ? 'Failure mode activated: next payment will fail and trigger rollback'
          : 'Normal mode restored: payments will complete normally',
        enable ? 'info' : 'success',
      )
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleSimulateSalary() {
    setBusy(true)
    try {
      const res = await api.splitReceive.simulateCredit({
        amount_kobo: 10_000_000,
        sender_name: 'Northwind Tech Ltd (Salary)',
        verified: true,
      })
      toast.show(`₦100,000 salary credit simulated! New run created: ${res.scan?.new_runs[0] ?? 'SR-0002'}`, 'success')
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleSimulateUnverified() {
    setBusy(true)
    try {
      await api.splitReceive.simulateCredit({
        amount_kobo: 8_000_000,
        sender_name: 'Unknown Transfer',
        verified: false,
      })
      toast.show('₦80,000 unverified credit arrived. It was flagged for Wrong-Transfer Scam Shield.', 'info')
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex rounded-full bg-[var(--color-mint-soft)] px-3 py-1 text-xs font-bold text-[var(--color-teal)]">
            Sandbox Toolkit · Go Backend PROVIDER=mock
          </span>
          <h1 className="mt-1 text-2xl font-bold text-[var(--color-ink)]">Sandbox Demo Triggers</h1>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Trigger failure rollback and incoming deposit simulations directly against the Go backend.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/signin">
            <Button variant="secondary" className="text-xs">
              Sign in page
            </Button>
          </Link>
          <Link to="/">
            <Button variant="secondary" className="text-xs">
              Dashboard
            </Button>
          </Link>
        </div>
      </div>

      <div
        className={`rounded-[16px] border p-4.5 ${
          failureActive
            ? 'border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] text-[var(--color-peach-ink)]'
            : 'border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] text-[var(--color-ink)]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="font-bold text-sm">
              {failureActive ? 'Simulated Failure Active (Savanna Leg Down)' : 'Normal Mode Active (All Bank Legs Succeed)'}
            </p>
            <p className="text-xs mt-0.5">
              {failureActive
                ? 'The next Split-Pay will fail on the final leg and trigger atomic two-phase rollback.'
                : 'Payments will execute across all planned bank legs and complete successfully.'}
            </p>
          </div>
          <Button
            variant={failureActive ? 'secondary' : 'primary'}
            onClick={() => handleToggleFailure(!failureActive)}
            loading={busy}
            className="text-xs shrink-0"
          >
            {failureActive ? 'Reset to Normal' : 'Force Savanna Failure'}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-3 p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base">Unified Dashboard</h3>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Inspect combined liquidity, Money Map, and unverified deposit flagging.
            </p>
          </div>
          <Button block variant="secondary" onClick={() => nav('/')} className="text-xs">
            Open Dashboard
          </Button>
        </Card>

        <Card className="space-y-3 p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base">₦150,000 Split-Pay</h3>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Pay across 3 linked accounts with per-leg fees and Safe Send checks.
            </p>
          </div>
          <Button block onClick={() => nav('/pay')} className="text-xs">
            Start Split-Pay
          </Button>
        </Card>

        <Card className="space-y-3 p-5 sm:col-span-2">
          <div>
            <h3 className="font-bold text-base">Simulate Incoming Split-Receive Credits</h3>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Trigger a confirmed or unverified credit on the backend sandbox.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleSimulateSalary} loading={busy} className="text-xs flex-1">
              + ₦100,000 Confirmed Credit
            </Button>
            <Button variant="peach" onClick={handleSimulateUnverified} loading={busy} className="text-xs flex-1">
              + ₦80,000 Unverified (Scam Shield)
            </Button>
            <Button variant="secondary" onClick={() => nav('/receive')} className="text-xs">
              View Split-Receive →
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
