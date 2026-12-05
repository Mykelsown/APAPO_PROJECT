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
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-[13px] font-bold tracking-wide text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <input
        {...rest}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(
          'min-h-12 w-full rounded-2xl bg-white/90 dark:bg-slate-900/80 px-4 text-base text-slate-900 dark:text-white ring-1 transition-[box-shadow,background-color] duration-300 focus:outline-hidden focus:ring-2 focus:bg-white dark:focus:bg-slate-900 placeholder:text-slate-500 dark:placeholder:text-slate-400',
          error ? 'ring-red-500 focus:ring-red-500' : 'ring-slate-300 dark:ring-slate-700 hover:ring-slate-400 dark:hover:ring-slate-600 focus:ring-teal-600 focus:shadow-[0_0_0_6px_rgb(236_236_69/0.28)] focus:border-transparent',
          className,
        )}
      />
      {error ? (
        <p id={`${inputId}-err`} role="alert" className="animate-rise text-sm font-medium text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-sm text-slate-600 dark:text-slate-400 font-medium">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
