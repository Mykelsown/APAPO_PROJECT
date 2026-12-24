import { useId, type InputHTMLAttributes } from 'react'
import { cx } from './cx'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, className, id, ...rest }: Props) {
  const auto = useId()
  const inputId = id ?? auto
  const describedBy = error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-[13px] font-semibold text-[var(--color-ink)]">
        {label}
      </label>
      <input
        {...rest}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(
          'min-h-11 w-full rounded-[10px] bg-[var(--color-surface)] px-3.5 text-sm text-[var(--color-ink)] border transition-colors placeholder:text-[var(--color-ink-muted)]/70 focus:outline-hidden',
          error
            ? 'border-[#bd6655] focus:border-[#bd6655]'
            : 'border-[var(--color-border-input)] focus:border-[var(--color-teal)]',
          className,
        )}
      />
      {error ? (
        <p id={`${inputId}-err`} role="alert" className="text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--color-ink-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
