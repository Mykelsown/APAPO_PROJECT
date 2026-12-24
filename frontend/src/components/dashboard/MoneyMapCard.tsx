import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { BankCard } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import { computeRunway } from '../../lib/runway'
import { cx } from '../ui'
import { RunwaySlide } from './RunwaySlide'

interface Props {
  bankCards: BankCard[]
  totalKobo: number
}

const NODE_COLORS = ['#bdf1db', '#7ce3be', '#49b997', '#2f8f76']

export function MoneyMapCard({ bankCards, totalKobo }: Props) {
  const { hideBalance, toggleHideBalance } = useBalancePrivacy()
  const [showRunway, setShowRunway] = useState(false)

  const availableCards = bankCards.filter((c) => !c.unavailable)
  const anyDown = bankCards.some((c) => c.unavailable)
  const positiveTotal = availableCards.reduce((sum, c) => sum + Math.max(0, c.balance_kobo), 0)
  const runway = useMemo(() => computeRunway(totalKobo), [totalKobo])

  const rowHeight = 60
  const rowGap = 9
  const listHeight = bankCards.length > 0 ? bankCards.length * rowHeight + (bankCards.length - 1) * rowGap : rowHeight
  const svgHeight = Math.max(220, listHeight)
  const topOffset = (svgHeight - listHeight) / 2
  const hubY = svgHeight / 2

  return (
    <section
      aria-label="Money Map"
      className="rounded-[22px] border border-[#25554e] bg-[#042f2e] p-5 sm:p-6 text-white space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[24px] sm:text-[28px] font-bold leading-tight tracking-[-0.6px] text-white">
            Money Map
          </h2>
          <p className="text-[14px] text-[#b8d7ce]">See how your linked balances add up.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRunway((v) => !v)}
            aria-expanded={showRunway}
            className={cx(
              'rounded-[18px] px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer',
              showRunway
                ? 'bg-[#bdf1db] text-[#042f2e]'
                : 'bg-[#164944] text-[#d2eae1] hover:bg-[#1d5b54]',
            )}
          >
            How Long Your Money Lasts
          </button>

          <span
            className={cx(
              'inline-flex items-center gap-1.5 rounded-[18px] px-3 py-1.5 text-[11px] font-semibold',
              anyDown ? 'bg-[#fae8df] text-[#743b2e]' : 'bg-[#e4f3ed] text-[#042f2e]',
            )}
          >
            <span className={cx('size-1.5 rounded-full', anyDown ? 'bg-[#743b2e]' : 'bg-[#0f766e]')} />
            {anyDown ? 'Partial sync' : '100% Synced'}
          </span>

          <button
            type="button"
            onClick={toggleHideBalance}
            className="inline-flex items-center gap-1.5 rounded-[24px] bg-[#fff4ed] px-3 py-1.5 text-[11px] font-semibold text-[#042f2e] hover:brightness-95 transition-all cursor-pointer"
          >
            {hideBalance ? (
              <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
              </svg>
            ) : (
              <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            )}
            {hideBalance ? 'Show balance' : 'Hide balance'}
          </button>
        </div>
      </div>

      {/* Money Map Flow Body */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-0">
        {/* Left Bank Nodes */}
        <div className="w-full lg:w-[294px] shrink-0 space-y-[9px]">
          {bankCards.map((card) => {
            const share =
              !card.unavailable && positiveTotal > 0
                ? Math.round((Math.max(0, card.balance_kobo) / positiveTotal) * 100)
                : 0
            return (
              <div
                key={card.bank_name}
                className={cx(
                  'flex h-[60px] items-center justify-between gap-2.5 rounded-[14px] border px-3',
                  card.unavailable
                    ? 'border-[#5a3b34] bg-[#1a3b39]'
                    : 'border-[#2d6158] bg-[#104541]',
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-[37px] shrink-0 items-center justify-center rounded-[10px] bg-[#245e50] font-mono text-xs font-bold text-[#bdf1db]">
                    {card.bank_name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#daeee7]">{card.bank_name}</p>
                    {card.unavailable ? (
                      <p className="text-[14px] font-semibold text-[#f4bca6]">Unavailable</p>
                    ) : (
                      <p className="font-mono text-[17px] font-semibold tabular-nums text-white">
                        {formatKobo(card.balance_kobo, hideBalance)}
                      </p>
                    )}
                  </div>
                </div>

                {!card.unavailable && (
                  <span className="shrink-0 rounded-[10px] bg-[#2c5d54] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#c3e1d6]">
                    {share}%
                  </span>
                )}
              </div>
            )
          })}
        </div>

        {/* Center Proportional Bezier SVG Flow Ribbon */}
        <div className="hidden lg:block relative flex-1 min-w-[100px]">
          <svg
            viewBox={`0 0 100 ${svgHeight}`}
            preserveAspectRatio="none"
            className="block w-full"
            style={{ height: `${svgHeight}px` }}
            aria-hidden="true"
          >
            {bankCards.map((card, idx) => {
              if (card.unavailable) return null
              const y = topOffset + idx * (rowHeight + rowGap) + rowHeight / 2
              const share = positiveTotal > 0 ? Math.max(0, card.balance_kobo) / positiveTotal : 1 / Math.max(1, availableCards.length)
              const strokeWidth = Math.max(3, Math.round(share * 18))
              return (
                <path
                  key={card.bank_name}
                  d={`M 0 ${y} C 36 ${y}, 46 ${hubY}, 70 ${hubY}`}
                  fill="none"
                  stroke={NODE_COLORS[idx % NODE_COLORS.length]}
                  strokeOpacity="0.82"
                  strokeWidth={strokeWidth}
                  strokeLinecap="butt"
                  vectorEffect="non-scaling-stroke"
                />
              )
            })}
            <path
              d={`M 70 ${hubY} L 100 ${hubY}`}
              fill="none"
              stroke="#bdf1db"
              strokeWidth={12}
              strokeLinecap="butt"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-[70%] size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#042f2e] bg-[#bdf1db]"
          />
        </div>

        {/* Right Combined Balance Inset Card */}
        <div className="w-full lg:w-[348px] shrink-0 rounded-[18px] border border-[var(--color-map-inset-border)] bg-[var(--color-map-inset-bg)] p-5 text-[var(--color-ink)]">
          <p className="text-[11px] font-bold uppercase tracking-[1.3px] text-[var(--color-teal)]">
            {anyDown ? 'Available combined balance' : 'Total combined balance'}
          </p>
          <p className="mt-2 font-mono text-[32px] sm:text-[40px] font-medium leading-[1.1] tracking-[-1.4px] tabular-nums text-[var(--color-ink)]">
            {formatKobo(totalKobo, hideBalance)}
          </p>
          <p className="mt-2 text-[13px] font-medium text-[var(--color-ink-muted)]">
            {anyDown
              ? `${availableCards.length} of ${bankCards.length} banks available`
              : `Across ${bankCards.length} linked ${bankCards.length === 1 ? 'bank' : 'banks'}`}
          </p>

          <div className="mt-4 border-t border-[var(--color-map-inset-border)] pt-4">
            <Link
              to="/pay"
              className="inline-flex items-center gap-2 rounded-[24px] bg-[#f2b7a3] px-[15px] py-[10px] text-[13px] font-semibold text-[#042f2e] hover:brightness-95 transition-all"
            >
              <span>+</span>
              <span>New Split-Pay</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Expandable Runway Breakdown Panel */}
      {showRunway && (
        <div className="rounded-[16px] border border-[#2d6158] bg-[var(--color-surface)] p-4 text-[var(--color-ink)]">
          <RunwaySlide runway={runway} />
        </div>
      )}

      <p className="text-[12px] text-[#bddbd2]">Line width shows each bank’s share of the total.</p>
    </section>
  )
}
