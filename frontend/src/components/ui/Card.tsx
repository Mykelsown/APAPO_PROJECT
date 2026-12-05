import type { HTMLAttributes } from 'react'
import { cx } from './cx'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx(
        'surface animate-rise rounded-[1.75rem] bg-white/90 p-5 ring-1 ring-slate-200/80 transition-colors duration-300 dark:bg-slate-900/80 dark:ring-slate-800 dark:text-slate-100',
        className,
      )}
    />
  )
}
