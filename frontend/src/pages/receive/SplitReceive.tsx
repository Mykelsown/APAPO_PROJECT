import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import { toApiError } from '../../api/errors'
import { ErrorState } from '../../components/ErrorState'
import { DemoCreditTriggers } from '../../components/receive/DemoCreditTriggers'
import { LedgerTab } from '../../components/receive/LedgerTab'
import { RulesTab } from '../../components/receive/RulesTab'
import { RunsTab } from '../../components/receive/RunsTab'
import { useRulesForm } from '../../components/receive/useRulesForm'
import { Skeleton, cx, useToast } from '../../components/ui'
import { useAsync } from '../../lib/useAsync'

type Tab = 'rules' | 'runs' | 'ledger'

export function SplitReceive() {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('rules')
  const [simulating, setSimulating] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [simulateSupported, setSimulateSupported] = useState(true)
  const [overrideRec, setOverrideRec] = useState<Awaited<ReturnType<typeof api.splitReceive.reconciliation>> | null>(null)

  const { data, error, loading, reload } = useAsync(async () => {
    const [rulesRes, acctsRes, runsRes, recRes] = await Promise.all([
      api.splitReceive.getRules(),
      api.accounts.list(),
      api.splitReceive.runs(20),
      api.splitReceive.reconciliation(),
    ])
    return {
      rules: rulesRes.rules,
      accounts: acctsRes.accounts,
      runs: runsRes.runs,
      reconciliation: recRes,
    }
  })

  const form = useRulesForm(data, reload)

  async function handleSimulateCredit(verified: boolean, amountKobo: number) {
    setSimulating(true)
    try {
      const res = await api.splitReceive.simulateCredit({
        amount_kobo: amountKobo,
        sender_name: verified ? 'Ada Stores Ltd' : 'Unknown Sender',
        verified,
      })
      if (!verified) {
        toast.show('Simulated unverified credit arrived. It was safely ignored by rules.', 'info')
      } else if (res.scan && res.scan.new_runs.length > 0) {
        toast.show(`Simulated credit received. New split run created (${res.scan.new_runs[0]}).`, 'success')
        setTab('runs')
      } else {
        toast.show('Credit simulated successfully.', 'success')
      }
      setOverrideRec(null)
      await reload()
    } catch (e) {
      const err = toApiError(e)
      if (err.status === 404) {
        setSimulateSupported(false)
        toast.show('Credit simulation is unavailable in live bank mode.', 'info')
      } else {
        toast.show(err.message, 'error')
      }
    } finally {
      setSimulating(false)
    }
  }

  async function handleScan() {
    setScanning(true)
    try {
      const res = await api.splitReceive.scan()
      toast.show(
        res.new_runs.length > 0
          ? `Found ${res.new_runs.length} new confirmed credit(s).`
          : 'Scan complete. No new confirmed credits found.',
        'success',
      )
      setOverrideRec(null)
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setScanning(false)
    }
  }

  async function handleRetryLegs(runId: string) {
    try {
      await api.splitReceive.retryRun(runId)
      toast.show('Retried failed shares successfully.', 'success')
      setOverrideRec(null)
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    }
  }

  async function handleRefreshReconciliation(from?: string, to?: string): Promise<boolean> {
    try {
      const rec = await api.splitReceive.reconciliation(from, to)
      setOverrideRec(rec)
      return true
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
      return false
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-4 pt-2" aria-busy="true" aria-label="Loading Split-Receive">
        <Skeleton className="h-12 w-56 rounded-[14px]" />
        <Skeleton className="h-11 w-72 rounded-[10px]" />
        <Skeleton className="h-64 w-full rounded-[19px]" />
      </div>
    )
  }

  if (!data && error) {
    return (
      <div className="mt-4">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  }

  // No receiving account empty state (1042:1600)
  if (!loading && data && data.accounts.length === 0) {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="type-page-title leading-tight text-[var(--color-ink)]">
            Split-Receive
          </h1>
          <p className="type-support mt-1 text-[var(--color-ink-muted)]">
            Set rules to route bank-confirmed deposits automatically.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-[20px] border border-[#25554e] bg-[#042f2e] p-7 text-white flex flex-col justify-between min-h-[280px]">
            <div className="space-y-3">
              <span className="type-support inline-flex rounded-[18px] bg-[#174943] px-3 py-1 text-[#bdf1db]">
                SPLIT-RECEIVE
              </span>
              <h2 className="type-main-figure leading-tight">No receiving account yet</h2>
              <p className="type-support max-w-md text-[#b8d7ce]">
                Link a bank account first so Apapo can watch for confirmed deposits and split them automatically.
              </p>
            </div>
            <div className="pt-6">
              <Link
                to="/banks?link=1"
                className="type-support inline-flex items-center rounded-[24px] bg-[#bdf1db] px-5 py-2.5 text-[#042f2e] hover:brightness-95 font-semibold"
              >
                Link a bank →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-6 space-y-4">
            <h2 className="type-section-title text-[var(--color-ink)]">How routing works</h2>
            <div className="space-y-2.5">
              {[
                ['01', 'Choose receiving bank', 'Select which linked account receives deposits'],
                ['02', 'Set split rules', 'Route percentages or fixed amounts to savings or targets'],
                ['03', 'Track every naira', 'Inspect runs and double-entry reconciliation'],
              ].map(([num, title, desc]) => (
                <div key={num} className="flex items-start gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5">
                  <span className="type-support text-[var(--color-teal)]">{num}</span>
                  <div>
                    <p className="type-support text-[var(--color-ink)]">{title}</p>
                    <p className="type-support text-[var(--color-ink-muted)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-[18px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-5">
          <div>
            <p className="type-support text-[var(--color-teal)]">Routing status</p>
            <p className="type-text mt-1 text-[var(--color-ink)]">No rule is active</p>
          </div>
          <span className="type-support w-fit rounded-full border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-1 text-[var(--color-ink-muted)] font-semibold">
            0 active rules
          </span>
        </div>
      </div>
    )
  }

  const runs = data?.runs ?? []
  const reconciliation = overrideRec ?? data?.reconciliation
  const tabs: { id: Tab; label: string }[] = [
    { id: 'rules', label: 'Rules' },
    { id: 'runs', label: `Runs (${runs.length})` },
    { id: 'ledger', label: 'Ledger' },
  ]

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-page-title leading-tight text-[var(--color-ink)]">
            Split-Receive
          </h1>
          <p className="type-support mt-1 text-[var(--color-ink-muted)]">
            Set rules to route bank-confirmed deposits automatically.
          </p>
        </div>
        {form.rules?.active && (
          <span className="type-support inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] px-3 py-1 text-[var(--color-teal)] font-semibold">
            <svg className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
            Rule active
          </span>
        )}
      </header>

      {/* Segmented Selector */}
      <div className="type-support inline-flex rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-1 font-semibold">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cx(
              'rounded-[6px] px-4 py-1.5 transition-colors cursor-pointer',
              tab === t.id
                ? 'bg-[#042f2e] text-white'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {simulateSupported && <DemoCreditTriggers disabled={simulating} onSimulate={handleSimulateCredit} />}

      {tab === 'rules' && <RulesTab form={form} />}
      {tab === 'runs' && (
        <RunsTab runs={runs} accounts={form.accounts} scanning={scanning} onScan={handleScan} onRetry={handleRetryLegs} />
      )}
      {tab === 'ledger' && reconciliation && (
        <LedgerTab reconciliation={reconciliation} accounts={form.accounts} onRefresh={handleRefreshReconciliation} />
      )}
    </div>
  )
}
