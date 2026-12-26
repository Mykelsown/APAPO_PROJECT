import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../api/client'
import { toApiError } from '../../api/errors'
import type { Account, RecentRecipient, Recipient } from '../../api/types'
import { FundingMapCard } from '../../components/pay/FundingMapCard'
import { Button, Card, Input, RiskBadge, cx } from '../../components/ui'
import { demoPayees } from '../../lib/demoPayees'
import { parseNairaToKobo } from '../../lib/money'
import { useAsync } from '../../lib/useAsync'

interface Props {
  accounts: Account[]
  initialAmount?: string
  initialRecipient?: Recipient
  loading: boolean
  error?: string
  onSubmit: (amountKobo: number, recipient: Recipient, amountText: string) => void
}

const showDemoPayees = import.meta.env.DEV
const demoRecipients = demoPayees('real')
const presets = ['10,000', '50,000', '100,000', '150,000']

export function AmountStep({ accounts, initialAmount = '', initialRecipient, loading, error, onSubmit }: Props) {
  const [mode, setMode] = useState<'bank' | 'phone'>(initialRecipient?.apapo_phone ? 'phone' : 'bank')
  const [amount, setAmount] = useState(initialAmount)
  const [bankCode, setBankCode] = useState(initialRecipient?.bank_code ?? '')
  const [accountNumber, setAccountNumber] = useState(initialRecipient?.account_number ?? '')
  const [accountName, setAccountName] = useState(initialRecipient?.account_name)

  const [phone, setPhone] = useState(initialRecipient?.apapo_phone ?? '')
  const [lookupResult, setLookupResult] = useState<{ display_name?: string } | null>(
    initialRecipient?.masked_display_name ? { display_name: initialRecipient.masked_display_name } : null,
  )
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupError, setLookupError] = useState<string | undefined>()
  const [recentHint, setRecentHint] = useState<string | undefined>()

  const [touched, setTouched] = useState(false)
  const banks = useAsync(() => api.banks.supported())
  const bankOptions = (banks.data?.banks ?? []).filter((b) => b.supported && b.code)

  const recent = useAsync(() => api.recipients.recent().catch(() => ({ recipients: [] })))
  const recentList = recent.data?.recipients ?? []

  const kobo = parseNairaToKobo(amount)
  const accountOk = /^\d{10}$/.test(accountNumber)
  const cleanPhone = phone.trim().replace(/\s+/g, '')
  const phoneOk = /^(0\d{10}|\+234\d{10})$/.test(cleanPhone)

  const amountError = touched && (kobo === null || kobo <= 0) ? 'Enter an amount like 5,000 or 5000.50' : undefined
  const bankError = touched && mode === 'bank' && !bankCode ? 'Choose the recipient bank' : undefined
  const accountError = touched && mode === 'bank' && !accountOk ? 'Enter the 10 digit account number' : undefined
  const phoneError =
    touched && mode === 'phone' && !phoneOk
      ? 'Enter a valid 11-digit phone number (e.g. 08012345678)'
      : touched && mode === 'phone' && !lookupResult && !lookupLoading
        ? 'Apapo recipient must be verified'
        : undefined

  useEffect(() => {
    if (mode !== 'phone') return
    const clean = phone.trim().replace(/\s+/g, '')
    if (!/^(0\d{10}|\+234\d{10})$/.test(clean)) return

    let active = true
    queueMicrotask(() => {
      if (active) {
        setLookupLoading(true)
        setLookupError(undefined)
      }
    })
    api.users
      .lookup(clean)
      .then((res) => {
        if (active) {
          setLookupResult(res.user)
          setLookupError(undefined)
        }
      })
      .catch((err) => {
        if (active) {
          setLookupResult(null)
          setLookupError(toApiError(err).message)
        }
      })
      .finally(() => {
        if (active) setLookupLoading(false)
      })

    return () => {
      active = false
    }
  }, [phone, mode])

  function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (kobo === null || kobo <= 0) return

    if (mode === 'bank') {
      if (!bankCode || !accountOk) return
      onSubmit(
        kobo,
        { bank_code: bankCode, account_number: accountNumber, account_name: accountName, recipient_type: 'outside' },
        amount,
      )
    } else {
      if (!phoneOk || !lookupResult) return
      onSubmit(
        kobo,
        {
          apapo_phone: cleanPhone,
          recipient_type: 'apapo',
          masked_display_name: lookupResult.display_name,
        },
        amount,
      )
    }
  }

  function pick(r: Recipient) {
    setRecentHint(undefined)
    setMode('bank')
    setBankCode(r.bank_code ?? '')
    setAccountNumber(r.account_number ?? '')
    setAccountName(r.account_name)
  }

  function pickRecent(r: RecentRecipient) {
    setTouched(false)
    setRecentHint(undefined)
    setLookupError(undefined)
    if (r.recipient_type === 'apapo') {
      setMode('phone')
      if (r.apapo_phone) {
        setPhone(r.apapo_phone)
        if (r.masked_display_name) setLookupResult({ display_name: r.masked_display_name })
      } else {
        setPhone('')
        setLookupResult(r.masked_display_name ? { display_name: r.masked_display_name } : null)
        setRecentHint(
          r.masked_display_name
            ? `Re-enter the 11-digit Apapo phone number for ${r.masked_display_name}.`
            : 'Enter the recipient’s 11-digit Apapo phone number.',
        )
      }
    } else {
      setMode('bank')
      setBankCode(r.bank_code ?? '')
      setAccountName(r.account_name)
      const rawAcct = (r.account_number ?? '').trim()
      if (/^\d{10}$/.test(rawAcct)) {
        setAccountNumber(rawAcct)
      } else {
        setAccountNumber('')
        const last4 = rawAcct.slice(-4)
        setRecentHint(
          /^\d{4}$/.test(last4)
            ? `Re-enter the 10-digit account number (ending in ${last4}) for ${r.account_name ?? 'this recipient'}.`
            : 'Re-enter the 10-digit account number for this recipient.',
        )
      }
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Primary Form Column */}
      <form onSubmit={submit} noValidate className="lg:col-span-7 space-y-4">
        <Card className="space-y-5 p-5 sm:p-6">
          <div>
            <Input
              label="Transfer amount (NGN)"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              error={amountError}
              className="bg-[var(--color-surface-muted)]"
              hint="Apapo orchestrates across your linked bank balances to fulfill this payment."
            />

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="type-support text-[var(--color-ink-muted)] mr-1">Quick amounts:</span>
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(p)}
                  className="type-support rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] hover:bg-[var(--color-mint-soft)] px-2.5 py-1 text-[var(--color-ink)] transition-colors cursor-pointer font-semibold"
                >
                  ₦{p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="type-support block text-[var(--color-ink)] font-semibold">Recipient method</span>
            <div className="grid grid-cols-2 gap-1 rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('bank')
                  setRecentHint(undefined)
                }}
                className={cx(
                  'type-support rounded-[6px] py-2 font-semibold transition-colors cursor-pointer',
                  mode === 'bank'
                    ? 'bg-[#042f2e] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                Bank account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('phone')
                  setRecentHint(undefined)
                }}
                className={cx(
                  'type-support rounded-[6px] py-2 font-semibold transition-colors cursor-pointer',
                  mode === 'phone'
                    ? 'bg-[#042f2e] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                Apapo phone (P2P)
              </button>
            </div>
          </div>

          {mode === 'bank' ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="recipient-bank" className="type-support block text-[var(--color-ink)] font-semibold">
                  Recipient bank
                </label>
                <select
                  id="recipient-bank"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  aria-invalid={bankError ? true : undefined}
                  className="type-support min-h-11 w-full rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-3 text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                >
                  <option value="">{banks.loading && !banks.data ? 'Loading banks' : 'Choose a bank'}</option>
                  {bankOptions.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </select>
                {bankError && (
                  <p role="alert" className="type-support text-[var(--color-danger)] font-medium">
                    {bankError}
                  </p>
                )}
              </div>

              <Input
                label="Recipient account number"
                autoComplete="off"
                inputMode="numeric"
                maxLength={10}
                placeholder="10 digit account number"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value.replace(/\D/g, ''))
                  setAccountName(undefined)
                  setRecentHint(undefined)
                }}
                error={accountError}
                hint={recentHint}
                className=""
              />

              {showDemoPayees && (
                <div className="rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="type-support text-[var(--color-ink)] font-semibold">Sandbox Beneficiaries</p>
                    <span className="type-support text-[var(--color-teal)]">Safe Send Shield Active</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {demoRecipients.map((d) => (
                      <button
                        key={d.recipient.account_number}
                        type="button"
                        onClick={() => pick(d.recipient)}
                        className={cx(
                          'type-support flex items-center gap-2 rounded-[10px] border px-2.5 py-2 font-medium transition-colors cursor-pointer',
                          accountNumber === d.recipient.account_number
                            ? 'border-[var(--color-teal)] bg-[var(--color-mint-soft)] text-[var(--color-ink)]'
                            : 'border-[var(--color-border-card)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-teal)]',
                        )}
                      >
                        <span>{d.label}</span>
                        <RiskBadge tier={d.tier} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <Input
                label="Recipient Apapo Phone Number"
                autoComplete="off"
                inputMode="tel"
                maxLength={14}
                placeholder="08098765432"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value)
                  setLookupResult(null)
                  setLookupError(undefined)
                  setRecentHint(undefined)
                }}
                error={phoneError}
                className=""
                hint={recentHint ?? 'Transfer instantly to any registered Apapo user.'}
              />

              {lookupLoading && (
                <p className="type-support text-[var(--color-ink-muted)]">Checking Apapo phone directory...</p>
              )}

              {lookupResult && (
                <div className="type-support flex items-center gap-2 rounded-[10px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] px-3.5 py-2.5">
                  <span className="text-[var(--color-ink-muted)]">Apapo Recipient:</span>
                  <span className="text-[var(--color-ink)] font-semibold">{lookupResult.display_name}</span>
                  <span className="type-support ml-auto inline-flex items-center gap-1 text-[var(--color-teal)] font-medium">
                    <svg className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                    Verified User
                  </span>
                </div>
              )}

              {lookupError && (
                <div role="alert" className="type-support rounded-[10px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-[var(--color-peach-ink)]">
                  {lookupError}
                </div>
              )}
            </div>
          )}

          {recentList.length > 0 && (
            <div className="rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3.5 space-y-2">
              <p className="type-support text-[var(--color-ink)] font-semibold">Recent Recipients</p>
              <div className="flex flex-wrap gap-2">
                {recentList.map((r, i) => {
                  const name = r.masked_display_name ?? r.account_name ?? r.apapo_phone ?? r.account_number ?? '?'
                  const initials = name
                    .replace(/[^a-zA-Z0-9\s]/g, '')
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase() || '?'
                  return (
                    <button
                      key={`${r.recipient_type}-${r.apapo_phone ?? r.account_number ?? i}`}
                      type="button"
                      onClick={() => pickRecent(r)}
                      className="type-support flex items-center gap-2 rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[var(--color-ink)] hover:border-[var(--color-teal)] cursor-pointer font-semibold"
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-mint-soft)] text-[var(--color-teal)] font-semibold"
                      >
                        {initials}
                      </span>
                      <span>{name}</span>
                      <span className="type-support text-[var(--color-ink-muted)] font-normal">{r.recipient_type}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="type-support rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-[var(--color-peach-ink)]">
              <p className="font-semibold">Payment Preview Notice</p>
              <p className="mt-0.5">{error}</p>
            </div>
          )}

          <Button type="submit" block loading={loading}>
            Calculate Split-Pay plan →
          </Button>
        </Card>

        <div className="type-support flex items-center justify-between rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-mint-soft)] px-[14px] py-[10px]">
          <span className="text-[var(--color-ink)] font-semibold">NIP clearing status</span>
          <span className="text-[var(--color-teal)] font-semibold">All gateways operational · avg 420ms</span>
        </div>
      </form>

      {/* Right Context Column */}
      <div className="lg:col-span-5 space-y-4">
        <FundingMapCard accounts={accounts} mode="preview" />

        <div className="rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-mint-soft)] px-5 py-[18px] space-y-1.5">
          <h3 className="type-support text-[var(--color-ink)]">If a step fails</h3>
          <p className="type-support leading-relaxed text-[var(--color-ink-muted)]">
            Apapo reverses earlier debits. If a reversal is delayed, Apapo holds the funds and retries the reversal.
          </p>
        </div>
      </div>
    </div>
  )
}
