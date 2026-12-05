import { Link } from 'react-router-dom'
import type { ApiError } from '../../api/errors'
import type { BankCard } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { APAPO_SERIES, BANK_COLORS } from '../../lib/donut'
import { formatKobo } from '../../lib/money'
import { ErrorState } from '../ErrorState'
import { ApapoMark, Icon } from '../icons/ApapoIcons'
import { Amount, cx } from '../ui'

interface Props {
  totalKobo: number
  bankCount: number
  anyDown: boolean
  loading: boolean
  error: ApiError | null
  onSync: () => void
  /** Per bank balances for the Apapo meter. Optional, display only. */
  bankCards?: BankCard[]
}

/** Same colour per bank as the charts, so a bank is recognisable everywhere. */
const bankColor = (name: string, i: number) => BANK_COLORS[name] ?? APAPO_SERIES[i % APAPO_SERIES.length]

function compact(kobo: number): string {
  const n = kobo / 100
  if (n >= 1_000_000) return `₦${+(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `₦${+(n / 1_000).toFixed(1)}k`
  return `₦${Math.round(n)}`
}

const ACTIONS = [
  { to: '/receive', label: 'Split-Receive', hint: 'Divide what comes in', icon: Icon.SplitReceive },
  { to: '/banks', label: 'Link Bank', hint: 'Add an account', icon: Icon.Bank },
  { to: '/aggregator', label: 'Insights', hint: 'Where it all goes', icon: Icon.Insights },
]

/**
 * The Apapo pot: your total across every bank on dark green, over a faint adire cloth.
 * The meter under the amount shows how much of the pot sits in each bank.
 */
export function BalanceHero({ totalKobo, bankCount, anyDown, loading, error, onSync, bankCards = [] }: Props) {
  const { hideBalance, toggleHideBalance } = useBalancePrivacy()
  const live = bankCards.filter((c) => !c.unavailable && c.balance_kobo > 0)
  const liveTotal = live.reduce((s, c) => s + c.balance_kobo, 0)

  return (
    <section
      aria-labelledby="total-label"
      className="on-dark relative isolate overflow-hidden rounded-[2rem] bg-[#0f2a06] p-5 text-white shadow-[0_30px_60px_-30px_rgb(11_40_3/0.9)] sm:p-8"
    >
      {/* Light, cloth and the ring */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(40rem_26rem_at_0%_0%,#2b6e07_0%,transparent_60%),radial-gradient(30rem_22rem_at_100%_100%,rgb(236_236_69/0.22)_0%,transparent_65%)]" />
      <div aria-hidden className="adire absolute inset-0 -z-10 opacity-80" />
      <ApapoMark className="pointer-events-none absolute -top-24 -right-24 -z-10 size-80 opacity-[0.12]" spin />

      <div className="grid gap-7 lg:grid-cols-[1.35fr_1fr] lg:items-end">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-canary-400 opacity-70 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2.5 rounded-full bg-canary-400" />
            </span>
            <p id="total-label" className="text-xs font-semibold tracking-wide text-white/75">
              Total Combined Balance
            </p>
            <span className="glass-dark rounded-full px-2.5 py-0.5 text-[10px] font-bold text-canary-200">
              {bankCount} Banks Linked
            </span>
          </div>

          <div className="flex items-center gap-3">
            <p className="text-[2.7rem] leading-none font-extrabold sm:text-6xl lg:text-7xl">
              <Amount kobo={totalKobo} hide={hideBalance} animate fractionClassName="opacity-40" />
            </p>

            <button
              type="button"
              onClick={toggleHideBalance}
              aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              className="press glass-dark flex size-10 shrink-0 items-center justify-center rounded-2xl text-white hover:bg-white/15"
              title={hideBalance ? 'Show balance' : 'Hide balance'}
            >
              <span key={String(hideBalance)} className="animate-pop">
                {hideBalance ? <Icon.EyeOff className="size-5" /> : <Icon.Eye className="size-5" />}
              </span>
            </button>
          </div>

          {/* Apapo meter: the share of the pot in each bank */}
          {live.length > 0 && (
            <div className="space-y-2.5">
              <div
                className="flex h-3 w-full gap-1 overflow-hidden rounded-full"
                role="img"
                aria-label={`Balance split across ${live.length} banks`}
              >
                {live.map((c, i) => (
                  <span
                    key={c.bank_name}
                    className="grow-x h-full rounded-full transition-[flex-grow] duration-700"
                    style={{
                      flexGrow: c.balance_kobo / liveTotal,
                      background: bankColor(c.bank_name, i),
                      animationDelay: `${200 + i * 110}ms`,
                    }}
                    title={hideBalance ? c.bank_name : `${c.bank_name}: ${formatKobo(c.balance_kobo)}`}
                  />
                ))}
              </div>
              <ul className="stagger flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-semibold text-white/75">
                {live.map((c, i) => (
                  <li key={c.bank_name} className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: bankColor(c.bank_name, i) }} />
                    <span>{c.bank_name.replace(/ (Bank|Trust Bank|MFB)$/, '')}</span>
                    <span className="font-amount text-white">{hideBalance ? '••••' : compact(c.balance_kobo)}</span>
                    <span className="text-white/50">{Math.round((c.balance_kobo / liveTotal) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center gap-3 text-xs text-white/70">
            <span>Combined across all your banks</span>
            <span aria-hidden>·</span>
            <button
              type="button"
              onClick={onSync}
              disabled={loading}
              className="flex items-center gap-1.5 font-bold text-canary-300 underline-offset-4 hover:text-canary-200 hover:underline disabled:text-white/40"
            >
              <Icon.Sync className={cx('size-3.5', loading && 'animate-spin motion-reduce:animate-none')} />
              {loading ? 'Syncing...' : 'Sync Now'}
            </button>
          </div>

          {anyDown && (
            <p role="status" className="animate-rise flex items-center gap-2 rounded-2xl border border-canary-400/50 bg-canary-400/15 p-3 text-xs text-canary-100">
              <Icon.Warning className="size-4 shrink-0" />
              One bank account is temporarily unavailable. Its balance is omitted from this total.
            </p>
          )}
          {error && (
            <div className="mt-2">
              <ErrorState error={error} onRetry={onSync} />
            </div>
          )}
        </div>

        {/* Action tiles */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-2">
          <Link
            to="/pay"
            className="press sheen group col-span-3 flex items-center justify-between gap-3 rounded-3xl bg-canary-400 p-4 text-slate-950 shadow-[0_14px_30px_-14px_rgb(236_236_69/0.7)] hover:bg-canary-300 lg:col-span-2"
          >
            <span className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-slate-950 text-canary-400">
                <Icon.SplitPay className="size-5" />
              </span>
              <span className="text-left">
                <span className="block font-display text-base font-extrabold">+ Split-Pay</span>
                <span className="block text-[11px] font-semibold text-slate-800">Pay from many banks at once</span>
              </span>
            </span>
            <Icon.ArrowUpRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>

          {ACTIONS.map(({ to, label, hint, icon: I }) => (
            <Link
              key={to}
              to={to}
              className="press glass-dark group flex flex-col items-start gap-3 rounded-3xl p-3.5 text-white hover:bg-white/15 sm:p-4 lg:last:col-span-2 lg:last:flex-row lg:last:items-center"
            >
              <span className="flex size-10 items-center justify-center rounded-2xl bg-white text-teal-800 transition-transform duration-300 group-hover:-rotate-6">
                <I className="size-5" />
              </span>
              <span>
                <span className="block text-xs font-bold sm:text-sm">{label}</span>
                <span className="hidden text-[11px] text-white/60 sm:block">{hint}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
