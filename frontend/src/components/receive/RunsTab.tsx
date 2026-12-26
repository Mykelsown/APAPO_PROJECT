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
        <p className="type-support text-[var(--color-ink-muted)] font-medium">
          Verified incoming credits automatically split according to your active rule.
        </p>
        <Button variant="secondary" onClick={onScan} loading={scanning} className="type-support min-h-9 px-3.5">
          Scan for credits
        </Button>
      </div>

      {runs.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="type-support text-[var(--color-ink)]">No Split-Receive runs yet</p>
          <p className="type-support mt-1 text-[var(--color-ink-muted)]">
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
                    'type-support rounded-[10px] border px-3 py-1.5 font-medium transition-colors cursor-pointer',
                    activeRun?.id === r.id
                      ? 'border-[#042f2e] bg-[#042f2e] text-white'
                      : 'border-[var(--color-border-card)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)]',
                  )}
                >
                  <span className="flex flex-col items-start">
                    <span>{r.id}</span>
                    <span>+{formatKobo(r.amount_kobo)}</span>
                  </span>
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
                        <p className="type-support text-[var(--color-ink-muted)]">{timeAgo(activeRun.received_at)}</p>
                        <h3 className="type-text mt-0.5 text-[var(--color-ink)]">Confirmed deposit</h3>
                        <p className="type-section-title tabular-nums text-[var(--color-teal)]">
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

                    <div className="type-support grid grid-cols-2 gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3">
                      <div>
                        <p className="text-[var(--color-ink-muted)]">Receiving account</p>
                        <p className="text-[var(--color-ink)] font-semibold">{receivingAcct?.bank_name ?? activeRun.account_id}</p>
                      </div>
                      <div>
                        <p className="text-[var(--color-ink-muted)]">Run reference</p>
                        <p className="text-[var(--color-ink)] font-semibold font-mono">{activeRun.id}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="type-support text-[var(--color-ink-muted)]">
                        Allocation ledger
                      </h4>
                      <div className="type-support space-y-2">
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
                                <p className="text-[var(--color-ink)] font-semibold">{legName}</p>
                                <p className="type-support text-[var(--color-ink-muted)]">
                                  Fee <span className="tabular-nums">{formatKobo(leg.fee_kobo)}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[var(--color-ink)] font-semibold">
                                  {formatKobo(leg.amount_kobo)}
                                </span>
                                <span
                                  className={cx(
                                    'type-support rounded-full px-2 py-0.5 font-medium',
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
                          <span className="text-[var(--color-ink)] font-semibold">
                            Retained in {receivingAcct?.bank_name ?? 'Source'}
                          </span>
                          <span className="text-[var(--color-teal)] font-semibold">
                            {formatKobo(retainedKobo)} kept
                          </span>
                        </div>
                      </div>
                    </div>

                    {hasFailure && (
                      <Button variant="peach" block onClick={() => onRetry(activeRun.id)} className="type-support">
                        Retry failed split transfers
                      </Button>
                    )}
                  </Card>

                  <div className="type-support rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-4">
                    <p className="text-[var(--color-ink)] font-semibold">Run reconciliation</p>
                    <p className="mt-0.5 text-[var(--color-ink-muted)]">
                      Disbursed ({formatKobo(totalDisbursed)}) + Retained ({formatKobo(retainedKobo)}) = Deposit (
                      {formatKobo(activeRun.amount_kobo)})
                    </p>
                  </div>
                </div>

                {/* Right: Dark Pine Run Breakdown */}
                <div className="lg:col-span-5 rounded-[19px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-4">
                  <div>
                    <p className="type-support text-[#bdf1db]">Run breakdown</p>
                    <h3 className="type-text mt-0.5">How this deposit was split</h3>
                  </div>

                  <div className="rounded-[12px] border border-[#2d6158] bg-[#104541] p-3.5">
                    <p className="type-support text-[#b8d7ce]">Incoming deposit</p>
                    <p className="type-main-figure mt-0.5 text-white tabular-nums">{formatKobo(activeRun.amount_kobo)}</p>
                  </div>

                  <div className="type-support space-y-2">
                    {activeRun.legs.map((leg) => {
                      const name = leg.destination.beneficiary
                        ? leg.destination.beneficiary.account_name
                        : accounts.find((a) => a.account_id === leg.destination.account_id)?.bank_name ?? 'Target'
                      return (
                        <div key={leg.id} className="flex items-center justify-between text-[#d7f0e7]">
                          <span>{name}</span>
                          <span className="text-[#bdf1db] font-semibold tabular-nums">{formatKobo(leg.amount_kobo)}</span>
                        </div>
                      )
                    })}
                    <div className="flex items-center justify-between border-t border-[#25554e] pt-2 text-[#d7f0e7]">
                      <span>Kept in source</span>
                      <span className="text-[#bdf1db] font-semibold tabular-nums">{formatKobo(retainedKobo)}</span>
                    </div>
                  </div>

                  <div className="type-support rounded-[10px] bg-[#164944] px-3 py-2 text-[#bdf1db] font-semibold">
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
