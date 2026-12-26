import { useState } from 'react'
import type { SpendingStats } from '../../lib/spendingStats'
import { Card } from '../ui'
import { cx } from '../ui/cx'
import { BankFlowChart } from './BankFlowChart'
import { CategoryChart } from './CategoryChart'
import { DailyTimeline } from './DailyTimeline'

type ChartTab = 'category' | 'timeline' | 'banks'

const TABS: { id: ChartTab; label: string }[] = [
  { id: 'category', label: 'By category' },
  { id: 'timeline', label: 'Daily spending' },
  { id: 'banks', label: 'Money in vs. out by bank' },
]

export function ChartsCard({ stats }: { stats: SpendingStats }) {
  const [activeChartTab, setActiveChartTab] = useState<ChartTab>('category')

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--color-border-card)] pb-4">
        <div>
          <h2 className="type-section-title text-[var(--color-ink)]">Visual spending charts</h2>
          <p className="type-support text-[var(--color-ink-muted)]">
            Interactive charts showing where your money goes and daily velocity
          </p>
        </div>

        <div className="type-support flex flex-wrap rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-1 gap-1 self-start sm:self-auto font-semibold">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveChartTab(tab.id)}
              className={cx(
                'rounded-[6px] px-3 py-1.5 transition-colors cursor-pointer',
                activeChartTab === tab.id
                  ? 'bg-[#042f2e] text-white'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeChartTab === 'category' && (
        <CategoryChart categoryStats={stats.categoryStats} totalOutflowKobo={stats.totalOutflowKobo} />
      )}
      {activeChartTab === 'timeline' && (
        <DailyTimeline dailySeries={stats.dailySeries} dailyBurnKobo={stats.dailyBurnKobo} />
      )}
      {activeChartTab === 'banks' && (
        <BankFlowChart
          bankComparisonStats={stats.bankComparisonStats}
          totalInflowKobo={stats.totalInflowKobo}
          totalOutflowKobo={stats.totalOutflowKobo}
        />
      )}
    </Card>
  )
}
