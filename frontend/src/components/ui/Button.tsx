import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'accent'

const styles: Record<Variant, string> = {
  primary:
    'sheen bg-teal-700 hover:bg-teal-800 text-white font-bold disabled:bg-slate-300 dark:bg-teal-600 dark:hover:bg-teal-500 dark:disabled:bg-slate-800 shadow-[0_8px_20px_-10px_rgb(43_110_7/0.7)] hover:shadow-[0_12px_26px_-10px_rgb(43_110_7/0.8)] disabled:shadow-none',
  accent:
    'sheen bg-canary-400 hover:bg-canary-300 text-slate-950 font-bold disabled:bg-slate-300 dark:disabled:bg-slate-800 shadow-[0_8px_20px_-10px_rgb(236_236_69/0.8)] disabled:shadow-none',
  secondary:
    'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-teal-300 hover:bg-teal-50/60 dark:hover:bg-slate-700 dark:hover:ring-teal-700 disabled:text-slate-400 dark:disabled:text-slate-600',
  danger:
    'bg-red-600 hover:bg-red-700 text-white font-bold disabled:bg-slate-300 dark:bg-red-700 dark:hover:bg-red-600 dark:disabled:bg-slate-800',
  ghost:
    'text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950 font-semibold disabled:text-slate-400 dark:disabled:text-slate-600',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
  block?: boolean
}

export function Button({ variant = 'primary', loading, block, className, disabled, children, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'press inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold tracking-[-0.005em] disabled:cursor-not-allowed',
        styles[variant],
        block && 'w-full',
        className,
      )}
    >
      {loading && (
        <span aria-hidden className="relative flex size-4 items-center justify-center">
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
          <span className="size-1.5 rounded-full bg-canary-400" />
        </span>
      )}
      {children}
    </button>
  )
}
