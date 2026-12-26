import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'peach' | 'mint'

const styles: Record<Variant, string> = {
  primary:
    'bg-[var(--color-btn-primary-bg)] hover:bg-[var(--color-btn-primary-hover)] text-white font-semibold disabled:bg-[#e2ece6] disabled:text-[#4c625a] dark:disabled:bg-[#103834] dark:disabled:text-[#7da398] transition-colors',
  secondary:
    'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-border-card)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-55 transition-colors',
  danger:
    'bg-[#9f2d36] hover:bg-[#87242c] text-white font-semibold disabled:opacity-55 transition-colors',
  ghost:
    'text-[var(--color-teal)] hover:bg-[var(--color-surface-subtle)] font-semibold disabled:opacity-50 transition-colors',
  peach:
    'bg-[var(--color-peach)] hover:brightness-95 text-[#042f2e] font-semibold disabled:opacity-55 transition-colors',
  mint:
    'bg-[var(--color-mint)] hover:brightness-95 text-[#042f2e] font-semibold disabled:opacity-55 transition-colors',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
  block?: boolean
}

export function Button({ variant = 'primary', type = 'button', loading, block, className, disabled, children, ...rest }: Props) {
  return (
    <button
      type={type}
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'type-support inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-4 font-semibold shadow-none transition-colors cursor-pointer disabled:cursor-not-allowed',
        styles[variant],
        block && 'w-full',
        className,
      )}
    >
      {loading && (
        <span aria-hidden className="size-4 animate-spin motion-reduce:animate-none rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  )
}
