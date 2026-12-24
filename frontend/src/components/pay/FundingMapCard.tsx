import type { Account, PreviewLeg } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import { cx } from '../ui'

interface Props {
  accounts: Account[]
  legs?: PreviewLeg[]
  totalAmountKobo?: number
  totalFeeKobo?: number
  mode: 'preview' | 'review'
}

export function FundingMapCard({ accounts, legs, totalAmountKobo = 0, totalFeeKobo = 0, mode }: Props) {
  const { hideBalance } = useBalancePrivacy()

  const combinedBalance = accounts.reduce((sum, a) => sum + Math.max(0, a.balance_kobo), 0)
  const legByAccount = new Map((legs ?? []).map((l) => [l.account_id, l]))

  const rowH = 46
  const rowGap = 10
  const listH = accounts.length > 0 ? accounts.length * rowH + (accounts.length - 1) * rowGap : rowH
  const svgH = Math.max(170, listH)
  const topOffset = (svgH - listH) / 2
  const hubY = svgH / 2

  return (
    <div className="rounded-[19px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">
            {mode === 'preview' ? 'SPLIT-PAY PREVIEW' : 'FUNDING SPLIT'}
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-white">Funding map</h2>
        </div>
        <span className="rounded-full bg-[#1b4d47] px-2.5 py-1 text-[11px] font-semibold text-[#d2eae1]">
          {mode === 'preview' ? 'Awaiting amount' : `${legs?.length ?? 0} active`}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-0">
        {/* Source Bank Nodes */}
        <div className="w-full sm:w-[196px] shrink-0 space-y-[10px]">
          {accounts.map((acct) => {
            const usedLeg = legByAccount.get(acct.account_id)
            const unused = mode === 'review' && !usedLeg
            return (
              <div
                key={acct.account_id}
                className={cx(
                  'flex h-[46px] items-center justify-between gap-2 rounded-[11px] border border-[#2d6158] bg-[#104541] px-3 transition-opacity',
                  unused && 'opacity-65',
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#daeee7]">{acct.bank_name}</p>
                  <p className="font-mono text-[11px] text-[#9fc4b8]">
                    {unused
                      ? 'Not used'
                      : mode === 'review' && usedLeg
                        ? formatKobo(usedLeg.amount_kobo, hideBalance)
                        : formatKobo(acct.balance_kobo, hideBalance)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* SVG Flow Curves */}
        <div className="hidden sm:block relative flex-1 min-w-[64px]">
          <svg
            viewBox={`0 0 100 ${svgH}`}
            preserveAspectRatio="none"
            className="block w-full"
            style={{ height: `${svgH}px` }}
            aria-hidden="true"
          >
            {accounts.map((acct, idx) => {
              const y = topOffset + idx * (rowH + rowGap) + rowH / 2
              const usedLeg = legByAccount.get(acct.account_id)
              const unused = mode === 'review' && !usedLeg
              const share =
                mode === 'review' && usedLeg && totalAmountKobo > 0
                  ? usedLeg.amount_kobo / totalAmountKobo
                  : 1 / Math.max(1, accounts.length)
              return (
                <path
                  key={acct.account_id}
                  d={`M 0 ${y} C 38 ${y}, 48 ${hubY}, 74 ${hubY}`}
                  fill="none"
                  stroke={unused ? '#47877d' : '#bdf1db'}
                  strokeOpacity={unused ? 0.5 : 0.85}
                  strokeWidth={unused ? 2 : Math.max(3, Math.round(share * 14))}
                  strokeDasharray={unused ? '5 4' : undefined}
                  strokeLinecap="butt"
                  vectorEffect="non-scaling-stroke"
                />
              )
            })}
            <path
              d={`M 74 ${hubY} L 100 ${hubY}`}
              fill="none"
              stroke="#bdf1db"
              strokeWidth={7}
              strokeLinecap="butt"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-[74%] size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#042f2e] bg-[#bdf1db]"
          />
        </div>

        {/* Right Destination Inset */}
        <div className="flex-1 rounded-[14px] border border-[var(--color-map-inset-border)] bg-[var(--color-map-inset-bg)] p-3.5 text-[var(--color-ink)]">
          <p className="text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-teal)]">
            {mode === 'preview' ? 'YOU ARE SENDING' : 'RECIPIENT RECEIVES'}
          </p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--color-ink)]">
            {mode === 'review' ? formatKobo(totalAmountKobo, hideBalance) : 'Enter amount'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
            {mode === 'review' ? `Fees: ${formatKobo(totalFeeKobo, hideBalance)}` : `${accounts.length} linked accounts`}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#25554e] pt-3 text-xs">
        <span className="text-[#b8d7ce]">
          {mode === 'preview' ? 'Combined available balance' : 'Total to be debited'}
        </span>
        <span className="font-mono font-bold tabular-nums text-[#bdf1db]">
          {mode === 'preview'
            ? formatKobo(combinedBalance, hideBalance)
            : formatKobo(totalAmountKobo + totalFeeKobo, hideBalance)}
        </span>
      </div>
    </div>
  )
}
