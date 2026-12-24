import { formatKobo } from '../../lib/money'
import type { RulesForm } from './useRulesForm'

const PRESETS = ['50,000', '100,000', '250,000', '1,000,000']
const BAR_COLORS = ['#042f2e', '#0f766e', '#3c9c86', '#71c6ab']

/** Peach Rule Simulator showing live split math for a hypothetical deposit. */
export function RuleSimulator({
  form,
}: {
  form: Pick<RulesForm, 'accounts' | 'receivingId' | 'destinations' | 'simNaira' | 'setSimNaira' | 'testKobo'>
}) {
  const { accounts, receivingId, destinations, simNaira, setSimNaira, testKobo } = form
  const sourceName = accounts.find((a) => a.account_id === receivingId)?.bank_name ?? 'Receiving account'

  const distributedKobo = destinations.reduce((sum, d) => {
    if (d.percent) return sum + Math.round((testKobo * d.percent) / 100)
    if (d.fixed_kobo) return sum + Math.min(d.fixed_kobo, testKobo)
    return sum
  }, 0)
  const retainedKobo = Math.max(0, testKobo - distributedKobo)
  const retainedPct = testKobo > 0 ? Math.round((retainedKobo / testKobo) * 100) : 0

  return (
    <section className="rounded-[19px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-5 text-[var(--color-peach-ink)] space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[1.2px]">RULE SIMULATOR</p>
          <h2 className="text-base font-bold text-[var(--color-ink)]">Interactive Rule Simulator</h2>
        </div>
        <span className="rounded-full bg-[var(--color-surface)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-ink)]">
          Live
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="sim-input" className="text-xs font-semibold text-[var(--color-ink)]">
          Hypothetical deposit (₦)
        </label>
        <input
          id="sim-input"
          type="text"
          value={simNaira}
          onChange={(e) => setSimNaira(e.target.value)}
          className="w-36 rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setSimNaira(p)}
            className="rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
          >
            ₦{p}
          </button>
        ))}
      </div>

      {/* Proportional Allocation Bar */}
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
        <div style={{ width: `${Math.max(0, Math.min(100, retainedPct))}%`, backgroundColor: '#042f2e' }} />
        {destinations.map((d, i) => {
          const shareKobo = d.percent
            ? Math.round((testKobo * d.percent) / 100)
            : d.fixed_kobo
              ? Math.min(d.fixed_kobo, testKobo)
              : 0
          const pct = testKobo > 0 ? Math.round((shareKobo / testKobo) * 100) : 0
          return (
            <div
              key={i}
              style={{ width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: BAR_COLORS[(i + 1) % BAR_COLORS.length] }}
            />
          )
        })}
      </div>

      {/* Breakdown Rows */}
      <div className="space-y-1.5 rounded-[12px] bg-[var(--color-surface)] p-3 text-xs text-[var(--color-ink)]">
        <div className="flex items-center justify-between">
          <span className="font-semibold">Retained in {sourceName}</span>
          <span className="font-mono font-bold">
            {formatKobo(retainedKobo)} ({retainedPct}%)
          </span>
        </div>
        {destinations.map((d, i) => {
          const shareKobo = d.percent
            ? Math.round((testKobo * d.percent) / 100)
            : d.fixed_kobo
              ? Math.min(d.fixed_kobo, testKobo)
              : 0
          const pct = d.percent ?? (testKobo > 0 ? Math.round((shareKobo / testKobo) * 100) : 0)
          const name = d.beneficiary
            ? d.beneficiary.account_name
            : accounts.find((a) => a.account_id === d.account_id)?.bank_name ?? `Target #${i + 1}`
          return (
            <div key={i} className="flex items-center justify-between border-t border-[var(--color-border-card)] pt-1.5">
              <span className="truncate pr-2 font-medium">{name}</span>
              <span className="font-mono font-bold shrink-0">
                {formatKobo(shareKobo)} ({pct}%)
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
