import { formatKobo } from '../../lib/money'
import type { MerchantStat } from '../../lib/spendingStats'
import { Card } from '../ui'

export function TopDestinations({ merchantStats }: { merchantStats: MerchantStat[] }) {
  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-2.5">
        <div>
          <h3 className="type-text text-[var(--color-ink)]">Top spending destinations</h3>
          <p className="type-support text-[var(--color-ink-muted)]">Ranked payees and merchants</p>
        </div>
        <span className="type-support rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-[var(--color-teal)] font-semibold">
          {merchantStats.length} destinations
        </span>
      </div>

      {merchantStats.length === 0 ? (
        <p className="type-support text-[var(--color-ink-muted)]">No outgoing destinations recorded in this window.</p>
      ) : (
        <div className="divide-y divide-[var(--color-border-card)]">
          {merchantStats.map((m, idx) => (
            <div key={m.merchant} className="type-support flex items-center justify-between py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="type-support flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-subtle)] text-[var(--color-ink)]">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-[var(--color-ink)] font-semibold">{m.merchant}</p>
                  <p className="type-support text-[var(--color-ink-muted)]">{m.category}</p>
                  <p className="type-support text-[var(--color-ink-muted)]">
                    {m.count} {m.count === 1 ? 'charge' : 'charges'}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="tabular-nums text-[var(--color-ink)] font-semibold">{formatKobo(m.totalKobo)}</p>
                <p className="type-support text-[var(--color-ink-muted)] tabular-nums">avg {formatKobo(m.avgKobo)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
