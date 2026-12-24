import { Link } from 'react-router-dom'
import type { FeedRow } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'

interface Props {
  feed: FeedRow[]
  activeBankCount: number
}

export function QuickActionsCard({ feed, activeBankCount }: Props) {
  const { hideBalance } = useBalancePrivacy()

  const outflowTotal = feed
    .filter((t) => t.direction === 'outgoing' || t.amount_kobo < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount_kobo), 0)

  const topCategory = (() => {
    const map = new Map<string, number>()
    for (const t of feed) {
      if (t.direction === 'outgoing' || t.amount_kobo < 0) {
        map.set(t.category, (map.get(t.category) ?? 0) + Math.abs(t.amount_kobo))
      }
    }
    let best = 'No outflows yet'
    let bestVal = 0
    for (const [k, v] of map) {
      if (v > bestVal) {
        best = k
        bestVal = v
      }
    }
    return best
  })()

  return (
    <div className="flex h-full flex-col justify-between rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-4 py-4 space-y-3.5">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-bold text-[var(--color-ink)]">Quick actions</h2>
          <span className="text-[11px] font-medium text-[var(--color-ink-muted)]">Core workspace tools</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Link
            to="/pay"
            className="flex flex-col justify-between rounded-[11px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3 hover:border-[var(--color-teal)] transition-colors"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-[#042f2e] text-[#bdf1db] text-xs font-bold">
              ↗
            </span>
            <div className="mt-3">
              <p className="text-[13px] font-bold text-[var(--color-ink)]">Split-Pay</p>
              <p className="text-[11px] text-[var(--color-ink-muted)]">Pay from multiple banks</p>
            </div>
          </Link>

          <Link
            to="/receive"
            className="flex flex-col justify-between rounded-[11px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3 hover:border-[var(--color-teal)] transition-colors"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-[#042f2e] text-[#bdf1db] text-xs font-bold">
              ↙
            </span>
            <div className="mt-3">
              <p className="text-[13px] font-bold text-[var(--color-ink)]">Split-Receive</p>
              <p className="text-[11px] text-[var(--color-ink-muted)]">Route confirmed deposits</p>
            </div>
          </Link>

          <Link
            to="/banks?link=1"
            className="flex flex-col justify-between rounded-[11px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3 hover:border-[var(--color-teal)] transition-colors"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-[#f2b7a3] text-[#042f2e] text-xs font-bold">
              +
            </span>
            <div className="mt-3">
              <p className="text-[13px] font-bold text-[var(--color-ink)]">Link a bank</p>
              <p className="text-[11px] text-[var(--color-ink-muted)]">Connect another account</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Bottom 2-col subgrid: Insights + Open Banking Consent */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex flex-col justify-between rounded-[11px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-3.5 space-y-2.5">
          <div>
            <p className="text-[13px] font-bold text-[var(--color-ink)]">Spending insights</p>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
              Top category: <span className="font-semibold text-[var(--color-ink)]">{topCategory}</span>
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[var(--color-ink)]">
              {formatKobo(outflowTotal, hideBalance)} <span className="font-sans text-[11px] font-normal text-[var(--color-ink-muted)]">outflow</span>
            </p>
          </div>
          <Link
            to="/aggregator"
            className="inline-flex w-fit items-center rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-teal)] transition-colors"
          >
            View analytics
          </Link>
        </div>

        <Link
          to="/banks"
          className="flex flex-col justify-between rounded-[11px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-3.5 space-y-2.5 hover:border-[var(--color-teal)] transition-colors"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-teal)]">
              Open Banking Consent
            </p>
            <p className="mt-1 text-sm font-bold text-[var(--color-ink)]">
              {activeBankCount} active {activeBankCount === 1 ? 'connection' : 'connections'}
            </p>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Review or revoke access from Linked Accounts.
            </p>
          </div>
          <span className="text-xs font-bold text-[var(--color-teal)]">Manage consent →</span>
        </Link>
      </div>
    </div>
  )
}
