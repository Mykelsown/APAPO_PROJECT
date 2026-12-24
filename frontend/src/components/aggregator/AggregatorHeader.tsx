import type { TimeRange } from '../../lib/spendingStats'
import { cx } from '../ui/cx'

interface Props {
  timeRange: TimeRange
  onChange: (range: TimeRange) => void
  onExportCSV?: () => void
}

export function AggregatorHeader({ timeRange, onChange, onExportCSV }: Props) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
          Analytics
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Cash flow, spending categories, and multi-bank trends across your linked accounts.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2">
          <span className="hidden xl:inline text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-teal)]">
            REPORTING WINDOW
          </span>
          <div className="flex items-center rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-1 text-xs font-semibold">
            {(['7d', '30d', 'all'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChange(r)}
                className={cx(
                  'rounded-[6px] px-3 py-1.5 transition-colors cursor-pointer',
                  timeRange === r
                    ? 'bg-[#042f2e] text-white'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                {r === '7d' ? 'Last 7 days' : r === '30d' ? 'Last 30 days' : 'All time'}
              </button>
            ))}
          </div>
        </div>

        {onExportCSV && (
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
          >
            <svg className="size-3.5 text-[var(--color-teal)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            <span>Export statement</span>
          </button>
        )}
      </div>
    </header>
  )
}
