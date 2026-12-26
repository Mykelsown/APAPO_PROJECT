import { useState } from 'react'
import { DONUT_RADIUS, buildDonutSegments } from '../../lib/donut'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import type { computeRunway } from '../../lib/runway'
import { cx } from '../ui'

type Runway = ReturnType<typeof computeRunway>

/** How long the balance lasts, split into essentials, daily spending and savings. */
export function RunwaySlide({ runway }: { runway: Runway }) {
  const { hideBalance } = useBalancePrivacy()
  const [hoveredRunway, setHoveredRunway] = useState<string | null>(null)
  const [selectedRunway, setSelectedRunway] = useState<string | null>(null)

  const runwaySegments = buildDonutSegments(runway.shares, DONUT_RADIUS)
  const activeRunwaySegment =
    hoveredRunway || selectedRunway ? runwaySegments.find((s) => s.id === (hoveredRunway || selectedRunway)) ?? null : null

  return (
    <div className="w-full shrink-0 px-1">
      <div className="flex flex-col @lg:flex-row items-center gap-6 py-1">
        <div className="relative size-44 shrink-0 flex items-center justify-center">
          <svg className="size-full -rotate-90" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={DONUT_RADIUS}
              fill="transparent"
              stroke="var(--color-surface-muted)"
              strokeWidth="18"
            />
            {runwaySegments.map((slice) => {
              const isHovered = hoveredRunway === slice.id || selectedRunway === slice.id
              return (
                <circle
                  key={slice.id}
                  cx="80"
                  cy="80"
                  r={slice.radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isHovered ? 24 : 18}
                  strokeDasharray={slice.strokeDasharray}
                  strokeDashoffset={slice.strokeDashoffset}
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setHoveredRunway(slice.id)}
                  onMouseLeave={() => setHoveredRunway(null)}
                  onClick={() => setSelectedRunway(selectedRunway === slice.id ? null : slice.id)}
                >
                  <title>{hideBalance ? `${slice.name}: ${slice.percent}%` : `${slice.name}: ${slice.percent}% (${formatKobo(slice.amountKobo)})`}</title>
                </circle>
              )
            })}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center p-2">
            <span className="type-support text-[var(--color-ink-muted)] truncate max-w-[120px] font-medium">
              {activeRunwaySegment?.name ?? 'Runway'}
            </span>
            <span className="type-text tabular-nums text-[var(--color-ink)]">
              {activeRunwaySegment ? formatKobo(activeRunwaySegment.amountKobo, hideBalance) : `${runway.runwayDays} Days`}
            </span>
            <span className="type-support text-[var(--color-teal)]">
              {activeRunwaySegment ? `${activeRunwaySegment.percent}% share` : `${runway.runwayDays} days safe`}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="type-support flex items-center justify-between border-b border-[var(--color-border-card)] pb-2 text-[var(--color-ink-muted)]">
            <span>Allocation Category</span>
            <span>Amount / Share</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {runwaySegments.map((seg) => {
              const isHovered = hoveredRunway === seg.id || selectedRunway === seg.id
              return (
                <div
                  key={seg.id}
                  onMouseEnter={() => setHoveredRunway(seg.id)}
                  onMouseLeave={() => setHoveredRunway(null)}
                  onClick={() => setSelectedRunway(selectedRunway === seg.id ? null : seg.id)}
                  className={cx(
                    'type-support flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] transition-colors cursor-pointer border border-[var(--color-border-card)]',
                    isHovered ? 'bg-[var(--color-mint-soft)]' : 'bg-[var(--color-surface-muted)]',
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-3.5 w-1.5 rounded-[3px] shrink-0" style={{ backgroundColor: seg.color }} aria-hidden="true" />
                    <span className="text-[var(--color-ink)] truncate font-semibold">{seg.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="tabular-nums text-[var(--color-ink)] font-semibold">
                      {formatKobo(seg.amountKobo, hideBalance)}
                    </span>
                    <span className="type-support rounded bg-[var(--color-surface)] px-1.5 py-0.5 text-[var(--color-ink-muted)]">
                      {seg.percent}%
                    </span>
                  </div>
                </div>
              )
            })}

            <div className="type-support flex items-center justify-between rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] px-3 py-2">
              <span className="text-[var(--color-ink-muted)] font-medium">Average spend</span>
              <span className="text-[var(--color-ink)] font-semibold">
                ~{hideBalance ? '₦ ••••' : formatKobo(runway.dailyBurnKobo)}/day
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
