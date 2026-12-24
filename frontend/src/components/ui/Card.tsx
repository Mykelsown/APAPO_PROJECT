import type { HTMLAttributes } from 'react'
import { cx } from './cx'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx(
        'rounded-[19px] bg-[var(--color-surface)] border border-[var(--color-border-card)] p-5 text-[var(--color-ink)] shadow-none transition-colors duration-200',
        className,
      )}
    />
  )
}
