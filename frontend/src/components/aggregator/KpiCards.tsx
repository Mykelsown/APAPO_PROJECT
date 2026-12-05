import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import type { SpendingStats } from '../../lib/spendingStats'
import { Icon } from '../icons/ApapoIcons'
import { Card } from '../ui'
import { cx } from '../ui/cx'

export function KpiCards({ stats }: { stats: SpendingStats }) {
  const { hideBalance } = useBalancePrivacy()
  const {
    totalInflowKobo,
    totalOutflowKobo,
    incomingCount,
    outgoingCount,
    netCashflowKobo,
    savingsRate,
    runwayDays,
    dailyBurnKobo,
    totalBalanceKobo,
  } = stats

  return (
    <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
      {/* Total Inflow */}
      <Card className="lift p-4 space-y-2 !bg-teal-50 ring-teal-200/80 dark:!bg-teal-950/60 dark:ring-teal-900">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300"><Icon.Naira className="size-4 text-teal-700 dark:text-teal-300" />Money In</span>
          <span className="flex size-2 rounded-full bg-emerald-500" />
        </div>
        <p className="font-amount text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
          +{formatKobo(totalInflowKobo, hideBalance)}
        </p>
        <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium">{incomingCount} deposits received</p>
      </Card>

      {/* Total Outflow */}
      <Card className="lift p-4 space-y-2 !bg-canary-100 ring-canary-300/70 dark:!bg-canary-950/50 dark:ring-canary-900">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300"><Icon.Basket className="size-4 text-canary-800 dark:text-canary-300" />Money Out</span>
          <span className="flex size-2 rounded-full bg-red-500" />
        </div>
        <p className="font-amount text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          -{formatKobo(totalOutflowKobo, hideBalance)}
        </p>
        <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium">{outgoingCount} payments made</p>
      </Card>

      {/* Net Flow & Retention */}
      <Card className="lift p-4 space-y-2 !bg-cyan-50 ring-cyan-200/80 dark:!bg-cyan-950/60 dark:ring-cyan-900">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300"><Icon.Kolo className="size-4 text-cyan-700 dark:text-cyan-300" />Money Saved</span>
          <span className="rounded-md bg-teal-50 dark:bg-teal-950 border border-teal-200 dark:border-teal-800 px-1.5 py-0.5 text-[9px] font-bold text-teal-800 dark:text-teal-300">
            {savingsRate}% saved
          </span>
        </div>
        <p
          className={cx(
            'font-amount text-xl sm:text-2xl font-extrabold',
            netCashflowKobo >= 0 ? 'text-teal-700 dark:text-teal-400' : 'text-red-600 dark:text-red-400',
          )}
        >
          {netCashflowKobo >= 0 ? '+' : ''}
          {formatKobo(netCashflowKobo, hideBalance)}
        </p>
        <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium">Left over after spending</p>
      </Card>

      {/* Daily Velocity & Runway */}
      <Card className="lift on-dark p-4 space-y-2 !bg-slate-950 text-white ring-slate-800 dark:ring-slate-700">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-white/80"><Icon.Trend className="size-4 text-canary-400" />Daily Spending</span>
          <span className="text-[10px] font-bold text-white/80">{runwayDays} days left</span>
        </div>
        <p className="font-amount text-xl sm:text-2xl font-extrabold text-white">
          {formatKobo(dailyBurnKobo, hideBalance)}
          <span className="text-xs font-semibold text-white/50">/day</span>
        </p>
        <p className="text-[10px] text-white/60 font-medium">
          Total across banks: {formatKobo(totalBalanceKobo, hideBalance)}
        </p>
      </Card>
    </div>
  )
}
