import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { toApiError } from '../api/errors'
import type { AuditEntry, Limits, Session } from '../api/types'
import { ErrorState } from '../components/ErrorState'
import { Badge, Button, Card, Input, Skeleton, useToast } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { formatKobo, parseNairaToKobo } from '../lib/money'
import { timeAgo } from '../lib/time'
import { useAsync } from '../lib/useAsync'

export function Security() {
  const nav = useNavigate()
  const toast = useToast()
  const { logout } = useAuth()

  const { data, error, loading, reload } = useAsync(async () => {
    const [limitsRes, sessionsRes, auditRes, meRes] = await Promise.all([
      api.security.getLimits(),
      api.security.sessions(),
      api.security.audit(),
      api.me.get().catch(() => null),
    ])
    return {
      limits: limitsRes,
      sessions: sessionsRes,
      audit: auditRes,
      me: meRes,
    }
  })

  const [editingProfile, setEditingProfile] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [editingLimits, setEditingLimits] = useState(false)
  const [dailyNaira, setDailyNaira] = useState('500,000')
  const [savingLimits, setSavingLimits] = useState(false)
  const [limitPin, setLimitPin] = useState('')

  const [showLogoutAll, setShowLogoutAll] = useState(false)
  const [loggingOutAll, setLoggingOutAll] = useState(false)
  const [auditLimit, setAuditLimit] = useState(5)

  if (loading && !data) {
    return (
      <div className="space-y-4 pt-2" aria-busy="true" aria-label="Loading security settings">
        <Skeleton className="h-12 w-56 rounded-[14px]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="lg:col-span-7 h-72 rounded-[19px]" />
          <Skeleton className="lg:col-span-5 h-72 rounded-[19px]" />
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

  const limits: Limits = data?.limits ?? { daily_limit_kobo: 50_000_000 }
  const sessions: Session[] = data?.sessions ?? []
  const auditEntries: AuditEntry[] = data?.audit ?? []
  const dailyLimit = Math.max(1, limits.daily_limit_kobo)
  const spentToday = limits.spent_today_kobo ?? 0
  const usedPct = Math.min(100, Math.round((spentToday / dailyLimit) * 100))

  async function handleSaveProfile() {
    if (!displayName.trim()) {
      toast.show('Please enter a display name.', 'error')
      return
    }
    setSavingProfile(true)
    try {
      await api.me.updateProfile({ display_name: displayName.trim() })
      toast.show('Display name updated.', 'success')
      setEditingProfile(false)
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleSaveLimits() {
    const dailyKobo = parseNairaToKobo(dailyNaira)
    const minKobo = limits.min_limit_kobo ?? 100_000
    const maxKobo = limits.max_limit_kobo ?? 1_000_000_000
    if (!dailyKobo || dailyKobo < minKobo || dailyKobo > maxKobo) {
      toast.show(`Daily limit must be between ${formatKobo(minKobo)} and ${formatKobo(maxKobo)}.`, 'error')
      return
    }
    if (limitPin.length < 4) {
      toast.show('Enter your security PIN to save limits.', 'error')
      return
    }

    setSavingLimits(true)
    try {
      await api.security.setLimits({ daily_limit_kobo: dailyKobo }, limitPin)
      toast.show('Transfer limits updated.', 'success')
      setEditingLimits(false)
      setLimitPin('')
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSavingLimits(false)
    }
  }

  async function handleLogoutAll() {
    setLoggingOutAll(true)
    try {
      await api.security.logoutAll()
      toast.show('All active sessions terminated.', 'info')
      setShowLogoutAll(false)
      nav('/signin', { replace: true })
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setLoggingOutAll(false)
    }
  }

  async function handleSignOutCurrent() {
    await logout()
    toast.show('Signed out.', 'info')
    nav('/signin', { replace: true })
  }

  function getActionLabel(action: string) {
    switch (action) {
      case 'consent_granted':
        return 'Open banking consent granted'
      case 'account_linked':
      case 'bank.linked':
        return 'Bank account connected'
      case 'account_revoked':
      case 'bank.revoked':
        return 'Bank account access revoked'
      case 'payment_completed':
        return 'Split-Pay payment completed'
      case 'report_submitted':
      case 'scam_report_submitted':
        return 'Fraud/scam report filed'
      case 'split_receive_rules_updated':
      case 'splitreceive.rules_set':
        return 'Split-Receive rules updated'
      case 'payment.created':
        return 'Split-Pay payment started'
      case 'payment.state':
        return 'Split-Pay payment updated'
      case 'security.limit_changed':
        return 'Daily limit changed'
      case 'security.logout_all':
        return 'Signed out of all devices'
      case 'splitreceive.detected':
        return 'Incoming credit detected'
      case 'splitreceive.leg_sent':
        return 'Split-Receive share sent'
      case 'splitreceive.leg_failed':
        return 'Split-Receive share failed'
      case 'splitreceive.state':
        return 'Split-Receive run updated'
      case 'splitreceive.consent_revoked':
        return 'Split-Receive consent revoked'
      default:
        return action.replace(/[._]/g, ' ')
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
          Security &amp; Privacy
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Identity settings, daily transfer limits, active sessions, and immutable audit trail.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Profile & Identity */}
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--color-ink)]">Profile &amp; identity</h2>
                <p className="text-xs text-[var(--color-ink-muted)]">Your Apapo handle and recipient verification</p>
              </div>
              {!editingProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setDisplayName(data?.me?.display_name ?? data?.me?.user.display_name ?? '')
                    setEditingProfile(true)
                  }}
                  className="rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-teal)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
                >
                  Edit profile
                </button>
              )}
            </div>

            {!editingProfile ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-[12px] bg-[var(--color-surface-muted)] p-3.5">
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">Display name</p>
                    <p className="text-sm font-bold text-[var(--color-ink)]">
                      {data?.me?.display_name ?? data?.me?.user.display_name ?? 'Not set'}
                    </p>
                  </div>
                  <Badge tone="purple">P2P Handle</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[12px] bg-[var(--color-surface-muted)] p-3.5">
                    <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">Apapo phone</p>
                    <p className="mt-0.5 font-mono text-xs font-bold text-[var(--color-ink)]">
                      {data?.me?.user.phone ?? '—'}
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[var(--color-surface-muted)] p-3.5 flex flex-col justify-between">
                    <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">BVN status</p>
                    <div className="w-fit mt-1">
                      <Badge tone="green">{data?.me?.user.bvn_verified ? 'Verified BVN' : 'Pending'}</Badge>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-4">
                <Input
                  label="Display name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Bola A."
                  hint="Visible to other Apapo users when they send money to your phone number."
                />
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setEditingProfile(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button onClick={handleSaveProfile} loading={savingProfile} className="flex-1">
                    Save changes
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Transfer Limits (Peach Card) */}
          <div className="rounded-[19px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-5 text-[var(--color-peach-ink)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--color-ink)]">Transfer limits</h2>
                <p className="text-xs">Your daily outbound Split-Pay cap</p>
              </div>
              {!editingLimits && (
                <button
                  type="button"
                  onClick={() => {
                    setDailyNaira((limits.daily_limit_kobo / 100).toLocaleString())
                    setEditingLimits(true)
                  }}
                  className="rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
                >
                  Edit limits
                </button>
              )}
            </div>

            {!editingLimits ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[12px] bg-[var(--color-surface)] p-3.5 text-[var(--color-ink)]">
                    <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">Daily limit</p>
                    <p className="mt-1 font-mono text-base sm:text-lg font-bold tabular-nums">{formatKobo(limits.daily_limit_kobo)}</p>
                    <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">Resets at midnight Lagos time</p>
                  </div>
                  <div className="rounded-[12px] bg-[var(--color-surface)] p-3.5 text-[var(--color-ink)]">
                    <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">Left today</p>
                    <p className="mt-1 font-mono text-base sm:text-lg font-bold tabular-nums">
                      {formatKobo(limits.remaining_kobo ?? limits.daily_limit_kobo)}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--color-ink-muted)]">
                      {formatKobo(spentToday)} spent today
                    </p>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                  <div style={{ width: `${usedPct}%` }} className="h-full rounded-full bg-[#042f2e] dark:bg-[#bdf1db]" />
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-[12px] bg-[var(--color-surface)] p-4 text-[var(--color-ink)]">
                <Input
                  label="Daily Limit (₦)"
                  value={dailyNaira}
                  onChange={(e) => setDailyNaira(e.target.value)}
                  placeholder="e.g. 500,000"
                  className="font-mono"
                />
                <Input
                  label="Confirm with PIN"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={limitPin}
                  onChange={(e) => setLimitPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Security PIN"
                  className="font-mono"
                />
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditingLimits(false)
                      setLimitPin('')
                    }}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSaveLimits} loading={savingLimits} className="flex-1">
                    Save limits
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Open Banking Consent */}
          <Card className="flex items-center justify-between p-5">
            <div>
              <h2 className="text-base font-bold text-[var(--color-ink)]">Open Banking consent</h2>
              <p className="text-xs text-[var(--color-ink-muted)]">Review permissions and revoke connected banks</p>
            </div>
            <Link
              to="/banks"
              className="rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-teal)]"
            >
              Manage
            </Link>
          </Card>

          {/* This Device */}
          <Card className="flex items-center justify-between gap-3 p-5">
            <div>
              <h2 className="text-base font-bold text-[var(--color-ink)]">This device</h2>
              <p className="text-xs text-[var(--color-ink-muted)]">End your current Apapo workspace session</p>
            </div>
            <button
              type="button"
              onClick={handleSignOutCurrent}
              className="shrink-0 rounded-[10px] border border-[var(--color-danger-border)] bg-[var(--color-danger-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-danger)] hover:brightness-95 cursor-pointer"
            >
              Sign out of this device
            </button>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-5 lg:col-span-5">
          {/* Active Sessions */}
          <Card className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--color-ink)]">Active sessions</h2>
                <p className="text-xs text-[var(--color-ink-muted)]">Devices signed into your account</p>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoutAll(true)}
                className="rounded-[9px] border border-[var(--color-danger-border)] bg-[var(--color-danger-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-danger)] hover:brightness-95 cursor-pointer"
              >
                Log out everywhere
              </button>
            </div>

            {sessions.length === 0 ? (
              <div className="rounded-[12px] bg-[var(--color-surface-muted)] p-4 text-center text-xs text-[var(--color-ink-muted)]">
                No devices listed in this view
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-border-card)]">
                {sessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-[var(--color-ink)]">{s.device ?? 'Signed-in session'}</p>
                      <p className="text-[var(--color-ink-muted)]">
                        {s.created_at
                          ? timeAgo(s.created_at)
                          : s.expires_at
                            ? `Expires ${new Date(s.expires_at).toLocaleDateString()}`
                            : ''}
                      </p>
                    </div>
                    {s.current ? <Badge tone="green">Current device</Badge> : <Badge tone="blue">Authorized</Badge>}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Audit Trail (Mint Card) */}
          <div className="rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--color-ink)]">Audit trail</h2>
                <p className="text-xs text-[var(--color-ink-muted)]">Immutable record of security and transfer actions</p>
              </div>
              <span className="rounded-full bg-[var(--color-surface)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--color-ink)]">
                {auditEntries.length} events
              </span>
            </div>

            {auditEntries.length === 0 ? (
              <div className="rounded-[12px] bg-[var(--color-surface)] p-4 text-center text-xs text-[var(--color-ink-muted)]">
                No events recorded yet
              </div>
            ) : (
              <div className="space-y-2.5">
                {auditEntries.slice(0, auditLimit).map((entry, idx) => (
                  <div key={idx} className="flex gap-3 rounded-[12px] bg-[var(--color-surface)] p-3 text-xs">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--color-teal)]" />
                    <div className="flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[var(--color-ink)]">{getActionLabel(entry.action)}</span>
                        <span className="text-[11px] text-[var(--color-ink-muted)] shrink-0">{timeAgo(entry.timestamp)}</span>
                      </div>
                      <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">Resource: {entry.resource}</p>
                      {entry.details && <p className="text-[11px] text-[var(--color-ink-muted)]">{entry.details}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {auditEntries.length > auditLimit && (
              <Button variant="ghost" block onClick={() => setAuditLimit((n) => n + 10)} className="min-h-9 text-xs">
                Show older events
              </Button>
            )}
          </div>

          {/* Bank Access & Credentials (Dark Pine Card) */}
          <div className="rounded-[19px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-2">
            <div className="flex items-center gap-2">
              <svg className="size-4 text-[#bdf1db]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5 5 6.5v5.3c0 4.6 3 8.5 7 9.7 4-1.2 7-5.1 7-9.7V6.5l-7-3Z" />
              </svg>
              <h3 className="text-sm font-bold">Bank access and credentials</h3>
            </div>
            <p className="text-xs leading-relaxed text-[#b8d7ce]">
              Apapo never stores your online banking passwords or debit card PINs. All authorizations use Open Banking Nigeria tokenized OAuth consent with zero persistence of sensitive secrets.
            </p>
          </div>
        </div>
      </div>

      {/* Log out everywhere modal */}
      {showLogoutAll && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-4 sm:items-center"
        >
          <div className="w-full max-w-sm space-y-4 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-5">
            <h3 className="text-base font-bold text-[var(--color-ink)]">Sign out of all devices?</h3>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              This will invalidate every active session token. You will need to sign in again with your phone number and security PIN.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setShowLogoutAll(false)} className="flex-1">
                Cancel
              </Button>
              <Button variant="danger" loading={loggingOutAll} onClick={handleLogoutAll} className="flex-1">
                Sign out all
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
