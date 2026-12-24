import { useState } from 'react'
import { Button, Card } from '../ui'
import { RuleFlowDiagram } from './RuleFlowDiagram'
import { RuleSimulator } from './RuleSimulator'
import { RulesForm } from './RulesForm'
import type { RulesForm as RulesFormState } from './useRulesForm'

const SEG_COLORS = ['#a9f0d2', '#66c5ae', '#38766c', '#f2b7a3']

export function RulesTab({ form }: { form: RulesFormState }) {
  const [isEditing, setIsEditing] = useState(false)
  const receivingAccount = form.accounts.find((a) => a.account_id === form.receivingId)
  const showActiveSummary = Boolean(form.rules?.active) && !isEditing

  if (showActiveSummary && form.rules) {
    const activeRules = form.rules
    const totalPct = activeRules.destinations.reduce((s, d) => s + (d.percent ?? 0), 0)
    const retainedPct = Math.max(0, 100 - totalPct)

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-7 space-y-5 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-ink)]">Monthly allocation</h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Automated split rule on incoming confirmed deposits
              </p>
            </div>
            <span className="rounded-full bg-[var(--color-mint-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-teal)]">
              Active rule
            </span>
          </div>

          {form.ruleNotice && (
            <div
              role="alert"
              className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-xs font-medium text-[var(--color-peach-ink)]"
            >
              {form.ruleNotice}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5 text-xs">
            <div>
              <p className="text-[var(--color-ink-muted)]">Receiving account</p>
              <p className="mt-0.5 font-bold text-[var(--color-ink)]">
                {receivingAccount?.bank_name ?? activeRules.receiving_account_id}
              </p>
            </div>
            <div>
              <p className="text-[var(--color-ink-muted)]">Rule type</p>
              <p className="mt-0.5 font-bold text-[var(--color-ink)]">Standing percentage & fixed split</p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-[1px] text-[var(--color-ink-muted)]">
              Distribution rules
            </h3>
            <div className="space-y-2 text-xs">
              {activeRules.destinations.map((d, i) => {
                const target = d.beneficiary
                  ? `${d.beneficiary.account_name} (${d.beneficiary.bank_code})`
                  : form.accounts.find((a) => a.account_id === d.account_id)?.bank_name ?? `Destination #${i + 1}`
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-card)] px-3.5 py-2.5"
                  >
                    <span className="font-semibold text-[var(--color-ink)]">{target}</span>
                    <span className="font-mono font-bold text-[var(--color-ink)]">
                      {d.percent !== undefined ? `${d.percent}%` : `₦${Math.round((d.fixed_kobo ?? 0) / 100).toLocaleString()}`}
                    </span>
                  </div>
                )
              })}
              <div className="flex items-center justify-between rounded-[12px] bg-[var(--color-mint-soft)] px-3.5 py-2.5">
                <span className="font-semibold text-[var(--color-ink)]">
                  Retained in {receivingAccount?.bank_name ?? 'receiving account'}
                </span>
                <span className="font-mono font-bold text-[var(--color-teal)]">{retainedPct}% retained</span>
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--color-border-card)] pt-4 space-y-3">
            <p className="text-xs text-[var(--color-ink-muted)]">
              Standing authorisation active. Unverified deposits are held and never auto-split.
            </p>
            <div className="flex gap-2.5">
              <Button variant="secondary" onClick={() => setIsEditing(true)} className="flex-1">
                Edit rule
              </Button>
              <Button
                variant="secondary"
                onClick={form.disableRules}
                loading={form.saving}
                className="flex-1 text-[var(--color-danger)]"
              >
                Pause rule
              </Button>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-[19px] border border-[#25554e] bg-[#042f2e] p-5 text-white space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#bdf1db]">ROUTING MAP</p>
              <h3 className="mt-0.5 text-lg font-bold">Hypothetical deposit split</h3>
            </div>
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#104541]">
              {activeRules.destinations.map((d, i) => (
                <div
                  key={i}
                  style={{ width: `${d.percent ?? 15}%`, backgroundColor: SEG_COLORS[i % SEG_COLORS.length] }}
                />
              ))}
              <div style={{ width: `${retainedPct}%`, backgroundColor: '#38766c' }} />
            </div>
            <div className="space-y-1.5 text-xs">
              {activeRules.destinations.map((d, i) => {
                const name = d.beneficiary
                  ? d.beneficiary.account_name
                  : form.accounts.find((a) => a.account_id === d.account_id)?.bank_name ?? `Target #${i + 1}`
                return (
                  <div key={i} className="flex items-center justify-between text-[#d7f0e7]">
                    <span>{name}</span>
                    <span className="font-mono font-bold text-[#bdf1db]">
                      {d.percent !== undefined ? `${d.percent}%` : `₦${Math.round((d.fixed_kobo ?? 0) / 100).toLocaleString()}`}
                    </span>
                  </div>
                )
              })}
              <div className="flex items-center justify-between border-t border-[#25554e] pt-1.5 text-[#d7f0e7]">
                <span>Retained</span>
                <span className="font-mono font-bold text-[#bdf1db]">{retainedPct}%</span>
              </div>
            </div>
          </div>

          <SafeguardsCard />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-5 lg:space-y-0 lg:items-start">
      <RulesForm form={form} isEditing={isEditing} onCancelEdit={() => setIsEditing(false)} />

      <div className="space-y-4 lg:col-span-5">
        <RuleFlowDiagram
          receivingAccount={receivingAccount}
          destinations={form.destinations}
          accounts={form.accounts}
          totalPercent={form.totalPercent}
        />

        <RuleSimulator form={form} />

        <SafeguardsCard />
      </div>
    </div>
  )
}

function SafeguardsCard() {
  return (
    <div className="rounded-[19px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-5 space-y-2.5">
      <h3 className="text-[11px] font-bold uppercase tracking-[1.2px] text-[var(--color-teal)]">
        Routing safeguards
      </h3>
      <ul className="space-y-2 text-xs text-[var(--color-ink)]">
        <li className="flex items-start gap-2">
          <span className="font-bold text-[var(--color-teal)]">✓</span>
          <span>Double-entry balance verification on every incoming credit.</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="font-bold text-[var(--color-teal)]">✓</span>
          <span>Automated distribution capped strictly at 100%.</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="font-bold text-[var(--color-teal)]">✓</span>
          <span>Unverified deposits are held safely without auto-splitting.</span>
        </li>
      </ul>
    </div>
  )
}
