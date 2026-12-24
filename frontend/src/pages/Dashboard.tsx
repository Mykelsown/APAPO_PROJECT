import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { FeedRow } from '../api/types'
import { BankCardShowcase } from '../components/dashboard/BankCardShowcase'
import { CategoryOverrideModal } from '../components/dashboard/CategoryOverrideModal'
import { MoneyMapCard } from '../components/dashboard/MoneyMapCard'
import { MoneyMovementCard } from '../components/dashboard/MoneyMovementCard'
import { QuickActionsCard } from '../components/dashboard/QuickActionsCard'
import { RecentActivityCard } from '../components/dashboard/RecentActivityCard'
import { usePullToRefresh } from '../components/dashboard/usePullToRefresh'
import { ErrorState } from '../components/ErrorState'
import { ScamShieldModal } from '../components/safesend/ScamShieldModal'
import { Skeleton } from '../components/ui'
import { useBalancePrivacy } from '../context/useBalancePrivacy'
import { formatKobo } from '../lib/money'
import { useAsync } from '../lib/useAsync'

export function Dashboard() {
  const { hideBalance } = useBalancePrivacy()
  const { data, error, loading, reload } = useAsync(async () => {
    const [dash, accts] = await Promise.all([api.dashboard.get(), api.accounts.list()])
    return { dash, accounts: accts.accounts }
  })
  const { pull, ready } = usePullToRefresh(reload)

  const [selectedBank, setSelectedBank] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [shieldRow, setShieldRow] = useState<FeedRow | null>(null)
  const [editingCategoryRow, setEditingCategoryRow] = useState<FeedRow | null>(null)

  const feed = data?.dash.transaction_feed
  const filteredTransactions = useMemo(() => {
    const rows = feed ?? []
    const q = search.trim().toLowerCase()
    return rows.filter((t) => {
      if (selectedBank !== 'all' && t.bank_name !== selectedBank) return false
      if (!q) return true
      return (
        (t.counterparty ?? '').toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.bank_name.toLowerCase().includes(q)
      )
    })
  }, [feed, selectedBank, search])

  if (!data && loading) return <DashboardSkeleton />
  if (!data && error) {
    return (
      <div className="mt-4">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  }
  if (!data) return null

  const { dash, accounts } = data
  const bankCount = dash.bank_cards.length
  const downBanks = dash.bank_cards.filter((c) => c.unavailable)
  const anyDown = downBanks.length > 0
  const activeCount = bankCount - downBanks.length

  const modals = (
    <>
      <ScamShieldModal
        open={Boolean(shieldRow)}
        creditId={shieldRow?.id}
        amountKobo={shieldRow?.amount_kobo}
        counterparty={shieldRow?.counterparty}
        onClose={() => setShieldRow(null)}
      />

      <CategoryOverrideModal
        open={Boolean(editingCategoryRow)}
        row={editingCategoryRow}
        onClose={() => setEditingCategoryRow(null)}
        onSuccess={reload}
      />
    </>
  )

  // First-use state: 0 linked banks (1042:907)
  if (bankCount === 0) {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Your balances, recent activity, and tools across your linked banks.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 relative overflow-hidden rounded-[20px] border border-[#25554e] bg-[#042f2e] p-7 text-white flex flex-col justify-between min-h-[300px]">
            <div className="space-y-3">
              <span className="inline-flex rounded-[18px] bg-[#174943] px-3 py-1 text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">
                MONEY MAP
              </span>
              <h2 className="text-[32px] sm:text-[36px] font-bold leading-tight tracking-[-1.2px]">
                Link your first bank
              </h2>
              <p className="max-w-md text-sm text-[#b8d7ce]">
                Your combined balance and Money Map will appear here once you connect a bank.
              </p>
            </div>
            <div className="pt-6">
              <Link
                to="/banks?link=1"
                className="inline-flex items-center gap-2 rounded-[24px] bg-[#bdf1db] px-5 py-2.5 text-sm font-semibold text-[#042f2e] hover:brightness-95 transition-all"
              >
                Link a bank →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--color-ink)]">What you’ll see here</h2>
            <div className="space-y-2.5">
              {[
                ['01', 'Combined balances', 'All linked accounts in one live total'],
                ['02', 'Recent activity', 'Credits, debits, and Scam Shield alerts'],
                ['03', 'Payment shortcuts', 'Split-Pay, Split-Receive, and Analytics'],
              ].map(([num, title, desc]) => (
                <div key={num} className="flex items-start gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5">
                  <span className="font-mono text-xs font-bold text-[var(--color-teal)]">{num}</span>
                  <div>
                    <p className="text-sm font-bold text-[var(--color-ink)]">{title}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[var(--color-teal)]">RECENT ACTIVITY</p>
            <p className="mt-1 text-base font-bold text-[var(--color-ink)]">No activity yet</p>
            <p className="text-xs text-[var(--color-ink-muted)]">Transactions will appear after you link a bank.</p>
          </div>
          <span className="w-fit rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
            0 transactions
          </span>
        </div>
      </div>
    )
  }

  // First-bank-linked state: 1 linked bank (1052:1721)
  if (bankCount === 1) {
    const onlyBank = dash.bank_cards[0]
    const onlyAccount = accounts[0]
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Your workspace now includes one linked bank.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-[18px] border border-[#2d6158] bg-[#042f2e] p-6 text-white space-y-5">
            <span className="inline-flex rounded-[18px] bg-[#174943] px-3 py-1 text-[11px] font-semibold text-[#bdf1db]">
              1 linked bank
            </span>
            <div>
              <h2 className="text-2xl font-bold">Your first bank is linked</h2>
              <p className="mt-1 text-sm text-[#b8d7ce]">
                This is the balance available from {onlyBank.bank_name}.
              </p>
            </div>
            <div className="rounded-[14px] border border-[#2d6158] bg-[#104541] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">
                Total combined balance
              </p>
              <p className="mt-1 font-mono text-3xl font-medium tabular-nums text-white">
                {formatKobo(dash.total_balance_kobo, hideBalance)}
              </p>
              <p className="mt-1 font-mono text-xs text-[#b8d7ce]">
                {onlyBank.bank_name} {onlyAccount?.masked_number ?? ''}
              </p>
            </div>
            <Link
              to="/banks"
              className="inline-flex items-center rounded-[24px] bg-[#bdf1db] px-4 py-2 text-xs font-semibold text-[#042f2e] hover:brightness-95"
            >
              View bank connection
            </Link>
          </div>

          <div className="lg:col-span-5 rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[1.2px] text-[var(--color-teal)]">
                Expand your workspace
              </p>
              <h2 className="text-xl font-bold text-[var(--color-ink)]">Connect a second bank for multi-rail Split-Pay</h2>
              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                Link another account to combine balances automatically or route incoming credits via Split-Receive.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/banks?link=1"
                className="inline-flex items-center rounded-[10px] bg-[var(--color-btn-primary-bg)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-btn-primary-hover)]"
              >
                + Link another bank
              </Link>
              <Link
                to="/pay"
                className="inline-flex items-center rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] px-4 py-2 text-xs font-semibold text-[var(--color-ink)]"
              >
                Start a Split-Pay
              </Link>
            </div>
          </div>
        </div>

        {dash.transaction_feed.length === 0 ? (
          <div className="rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-5">
            <h2 className="text-base font-bold text-[var(--color-ink)]">Recent activity</h2>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
              No transactions yet. New activity from {onlyBank.bank_name} will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MoneyMovementCard transactions={filteredTransactions} />
            <RecentActivityCard
              transactions={filteredTransactions}
              onOpenShield={setShieldRow}
              onEditCategory={setEditingCategoryRow}
            />
          </div>
        )}
        {modals}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Pull to refresh indicator */}
      <div
        aria-hidden={pull === 0}
        className="-mb-2 flex h-0 items-end justify-center overflow-visible text-xs font-semibold text-[var(--color-ink-muted)]"
        style={{ height: pull }}
      >
        {pull > 0 && (ready ? 'Release to refresh' : 'Pull to refresh')}
      </div>

      {/* Page Header */}
      <header>
        <h1 className="text-[34px] sm:text-[42px] font-bold leading-tight tracking-[-1.68px] text-[var(--color-ink)]">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Your balances, recent activity, and tools across your linked banks.
        </p>
      </header>

      {/* Bank Temporarily Unavailable Banner (1052:2992) */}
      {anyDown && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] px-[18px] py-[14px] text-[var(--color-peach-ink)]"
        >
          <div>
            <p className="text-sm font-bold">
              {downBanks.map((b) => b.bank_name).join(', ')} {downBanks.length === 1 ? 'is' : 'are'} temporarily unavailable
            </p>
            <p className="mt-0.5 text-[13px]">
              {downBanks[0].bank_name} is still linked. Its balance is excluded until the bank responds.
            </p>
          </div>
          <button
            type="button"
            onClick={reload}
            className="shrink-0 rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-4 py-2 text-[13px] font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] cursor-pointer"
          >
            Retry sync
          </button>
        </div>
      )}

      {/* Row 1: Money Map */}
      <MoneyMapCard bankCards={dash.bank_cards} totalKobo={dash.total_balance_kobo} />

      {/* Row 2: Connected Accounts + Quick Actions / Insights / Consent */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5">
          <BankCardShowcase cards={dash.bank_cards} accounts={accounts} />
        </div>
        <div className="lg:col-span-7">
          <QuickActionsCard feed={dash.transaction_feed} activeBankCount={activeCount} />
        </div>
      </div>

      {/* Row 3: Activity Filters + Money Movement + Recent Activity */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[16px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold text-[var(--color-ink)]">Activity filters</span>
            <select
              aria-label="Filter by bank"
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
              className="rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
            >
              <option value="all">{anyDown ? 'Available banks' : 'All linked banks'}</option>
              {dash.bank_cards.map((c) => (
                <option key={c.bank_name} value={c.bank_name}>
                  {c.bank_name}
                </option>
              ))}
            </select>
            <input
              type="search"
              aria-label="Search transactions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant or category..."
              className="rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-xs text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-teal)] focus:outline-hidden"
            />
          </div>

          <span className="w-fit rounded-full bg-[var(--color-mint-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-teal)]">
            {filteredTransactions.length} transactions
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          <MoneyMovementCard transactions={filteredTransactions} />
          <RecentActivityCard
            transactions={filteredTransactions}
            onOpenShield={setShieldRow}
            onEditCategory={setEditingCategoryRow}
          />
        </div>
      </div>

      {modals}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 pt-2" aria-busy="true" aria-label="Loading your accounts">
      <Skeleton className="h-12 w-56 rounded-[14px]" />
      <Skeleton className="h-[340px] w-full rounded-[22px]" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-64 rounded-[19px]" />
        <Skeleton className="h-64 rounded-[19px]" />
      </div>
    </div>
  )
}
