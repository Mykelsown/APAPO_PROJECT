import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { toApiError } from '../../api/errors'
import { formatKobo } from '../../lib/money'
import { Button, Card, Input, useToast } from '../ui'

interface Props {
  open: boolean
  creditId?: string
  amountKobo?: number
  counterparty?: string
  onClose: () => void
  onContinueAnyway?: () => void
  onResolved?: () => void
}

const TEN_DIGITS = /^\d{10}$/

function getPrefilledAccount(counterparty?: string): string {
  const trimmed = counterparty?.trim() ?? ''
  return TEN_DIGITS.test(trimmed) ? trimmed : ''
}

export function ScamShieldModal(props: Props) {
  // The body remounts each time the modal opens or target credit/sender changes, so state starts fresh.
  return props.open ? <ScamShieldBody key={`${props.creditId ?? ''}-${props.counterparty ?? ''}`} {...props} /> : null
}

function ScamShieldBody({
  creditId,
  amountKobo,
  counterparty,
  onClose,
  onContinueAnyway,
  onResolved,
}: Props) {
  const toast = useToast()
  const initialAccount = getPrefilledAccount(counterparty)
  const [secondsLeft, setSecondsLeft] = useState(10)
  const [reporting, setReporting] = useState(false)
  const [reportEvidence, setReportEvidence] = useState('')
  const [reportAccount, setReportAccount] = useState(initialAccount)
  const [accountError, setAccountError] = useState<string | undefined>()
  const [reportBank, setReportBank] = useState('access')
  const [submitting, setSubmitting] = useState(false)
  const [dismissing, setDismissing] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  async function handleReport() {
    const account = reportAccount.trim()
    if (!TEN_DIGITS.test(account)) {
      setAccountError('Enter a valid 10-digit NUBAN account number.')
      return
    }
    if (!reportEvidence.trim()) {
      toast.show('Please provide a reference or reason as evidence.', 'error')
      return
    }
    setSubmitting(true)
    try {
      await api.safeSend.report({
        recipient: {
          bank_code: reportBank,
          account_number: account,
        },
        evidence_ref: reportEvidence.trim(),
      })
      if (creditId) {
        await api.safeSend.shieldDismiss(creditId)
      }
      toast.show('Scam report submitted. Thank you for protecting the community.', 'success')
      setReporting(false)
      onResolved?.()
      onClose()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDismiss() {
    if (!creditId) return
    setDismissing(true)
    try {
      await api.safeSend.shieldDismiss(creditId)
      toast.show('Wrong-transfer alert dismissed.', 'info')
      onResolved?.()
      onClose()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setDismissing(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shield-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-4 sm:items-center"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] text-[var(--color-peach-ink)]">
            <svg
              className="size-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m0-10.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285ZM12 16.5h.008v.008H12v-.008Z"
              />
            </svg>
          </div>
          <div>
            <h2 id="shield-title" className="type-section-title text-[var(--color-ink)]">
              Wrong-Transfer Scam Shield
            </h2>
            <p className="type-support text-[var(--color-ink-muted)] font-medium">Safe Send protection active</p>
          </div>
        </div>

        {amountKobo !== undefined && (
          <div className="type-support mt-4 rounded-xl border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-[var(--color-peach-ink)]">
            <p className="font-medium">
              Flagged credit: {formatKobo(amountKobo)}
              {counterparty ? ` from ${counterparty}` : ''}
            </p>
            <p className="type-support mt-0.5 opacity-90">
              This incoming transfer is not yet confirmed by the sending bank.
            </p>
          </div>
        )}

        {!reporting ? (
          <div className="mt-4 space-y-4">
            <p className="type-support text-[var(--color-ink-muted)]">
              If someone contacted you claiming they sent money by mistake and asked you to transfer it back, please
              pause. This is a common scam tactic.
            </p>

            <div className="type-support space-y-3 rounded-xl border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3.5">
              <div className="flex gap-3">
                <span className="type-support flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-mint-soft)] text-[var(--color-ink)]">
                  1
                </span>
                <p className="text-[var(--color-ink)]">
                  <strong>Do not send money back directly.</strong> Scammers ask you to transfer funds manually, then
                  ask their bank to reverse their initial deposit, debiting you twice.
                </p>
              </div>

              <div className="flex gap-3">
                <span className="type-support flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-mint-soft)] text-[var(--color-ink)]">
                  2
                </span>
                <p className="text-[var(--color-ink)]">
                  <strong>Ask your bank to reverse it.</strong> Contact your bank and request an official reversal of
                  the unexpected transfer.
                </p>
              </div>

              <div className="flex gap-3">
                <span className="type-support flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-mint-soft)] text-[var(--color-ink)]">
                  3
                </span>
                <p className="text-[var(--color-ink)]">
                  <strong>Wait for bank confirmation.</strong> An official bank reversal leaves no room for duplicate
                  loss.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button
                variant="secondary"
                block
                onClick={() => {
                  setReportAccount(initialAccount)
                  setAccountError(undefined)
                  setReporting(true)
                }}
              >
                Report scam account
              </Button>
              {creditId && (
                <Button variant="secondary" block loading={dismissing} onClick={handleDismiss}>
                  Dismiss alert
                </Button>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button onClick={onClose} block>
                Keep my money safe
              </Button>

              {onContinueAnyway && (
                <Button
                  variant="ghost"
                  block
                  disabled={secondsLeft > 0}
                  onClick={onContinueAnyway}
                  className="type-support text-[var(--color-ink-muted)] font-semibold"
                >
                  {secondsLeft > 0 ? `I understand the risk (wait ${secondsLeft}s)` : 'I still want to continue'}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="type-support text-[var(--color-ink-muted)] font-medium">
              Help protect other users. Enter the 10-digit account number of the person requesting a return transfer.
            </p>

            <Card className="space-y-3 bg-[var(--color-surface-subtle)]">
              <Input
                label="Scammer account number (10 digits)"
                value={reportAccount}
                onChange={(e) => {
                  setReportAccount(e.target.value.replace(/\D/g, '').slice(0, 10))
                  if (accountError) setAccountError(undefined)
                }}
                placeholder="10-digit NUBAN account number"
                inputMode="numeric"
                maxLength={10}
                autoComplete="off"
                error={accountError}
                className=""
              />

              <label className="type-support block text-[var(--color-ink)] font-semibold">
                <span>Bank</span>
                <select
                  value={reportBank}
                  onChange={(e) => setReportBank(e.target.value)}
                  className="type-support mt-1.5 min-h-11 block w-full rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-3 text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                >
                  <option value="access">Access Bank</option>
                  <option value="gtbank">GTBank</option>
                  <option value="zenith">Zenith Bank</option>
                  <option value="uba">UBA</option>
                  <option value="other">Other bank</option>
                </select>
              </label>

              <Input
                label="Evidence or narration reference"
                value={reportEvidence}
                onChange={(e) => setReportEvidence(e.target.value)}
                placeholder="e.g. TXN reference, phone number, chat log"
                hint="Required to verify the scam report."
              />
            </Card>

            <div className="flex gap-2 pt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setAccountError(undefined)
                  setReporting(false)
                }}
                className="flex-1"
              >
                Back
              </Button>
              <Button onClick={handleReport} loading={submitting} className="flex-1">
                Submit report
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
