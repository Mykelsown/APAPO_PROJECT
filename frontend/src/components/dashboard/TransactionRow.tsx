import type { ReactNode } from 'react'
import type { FeedRow } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import { timeAgo } from '../../lib/time'
import { Badge, cx } from '../ui'
import { Icon } from '../icons/ApapoIcons'

interface Props {
  row: FeedRow
  onOpenShield?: (row: FeedRow) => void
  onEditCategory?: (row: FeedRow) => void
  onSelectRow?: (row: FeedRow) => void
}

function getCategoryTone(category: string): 'neutral' | 'green' | 'amber' | 'red' | 'blue' | 'purple' {
  const norm = category.toLowerCase()
  if (norm.includes('salary') || norm.includes('income')) return 'green'
  if (norm.includes('food') || norm.includes('dining')) return 'amber'
  if (norm.includes('transport')) return 'purple'
  if (norm.includes('bill')) return 'blue'
  if (norm.includes('shopping')) return 'red'
  return 'neutral'
}

function getCategoryIcon(category: string): { icon: ReactNode; bg: string; text: string } {
  const norm = category.toLowerCase()
  if (norm.includes('salary') || norm.includes('income')) {
    return {
      bg: 'bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800',
      text: 'text-emerald-700 dark:text-emerald-400',
      icon: (
        <Icon.Naira className="size-4" />
      ),
    }
  }
  if (norm.includes('food') || norm.includes('dining')) {
    return {
      bg: 'bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800',
      text: 'text-amber-700 dark:text-amber-400',
      icon: (
        <Icon.Bowl className="size-4" />
      ),
    }
  }
  if (norm.includes('transport')) {
    return {
      bg: 'bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800',
      text: 'text-indigo-700 dark:text-indigo-400',
      icon: (
        <Icon.Danfo className="size-4" />
      ),
    }
  }
  if (norm.includes('bill')) {
    return {
      bg: 'bg-sky-50 dark:bg-sky-950 border border-sky-200 dark:border-sky-800',
      text: 'text-sky-700 dark:text-sky-400',
      icon: (
        <Icon.Bulb className="size-4" />
      ),
    }
  }
  if (norm.includes('shopping')) {
    return {
      bg: 'bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800',
      text: 'text-rose-700 dark:text-rose-400',
      icon: (
        <Icon.Basket className="size-4" />
      ),
    }
  }
  // Default Transfer / P2P
  return {
    bg: 'bg-teal-50 dark:bg-teal-950 border border-teal-200 dark:border-teal-800',
    text: 'text-teal-700 dark:text-teal-400',
    icon: (
      <Icon.Transfer className="size-4" />
    ),
  }
}

export function TransactionRow({ row, onOpenShield, onEditCategory, onSelectRow }: Props) {
  const { hideBalance } = useBalancePrivacy()
  const incoming = row.direction === 'incoming'
  const unverified = row.verification === 'unverified'
  const isInternal = Boolean(
    row.is_internal ||
    (row.counterparty?.startsWith('Split-Receive to') && !row.counterparty?.includes('Fatima') && !row.counterparty?.includes('Beneficiary')) ||
    row.counterparty?.startsWith('Split-Receive from')
  )
  const catTheme = isInternal
    ? {
        bg: 'bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800',
        text: 'text-purple-700 dark:text-purple-300',
        icon: (
          <Icon.Loop className="size-4" />
        ),
      }
    : getCategoryIcon(row.category)

  return (
    <li
      onClick={() => onSelectRow?.(row)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === '') {
          onSelectRow?.(row)
        }
      }}
      tabIndex={onSelectRow ? 0 : undefined}
      className={cx(
        'group flex items-center justify-between gap-3.5 py-3.5 px-3 -mx-3 rounded-2xl transition-all duration-300 hover:bg-slate-50 hover:translate-x-1 dark:hover:bg-slate-800/70',
        onSelectRow && 'cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-teal-500'
      )}
    >
      {/* LEFT: Category Icon & Details */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={cx(
            'flex size-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-110',
            catTheme.bg,
            catTheme.text,
          )}
        >
          {catTheme.icon}
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {row.counterparty ?? row.category}
            </p>
            {incoming && !unverified && (
              <span className="shrink-0 size-1.5 rounded-full bg-emerald-500" title="Settled deposit" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {row.bank_name}
            </span>

            {isInternal && (
              <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 px-2 py-0.5 text-[11px] font-bold text-purple-700 dark:text-purple-300">
                <Icon.Loop className="size-3.5" />
                <span>Internal Transfer</span>
              </span>
            )}

            {onEditCategory ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onEditCategory(row)
                }}
                className="cursor-pointer transition-opacity hover:opacity-80"
                title="Click to change category"
              >
                <Badge tone={getCategoryTone(row.category)}>{row.category}</Badge>
              </button>
            ) : (
              <Badge tone={getCategoryTone(row.category)}>{row.category}</Badge>
            )}

            {row.created_at && (
              <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                {timeAgo(row.created_at)}
              </span>
            )}
          </div>

          {unverified && (
            <div className="space-y-1 pt-0.5">
              <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-amber-500" />
                Unverified Credit. Potential scam or reversal.
              </p>
              {incoming && onOpenShield && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpenShield(row)
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-300 transition-colors hover:bg-amber-100 dark:hover:bg-amber-900"
                >
                  Return request received? Shield money
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Transaction Amount */}
      <div className="text-right shrink-0">
        <p
          className={cx(
            'font-amount text-base sm:text-lg font-bold',
            isInternal
              ? 'text-purple-700 dark:text-purple-300'
              : incoming
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-900 dark:text-white',
            unverified && 'opacity-80',
          )}
        >
          {incoming ? '+' : ''}
          {formatKobo(row.amount_kobo, hideBalance)}
        </p>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {isInternal ? (incoming ? 'Self Inflow' : 'Self Outflow') : (incoming ? 'Credit' : 'Debit')}
        </span>
      </div>
    </li>
  )
}
