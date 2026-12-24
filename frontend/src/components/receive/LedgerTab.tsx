import { useState } from 'react'
import type { Account, ReconciliationResponse } from '../../api/types'
import { toApiError } from '../../api/errors'
import { ledgerToCsv } from '../../lib/ledgerCsv'
import { formatKobo } from '../../lib/money'
import { timeAgo } from '../../lib/time'
import { Button, Card, useToast } from '../ui'

interface Props {
  reconciliation: ReconciliationResponse
  accounts: Account[]
  onRefresh: (from?: string, to?: string) => Promise<boolean | void>
}

export function LedgerTab({ reconciliation, accounts, onRefresh }: Props) {
  const toast = useToast()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const { totals } = reconciliation

  function exportLedgerCsv() {
    const now = new Date()
    const blob = new Blob([ledgerToCsv(reconciliation, now)], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `apapo-settlement-ledger-${now.toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.show('Settlement ledger exported as CSV.', 'success')
  }

  async function handleRunReconciliation() {
    setRefreshing(true)
    try {
      const ok = await onRefresh(from || undefined, to || undefined)
      if (ok !== false) {
        toast.show('Reconciliation ledger updated.', 'success')
      }
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-[19px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Settlement Summary</h2>
          <span className="rounded-full bg-[#164944] px-2.5 py-0.5 text-[11px] font-bold text-[#bdf1db]">
            Double-Entry Verified
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-[12px] border border-[#2d6158] bg-[#104541] p-3.5">
            <p className="text-[11px] text-[#b8d7ce]">Total Inflow</p>
            <p className="mt-1 font-mono text-base sm:text-lg font-bold tabular-nums">{formatKobo(totals.credit_kobo)}</p>
          </div>
          <div className="rounded-[12px] border border-[#2d6158] bg-[#104541] p-3.5">
            <p className="text-[11px] text-[#b8d7ce]">Auto Distributed</p>
            <p className="mt-1 font-mono text-base sm:text-lg font-bold tabular-nums text-[#bdf1db]">
              {formatKobo(totals.sent_kobo)}
            </p>
          </div>
          <div className="rounded-[12px] border border-[#2d6158] bg-[#104541] p-3.5">
            <p className="text-[11px] text-[#b8d7ce]">Kept in Source</p>
            <p className="mt-1 font-mono text-base sm:text-lg font-bold tabular-nums text-[#e0f3eb]">
              {formatKobo(totals.kept_kobo)}
            </p>
          </div>
          <div className="rounded-[12px] border border-[#2d6158] bg-[#104541] p-3.5">
            <p className="text-[11px] text-[#b8d7ce]">Platform Fees</p>
            <p className="mt-1 font-mono text-base sm:text-lg font-bold tabular-nums text-[#f2b7a3]">
              {formatKobo(totals.fees_kobo)}
            </p>
          </div>
        </div>

        <p className="border-t border-[#25554e] pt-2.5 text-[11px] text-[#b8d7ce]">
          Formula invariant: Sent ({formatKobo(totals.sent_kobo)}) + Kept ({formatKobo(totals.kept_kobo)})
          {totals.held_kobo > 0 ? ` + Held (${formatKobo(totals.held_kobo)})` : ''} = Total Credits (
          {formatKobo(totals.credit_kobo)}).
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h3 className="text-sm font-bold text-[var(--color-ink)]">Credit Reconciliation Records</h3>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
          />
          <input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
          />
          <Button variant="secondary" onClick={handleRunReconciliation} loading={refreshing} className="min-h-9 px-3 text-xs">
            Run reconciliation
          </Button>
          <Button variant="mint" onClick={exportLedgerCsv} className="min-h-9 px-3 text-xs">
            Export CSV
          </Button>
        </div>
      </div>

      {reconciliation.credits.length === 0 ? (
        <Card className="py-8 text-center text-xs text-[var(--color-ink-muted)]">No reconciliation records found.</Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {reconciliation.credits.map((rec) => (
            <Card key={rec.run_id} className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[var(--color-ink-muted)]">{timeAgo(rec.received_at)}</p>
                  <p className="font-mono text-sm font-bold tabular-nums text-[var(--color-ink)]">
                    Credit: {formatKobo(rec.amount_kobo)}
                  </p>
                </div>
                {rec.balanced && (
                  <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-teal)]">
                    Balanced
                  </span>
                )}
              </div>

              <div className="space-y-1.5 rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3 text-xs">
                {rec.entries.map((entry, idx) => {
                  const label =
                    entry.kind === 'kept'
                      ? 'Retained in receiving account'
                      : entry.destination?.beneficiary
                        ? `Sent to ${entry.destination.beneficiary.account_name}`
                        : `Sent to ${accounts.find((a) => a.account_id === entry.destination?.account_id)?.bank_name ?? 'Destination'}`
                  return (
                    <div key={idx} className="flex justify-between py-0.5 text-[var(--color-ink)]">
                      <span className="truncate pr-2 font-medium">{label}</span>
                      <span className="font-mono font-bold tabular-nums shrink-0">{formatKobo(entry.amount_kobo)}</span>
                    </div>
                  )
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
