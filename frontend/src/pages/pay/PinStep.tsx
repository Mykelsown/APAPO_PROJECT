import { useState, type FormEvent } from 'react'
import { Button, Card, Input } from '../../components/ui'
import { formatKobo } from '../../lib/money'

interface Props {
  total: number
  recipient: string
  amountKobo: number
  feeKobo: number
  loading: boolean
  error?: string
  onBack: () => void
  onConfirm: (pin: string) => void
}

function shuffleDigits(): number[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].sort(() => Math.random() - 0.5)
}

export function PinStep({ total, recipient, amountKobo, feeKobo, loading, error, onBack, onConfirm }: Props) {
  const [pin, setPin] = useState('')
  const [useKeypad, setUseKeypad] = useState(true)
  const [keypadDigits, setKeypadDigits] = useState<number[]>(() => shuffleDigits())

  const valid = /^\d{4,6}$/.test(pin)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (valid) onConfirm(pin)
  }

  function handleDigit(digit: number) {
    if (pin.length < 6) setPin((prev) => prev + digit)
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4">
      <Card className="space-y-5 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">Confirm with your PIN</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Recipient: <span className="font-semibold text-[var(--color-ink)]">{recipient}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUseKeypad((v) => !v)}
            className="rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--color-teal)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
          >
            {useKeypad ? 'Use Keyboard' : 'Use Keypad'}
          </button>
        </div>

        {/* Totals Recap */}
        <dl className="grid grid-cols-3 gap-2 rounded-[12px] bg-[var(--color-surface-subtle)] p-3.5 text-xs">
          <div>
            <dt className="text-[var(--color-ink-muted)]">Amount</dt>
            <dd className="mt-0.5 font-mono font-bold text-[var(--color-ink)]">{formatKobo(amountKobo)}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-ink-muted)]">Fees</dt>
            <dd className="mt-0.5 font-mono font-bold text-[var(--color-ink)]">{formatKobo(feeKobo)}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-ink-muted)]">Total debit</dt>
            <dd className="mt-0.5 font-mono font-bold text-[var(--color-teal)]">{formatKobo(total)}</dd>
          </div>
        </dl>

        {/* PIN Entry Box */}
        <div className="rounded-[12px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] p-4 space-y-4">
          {useKeypad ? (
            <>
              <div className="flex flex-col items-center space-y-2">
                <span className="text-xs font-semibold text-[var(--color-ink)]">Security PIN</span>
                <div className="flex items-center gap-2.5">
                  {[0, 1, 2, 3].map((idx) => {
                    const filled = pin.length > idx
                    return (
                      <div
                        key={idx}
                        className={`flex h-[50px] w-[49px] items-center justify-center rounded-[10px] border font-mono text-lg font-bold ${
                          filled
                            ? 'border-2 border-[var(--color-teal)] bg-[var(--color-surface)] text-[var(--color-ink)]'
                            : 'border-[var(--color-border-input)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]'
                        }`}
                      >
                        {filled ? '•' : ''}
                      </div>
                    )
                  })}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[var(--color-ink-muted)]">
                  <span>Anti-shoulder surfing keypad</span>
                  <button
                    type="button"
                    onClick={() => setKeypadDigits(shuffleDigits())}
                    className="font-bold text-[var(--color-teal)] hover:underline cursor-pointer"
                  >
                    (Shuffle)
                  </button>
                </div>
              </div>

              <div className="mx-auto max-w-xs grid grid-cols-3 gap-2">
                {keypadDigits.slice(0, 9).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    className="h-12 rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] font-mono text-lg font-bold text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPin('')}
                  className="h-12 rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] text-xs font-bold text-[var(--color-ink-muted)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => handleDigit(keypadDigits[9])}
                  className="h-12 rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] font-mono text-lg font-bold text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
                >
                  {keypadDigits[9]}
                </button>
                <button
                  type="button"
                  onClick={() => setPin((p) => p.slice(0, -1))}
                  aria-label="Delete last digit"
                  className="h-12 rounded-[10px] border border-[var(--color-border-card)] bg-[var(--color-surface)] text-xs font-bold text-[var(--color-ink-muted)] hover:bg-[var(--color-mint-soft)] cursor-pointer"
                >
                  ⌫
                </button>
              </div>
            </>
          ) : (
            <Input
              label="Security PIN"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              autoFocus
              className="font-mono"
              hint="Enter your 4 to 6 digit Apapo authorization PIN."
            />
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[12px] border border-[var(--color-peach-border)] bg-[var(--color-peach-surface)] p-3 text-xs font-semibold text-[var(--color-peach-ink)]"
          >
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <Button type="button" variant="secondary" onClick={onBack} disabled={loading} className="flex-1">
            ← Back to review
          </Button>
          <Button type="submit" disabled={!valid} loading={loading} className="flex-[2]">
            {error ? 'Retry — Pay now' : 'Pay now'}
          </Button>
        </div>
      </Card>
    </form>
  )
}
