import { useEffect, useRef, useState } from 'react'
import { api } from '../../api/client'
import { toApiError, type ApiError } from '../../api/errors'
import type { LegState, PaymentState, PaymentStatus, PreviewLeg } from '../../api/types'
import { ErrorState } from '../../components/ErrorState'
import { Card, cx } from '../../components/ui'
import { formatKobo } from '../../lib/money'

const TERMINAL: PaymentState[] = ['completed', 'rolled_back', 'needs_attention']
const POLL_MS = 900

const legText: Record<LegState, string> = {
  pending: 'Waiting',
  collected: 'Debited',
  failed: 'Failed',
  reversed: 'Returned',
}

interface Props {
  paymentId: string
  planned: PreviewLeg[]
  totalAmountKobo: number
  totalFeeKobo: number
  onDone: (status: PaymentStatus) => void
}

export function ProgressStep({ paymentId, planned, totalAmountKobo, totalFeeKobo, onDone }: Props) {
  const [status, setStatus] = useState<PaymentStatus | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [attempt, setAttempt] = useState(0)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    async function tick() {
      try {
        const s = await api.splitPay.status(paymentId)
        if (cancelled) return
        setStatus(s)
        setError(null)
        if (TERMINAL.includes(s.state)) {
          timer = setTimeout(() => !cancelled && doneRef.current(s), 600)
          return
        }
      } catch (e) {
        if (cancelled) return
        const err = toApiError(e)
        setError(err)
        if (err.code === 'UNAUTHORIZED' || err.code === 'NOT_FOUND') return
      }
      timer = setTimeout(tick, POLL_MS)
    }
    void tick()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [paymentId, attempt])

  const rows =
    status?.legs ??
    planned.map((l) => ({ account_id: l.account_id, bank_name: l.bank_name, amount_kobo: l.amount_kobo, state: 'pending' as LegState }))
  const bankOf = (id: string) => planned.find((p) => p.account_id === id)?.bank_name ?? id

  const anyCollected = rows.some((r) => r.state === 'collected')
  const allCollected = rows.every((r) => r.state === 'collected')

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Processing Timeline */}
      <Card className="lg:col-span-7 space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-ink)]">Your payment is processing</h2>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]" role="status" aria-live="polite">
            {status?.message ?? 'We’re checking the bank debits before confirming delivery to the recipient.'}
          </p>
        </div>

        <div className="rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5 text-xs font-medium text-[var(--color-ink)]">
          Wait for a final result before trying again.
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-[1px] text-[var(--color-ink-muted)]">Payment progress</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] p-3 text-xs">
              <span className="font-semibold text-[var(--color-ink)]">PIN confirmed</span>
              <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 font-semibold text-[var(--color-teal)]">
                Complete
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] p-3 text-xs">
              <span className="font-semibold text-[var(--color-ink)]">Checking bank debits</span>
              <span
                className={cx(
                  'rounded-full px-2.5 py-0.5 font-semibold',
                  allCollected
                    ? 'bg-[var(--color-mint-soft)] text-[var(--color-teal)]'
                    : 'bg-[var(--color-peach-surface)] text-[var(--color-peach-ink)]',
                )}
              >
                {allCollected ? 'Complete' : anyCollected ? 'In progress' : 'Checking'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] p-3 text-xs">
              <span className="font-semibold text-[var(--color-ink)]">Recipient credit</span>
              <span className="rounded-full bg-[var(--color-surface-subtle)] px-2.5 py-0.5 font-semibold text-[var(--color-ink-muted)]">
                {status?.state === 'completed' ? 'Confirmed' : status?.state === 'sending' ? 'Sending' : 'Not yet confirmed'}
              </span>
            </div>
          </div>
        </div>

        {error && <ErrorState error={error} onRetry={error.code === 'NETWORK_ERROR' ? () => setAttempt((n) => n + 1) : undefined} />}
      </Card>

      {/* Right: Payment Details */}
      <Card className="lg:col-span-5 space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--color-ink)]">Payment details</h3>
          <span className="rounded-full bg-[var(--color-peach-surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-peach-ink)]">
            Processing
          </span>
        </div>

        <div className="rounded-[14px] bg-[#042f2e] p-4 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[#bdf1db]">PLANNED TOTAL DEBIT</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatKobo(totalAmountKobo + totalFeeKobo)}</p>
        </div>

        <ul className="divide-y divide-[var(--color-border-card)] text-xs">
          {rows.map((l) => (
            <li key={l.account_id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold text-[var(--color-ink)]">{('bank_name' in l && l.bank_name) || bankOf(l.account_id)}</p>
                <p className="font-mono text-[var(--color-ink-muted)]">{formatKobo(l.amount_kobo)}</p>
              </div>
              <span className="rounded-full bg-[var(--color-surface-subtle)] px-2.5 py-0.5 font-semibold text-[var(--color-ink)]">
                {legText[l.state]}
              </span>
            </li>
          ))}
        </ul>

        <div className="flex justify-between border-t border-[var(--color-border-card)] pt-3 text-xs">
          <span className="text-[var(--color-ink-muted)]">Reference</span>
          <span className="font-mono font-semibold text-[var(--color-ink)]">{paymentId}</span>
        </div>
      </Card>
    </div>
  )
}
