import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../api/client'
import { toApiError } from '../../api/errors'
import type { PaymentStatus, PreviewResponse, Recipient, ShareInput, ShieldAlert } from '../../api/types'
import { ErrorState } from '../../components/ErrorState'
import { cx, Skeleton, useToast } from '../../components/ui'
import { describeRecipient } from '../../lib/demoPayees'
import { useAsync } from '../../lib/useAsync'
import { AmountStep } from './AmountStep'
import { PinStep } from './PinStep'
import { PreviewStep } from './PreviewStep'
import { ProgressStep } from './ProgressStep'
import { ResultStep } from './ResultStep'

type Step = 'form' | 'preview' | 'pin' | 'progress' | 'result'

const subtitles: Record<Step, string> = {
  form: 'Make one payment using funds from multiple linked banks.',
  preview: 'Check the funding split and fees before confirming with your PIN.',
  pin: 'Confirm the payment and funding split with your Apapo PIN.',
  progress: 'Follow the payment status while your banks debit and settle.',
  result: 'Review the payment outcome and receipt.',
}

const PROGRESS_STEPS: { num: string; label: string; keys: Step[] }[] = [
  { num: '01', label: 'Amount & recipient', keys: ['form'] },
  { num: '02', label: 'Review split', keys: ['preview'] },
  { num: '03', label: 'Confirm PIN', keys: ['pin'] },
  { num: '04', label: 'Payment result', keys: ['progress', 'result'] },
]

interface Draft {
  amountText: string
  recipient?: Recipient
}

