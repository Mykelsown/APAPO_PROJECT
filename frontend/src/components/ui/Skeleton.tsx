import { cx } from './cx'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cx('relative overflow-hidden rounded-xl bg-slate-200/80 dark:bg-slate-800/80', className)}>
      <div className="shimmer absolute inset-0" />
    </div>
  )
}
