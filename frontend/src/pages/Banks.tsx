import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { toApiError } from '../api/errors'
import type { Account, BankLink, ConsentInfo, SupportedBank, UnavailableBank } from '../api/types'
import { ErrorState } from '../components/ErrorState'
import { Button, Card, Skeleton, cx, useToast } from '../components/ui'
import { useBalancePrivacy } from '../context/useBalancePrivacy'
import { formatKobo } from '../lib/money'
import { useAsync } from '../lib/useAsync'

type LinkStep = 'choose' | 'consent' | 'authorize' | 'connected' | 'failed'

interface RevokedEntry {
  bank_name: string
  masked_number: string
}

const CARD_HERO_STYLES = [
  'bg-[#042f2e] border-[#25554e]',
  'bg-[#145b54] border-[#2c6b64]',
  'bg-[#1c4f47] border-[#376962]',
  'bg-[#29574f] border-[#3c6f65]',
]

const WIZARD_STEPS: { num: string; label: string; keys: LinkStep[] }[] = [
  { num: '01', label: 'Choose bank', keys: ['choose'] },
  { num: '02', label: 'Review consent', keys: ['consent'] },
  { num: '03', label: 'Authorize at bank', keys: ['authorize'] },
  { num: '04', label: 'Connection result', keys: ['connected', 'failed'] },
]

