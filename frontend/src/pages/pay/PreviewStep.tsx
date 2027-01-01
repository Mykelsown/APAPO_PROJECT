import { useEffect, useState } from 'react'
import type { Account, PreviewLeg, PreviewResponse, ShareInput, ShieldAlert } from '../../api/types'
import { FundingMapCard } from '../../components/pay/FundingMapCard'
import { ScamShieldModal } from '../../components/safesend/ScamShieldModal'
import { Button, Card, RiskBadge } from '../../components/ui'
import { formatKobo } from '../../lib/money'

interface Props {
  accounts: Account[]
  preview: PreviewResponse
  shieldAlert?: ShieldAlert | null
  recipient: string
  isCustomized?: boolean
  repricing?: boolean
  repriceError?: string
  onReprice?: (legs: ShareInput[]) => void
  onResetAuto?: () => void
  onBack: () => void
  onShieldResolved?: () => void
  onContinue: () => void
}

export function PreviewStep({
  accounts,
  preview,
  shieldAlert,
  recipient,
  isCustomized = false,
  repricing = false,
  repriceError,
  onReprice,
  onResetAuto,
  onBack,
  onShieldResolved,
  onContinue,
}: Props) {
  const [ackDuplicate, setAckDuplicate] = useState(false)
  const [ackRisk, setAckRisk] = useState(false)
  const [showShield, setShowShield] = useState(false)
  const [isWaterfall, setIsWaterfall] = useState(false)
  const [draftAmounts, setDraftAmounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(preview.legs.map((l) => [l.account_id, l.amount_kobo])),
  )

  const high = preview.risk_tier === 'high'
  const unknown = preview.risk_tier === 'unknown'
  const targetTotal = preview.total_amount_kobo
  const stepSize = targetTotal % 100 === 0 ? 100 : 1

  const previewLegById = new Map(preview.legs.map((l) => [l.account_id, l]))
  const accountById = new Map(accounts.map((a) => [a.account_id, a]))

  // Keep preview.legs order first (preserves collector order), then any unused linked accounts.
  const allRows: { account_id: string; bank_name: string }[] = [
    ...preview.legs.map((l) => ({ account_id: l.account_id, bank_name: l.bank_name })),
    ...accounts
      .filter((a) => !previewLegById.has(a.account_id))
      .map((a) => ({ account_id: a.account_id, bank_name: a.bank_name })),
  ]

  const displayedRows = isWaterfall
    ? allRows
    : preview.legs.map((l) => ({ account_id: l.account_id, bank_name: l.bank_name }))

  const amountOf = (accountId: string) =>
    isWaterfall ? (draftAmounts[accountId] ?? 0) : (previewLegById.get(accountId)?.amount_kobo ?? 0)

  const draftTotal = allRows.reduce((s, r) => s + (draftAmounts[r.account_id] ?? 0), 0)
  const nonZeroDraft: ShareInput[] = allRows
    .map((r) => ({ account_id: r.account_id, amount_kobo: draftAmounts[r.account_id] ?? 0 }))
    .filter((l) => l.amount_kobo > 0)

  const isBalanced = !isWaterfall || draftTotal === targetTotal
  const matchesPreview =
    nonZeroDraft.length === preview.legs.length &&
    nonZeroDraft.every((l, i) => preview.legs[i].account_id === l.account_id && preview.legs[i].amount_kobo === l.amount_kobo)

  const staleQuote = isWaterfall && (!isBalanced || !matchesPreview)
  const blocked =
    (preview.duplicate_warning && !ackDuplicate) ||
    (high && !ackRisk) ||
    staleQuote ||
    Boolean(repricing) ||
    Boolean(repriceError)

  const feePending = Boolean(repricing) || staleQuote
  const grand = preview.total_amount_kobo + preview.total_fee_kobo
  const activeLegCount = isWaterfall ? nonZeroDraft.length : preview.legs.length
  const canAdjust = accounts.length > 1 || preview.legs.length > 1

  const draftKey = nonZeroDraft.map((l) => `${l.account_id}:${l.amount_kobo}`).join('|')

  useEffect(() => {
    if (!isWaterfall || !isBalanced || matchesPreview || !onReprice) return
    const timer = setTimeout(() => {
      onReprice(nonZeroDraft)
    }, 150)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWaterfall, isBalanced, matchesPreview, draftKey, onReprice])

  function maxFor(accountId: string): number {
    const bal = accountById.get(accountId)?.balance_kobo
    return bal !== undefined ? Math.min(targetTotal, Math.max(0, bal)) : targetTotal
  }

  function handleSlider(accountId: string, newKobo: number) {
    const clamped = Math.max(0, Math.min(maxFor(accountId), newKobo))
    setDraftAmounts((prev) => {
      if (allRows.length === 2) {
        const otherId = allRows.find((r) => r.account_id !== accountId)?.account_id
        if (otherId) {
          const complementary = Math.max(0, Math.min(maxFor(otherId), targetTotal - clamped))
          return { ...prev, [accountId]: clamped, [otherId]: complementary }
        }
      }
      return { ...prev, [accountId]: clamped }
    })
  }

  function handleToggleWaterfall() {
    if (!isWaterfall) {
      const next: Record<string, number> = {}
      for (const r of allRows) next[r.account_id] = previewLegById.get(r.account_id)?.amount_kobo ?? 0
      setDraftAmounts(next)
      setIsWaterfall(true)
      return
    }
    handleResetAuto()
  }

  function handleResetAuto() {
    setIsWaterfall(false)
    onResetAuto?.()
    setDraftAmounts(Object.fromEntries(preview.legs.map((l) => [l.account_id, l.amount_kobo])))
  }

  function handleProceed() {
    if (blocked) return
    onContinue()
  }

  const mapLegs: PreviewLeg[] = isWaterfall
    ? nonZeroDraft.map((l) => ({
        account_id: l.account_id,
        bank_name: accountById.get(l.account_id)?.bank_name ?? previewLegById.get(l.account_id)?.bank_name ?? l.account_id,
        amount_kobo: l.amount_kobo,
        fee_kobo: previewLegById.get(l.account_id)?.fee_kobo ?? 0,
      }))
    : preview.legs

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 space-y-4">
        <Card className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="type-section-title text-[var(--color-ink)]">Review split</h2>
            <RiskBadge tier={preview.risk_tier} />
          </div>

          {/* Recipient Summary */}
          <div className="rounded-[11px] bg-[var(--color-surface-muted)] p-3.5 flex items-center justify-between gap-2">
            <div>
              <p className="type-support text-[var(--color-ink-muted)]">Recipient</p>
              <p className="type-support text-[var(--color-ink)]">{recipient}</p>
            </div>
            <p className="type-section-title tabular-nums text-[var(--color-ink)]">
              {formatKobo(preview.total_amount_kobo)}
            </p>
          </div>

          {preview.reasons && preview.reasons.length > 0 && (
            <ul className="type-support list-disc space-y-0.5 pl-5 text-[var(--color-ink-muted)]">
              {preview.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}

          {unknown && (
            <div className="type-support rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-[var(--color-peach-ink)]">
              <p className="font-semibold">Unverified beneficiary</p>
              <p className="mt-0.5">
                This account has not established a transaction history on the Apapo network. Ensure you recognize this recipient before paying.
              </p>
            </div>
          )}

          {high && (
            <div
              role="alert"
              className="type-support space-y-2 rounded-[12px] border border-[#bd6655] bg-[var(--color-peach-surface)] p-3.5 text-[var(--color-peach-ink)]"
            >
              <p className="font-semibold">High Risk Recipient Detected</p>
              <p className="type-support">
                This account has been flagged by multiple users for fraudulent behavior. Apapo strongly advises cancelling this payment.
              </p>
              <label className="type-support flex items-start gap-2.5 pt-1 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={ackRisk}
                  onChange={(e) => setAckRisk(e.target.checked)}
                  className="mt-0.5 size-4 rounded-sm"
                />
                <span>I understand the confirmed fraud reports and assume personal liability for this transfer.</span>
              </label>
            </div>
          )}

          {(preview.shield_warning || Boolean(shieldAlert)) && (
            <div
              role="alert"
              className="type-support flex items-center justify-between gap-2 rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-[var(--color-peach-ink)]"
            >
              <div>
                <p className="font-semibold">{shieldAlert?.title ?? 'Wrong-transfer alert'}</p>
                <p className="type-support">
                  {shieldAlert?.message ?? 'Matches a recent unverified deposit. Check before returning funds.'}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setShowShield(true)} className="type-support shrink-0 min-h-9">
                Review alert
              </Button>
            </div>
          )}

          {preview.duplicate_warning && (
            <div
              role="alert"
              className="type-support space-y-1.5 rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-[var(--color-peach-ink)]"
            >
              <p className="font-semibold">Possible duplicate transfer</p>
              <p className="type-support">You sent this exact amount to this recipient within the last 10 minutes.</p>
              <label className="type-support flex items-start gap-2.5 pt-1 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={ackDuplicate}
                  onChange={(e) => setAckDuplicate(e.target.checked)}
                  className="mt-0.5 size-4 rounded-sm"
                />
                <span>This is an intentional second payment, not a duplicate tap.</span>
              </label>
            </div>
          )}

          {/* Funding Breakdown Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="type-support text-[var(--color-ink)]">
                Paid from {activeLegCount} {activeLegCount === 1 ? 'account' : 'accounts'}
              </h3>
              {canAdjust && (
                <div className="flex items-center gap-3">
                  {!isWaterfall && isCustomized && (
                    <button
                      type="button"
                      onClick={handleResetAuto}
                      className="type-support text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline cursor-pointer"
                    >
                      Reset to Auto
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleWaterfall}
                    className="type-support text-[var(--color-teal)] hover:underline cursor-pointer"
                  >
                    {isWaterfall ? 'Reset to Auto' : 'Adjust Waterfall'}
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-[12px] border border-[var(--color-border-card)]">
              <div className="type-support grid grid-cols-2 bg-[var(--color-surface-subtle)] px-3.5 py-2 text-[var(--color-ink-muted)]">
                <span>Funding bank</span>
                <span className="text-right">Planned debit</span>
              </div>
              <div className="divide-y divide-[var(--color-border-card)]">
                {displayedRows.map((row) => {
                  const amount = amountOf(row.account_id)
                  const backendLeg = previewLegById.get(row.account_id)
                  const pct = targetTotal > 0 ? Math.round((amount / targetTotal) * 100) : 0
                  const feeText =
                    amount === 0
                      ? formatKobo(0)
                      : backendLeg && backendLeg.amount_kobo === amount && !repricing
                        ? formatKobo(backendLeg.fee_kobo)
                        : backendLeg && !feePending
                          ? formatKobo(backendLeg.fee_kobo)
                          : 'Updating fee…'
                  return (
                    <div key={row.account_id} className="px-3.5 py-3 space-y-2">
                      <div className="type-support flex items-center justify-between">
                        <div>
                          <p className="text-[var(--color-ink)] font-semibold">{row.bank_name}</p>
                          <p className="type-support text-[var(--color-ink-muted)]">
                            {amount === 0
                              ? 'Not used'
                              : feeText === 'Updating fee…'
                                ? `${feeText} (${pct}%)`
                                : `Fee ${feeText} (${pct}%)`}
                          </p>
                        </div>
                        <p className="type-support tabular-nums text-[var(--color-ink)]">
                          {formatKobo(amount)}
                        </p>
                      </div>
                      {isWaterfall && canAdjust && (
                        <input
                          type="range"
                          aria-label={`${row.bank_name} share`}
                          min={0}
                          max={maxFor(row.account_id)}
                          step={stepSize}
                          value={amount}
                          onChange={(e) => handleSlider(row.account_id, Number(e.target.value))}
                          className="w-full accent-[#0f766e] h-2 cursor-pointer"
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {!isBalanced && (
              <p role="alert" className="type-support text-[var(--color-danger)] font-semibold">
                Split legs must equal {formatKobo(targetTotal)} (currently {formatKobo(draftTotal)}).
              </p>
            )}
            {repriceError && (
              <p role="alert" className="type-support text-[var(--color-danger)] font-semibold">
                {repriceError}
              </p>
            )}
          </div>

          {/* Totals Block */}
          <dl className="type-support space-y-1.5 rounded-[12px] bg-[var(--color-surface-subtle)] p-4">
            <div className="flex justify-between">
              <dt className="text-[var(--color-ink-muted)] font-medium">Recipient receives</dt>
              <dd className="text-[var(--color-ink)] font-semibold tabular-nums">{formatKobo(targetTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-ink-muted)] font-medium">Transfer fee</dt>
              <dd className="text-[var(--color-ink)] font-semibold tabular-nums">
                {feePending ? 'Updating…' : formatKobo(preview.total_fee_kobo)}
              </dd>
            </div>
            <div className="type-support flex justify-between border-t border-[var(--color-border-card)] pt-2 text-[var(--color-ink)]">
              <dt>Total to be debited</dt>
              <dd className="tabular-nums">{feePending ? 'Updating…' : formatKobo(grand)}</dd>
            </div>
          </dl>

          <div className="flex gap-3">
            <Button variant="secondary" onClick={onBack} className="flex-1">
              ← Edit details
            </Button>
            <Button onClick={handleProceed} disabled={blocked} className="flex-[2]">
              Confirm with PIN
            </Button>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <FundingMapCard
          accounts={accounts}
          legs={mapLegs}
          totalAmountKobo={targetTotal}
          totalFeeKobo={preview.total_fee_kobo}
          mode="review"
        />

        <div className="rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-mint-soft)] px-5 py-[18px] space-y-1.5">
          <h3 className="type-support text-[var(--color-ink)]">If a step fails</h3>
          <p className="type-support leading-relaxed text-[var(--color-ink-muted)]">
            Apapo reverses earlier debits. If a reversal is delayed, Apapo holds the funds and retries the reversal.
          </p>
        </div>
      </div>

      <ScamShieldModal
        open={showShield}
        creditId={shieldAlert?.credit_id}
        amountKobo={shieldAlert?.amount_kobo ?? preview.total_amount_kobo}
        counterparty={shieldAlert?.sender ?? recipient}
        onClose={() => setShowShield(false)}
        onContinueAnyway={() => setShowShield(false)}
        onResolved={onShieldResolved}
      />
    </div>
  )
}