export function SplitPay() {
  const nav = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState<Step>('form')
  const [draft, setDraft] = useState<Draft>({ amountText: '' })
  const [initialPreview, setInitialPreview] = useState<PreviewResponse | null>(null)
  const [preview, setPreview] = useState<PreviewResponse | null>(null)
  const [customLegs, setCustomLegs] = useState<ShareInput[] | null>(null)
  const [repricing, setRepricing] = useState(false)
  const [repriceError, setRepriceError] = useState<string | undefined>()
  const [shieldAlert, setShieldAlert] = useState<ShieldAlert | null>(null)
  const [paymentId, setPaymentId] = useState<string | null>(null)
  const [result, setResult] = useState<PaymentStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()

  const accountsQuery = useAsync(() => api.accounts.list())
  const accounts = accountsQuery.data?.accounts ?? []

  // One key per confirmed plan. Retries after a network error reuse it so the backend cannot double charge.
  const idemKey = useRef<string | null>(null)
  const repriceSeq = useRef(0)

  function reset() {
    repriceSeq.current += 1
    setStep('form')
    setDraft({ amountText: '' })
    setInitialPreview(null)
    setPreview(null)
    setCustomLegs(null)
    setRepricing(false)
    setRepriceError(undefined)
    setShieldAlert(null)
    setPaymentId(null)
    setResult(null)
    setError(undefined)
    idemKey.current = null
  }

  function fail(e: unknown): string {
    const err = toApiError(e)
    if (err.code === 'UNAUTHORIZED') toast.show('Your session expired. Please sign in again.', 'error')
    return err.message
  }

  async function getPreview(amountKobo: number, recipient: Recipient, amountText: string) {
    setBusy(true)
    setError(undefined)
    try {
      const [p, shieldRes] = await Promise.all([
        api.splitPay.preview({ amount_kobo: amountKobo, recipient }),
        api.safeSend.shieldCheck(amountKobo).catch(() => null),
      ])
      const alert = shieldRes?.alert ?? null
      const nextPreview = {
        ...p,
        shield_warning: p.shield_warning || Boolean(alert),
      }
      repriceSeq.current += 1
      setDraft({ amountText, recipient })
      setShieldAlert(alert)
      setInitialPreview(nextPreview)
      setPreview(nextPreview)
      setCustomLegs(null)
      setRepricing(false)
      setRepriceError(undefined)
      idemKey.current = null
      setStep('preview')
    } catch (e) {
      setError(fail(e))
    } finally {
      setBusy(false)
    }
  }

  async function reprice(legs: ShareInput[]) {
    if (!preview || !draft.recipient) return
    const seq = ++repriceSeq.current
    setRepricing(true)
    setRepriceError(undefined)
    try {
      const p = await api.splitPay.preview({
        amount_kobo: preview.total_amount_kobo,
        recipient: draft.recipient,
        legs,
      })
      if (seq !== repriceSeq.current) return
      setPreview((prev) => ({
        ...p,
        shield_warning: p.shield_warning || Boolean(prev?.shield_warning),
      }))
      setCustomLegs(legs)
      idemKey.current = null
    } catch (e) {
      if (seq !== repriceSeq.current) return
      setRepriceError(fail(e))
    } finally {
      if (seq === repriceSeq.current) setRepricing(false)
    }
  }

  function resetAuto() {
    repriceSeq.current += 1
    setRepricing(false)
    setRepriceError(undefined)
    setCustomLegs(null)
    if (initialPreview) {
      setPreview((prev) => ({
        ...initialPreview,
        shield_warning: initialPreview.shield_warning || Boolean(prev?.shield_warning),
      }))
    }
    idemKey.current = null
  }

  async function execute(pin: string) {
    if (!preview || !draft.recipient) return
    setBusy(true)
    setError(undefined)
    idemKey.current ??= crypto.randomUUID()
    try {
      const res = await api.splitPay.execute(
        {
          amount_kobo: preview.total_amount_kobo,
          recipient: draft.recipient,
          pin,
          ...(customLegs ? { legs: customLegs } : {}),
        },
        idemKey.current,
      )
      setPaymentId(res.payment_id)
      setStep('progress')
    } catch (e) {
      setError(fail(e))
    } finally {
      setBusy(false)
    }
  }

  const recipientLabel = draft.recipient ? describeRecipient(draft.recipient) : ''
  const activeStepIdx = PROGRESS_STEPS.findIndex((s) => s.keys.includes(step))

  if (accountsQuery.loading && !accountsQuery.data) {
    return (
      <div className="space-y-4 pt-2" aria-busy="true">
        <Skeleton className="h-12 w-48 rounded-[14px]" />
        <Skeleton className="h-14 w-full rounded-[19px]" />
        <Skeleton className="h-72 w-full rounded-[19px]" />
      </div>
    )
  }

  if (!accountsQuery.data && accountsQuery.error) {
    return (
      <div className="mt-4">
        <ErrorState error={accountsQuery.error} onRetry={accountsQuery.reload} />
      </div>
    )
  }

  // No-funding-accounts empty state (1042:1416)
  if (!accountsQuery.loading && accountsQuery.data && accounts.length === 0 && step === 'form') {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="type-page-title leading-tight text-[var(--color-ink)]">
            Split-Pay
          </h1>
          <p className="type-support mt-1 text-[var(--color-ink-muted)]">{subtitles.form}</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-[20px] border border-[#25554e] bg-[#042f2e] p-7 text-white flex flex-col justify-between min-h-[280px]">
            <div className="space-y-3">
              <span className="type-support inline-flex rounded-[18px] bg-[#174943] px-3 py-1 text-[#bdf1db]">
                SPLIT-PAY
              </span>
              <h2 className="type-main-figure leading-tight">No banks available to fund a payment</h2>
              <p className="type-support max-w-md text-[#b8d7ce]">
                Link a bank first. Apapo can combine funds when you have more than one linked account.
              </p>
            </div>
            <div className="pt-6">
              <Link
                to="/banks?link=1"
                className="type-support inline-flex items-center rounded-[24px] bg-[#bdf1db] px-5 py-2.5 text-[#042f2e] hover:brightness-95 font-semibold"
              >
                Link a bank →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6 space-y-4">
            <h2 className="type-section-title text-[var(--color-ink)]">When you’re ready</h2>
            <div className="space-y-2.5">
              {[
                ['01', 'Choose a recipient', 'Pay any Nigerian bank account or Apapo phone number'],
                ['02', 'Review the split', 'See each funding account debit and fee before sending'],
                ['03', 'Confirm with your PIN', 'Protected by atomic two-phase rollback'],
              ].map(([num, title, desc]) => (
                <div key={num} className="flex items-start gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5">
                  <span className="type-support text-[var(--color-teal)]">{num}</span>
                  <div>
                    <p className="type-support text-[var(--color-ink)]">{title}</p>
                    <p className="type-support text-[var(--color-ink-muted)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-5">
          <div>
            <p className="type-support text-[var(--color-teal)]">Funding preview</p>
            <p className="type-text mt-1 text-[var(--color-ink)]">No funding accounts yet</p>
          </div>
          <span className="type-support w-fit rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1 text-[var(--color-ink-muted)] font-semibold">
            0 funding accounts
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-page-title leading-tight text-[var(--color-ink)]">
            Split-Pay
          </h1>
          <p className="type-support mt-1 text-[var(--color-ink-muted)]">{subtitles[step]}</p>
        </div>
        {step !== 'form' && step !== 'result' && (
          <button
            type="button"
            onClick={reset}
            className="type-support w-fit text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline cursor-pointer font-semibold"
          >
            Cancel payment
          </button>
        )}
      </header>

      {/* 4-Step Progress Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3.5 py-2.5">
        {PROGRESS_STEPS.map((s, idx) => {
          const isComplete = idx < activeStepIdx || (step === 'result' && idx === 3 && result?.state === 'completed')
          const isActive = idx === activeStepIdx && !isComplete
          return (
            <div
              key={s.num}
              className={cx(
                'type-support flex items-center gap-2.5 rounded-[12px] px-3 py-2 transition-colors',
                isActive
                  ? 'bg-[var(--color-mint-soft)] text-[var(--color-ink)] font-semibold'
                  : isComplete
                    ? 'bg-[var(--color-surface-subtle)] text-[var(--color-ink)] font-medium'
                    : 'text-[var(--color-ink-muted)] font-medium',
              )}
            >
              <span
                className={cx(
                  'type-support flex size-6 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums',
                  isActive
                    ? 'bg-[#042f2e] text-white'
                    : isComplete
                      ? 'bg-[#c5e8d9] text-[#205950]'
                      : 'bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)]',
                )}
              >
                {isComplete ? '✓' : s.num}
              </span>
              <span className="truncate">{s.label}</span>
            </div>
          )
        })}
      </div>

      {step === 'form' && (
        <AmountStep
          accounts={accounts}
          initialAmount={draft.amountText}
          initialRecipient={draft.recipient}
          loading={busy}
          error={error}
          onSubmit={getPreview}
        />
      )}
      {step === 'preview' && preview && (
        <PreviewStep
          accounts={accounts}
          preview={preview}
          shieldAlert={shieldAlert}
          recipient={recipientLabel}
          isCustomized={Boolean(customLegs)}
          repricing={repricing}
          repriceError={repriceError}
          onReprice={reprice}
          onResetAuto={resetAuto}
          onBack={() => setStep('form')}
          onShieldResolved={() => {
            setShieldAlert(null)
            setInitialPreview((prev) => (prev ? { ...prev, shield_warning: false } : prev))
            setPreview((prev) => (prev ? { ...prev, shield_warning: false } : prev))
          }}
          onContinue={() => setStep('pin')}
        />
      )}
      {step === 'pin' && preview && (
        <PinStep
          total={preview.total_amount_kobo + preview.total_fee_kobo}
          recipient={recipientLabel}
          amountKobo={preview.total_amount_kobo}
          feeKobo={preview.total_fee_kobo}
          loading={busy}
          error={error}
          onBack={() => {
            setError(undefined)
            setStep('preview')
          }}
          onConfirm={execute}
        />
      )}
      {step === 'progress' && paymentId && preview && (
        <ProgressStep
          paymentId={paymentId}
          planned={preview.legs}
          totalAmountKobo={preview.total_amount_kobo}
          totalFeeKobo={preview.total_fee_kobo}
          onDone={(s) => {
            setResult(s)
            setStep('result')
          }}
        />
      )}
      {step === 'result' && result && preview && (
        <ResultStep
          status={result}
          preview={preview}
          recipient={recipientLabel}
          onRetry={() => {
            idemKey.current = null
            setPaymentId(null)
            setResult(null)
            setStep('pin')
          }}
          onNewPayment={reset}
          onDone={() => {
            reset()
            nav('/')
          }}
        />
      )}
    </div>
  )
}
