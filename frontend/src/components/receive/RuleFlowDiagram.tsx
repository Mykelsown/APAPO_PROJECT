import type { Account, DestinationInput } from '../../api/types'

interface Props {
  receivingAccount: Account | undefined
  destinations: DestinationInput[]
  accounts: Account[]
  totalPercent: number
}

const BRANCH_COLORS = ['#a9f0d2', '#66c5ae', '#f2b7a3', '#9ed7c3']

export function RuleFlowDiagram({ receivingAccount, destinations, accounts, totalPercent }: Props) {
  const retainedPercent = Math.max(0, 100 - totalPercent)
  const receivingBankName = receivingAccount?.bank_name ?? 'Receiving account'
  const receivingMasked = receivingAccount?.masked_number ?? '••••'
  const accountMap = new Map(accounts.map((a) => [a.account_id, a]))

  const targets = [
    { label: `Retained in ${receivingBankName}`, pct: `${retainedPercent}%`, active: true },
    ...destinations.map((d, i) => {
      const destAccount = d.account_id ? accountMap.get(d.account_id) : undefined
      const label = d.beneficiary
        ? d.beneficiary.account_name
        : destAccount
          ? destAccount.bank_name
          : `Target #${i + 1}`
      return {
        label,
        pct: d.percent !== undefined ? `${d.percent}%` : `₦${Math.round((d.fixed_kobo ?? 0) / 100).toLocaleString()}`,
        active: true,
      }
    }),
  ]

  const rowH = 38
  const gap = 8
  const listH = targets.length * rowH + Math.max(0, targets.length - 1) * gap
  const svgH = Math.max(112, listH)
  const topOffset = (svgH - listH) / 2
  const sourceY = svgH / 2

  return (
    <section
      role="region"
      aria-label="Automated routing architecture diagram"
      className="rounded-[19px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-4"
    >
      <p className="sr-only">
        Split-receive rule routing: 100% arrives at {receivingBankName}, retaining {retainedPercent}%, with {destinations.length} configured outflow splits.
      </p>

      <div className="flex items-center justify-between border-b border-[#25554e] pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">ROUTING MAP</p>
          <h3 className="text-base font-bold text-white">Automated deposit split</h3>
        </div>
        <span className="rounded-full bg-[#164944] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#bdf1db]">
          {targets.length} {targets.length === 1 ? 'path' : 'paths'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-0">
        {/* Source Deposit Node */}
        <div className="sm:w-[140px] shrink-0 rounded-[12px] border border-[#2d6158] bg-[#104541] p-3">
          <p className="text-[10px] font-bold uppercase tracking-[1px] text-[#bdf1db]">Example deposit</p>
          <p className="mt-1 text-xs font-bold text-white truncate">{receivingBankName}</p>
          <p className="font-mono text-[11px] text-[#9fc4b8]">{receivingMasked}</p>
          <span className="mt-2 inline-block rounded bg-[#2c5d54] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#c3e1d6]">
            100%
          </span>
        </div>

        {/* Dynamic Bezier SVG Curves */}
        <div className="hidden sm:block relative w-[64px] shrink-0">
          <svg
            viewBox={`0 0 100 ${svgH}`}
            preserveAspectRatio="none"
            className="block w-full"
            style={{ height: `${svgH}px` }}
            aria-hidden="true"
          >
            {targets.map((t, i) => {
              const targetY = topOffset + i * (rowH + gap) + rowH / 2
              return (
                <path
                  key={`${t.label}-${i}`}
                  d={`M 0 ${sourceY} C 42 ${sourceY}, 58 ${targetY}, 100 ${targetY}`}
                  fill="none"
                  stroke={BRANCH_COLORS[i % BRANCH_COLORS.length]}
                  strokeWidth={i === 0 ? 4 : 3}
                  strokeLinecap="butt"
                  vectorEffect="non-scaling-stroke"
                />
              )
            })}
          </svg>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#042f2e] bg-[#bdf1db]"
          />
        </div>

        {/* Target Branches */}
        <div className="flex-1 space-y-[8px]">
          {targets.map((t, i) => (
            <div
              key={`${t.label}-${i}`}
              className="flex h-[38px] items-center justify-between gap-2 rounded-[10px] border border-[#2d6158] bg-[#104541] px-3 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: BRANCH_COLORS[i % BRANCH_COLORS.length] }}
                />
                <span className="truncate font-semibold text-[#e0f3eb]">{t.label}</span>
              </div>
              <span className="shrink-0 font-mono font-bold text-[#bdf1db]">{t.pct}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
