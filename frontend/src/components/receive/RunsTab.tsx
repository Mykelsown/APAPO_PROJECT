import { useState } from 'react'
import type { Account, SplitReceiveRun } from '../../api/types'
import { formatKobo } from '../../lib/money'
import { timeAgo } from '../../lib/time'
import { Badge, Button, Card, cx } from '../ui'

const SENT_STATES = ['settled', 'collected']

interface Props {
  runs: SplitReceiveRun[]
  accounts: Account[]
  scanning: boolean
  onScan: () => void
  onRetry: (runId: string) => void
}

export function RunsTab({ runs, accounts, scanning, onScan, onRetry }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const activeRun = runs.find((r) => r.id === selectedId) ?? runs[0]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--color-ink-muted)]">
          Verified incoming credits automatically split according to your active rule.
        </p>
        <Button variant="secondary" onClick={onScan} loading={scanning} className="min-h-9 px-3.5 text-xs">
          Scan for credits
        </Button>
      </div>

      {runs.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-sm font-bold text-[var(--color-ink)]">No Split-Receive runs yet</p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Click &ldquo;Scan for credits&rdquo; or trigger a confirmed deposit to see incoming splits in action.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {runs.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {runs.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={cx(
                    'rounded-[10px] border px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer',
                    activeRun?.id === r.id
                      ? 'border-[#042f2e] bg-[#042f2e] text-white'
                      : 'border-[var(--color-border-card)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)]',
                  )}
                >
                  {r.id} · +{formatKobo(r.amount_kobo)}
                </button>
              ))}
            </div>
          )}

          {activeRun && (() => {
            const receivingAcct = accounts.find((a) => a.account_id === activeRun.account_id)
            const hasFailure = activeRun.legs.some((l) => l.state === 'failed')
            const totalDisbursed = activeRun.legs.reduce((sum, l) => sum + l.amount_kobo, 0)
            const retainedKobo = Math.max(0, activeRun.amount_kobo - totalDisbursed)

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left: Confirmed Deposit & Allocation Ledger */}
                <div className="lg:col-span-7 space-y-4">
                  <Card className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[var(--color-ink-muted)]">{timeAgo(activeRun.received_at)}</p>
                        <h3 className="mt-0.5 text-lg font-bold text-[var(--color-ink)]">Confirmed deposit</h3>
                        <p className="font-mono text-xl font-bold tabular-nums text-[var(--color-teal)]">
                          +{formatKobo(activeRun.amount_kobo)} received
                        </p>
                      </div>
                      <Badge
                        tone={
                          activeRun.state === 'settled'
                            ? 'green'
                            : activeRun.state === 'needs_attention'
                              ? 'red'
                              : 'amber'
                        }
                      >
                        {activeRun.state === 'settled' ? 'Completed' : activeRun.state}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3 text-xs">
                      <div>
                        <p className="text-[var(--color-ink-muted)]">Receiving account</p>
                        <p className="font-bold text-[var(--color-ink)]">{receivingAcct?.bank_name ?? activeRun.account_id}</p>
                      </div>
                      <div>
                        <p className="text-[var(--color-ink-muted)]">Run reference</p>
                        <p className="font-mono font-bold text-[var(--color-ink)]">{activeRun.id}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-[1px] text-[var(--color-ink-muted)]">
                        Allocation ledger
                      </h4>
                      <div className="space-y-2 text-xs">
                        {activeRun.legs.map((leg) => {
                          const legName = leg.destination.beneficiary
                            ? leg.destination.beneficiary.account_name
                            : accounts.find((a) => a.account_id === leg.destination.account_id)?.bank_name ?? 'Account'
                          const ok = SENT_STATES.includes(leg.state)
                          return (
                            <div
                              key={leg.id}
                              className="flex items-center justify-between rounded-[11px] border border-[var(--color-border-card)] px-3.5 py-2.5"
                            >
                              <div>
                                <p className="font-semibold text-[var(--color-ink)]">{legName}</p>
                                <p className="text-[11px] text-[var(--color-ink-muted)]">
                                  Fee <span className="font-mono">{formatKobo(leg.fee_kobo)}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-[var(--color-ink)]">
                                  {formatKobo(leg.amount_kobo)}
                                </span>
                                <span
                                  className={cx(
                                    'rounded-full px-2 py-0.5 text-[10px] font-bold',
                                    ok
                                      ? 'bg-[var(--color-mint-soft)] text-[var(--color-teal)]'
                                      : 'bg-[var(--color-peach-surface)] text-[var(--color-peach-ink)]',
                                  )}
                                >
                                  {ok ? 'Sent' : leg.state}
                                </span>
                              </div>
                            </div>
                          )
                        })}

                        <div className="flex items-center justify-between rounded-[11px] bg-[var(--color-mint-soft)] px-3.5 py-2.5">
                          <span className="font-semibold text-[var(--color-ink)]">
                            Retained in {receivingAcct?.bank_name ?? 'Source'}
                          </span>
                          <span className="font-mono font-bold text-[var(--color-teal)]">
                            {formatKobo(retainedKobo)} · Kept
                          </span>
                        </div>
                      </div>
                    </div>

                    {hasFailure && (
                      <Button variant="peach" block onClick={() => onRetry(activeRun.id)} className="text-xs">
                        Retry failed split transfers
                      </Button>
                    )}
                  </Card>

                  <div className="rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-4 text-xs">
                    <p className="font-bold text-[var(--color-ink)]">Run reconciliation</p>
                    <p className="mt-0.5 font-mono text-[var(--color-ink-muted)]">
                      Disbursed ({formatKobo(totalDisbursed)}) + Retained ({formatKobo(retainedKobo)}) = Deposit (
                      {formatKobo(activeRun.amount_kobo)})
                    </p>
                  </div>
                </div>

                {/* Right: Dark Pine Run Breakdown */}
                <div className="lg:col-span-5 rounded-[19px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">RUN BREAKDOWN</p>
                    <h3 className="mt-0.5 text-lg font-bold">How this deposit was split</h3>
                  </div>

                  <div className="rounded-[12px] border border-[#2d6158] bg-[#104541] p-3.5">
                    <p className="text-[11px] text-[#b8d7ce]">Incoming deposit</p>
                    <p className="mt-0.5 font-mono text-2xl font-bold text-white">{formatKobo(activeRun.amount_kobo)}</p>
                  </div>

                  <div className="space-y-2 text-xs">
                    {activeRun.legs.map((leg) => {
                      const name = leg.destination.beneficiary
                        ? leg.destination.beneficiary.account_name
                        : accounts.find((a) => a.account_id === leg.destination.account_id)?.bank_name ?? 'Target'
                      return (
                        <div key={leg.id} className="flex items-center justify-between text-[#d7f0e7]">
                          <span>{name}</span>
                          <span className="font-mono font-bold text-[#bdf1db]">{formatKobo(leg.amount_kobo)}</span>
                        </div>
                      )
                    })}
                    <div className="flex items-center justify-between border-t border-[#25554e] pt-2 text-[#d7f0e7]">
                      <span>Kept in source</span>
                      <span className="font-mono font-bold text-[#bdf1db]">{formatKobo(retainedKobo)}</span>
                    </div>
                  </div>

                  <div className="rounded-[10px] bg-[#164944] px-3 py-2 text-xs font-semibold text-[#bdf1db]">
                    ✓ Bank confirmation verified
                  </div>
                </div>
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}
