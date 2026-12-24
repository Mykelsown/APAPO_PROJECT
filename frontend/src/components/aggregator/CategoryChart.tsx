import { useMemo, useState } from 'react'
import { formatKobo } from '../../lib/money'
import type { CategoryStat } from '../../lib/spendingStats'
import { cx } from '../ui/cx'

interface Props {
  categoryStats: CategoryStat[]
  totalOutflowKobo: number
}

const FIGMA_BAR_COLORS = ['#167061', '#3c9c86', '#71c6ab', '#042f2e', '#f2b7a3']

export function CategoryChart({ categoryStats, totalOutflowKobo }: Props) {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const donutSlices = useMemo(() => {
    const radius = 64
    const circumference = 2 * Math.PI * radius

    return categoryStats.map((cat, i) => {
      const accumulatedPercent = categoryStats.slice(0, i).reduce((sum, c) => sum + c.percent, 0)
      const strokeDasharray = `${(cat.percent / 100) * circumference} ${circumference}`
      const strokeDashoffset = -((accumulatedPercent / 100) * circumference)
      const color = FIGMA_BAR_COLORS[i % FIGMA_BAR_COLORS.length]
      return { ...cat, color, radius, circumference, strokeDasharray, strokeDashoffset }
    })
  }, [categoryStats])

  const activeCategoryInfo = useMemo(() => {
    const target = hoveredCategory || selectedCategory || (categoryStats[0]?.category ?? null)
    if (!target) return null
    return categoryStats.find((c) => c.category === target) ?? null
  }, [hoveredCategory, selectedCategory, categoryStats])

  if (categoryStats.length === 0) {
    return (
      <div className="rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] py-10 text-center text-xs text-[var(--color-ink-muted)]">
        No spending in this period
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
      <div className="md:col-span-5 flex flex-col items-center justify-center">
        <div className="relative size-56">
          <svg className="size-full -rotate-90 transform" viewBox="0 0 160 160">
            <circle cx="80" cy="80" r="64" fill="transparent" stroke="var(--color-surface-muted)" strokeWidth="20" />
            {donutSlices.map((slice) => {
              const isHovered = hoveredCategory === slice.category || selectedCategory === slice.category
              return (
                <circle
                  key={slice.category}
                  cx="80"
                  cy="80"
                  r={slice.radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isHovered ? 26 : 20}
                  strokeDasharray={slice.strokeDasharray}
                  strokeDashoffset={slice.strokeDashoffset}
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setHoveredCategory(slice.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  onClick={() => setSelectedCategory(selectedCategory === slice.category ? null : slice.category)}
                />
              )
            })}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center p-4">
            <span className="text-xs font-medium text-[var(--color-ink-muted)] truncate max-w-[130px]">
              {activeCategoryInfo?.category ?? 'Total spent'}
            </span>
            <span className="font-mono text-base sm:text-lg font-bold tabular-nums text-[var(--color-ink)]">
              {formatKobo(activeCategoryInfo ? activeCategoryInfo.totalKobo : totalOutflowKobo)}
            </span>
            <span className="text-[11px] font-semibold text-[var(--color-teal)]">
              {activeCategoryInfo ? `${activeCategoryInfo.percent}% of spend` : `${categoryStats.length} Categories`}
            </span>
          </div>
        </div>
        <p className="mt-2.5 text-[11px] font-medium text-[var(--color-ink-muted)] text-center">
          Tap or hover on any color slice to see amount
        </p>
      </div>

      <div className="md:col-span-7 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--color-ink-muted)] border-b border-[var(--color-border-card)] pb-2">
          <span>Spending by category</span>
          <span>Total spent: <span className="font-mono text-[var(--color-ink)]">{formatKobo(totalOutflowKobo)}</span></span>
        </div>

        <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
          {donutSlices.map((cat) => {
            const isHovered = hoveredCategory === cat.category || selectedCategory === cat.category
            return (
              <div
                key={cat.category}
                onMouseEnter={() => setHoveredCategory(cat.category)}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() => setSelectedCategory(selectedCategory === cat.category ? null : cat.category)}
                className={cx(
                  'p-2.5 rounded-[12px] cursor-pointer transition-colors border',
                  isHovered
                    ? 'border-[var(--color-teal)] bg-[var(--color-mint-soft)]'
                    : 'border-[var(--color-border-card)] bg-[var(--color-surface-subtle)]',
                )}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="size-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="font-bold text-[var(--color-ink)]">{cat.category}</span>
                    <span className="text-[10px] text-[var(--color-ink-muted)]">({cat.count} payments)</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold tabular-nums text-[var(--color-ink)]">{formatKobo(cat.totalKobo)}</span>
                    <span className="ml-1.5 font-mono text-[11px] font-semibold text-[var(--color-ink-muted)]">
                      ({cat.percent}%)
                    </span>
                  </div>
                </div>

                <div className="h-2 w-full rounded-full bg-[var(--color-surface)] overflow-hidden">
                  <div style={{ width: `${cat.percent}%`, backgroundColor: cat.color }} className="h-full rounded-full" />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
