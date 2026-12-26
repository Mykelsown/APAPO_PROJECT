import { useMemo, useState } from 'react'
import type { FeedRow } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import { filterFeedByTimeRange } from '../../lib/spendingStats'
import { timeAgo } from '../../lib/time'
import { cx } from '../ui'
import { TransactionReceiptModal } from './TransactionReceiptModal'

interface Props {
  transactions: FeedRow[]
  nowMs?: number
  onOpenShield: (row: FeedRow) => void
  onEditCategory: (row: FeedRow) => void
}

type DirectionFilter = 'all' | 'incoming' | 'outgoing' | 'internal'

const INITIAL_LIMIT = 12
const LOAD_STEP = 15

function isInternalRow(r: FeedRow): boolean {
  return Boolean(
    r.is_internal ||
      (r.counterparty?.startsWith('Split-Receive to') &&
        !r.counterparty?.includes('Fatima') &&
        !r.counterparty?.includes('Beneficiary')) ||
      r.counterparty?.startsWith('Split-Receive from'),
  )
}

export function RecentActivityCard({ transactions, nowMs, onOpenShield, onEditCategory }: Props) {
  const { hideBalance } = useBalancePrivacy()
  const [defaultNow] = useState(() => Date.now())
  const now = nowMs ?? defaultNow
  const [dir, setDir] = useState<DirectionFilter>('all')
  const [shown, setShown] = useState(INITIAL_LIMIT)
  const [receiptRow, setReceiptRow] = useState<FeedRow | null>(null)

  const windowTxns = useMemo(
    () => filterFeedByTimeRange(transactions, '30d', now),
    [transactions, now],
  )

  const visible = windowTxns.filter((t) => {
    const internal = isInternalRow(t)
    if (dir === 'all') return true
    if (dir === 'internal') return internal
    if (dir === 'incoming') return (t.direction === 'incoming' || t.amount_kobo > 0) && !internal
    return (t.direction === 'outgoing' || t.amount_kobo < 0) && !internal
  })

  const displayed = visible.slice(0, shown)
  const remaining = visible.length - displayed.length

  return (
    <section
      aria-label="Recent activity"
      className="flex flex-col rounded-[19px] border border-[#28534d] bg-[#042f2e] px-5 py-4 text-white space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="type-section-title text-white">Recent activity</h2>
          <p className="type-support text-[#b8d7ce]">Tap any row for receipt or category override</p>
        </div>
        <span className="type-support rounded-full border border-[#36615a] bg-[#194d47] px-2.5 py-1 text-[#d7f0e7] font-semibold">
          Last 30 days
        </span>
      </div>

      {/* Direction Pills */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#36615a] pb-3">
        {(
          [
            { id: 'all', label: 'All activity' },
            { id: 'incoming', label: 'Money in' },
            { id: 'outgoing', label: 'Money out' },
            { id: 'internal', label: 'Own transfers' },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => {
              setDir(pill.id)
              setShown(INITIAL_LIMIT)
            }}
            className={cx(
              'type-support rounded-[16px] px-3 py-1 font-medium transition-colors cursor-pointer',
              dir === pill.id ? 'bg-[#bdf1db] text-[#042f2e]' : 'bg-[#174640] text-[#d9f0e7] hover:bg-[#1f5952]',
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="type-support rounded-[11px] bg-[#174640] p-4 text-center text-[#d9f0e7]">
          No transactions in this period
        </div>
      ) : (
        <>
          <ul className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {displayed.map((row, idx) => {
              const isIncoming = row.direction === 'incoming' || row.amount_kobo > 0
              const unverified = row.verification === 'unverified'
              return (
                <li
                  key={row.id ?? `${row.bank_name}-${idx}`}
                  className="rounded-[12px] border border-[#28534d] bg-[#104541] p-3 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setReceiptRow(row)}
                      className="min-w-0 text-left hover:underline cursor-pointer"
                    >
                      <p className="type-support truncate text-white font-semibold">{row.counterparty || row.category}</p>
                      <p className="type-support text-[#b8d7ce]">{row.bank_name}</p>
                      {row.created_at && (
                        <p className="type-support text-[#b8d7ce]">{timeAgo(row.created_at)}</p>
                      )}
                    </button>

                    <div className="text-right shrink-0">
                      <p
                        className={cx(
                          'type-support font-semibold tabular-nums',
                          isIncoming ? 'text-[#bdf1db]' : 'text-white',
                        )}
                      >
                        {isIncoming ? '+' : '-'}
                        {formatKobo(Math.abs(row.amount_kobo), hideBalance)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onEditCategory(row)}
                        className="type-support mt-0.5 rounded bg-[#194d47] px-1.5 py-0.5 text-[#d7f0e7] hover:bg-[#23635b] cursor-pointer font-semibold"
                        title="Change category"
                      >
                        {row.category}
                      </button>
                    </div>
                  </div>

                  {unverified && (
                    <button
                      type="button"
                      onClick={() => onOpenShield(row)}
                      className="type-support flex w-full items-center justify-between rounded-[8px] bg-[#fae8df] px-2.5 py-1.5 text-[#743b2e] hover:brightness-95 cursor-pointer font-semibold"
                    >
                      <span>Unverified credit. Potential scam or reversal</span>
                      <span className="underline">Check advice</span>
                    </button>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="flex items-center justify-between gap-2 border-t border-[#36615a] pt-3">
            <span className="type-support text-[#b8d7ce] tabular-nums">
              Showing {displayed.length} of {visible.length}
            </span>
            {remaining > 0 && (
              <button
                type="button"
                onClick={() => setShown((n) => n + LOAD_STEP)}
                className="type-support rounded-[16px] border border-[#36615a] bg-[#174640] px-3.5 py-1 font-semibold text-[#d9f0e7] hover:bg-[#1f5952] cursor-pointer"
              >
                Show more
              </button>
            )}
          </div>
        </>
      )}

      <TransactionReceiptModal row={receiptRow} open={Boolean(receiptRow)} onClose={() => setReceiptRow(null)} />
    </section>
  )
}
