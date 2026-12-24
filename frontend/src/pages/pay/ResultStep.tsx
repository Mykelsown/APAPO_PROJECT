import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { toApiError } from '../../api/errors'
import type { PaymentStatus, PreviewResponse } from '../../api/types'
import { ShareReceiptModal } from '../../components/pay/ShareReceiptModal'
import { Button, Card, useToast } from '../../components/ui'
import { formatKobo } from '../../lib/money'

interface Props {
  status: PaymentStatus
  preview: PreviewResponse
  recipient: string
  onRetry: () => void
  onNewPayment: () => void
  onDone: () => void
}

export function ResultStep({ status, preview, recipient, onRetry, onNewPayment, onDone }: Props) {
  const toast = useToast()
  const [showShare, setShowShare] = useState(false)
  const [currentStatus, setCurrentStatus] = useState<PaymentStatus>(status)
  const [checking, setChecking] = useState(false)
  const [refreshError, setRefreshError] = useState<string | null>(null)

  useEffect(() => {
    if (currentStatus.state !== 'needs_attention') return
    let active = true
    const timer = setInterval(async () => {
      try {
        const next = await api.splitPay.status(currentStatus.payment_id)
        if (active && next.state !== currentStatus.state) {
          setCurrentStatus(next)
        }
      } catch {
        // retry on next interval
      }
    }, 2000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [currentStatus])

  async function refreshReversal() {
    setChecking(true)
    setRefreshError(null)
    try {
      const next = await api.splitPay.status(currentStatus.payment_id)
      setCurrentStatus(next)
    } catch (e) {
      const msg = toApiError(e).message
      setRefreshError(msg)
      toast.show(msg, 'error')
    } finally {
      setChecking(false)
    }
  }

  // Payment Successful (1052:178)
  if (currentStatus.state === 'completed') {
    const totalDebited = preview.total_amount_kobo + preview.total_fee_kobo
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-7 space-y-5 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <div
              aria-hidden
              className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--color-mint-soft)] text-xl font-bold text-[var(--color-teal)]"
            >
              ✓
            </div>
            <div>
              <h2 className="text-2xl font-bold text-[var(--color-ink)]">Payment sent</h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                Payment successful · {formatKobo(preview.total_amount_kobo)} delivered to {recipient}.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-[1px] text-[var(--color-ink-muted)]">What happened</h3>
            <div className="space-y-2">
              {currentStatus.legs.map((l) => (
                <div
                  key={l.account_id}
                  className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] p-3 text-xs"
                >
                  <span className="font-semibold text-[var(--color-ink)]">
                    {l.bank_name ?? l.account_id} · <span className="font-mono">{formatKobo(l.amount_kobo)}</span>
                  </span>
                  <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 font-semibold text-[var(--color-teal)]">
                    Debited
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] p-3 text-xs">
                <span className="font-semibold text-[var(--color-ink)]">Recipient credited</span>
                <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 font-semibold text-[var(--color-teal)]">
                  Complete
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button onClick={onDone} className="flex-1">
              Done
            </Button>
            <Button variant="secondary" onClick={onNewPayment} className="flex-1">
              New Split-Pay
            </Button>
            <Button variant="secondary" onClick={() => setShowShare(true)}>
              Share receipt
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[var(--color-ink)]">Receipt</h3>
            <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-teal)]">
              Successful
            </span>
          </div>

          <div className="rounded-[14px] bg-[#042f2e] p-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[#bdf1db]">TOTAL DEBITED</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatKobo(totalDebited)}</p>
          </div>

          <dl className="space-y-2 text-xs">
            <Row k="Reference" v={currentStatus.payment_id} />
            {currentStatus.legs.map((l) => (
              <Row key={l.account_id} k={l.bank_name ?? l.account_id} v={formatKobo(l.amount_kobo)} />
            ))}
            <Row k="Fees" v={formatKobo(preview.total_fee_kobo)} />
            <Row k="Total charged" v={formatKobo(totalDebited)} bold />
          </dl>
        </Card>

        <ShareReceiptModal
          open={showShare}
          status={currentStatus}
          preview={preview}
          recipient={recipient}
          onClose={() => setShowShare(false)}
        />
      </div>
    )
  }

  // Reversal Complete (1052:530)
  if (currentStatus.state === 'rolled_back') {
    const totalRefunded = currentStatus.legs
      .filter((l) => l.state === 'reversed')
      .reduce((sum, l) => sum + l.amount_kobo, 0)
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-7 space-y-5 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <div
              aria-hidden
              className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--color-mint-soft)] text-xl font-bold text-[var(--color-teal)]"
            >
              ↺
            </div>
            <div>
              <h2 className="text-2xl font-bold text-[var(--color-ink)]">Reversal complete</h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                {currentStatus.message || 'Payment did not go through. We reversed the earlier steps. Your money is back.'}
              </p>
            </div>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5 text-xs font-medium text-[var(--color-ink)]">
            You can now start a new payment if you still need to pay this recipient.
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-[1px] text-[var(--color-ink-muted)]">What happened</h3>
            <ul className="space-y-2 text-xs">
              {currentStatus.legs.map((l) => (
                <li
                  key={l.account_id}
                  className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] p-3"
                >
                  <span className="font-semibold text-[var(--color-ink)]">{l.bank_name ?? l.account_id}</span>
                  <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 font-semibold text-[var(--color-teal)]">
                    {l.state === 'reversed' ? 'Returned' : l.state === 'failed' ? 'Could not be charged' : l.state}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" onClick={onDone} className="flex-1">
              Back to dashboard
            </Button>
            <Button onClick={onRetry} className="flex-1">
              Try again
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[var(--color-ink)]">Reversal record</h3>
            <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-teal)]">
              Refunded
            </span>
          </div>

          <div className="rounded-[14px] bg-[#042f2e] p-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[#bdf1db]">TOTAL REFUNDED</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatKobo(totalRefunded)}</p>
          </div>

          <dl className="space-y-2 text-xs">
            <Row k="Payment reference" v={currentStatus.payment_id} />
            <Row k="Net debit after reversal" v="₦0.00" bold />
          </dl>
        </Card>
      </div>
    )
  }

  // Reversal Pending / needs_attention (1052:354)
  const pendingRefund = currentStatus.legs
    .filter((l) => l.state !== 'failed')
    .reduce((sum, l) => sum + l.amount_kobo, 0)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <Card className="lg:col-span-7 space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--color-peach-surface)] text-xl font-bold text-[var(--color-peach-ink)]"
          >
            ⏳
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[var(--color-ink)]">Payment failed</h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              {currentStatus.message || 'We are returning debited funds back into your account.'}
            </p>
          </div>
        </div>

        <div
          role="alert"
          className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs font-semibold text-[var(--color-peach-ink)]"
        >
          Do not try again until the reversal is complete.
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-[1px] text-[var(--color-ink-muted)]">What happened</h3>
          <ul className="space-y-2 text-xs">
            {currentStatus.legs.map((l) => (
              <li
                key={l.account_id}
                className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] p-3"
              >
                <span className="font-semibold text-[var(--color-ink)]">
                  {l.bank_name ?? l.account_id} · <span className="font-mono">{formatKobo(l.amount_kobo)}</span>
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    l.state === 'reversed'
                      ? 'bg-[var(--color-mint-soft)] text-[var(--color-teal)]'
                      : 'bg-[var(--color-peach-surface)] text-[var(--color-peach-ink)]'
                  }`}
                >
                  {l.state === 'reversed' ? 'Returned' : l.state === 'failed' ? 'Not debited' : 'Refund pending'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {refreshError && (
          <div
            role="alert"
            className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-xs font-medium text-[var(--color-peach-ink)]"
          >
            {refreshError}
          </div>
        )}

        <div className="flex gap-3">
          <Button onClick={refreshReversal} loading={checking} className="flex-1">
            Check reversal status
          </Button>
          <Button variant="secondary" onClick={onDone} className="flex-1">
            Back to dashboard
          </Button>
        </div>
      </Card>

      <Card className="lg:col-span-5 space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--color-ink)]">Reversal record</h3>
          <span className="rounded-full bg-[var(--color-peach-surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-peach-ink)]">
            Reversal pending
          </span>
        </div>

        <div className="rounded-[14px] bg-[#042f2e] p-4 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[#f2b7a3]">REFUND PENDING</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatKobo(pendingRefund)}</p>
        </div>

        <dl className="space-y-2 text-xs">
          <Row k="Payment reference" v={currentStatus.payment_id} />
          <Row k="Reversal attempts" v={String(currentStatus.reversal_attempt_count ?? 1)} />
        </dl>
      </Card>
    </div>
  )
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={bold ? 'flex justify-between border-t border-[var(--color-border-card)] pt-2 font-bold text-[var(--color-ink)]' : 'flex justify-between'}>
      <dt className="text-[var(--color-ink-muted)] font-medium">{k}</dt>
      <dd className="font-mono tabular-nums font-semibold text-[var(--color-ink)]">{v}</dd>
    </div>
  )
}
