import { useState } from 'react'
import { formatKobo } from '../../lib/money'
import { Button, Card, Input, cx } from '../ui'
import type { RulesForm as RulesFormState } from './useRulesForm'

interface Props {
  form: RulesFormState
  isEditing: boolean
  onCancelEdit?: () => void
}

const EXTERNAL_BANKS = [
  { code: 'zenith', label: 'Zenith Bank' },
  { code: 'gtbank', label: 'GTBank' },
  { code: 'access', label: 'Access Bank' },
  { code: 'uba', label: 'UBA' },
  { code: 'first', label: 'First Bank' },
  { code: 'apex', label: 'Apex Bank' },
  { code: 'delta', label: 'Delta Trust Bank' },
  { code: 'savanna', label: 'Savanna Bank' },
  { code: 'harbor', label: 'Harbor MFB' },
]

export function RulesForm({ form, isEditing, onCancelEdit }: Props) {
  const {
    accounts,
    receivingId,
    setReceivingId,
    destinations,
    consent,
    setConsent,
    pin,
    setPin,
    saving,
    ruleNotice,
    totalPercent,
    addDestination,
    removeDestination,
    updateDestination,
    applyPreset,
    saveRules,
  } = form

  const [pickerOpen, setPickerOpen] = useState(false)
  const selectedAccount = accounts.find((a) => a.account_id === receivingId) ?? accounts[0]

  return (
    <div className="space-y-4 lg:col-span-7">
      {ruleNotice && (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3.5 text-xs font-medium text-[var(--color-peach-ink)]"
        >
          {ruleNotice}
        </div>
      )}

      {/* 1. Receiving Account with Figma Bank Selector Popover (1042:483) */}
      <Card className="relative space-y-3 p-5">
        <h2 className="text-base font-bold text-[var(--color-ink)]">1. Receiving account</h2>
        <p className="text-xs text-[var(--color-ink-muted)]">
          Only bank-confirmed credits arriving into this account trigger automated Split-Receive rules.
        </p>

        <button
          type="button"
          onClick={() => setPickerOpen((o) => !o)}
          aria-expanded={pickerOpen}
          className={cx(
            'flex w-full items-center justify-between rounded-[12px] border bg-[var(--color-surface)] px-4 py-3 text-left transition-colors cursor-pointer',
            pickerOpen ? 'border-[#11766b]' : 'border-[var(--color-border-input)] hover:border-[var(--color-teal)]',
          )}
        >
          <div>
            <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
              Receiving bank account · {accounts.length} linked
            </p>
            <p className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
              {selectedAccount ? `${selectedAccount.bank_name}` : 'Choose a receiving account'}{' '}
              {selectedAccount && (
                <span className="font-mono text-xs font-normal text-[var(--color-ink-muted)]">
                  {selectedAccount.masked_number}
                </span>
              )}
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[var(--color-teal)]">
            {selectedAccount ? formatKobo(selectedAccount.balance_kobo) : ''} ▾
          </span>
        </button>

        {pickerOpen && (
          <div className="rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-2 space-y-1">
            <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-[1px] text-[var(--color-ink-muted)]">
              <span>Linked banks</span>
              <span>{accounts.length} accounts</span>
            </div>
            {accounts.map((a, idx) => (
              <button
                key={a.account_id}
                type="button"
                onClick={() => {
                  setReceivingId(a.account_id)
                  setPickerOpen(false)
                }}
                className={cx(
                  'flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left text-xs transition-colors cursor-pointer',
                  a.account_id === receivingId
                    ? 'bg-[var(--color-mint-soft)] font-bold text-[var(--color-ink)]'
                    : idx % 2 === 0
                      ? 'bg-[var(--color-surface-subtle)] text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)]',
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-[7px] bg-[#042f2e] font-mono text-[10px] font-bold text-[#bdf1db]">
                    {a.bank_name.slice(0, 2).toUpperCase()}
                  </span>
                  <span>{a.bank_name}</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">{a.masked_number}</span>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* 2. Distribution Rules */}
      <Card className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--color-ink)]">2. Distribution rules</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">What is not distributed stays in the receiving account.</p>
          </div>
          <Button variant="secondary" onClick={addDestination} className="min-h-9 px-3 text-xs">
            + Add target
          </Button>
        </div>

        <div className="rounded-[12px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[1.1px] text-[var(--color-teal)]">
              Rule strategy presets
            </span>
            <span className="text-[11px] font-medium text-[var(--color-ink-muted)]">One-tap templates</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('sme')}
              className="rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-ink)] hover:border-[var(--color-teal)] cursor-pointer"
            >
              SME 60/30/10
            </button>
            <button
              type="button"
              onClick={() => applyPreset('family')}
              className="rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-ink)] hover:border-[var(--color-teal)] cursor-pointer"
            >
              Family 75/25
            </button>
            <button
              type="button"
              onClick={() => applyPreset('wealth')}
              className="rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-ink)] hover:border-[var(--color-teal)] cursor-pointer"
            >
              50/30/20 Plan
            </button>
          </div>
        </div>

        {destinations.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[var(--color-border-input)] bg-[var(--color-surface-muted)] py-6 text-center text-xs text-[var(--color-ink-muted)]">
            No destinations added. All incoming credits remain in the receiving account.
          </div>
        ) : (
          <div className="space-y-3">
            {destinations.map((d, index) => {
              const isPct = d.percent !== undefined
              return (
                <div
                  key={index}
                  className="space-y-2.5 rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--color-ink)]">Target #{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeDestination(index)}
                      className="font-semibold text-[var(--color-danger)] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {d.beneficiary ? (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            aria-label={`Target #${index + 1} bank`}
                            value={d.beneficiary.bank_code}
                            onChange={(e) =>
                              updateDestination(index, {
                                beneficiary: { ...d.beneficiary!, bank_code: e.target.value },
                              })
                            }
                            className="rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] p-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                          >
                            {!EXTERNAL_BANKS.some((b) => b.code === d.beneficiary!.bank_code) && (
                              <option value={d.beneficiary.bank_code}>{d.beneficiary.bank_code}</option>
                            )}
                            {EXTERNAL_BANKS.map((b) => (
                              <option key={b.code} value={b.code}>
                                {b.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            aria-label={`Target #${index + 1} beneficiary name`}
                            value={d.beneficiary.account_name}
                            onChange={(e) =>
                              updateDestination(index, {
                                beneficiary: { ...d.beneficiary!, account_name: e.target.value },
                              })
                            }
                            placeholder="Beneficiary name"
                            className="rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] p-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                          />
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          aria-label={`Target #${index + 1} account number`}
                          value={d.beneficiary.account_number}
                          onChange={(e) =>
                            updateDestination(index, {
                              beneficiary: {
                                ...d.beneficiary!,
                                account_number: e.target.value.replace(/\D/g, '').slice(0, 10),
                              },
                            })
                          }
                          placeholder="Re-enter 10-digit NUBAN"
                          className="w-full rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] p-2 font-mono text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                        />
                        {!/^\d{10}$/.test(d.beneficiary.account_number) && (
                          <p className="text-[11px] font-semibold text-[var(--color-danger)]">
                            Re-enter 10-digit NUBAN
                          </p>
                        )}
                      </div>
                    ) : (
                      <select
                        value={d.account_id ?? ''}
                        onChange={(e) => updateDestination(index, { account_id: e.target.value })}
                        className="rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                      >
                        {accounts
                          .filter((a) => a.account_id !== receivingId || a.account_id === d.account_id)
                          .map((a) => (
                            <option key={a.account_id} value={a.account_id}>
                              {a.bank_name} ({a.masked_number})
                            </option>
                          ))}
                      </select>
                    )}

                    <div className="flex items-center gap-2">
                      <label className="flex-1">
                        <span className="sr-only">Value</span>
                        {isPct ? (
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={d.percent ?? 0}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(100, Number(e.target.value) || 0))
                              updateDestination(index, { percent: val, fixed_kobo: undefined })
                            }}
                            className="w-full rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] p-2.5 font-mono text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                            placeholder="% Share"
                          />
                        ) : (
                          <input
                            type="number"
                            min="0"
                            value={Math.round((d.fixed_kobo ?? 0) / 100)}
                            onChange={(e) => {
                              const val = Math.max(0, Math.round(Number(e.target.value) || 0))
                              updateDestination(index, { fixed_kobo: val * 100, percent: undefined })
                            }}
                            className="w-full rounded-[9px] border border-[var(--color-border-input)] bg-[var(--color-surface)] p-2.5 font-mono text-xs text-[var(--color-ink)] focus:border-[var(--color-teal)] focus:outline-hidden"
                            placeholder="Fixed Naira"
                          />
                        )}
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          isPct
                            ? updateDestination(index, { percent: undefined, fixed_kobo: 500_000 })
                            : updateDestination(index, { percent: 25, fixed_kobo: undefined })
                        }
                        className="shrink-0 rounded-[9px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-3 py-2.5 font-mono font-bold text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
                      >
                        {isPct ? '%' : '₦'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {totalPercent > 0 && (
          <div className="flex items-center justify-between border-t border-[var(--color-border-card)] pt-2.5 text-xs">
            <span className="font-medium text-[var(--color-ink-muted)]">Total automated percentage:</span>
            <span className={cx('font-mono font-bold', totalPercent > 100 ? 'text-[var(--color-danger)]' : 'text-[var(--color-ink)]')}>
              {totalPercent}% {totalPercent > 100 ? '(exceeds 100%)' : `(${100 - totalPercent}% stays)`}
            </span>
          </div>
        )}
      </Card>

      {/* 3. Standing Authorisation */}
      <Card className="space-y-4 p-5">
        <h2 className="text-base font-bold text-[var(--color-ink)]">3. Standing authorisation</h2>
        <label className="flex items-start gap-2.5 text-xs text-[var(--color-ink)] cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 size-4 rounded-sm"
          />
          <span>
            I authorize Apapo to automatically distribute incoming confirmed deposits according to these rules. I can pause or disable this at any time.
          </span>
        </label>

        <Input
          label="Security PIN"
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          placeholder="4 to 6 digit PIN"
          className="font-mono"
          hint="Required to authorise automated routing rules."
        />

        <div className="flex gap-2.5 pt-1">
          {isEditing && onCancelEdit && (
            <Button variant="secondary" onClick={onCancelEdit} className="flex-1">
              Cancel
            </Button>
          )}
          <Button onClick={saveRules} loading={saving} disabled={!consent || totalPercent > 100} className="flex-1">
            Save and activate
          </Button>
        </div>
      </Card>
    </div>
  )
}