function bankInitials(name: string): string {
  const words = name.trim().split(/\s+/)
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

export function Banks() {
  const nav = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { hideBalance } = useBalancePrivacy()
  const toast = useToast()

  const { data, error, loading, reload } = useAsync(async () => {
    const [supportedRes, acctsStatusRes, linkedRes, meRes] = await Promise.all([
      api.banks.supported(),
      api.accounts.listWithStatus(),
      api.banks.linked(),
      api.me.get().catch(() => null),
    ])
    return {
      supported: supportedRes.banks,
      consent: supportedRes.consent,
      accounts: acctsStatusRes.accounts,
      unavailable: acctsStatusRes.unavailable,
      links: linkedRes.links,
      me: meRes,
    }
  })

  const [linking, setLinking] = useState(() => searchParams.get('link') === '1')
  const [linkStep, setLinkStep] = useState<LinkStep>('choose')
  const [selectedBank, setSelectedBank] = useState<string>('')
  const [consentAgreed, setConsentAgreed] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [linkedAccountNum, setLinkedAccountNum] = useState('')
  const [linkError, setLinkError] = useState('')

  const [settingPrimaryId, setSettingPrimaryId] = useState<string | null>(null)
  const [revokingAccount, setRevokingAccount] = useState<Account | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [revokedThisSession, setRevokedThisSession] = useState<RevokedEntry[]>([])
  const [now] = useState(() => Date.now())

  function startLinkWizard(preselectedBank = '', initialStep: LinkStep = 'choose') {
    setSelectedBank(preselectedBank)
    setConsentAgreed(true)
    setLinkError('')
    setLinkedAccountNum('')
    setLinkStep(initialStep)
    setLinking(true)
  }

  function closeLinkWizard() {
    setLinking(false)
    if (searchParams.get('link')) {
      searchParams.delete('link')
      setSearchParams(searchParams, { replace: true })
    }
  }

  async function handleAuthorizeBank() {
    if (!selectedBank) return
    setSubmitting(true)
    setLinkError('')
    try {
      const res = await api.banks.link({ bank_name: selectedBank, consent: true })
      setLinkedAccountNum(res.masked_number)
      setRevokedThisSession((prev) => prev.filter((r) => r.bank_name !== selectedBank))
      setLinkStep('connected')
      toast.show(`${selectedBank} account linked successfully.`, 'success')
      await reload()
    } catch (e) {
      setLinkError(toApiError(e).message)
      setLinkStep('failed')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSetPrimary(account: Account) {
    setSettingPrimaryId(account.account_id)
    try {
      await api.me.setReceivingAccount(account.account_id)
      toast.show(`${account.bank_name} is now your primary receiving account.`, 'success')
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSettingPrimaryId(null)
    }
  }

  async function handleRevokeAccount() {
    if (!revokingAccount) return
    setRevoking(true)
    try {
      await api.banks.revoke(revokingAccount.account_id)
      setRevokedThisSession((prev) => [
        ...prev.filter((r) => r.bank_name !== revokingAccount.bank_name),
        { bank_name: revokingAccount.bank_name, masked_number: revokingAccount.masked_number },
      ])
      toast.show(`Revoked access to ${revokingAccount.bank_name}.`, 'info')
      setRevokingAccount(null)
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setRevoking(false)
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-4 pt-2" aria-busy="true" aria-label="Loading banks">
        <Skeleton className="h-12 w-56 rounded-[14px]" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-52 rounded-[19px]" />
          <Skeleton className="h-52 rounded-[19px]" />
        </div>
      </div>
    )
  }

  if (!data && error) {
    return (
      <div className="mt-4">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  }

  const supported: SupportedBank[] = data?.supported ?? []
  const accounts: Account[] = data?.accounts ?? []
  const unavailable: UnavailableBank[] = data?.unavailable ?? []
  const links: BankLink[] = data?.links ?? []
  const consent: ConsentInfo | undefined = data?.consent
  const consentDays = consent?.duration_days ?? 90
  const receivingAccount = data?.me?.receiving_account ?? null

  const linkedNames = new Set(links.map((l) => l.bank_name))
  const linkFor = (bankName: string) => links.find((l) => l.bank_name === bankName)
  const isExpired = (l?: BankLink) => (l ? new Date(l.consent_expires_at).getTime() <= now : false)
  const daysLeft = (l: BankLink) => Math.max(0, Math.ceil((new Date(l.consent_expires_at).getTime() - now) / 86_400_000))

  const unavailableEntries = unavailable.map((u) => {
    const link = links.find((l) => l.id === u.link_id || l.bank_code === u.bank_code)
    const name = link?.bank_name ?? supported.find((b) => b.code === u.bank_code)?.name ?? u.bank_code
    return { ...u, bank_name: name }
  })

  const expiredLinks = links.filter((l) => isExpired(l))
  const activeCount = accounts.filter((a) => !isExpired(linkFor(a.bank_name))).length
  const totalShown = accounts.length + unavailableEntries.length

  // 4-Step / 5-Screen Bank Link Wizard (1052:726..1522)
  if (linking) {
    const stepIdx = WIZARD_STEPS.findIndex((s) => s.keys.includes(linkStep))
    const scopes = consent?.scopes ?? [
      { id: 'accounts', label: 'Account details · Names and masked numbers' },
      { id: 'balances', label: 'Balances · Real-time available balance' },
      { id: 'transactions', label: 'Transactions · Categorized inflow & outflow history' },
    ]

    return (
      <div className="space-y-5">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
              Link a bank
            </h1>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Connect your account securely via Open Banking Nigeria consent rails.
            </p>
          </div>
          <button
            type="button"
            onClick={closeLinkWizard}
            className="w-fit text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline cursor-pointer"
          >
            ← Back to Linked Accounts
          </button>
        </header>

        {/* 4-Step Progress Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3.5 py-2.5">
          {WIZARD_STEPS.map((s, idx) => {
            const complete = idx < stepIdx || (linkStep === 'connected' && idx === 3)
            const active = idx === stepIdx && !complete
            return (
              <div
                key={s.num}
                className={cx(
                  'flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-xs',
                  active
                    ? 'bg-[var(--color-mint-soft)] font-bold text-[var(--color-ink)]'
                    : complete
                      ? 'bg-[var(--color-surface-subtle)] font-medium text-[var(--color-ink)]'
                      : 'text-[var(--color-ink-muted)]',
                )}
              >
                <span
                  className={cx(
                    'flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold',
                    active
                      ? 'bg-[#042f2e] text-white'
                      : complete
                        ? 'bg-[#c5e8d9] text-[#205950]'
                        : 'bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)]',
                  )}
                >
                  {complete ? '✓' : s.num}
                </span>
                <span className="truncate">{s.label}</span>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Main Panel */}
          <Card className="lg:col-span-7 space-y-5 p-5 sm:p-6">
            {linkStep === 'choose' && (
              <>
                <div>
                  <h2 className="text-xl font-bold text-[var(--color-ink)]">Choose a bank</h2>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    Select one of the supported Open Banking Nigeria institutions below.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {supported.map((b) => {
                    const already = linkedNames.has(b.name)
                    const selected = selectedBank === b.name
                    return (
                      <button
                        key={b.name}
                        type="button"
                        disabled={!b.supported || already}
                        onClick={() => setSelectedBank(b.name)}
                        className={cx(
                          'flex items-center justify-between gap-3 rounded-[14px] border p-3.5 text-left transition-colors cursor-pointer disabled:cursor-not-allowed',
                          selected
                            ? 'border-[var(--color-teal)] bg-[var(--color-mint-soft)]'
                            : b.supported && !already
                              ? 'border-[var(--color-border-card)] bg-[var(--color-surface)] hover:border-[var(--color-teal)]'
                              : 'border-[var(--color-border-card)] bg-[var(--color-surface-muted)] opacity-60',
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#042f2e] font-mono text-xs font-bold text-[#bdf1db]">
                            {bankInitials(b.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[var(--color-ink)]">{b.name}</p>
                            <p className="text-[11px] text-[var(--color-ink-muted)]">
                              {!b.supported ? 'Coming soon' : already ? 'Already linked' : 'Ready to link'}
                            </p>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                <Button
                  onClick={() => setLinkStep('consent')}
                  disabled={!selectedBank}
                  block
                >
                  {selectedBank ? `Continue with ${selectedBank}` : 'Select a bank to continue'}
                </Button>
              </>
            )}

            {linkStep === 'consent' && (
              <>
                <div>
                  <h2 className="text-xl font-bold text-[var(--color-ink)]">Review Open Banking consent</h2>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    Apapo requests read access from <strong>{selectedBank}</strong> for the items below.
                  </p>
                </div>

                <div className="space-y-2">
                  {scopes.map((s) => (
                    <div key={s.id} className="rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5 text-xs">
                      <p className="font-bold text-[var(--color-ink)] capitalize">{s.id}</p>
                      <p className="mt-0.5 text-[var(--color-ink-muted)]">{s.label}</p>
                    </div>
                  ))}
                </div>

                <label className="flex items-start gap-2.5 text-xs font-semibold text-[var(--color-ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAgreed}
                    onChange={(e) => setConsentAgreed(e.target.checked)}
                    className="mt-0.5 size-4 rounded-sm"
                  />
                  <span>
                    I grant Apapo {consentDays}-day Open Banking consent to access {selectedBank} data above.
                  </span>
                </label>

                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setLinkStep('choose')} className="flex-1">
                    Back to bank list
                  </Button>
                  <Button onClick={() => setLinkStep('authorize')} disabled={!consentAgreed} className="flex-[2]">
                    Agree and continue
                  </Button>
                </div>
              </>
            )}

            {linkStep === 'authorize' && (
              <>
                <div>
                  <h2 className="text-xl font-bold text-[var(--color-ink)]">Continue at {selectedBank}</h2>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    Complete authorization directly with {selectedBank}. No sign-in details are collected or stored here.
                  </p>
                </div>

                <div className="rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-4 text-xs space-y-2">
                  <p className="font-bold text-[var(--color-ink)]">Tokenized OAuth Handoff</p>
                  <p className="text-[var(--color-ink-muted)]">
                    Apapo receives a scoped {consentDays}-day Open Banking token once {selectedBank} confirms your consent.
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setLinkStep('consent')} disabled={submitting} className="flex-1">
                    Back to consent
                  </Button>
                  <Button onClick={handleAuthorizeBank} loading={submitting} className="flex-[2]">
                    Authorize {selectedBank}
                  </Button>
                </div>
              </>
            )}

            {linkStep === 'connected' && (
              <>
                <span className="inline-flex w-fit rounded-full bg-[var(--color-mint-soft)] px-3 py-1 text-xs font-bold text-[var(--color-teal)]">
                  Connection active
                </span>
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-ink)]">{selectedBank} is connected</h2>
                  <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                    Your account balance and transaction history are now syncing into your Apapo workspace.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-[14px] bg-[var(--color-surface-subtle)] p-4 text-xs">
                  <div>
                    <p className="text-[var(--color-ink-muted)]">Account number</p>
                    <p className="mt-0.5 font-mono font-bold text-[var(--color-ink)]">{linkedAccountNum || '••••••'}</p>
                  </div>
                  <div>
                    <p className="text-[var(--color-ink-muted)]">Consent window</p>
                    <p className="mt-0.5 font-bold text-[var(--color-ink)]">{consentDays} days active</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button onClick={() => nav('/')} className="flex-1">
                    View my dashboard
                  </Button>
                  <Button variant="secondary" onClick={closeLinkWizard} className="flex-1">
                    Back to Linked Accounts
                  </Button>
                </div>
              </>
            )}

            {linkStep === 'failed' && (
              <>
                <span className="inline-flex w-fit rounded-full bg-[var(--color-peach-surface)] px-3 py-1 text-xs font-bold text-[var(--color-peach-ink)]">
                  Connection failed
                </span>
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-ink)]">We couldn’t connect to {selectedBank}</h2>
                  <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                    {linkError || 'The bank authorization did not complete.'}
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button onClick={() => setLinkStep('authorize')} className="flex-1">
                    Retry connection
                  </Button>
                  <Button variant="secondary" onClick={() => setLinkStep('choose')} className="flex-1">
                    Choose another bank
                  </Button>
                </div>
              </>
            )}
          </Card>

          {/* Right Context Panel (Dark Pine, or Peach on Step 04b Failure) */}
          {linkStep === 'failed' ? (
            <div className="lg:col-span-5 rounded-[19px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-6 text-[var(--color-peach-ink)] space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[1.2px]">NO CHANGES MADE</p>
              <h3 className="text-xl font-bold text-[var(--color-ink)]">Your bank is not linked</h3>
              <p className="text-xs leading-relaxed">
                No credentials were stored and no Open Banking consent was activated. You can safely retry or choose a different bank.
              </p>
            </div>
          ) : (
            <div className="lg:col-span-5 rounded-[19px] border border-[#25554e] bg-[#042f2e] p-6 text-white space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">
                {linkStep === 'choose'
                  ? 'LINK WITH CONFIDENCE'
                  : linkStep === 'consent'
                    ? 'WHAT YOU’RE APPROVING'
                    : linkStep === 'authorize'
                      ? 'YOU’RE STILL IN CONTROL'
                      : 'WHAT’S NEXT'}
              </p>
              <h3 className="text-xl font-bold">
                {linkStep === 'choose'
                  ? 'Protected Open Banking connections'
                  : linkStep === 'consent'
                    ? `${consentDays}-day transparent consent`
                    : linkStep === 'authorize'
                      ? 'Revoke anytime with one tap'
                      : 'One bank, one view'}
              </h3>
              <p className="text-xs leading-relaxed text-[#b8d7ce]">
                {linkStep === 'connected'
                  ? 'Your connected bank is ready for unified balances, Split-Pay funding, and Split-Receive deposit routing.'
                  : 'Apapo uses CBN Open Banking Nigeria standards. Banking passwords and debit card PINs are never shared with Apapo.'}
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Empty State (1042:1217)
  if (totalShown === 0 && revokedThisSession.length === 0) {
    return (
      <div className="space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
              Linked Accounts
            </h1>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Manage connected bank credentials and Open Banking consent.
            </p>
          </div>
          <Button variant="peach" onClick={() => startLinkWizard()} className="rounded-[24px] self-start">
            + Link bank
          </Button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-[20px] border border-[#25554e] bg-[#042f2e] p-7 text-white flex flex-col justify-between min-h-[280px]">
            <div className="space-y-3">
              <span className="inline-flex rounded-[18px] bg-[#174943] px-3 py-1 text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">
                OPEN BANKING
              </span>
              <h2 className="text-3xl font-bold leading-tight">No linked accounts yet</h2>
              <p className="max-w-md text-sm text-[#b8d7ce]">
                Link your Nigerian bank accounts to view real-time balances, orchestrate Split-Pay, and automate Split-Receive.
              </p>
            </div>
            <div className="pt-6">
              <Button variant="mint" onClick={() => startLinkWizard()} className="rounded-[24px]">
                Link a bank →
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--color-ink)]">What the bank can share</h2>
            <div className="space-y-2.5">
              {[
                ['01', 'Account details', 'Account name and masked NUBAN'],
                ['02', 'Balances', 'Real-time available balance for Money Map'],
                ['03', 'Transactions', 'Categorized history for Insights & Scam Shield'],
              ].map(([num, title, desc]) => (
                <div key={num} className="flex items-start gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5">
                  <span className="font-mono text-xs font-bold text-[var(--color-teal)]">{num}</span>
                  <div>
                    <p className="text-sm font-bold text-[var(--color-ink)]">{title}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[var(--color-teal)]">CONSENT AND PRIVACY</p>
            <p className="mt-1 text-base font-bold text-[var(--color-ink)]">You’re in control</p>
          </div>
          <span className="w-fit rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
            0 linked accounts
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
            Linked Accounts
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Manage connected bank credentials and Open Banking consent.
          </p>
        </div>
        <Button variant="peach" onClick={() => startLinkWizard()} className="rounded-[24px] self-start sm:self-auto">
          + Link bank
        </Button>
      </header>

      {/* Expired / Unavailable / Revoked Peach Banners */}
      {expiredLinks.map((l) => (
        <div
          key={l.id}
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] px-4 py-3.5 text-[var(--color-peach-ink)]"
        >
          <div>
            <p className="text-sm font-bold">{l.bank_name} consent expired</p>
            <p className="text-xs">Renew your {consentDays}-day Open Banking consent to resume balance sync.</p>
          </div>
          <Button variant="secondary" onClick={() => startLinkWizard(l.bank_name, 'consent')} className="min-h-9 text-xs">
            Renew consent
          </Button>
        </div>
      ))}

      {unavailableEntries.map((u) => (
        <div
          key={u.link_id}
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] px-4 py-3.5 text-[var(--color-peach-ink)]"
        >
          <div>
            <p className="text-sm font-bold">{u.bank_name} is temporarily unavailable</p>
            <p className="text-xs">Its balance cannot be refreshed right now.</p>
          </div>
          <Button variant="secondary" onClick={reload} className="min-h-9 text-xs">
            Retry sync
          </Button>
        </div>
      ))}

      {revokedThisSession.map((r) => (
        <div
          key={r.bank_name}
          role="status"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] px-4 py-3.5 text-[var(--color-peach-ink)]"
        >
          <div>
            <p className="text-sm font-bold">{r.bank_name} connection revoked</p>
            <p className="text-xs">Access removed for {r.masked_number}. Re-link anytime if you need it back.</p>
          </div>
          <Button variant="secondary" onClick={() => startLinkWizard(r.bank_name, 'consent')} className="min-h-9 text-xs">
            Link again
          </Button>
        </div>
      ))}

      {/* Connections Subheader */}
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-[1.2px] text-[var(--color-teal)]">
          YOUR CONNECTIONS
        </span>
        <span className="font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
          {totalShown} linked · {activeCount} active
        </span>
      </div>

      {/* 2x2 Bank Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {accounts.map((acct, idx) => {
          const link = linkFor(acct.bank_name)
          const expired = isExpired(link)
          const isPrimary = acct.account_id === receivingAccount?.account_id
          const heroStyle = CARD_HERO_STYLES[idx % CARD_HERO_STYLES.length]

          return (
            <Card key={acct.account_id} className="flex flex-col justify-between p-4 space-y-4">
              <div className={cx('rounded-[14px] border p-4 text-white space-y-4', heroStyle)}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-white/15 font-mono text-xs font-bold text-[#c7f9dc]">
                      {bankInitials(acct.bank_name)}
                    </span>
                    <p className="truncate text-sm font-bold">{acct.bank_name}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPrimary && (
                      <span className="rounded-full bg-[#f2b7a3] px-2.5 py-0.5 text-[10px] font-bold text-[#042f2e]">
                        Primary receiving
                      </span>
                    )}
                    {expired ? (
                      <span className="rounded-full bg-[#fae8df] px-2.5 py-0.5 text-[10px] font-bold text-[#743b2e]">
                        Expired
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#c7f9dc] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#042f2e]">
                        {link ? `${daysLeft(link)} days left` : 'Active'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[#b8d7ce]">REAL-TIME BALANCE</p>
                    <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums">
                      {expired ? 'Unavailable' : formatKobo(acct.balance_kobo, hideBalance)}
                    </p>
                  </div>
                  <p className="font-mono text-xs text-[#c7f9dc]">{acct.masked_number}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  {expired ? 'Consent expired' : 'Consent active'}
                </span>
                <div className="flex items-center gap-2">
                  {!isPrimary && !expired && (
                    <Button
                      variant="secondary"
                      onClick={() => handleSetPrimary(acct)}
                      loading={settingPrimaryId === acct.account_id}
                      className="min-h-8 px-3 text-xs"
                    >
                      Set as receiving
                    </Button>
                  )}
                  {expired && (
                    <Button
                      variant="secondary"
                      onClick={() => startLinkWizard(acct.bank_name, 'consent')}
                      className="min-h-8 px-3 text-xs"
                    >
                      Renew consent
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setRevokingAccount(acct)}
                    className="rounded-[9px] border border-[var(--color-danger-border)] bg-[var(--color-danger-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-danger)] hover:brightness-95 cursor-pointer"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            </Card>
          )
        })}

        {unavailableEntries.map((u) => (
          <Card key={u.link_id} className="flex flex-col justify-between p-4 space-y-4">
            <div className="rounded-[14px] border border-[#5a3b34] bg-[#1a3b39] p-4 text-white space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">{u.bank_name}</p>
                <span className="rounded-full bg-[#fae8df] px-2.5 py-0.5 text-[10px] font-bold text-[#743b2e]">
                  Unavailable
                </span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[#b8d7ce]">BALANCE ACCESS PAUSED</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-[#f4bca6]">Unavailable</p>
              </div>
            </div>
            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-[var(--color-ink-muted)]">Waiting for bank response</span>
              <Button variant="secondary" onClick={reload} className="min-h-8 px-3 text-xs">
                Retry sync
              </Button>
            </div>
          </Card>
        ))}

        {revokedThisSession.map((r) => (
          <Card key={r.bank_name} className="flex flex-col justify-between p-4 space-y-4">
            <div className="rounded-[14px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-4 text-[var(--color-peach-ink)] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-[var(--color-ink)]">{r.bank_name}</p>
                <span className="rounded-full bg-[var(--color-surface)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-peach-ink)]">
                  Revoked
                </span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[1.1px]">BANK ACCESS REMOVED</p>
                <p className="mt-0.5 font-mono text-sm font-semibold">{r.masked_number}</p>
              </div>
            </div>
            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-[var(--color-ink-muted)]">Consent revoked</span>
              <Button variant="secondary" onClick={() => startLinkWizard(r.bank_name, 'consent')} className="min-h-8 px-3 text-xs">
                Link again
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Guidance & Permissions Bottom Cards (1026:713, 1026:923) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[19px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-5 text-[var(--color-peach-ink)] space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-[1.1px]">Primary receiving account</p>
          <p className="text-base font-bold text-[var(--color-ink)]">
            {receivingAccount
              ? `${receivingAccount.bank_name} (${receivingAccount.masked_number})`
              : 'Not set'}
          </p>
          <p className="text-xs">
            Used by default for Split-Receive rules and incoming Apapo settlements.
          </p>
        </div>

        <div className="rounded-[19px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-5 text-[var(--color-ink)] space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-teal)]">
            You control bank access
          </p>
          <p className="text-base font-bold">Instant consent revocation</p>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Revoking a bank permanently deletes stored tokens and removes it from Split-Pay immediately.
          </p>
        </div>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--color-ink)]">What linking a bank can share</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {[
            ['Account details', 'Your account names and masked NUBAN numbers.'],
            ['Balances', 'Real-time available balances across connected accounts.'],
            ['Transactions', 'Recent inflows and outflows for insights and Scam Shield.'],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5">
              <p className="font-bold text-[var(--color-ink)]">{title}</p>
              <p className="mt-1 text-[var(--color-ink-muted)]">{desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Revoke Modal */}
      {revokingAccount && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-4 sm:items-center"
        >
          <div className="w-full max-w-sm space-y-4 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-5">
            <h2 className="text-base font-bold text-[var(--color-ink)]">
              Revoke {revokingAccount.bank_name} Access?
            </h2>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              This will permanently delete stored credentials for{' '}
              <span className="font-mono font-semibold text-[var(--color-ink)]">{revokingAccount.masked_number}</span>.
              Apapo will no longer be able to read this account or include it in Split-Pay plans.
            </p>
            <div className="flex gap-2.5">
              <Button variant="secondary" onClick={() => setRevokingAccount(null)} className="flex-1">
                Keep Linked
              </Button>
              <Button variant="danger" loading={revoking} onClick={handleRevokeAccount} className="flex-1">
                Confirm Revoke
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
