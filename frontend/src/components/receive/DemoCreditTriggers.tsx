import { Button } from '../ui'

interface Props {
  disabled: boolean
  onSimulate: (verified: boolean, amountKobo: number) => void
}

/** Sandbox credit triggers when backend PROVIDER=mock is enabled. Automatically hides if endpoint returns 404. */
export function DemoCreditTriggers({ disabled, onSimulate }: Props) {
  return (
    <div className="rounded-[14px] border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="type-support text-[var(--color-ink)]">Simulate credit (Sandbox)</span>
        <span className="type-support text-[var(--color-ink-muted)] font-medium">
          Test incoming confirmed &amp; unverified deposits
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={disabled}
          onClick={() => onSimulate(true, 10_000_000)}
          className="type-support min-h-8 px-3"
        >
          + ₦100,000 Confirmed Deposit
        </Button>
        <Button
          variant="secondary"
          disabled={disabled}
          onClick={() => onSimulate(true, 5_000_000)}
          className="type-support min-h-8 px-3"
        >
          + ₦50,000 Confirmed Deposit
        </Button>
        <Button
          variant="peach"
          disabled={disabled}
          onClick={() => onSimulate(false, 8_000_000)}
          className="type-support min-h-8 px-3"
        >
          + ₦80,000 Unverified (Ignored)
        </Button>
      </div>
    </div>
  )
}
