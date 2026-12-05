import { cx } from '../ui/cx'
import type { TimeRange } from '../../lib/spendingStats'
import { Icon } from '../icons/ApapoIcons'

interface Props {
  timeRange: TimeRange
  onChange: (range: TimeRange) => void
  onExportCSV?: () => void
}

export function AggregatorHeader({ timeRange, onChange, onExportCSV }: Props) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/60 text-teal-700 dark:text-teal-400">
            <Icon.Insights className="size-4" />
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Spending & Liquidity Analytics
          </h1>
        </div>
        <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
          Multi-bank outflow distribution and liquidity burn rate
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {onExportCSV && (
          <button
            type="button"
            onClick={onExportCSV}
            title="Download unified bank statement as CSV"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Icon.Download className="size-4 text-teal-600 dark:text-teal-400" />
            <span>Export Statement</span>
          </button>
        )}

        {/* Time Horizon Pills */}
        <div className="flex items-center rounded-xl bg-slate-200 dark:bg-slate-800 p-1 text-xs font-bold self-start sm:self-auto">
          {(['7d', '30d', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChange(r)}
              className={cx(
                'rounded-lg px-3 py-1.5 transition-colors cursor-pointer',
                timeRange === r
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white',
              )}
            >
              {r === '7d' ? 'Last 7 Days' : r === '30d' ? 'Last 30 Days' : 'All Time'}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
