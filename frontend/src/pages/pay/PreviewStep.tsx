import { useState } from 'react'
import type { Account, PreviewLeg, PreviewResponse, ShieldAlert } from '../../api/types'
import { FundingMapCard } from '../../components/pay/FundingMapCard'
import { ScamShieldModal } from '../../components/safesend/ScamShieldModal'
import { Button, Card, RiskBadge } from '../../components/ui'
import { formatKobo } from '../../lib/money'

interface Props {
  accounts: Account[]
  preview: PreviewResponse
  shieldAlert?: ShieldAlert | null
  recipient: string
  onBack: () => void
  onShieldResolved?: () => void
  onContinue: (updatedPreview?: PreviewResponse) => void
}

function calculateNipFee(amountKobo: number): number {
  if (amountKobo <= 0) return 0
  if (amountKobo <= 500_000) return 1_000
  if (amountKobo <= 5_000_000) return 2_500
  return 5_000
}

export function PreviewStep({ accounts, preview, shieldAlert, recipient, onBack, onShieldResolved, onContinue }: Props) {
  const [ackDuplicate, setAckDuplicate] = useState(false)
  const [ackRisk, setAckRisk] = useState(false)
  const [showShield, setShowShield] = useState(false)
  const [isWaterfall, setIsWaterfall] = useState(false)
  const [legs, setLegs] = useState<PreviewLeg[]>(() => preview.legs.map((l) => ({ ...l })))

  const high = preview.risk_tier === 'high'
  const unknown = preview.risk_tier === 'unknown'
  const targetTotal = preview.total_amount_kobo

  const currentTotal = legs.reduce((s, l) => s + l.amount_kobo, 0)
  const currentFee = legs.reduce((s, l) => s + l.fee_kobo, 0)
  const isBalanced = currentTotal === targetTotal
  const blocked = (preview.duplicate_warning && !ackDuplicate) || (high && !ackRisk) || !isBalanced
  const grand = currentTotal + currentFee

  function handleSlider(index: number, newKobo: number) {
    if (legs.length === 2) {
      const otherIndex = index === 0 ? 1 : 0
      const clampedNew = Math.max(0, Math.min(targetTotal, newKobo))
      const complementary = Math.max(0, targetTotal - clampedNew)
      setLegs((prev) => {
        const next = [...prev]
        next[index] = { ...next[index], amount_kobo: clampedNew, fee_kobo: calculateNipFee(clampedNew) }
        next[otherIndex] = { ...next[otherIndex], amount_kobo: complementary, fee_kobo: calculateNipFee(complementary) }
        return next
      })
    } else {
      setLegs((prev) =>
        prev.map((l, i) => (i === index ? { ...l, amount_kobo: newKobo, fee_kobo: calculateNipFee(newKobo) } : l)),
      )
    }
  }

  function handleResetAuto() {
    setLegs(preview.legs.map((l) => ({ ...l })))
    setIsWaterfall(false)
  }

  function handleProceed() {
    if (blocked) return
    onContinue({
      ...preview,
      legs,
      total_amount_kobo: currentTotal,
      total_fee_kobo: currentFee,
    })
  }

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
            <div className="flex items-center justify-between">
              <h3 className="type-support text-[var(--color-ink)]">
                Paid from {legs.length} {legs.length === 1 ? 'account' : 'accounts'}
              </h3>
              {legs.length > 1 && (
                <button
                  type="button"
                  onClick={() => (isWaterfall ? handleResetAuto() : setIsWaterfall(true))}
                  className="type-support text-[var(--color-teal)] hover:underline cursor-pointer"
                >
                  {isWaterfall ? 'Reset to Auto' : 'Adjust Waterfall'}
                </button>
              )}
            </div>

            <div className="overflow-hidden rounded-[12px] border border-[var(--color-border-card)]">
              <div className="type-support grid grid-cols-2 bg-[var(--color-surface-subtle)] px-3.5 py-2 text-[var(--color-ink-muted)]">
                <span>Funding bank</span>
                <span className="text-right">Planned debit</span>
              </div>
              <div className="divide-y divide-[var(--color-border-card)]">
                {legs.map((l, idx) => (
                  <div key={l.account_id} className="px-3.5 py-3 space-y-2">
                    <div className="type-support flex items-center justify-between">
                      <div>
                        <p className="text-[var(--color-ink)] font-semibold">{l.bank_name}</p>
                        <p className="type-support text-[var(--color-ink-muted)]">
                          Fee {formatKobo(l.fee_kobo)} ({targetTotal > 0 ? Math.round((l.amount_kobo / targetTotal) * 100) : 0}%)
                        </p>
                      </div>
                      <p className="type-support tabular-nums text-[var(--color-ink)]">
                        {formatKobo(l.amount_kobo)}
                      </p>
                    </div>
                    {isWaterfall && legs.length > 1 && (
                      <input
                        type="range"
                        min={0}
                        max={targetTotal}
                        step={100_000}
                        value={l.amount_kobo}
                        onChange={(e) => handleSlider(idx, Number(e.target.value))}
                        className="w-full accent-[#0f766e] h-2 cursor-pointer"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {!isBalanced && (
              <p role="alert" className="type-support text-[var(--color-danger)] font-semibold">
                Split legs must equal {formatKobo(targetTotal)} (currently {formatKobo(currentTotal)}).
              </p>
            )}
          </div>

          {/* Totals Block */}
          <dl className="type-support space-y-1.5 rounded-[12px] bg-[var(--color-surface-subtle)] p-4">
            <div className="flex justify-between">
              <dt className="text-[var(--color-ink-muted)] font-medium">Recipient receives</dt>
              <dd className="text-[var(--color-ink)] font-semibold tabular-nums">{formatKobo(currentTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-ink-muted)] font-medium">Transfer fee</dt>
              <dd className="text-[var(--color-ink)] font-semibold tabular-nums">{formatKobo(currentFee)}</dd>
            </div>
            <div className="type-support flex justify-between border-t border-[var(--color-border-card)] pt-2 text-[var(--color-ink)]">
              <dt>Total to be debited</dt>
              <dd className="tabular-nums">{formatKobo(grand)}</dd>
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
          legs={legs}
          totalAmountKobo={currentTotal}
          totalFeeKobo={currentFee}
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
