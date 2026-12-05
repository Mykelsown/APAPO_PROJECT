import { formatKobo } from '../../lib/money'
import { cx } from './cx'
import { useCountUp } from './useCountUp'

interface Props {
  kobo: number
  hide?: boolean
  /** Count up to the value when it appears or changes. */
  animate?: boolean
  className?: string
  /** Classes for the small raised ₦ sign. */
  symbolClassName?: string
  /** Classes for the dimmed kobo part. */
  fractionClassName?: string
}

/**
 * A naira amount set like a price tag: small raised ₦, bold whole naira, dimmed kobo.
 * Screen readers and tests get the exact formatted string; the styled version is visual only.
 */
export function Amount({ kobo, hide, animate, className, symbolClassName, fractionClassName }: Props) {
  const shown = useCountUp(kobo)
  const exact = formatKobo(kobo, hide)
  const visual = formatKobo(animate ? shown : kobo, hide)

  let body = <span>{visual}</span>
  const m = /^(-?)₦(.+?)(\.\d{2})$/.exec(visual)
  if (!hide && m) {
    body = (
      <>
        {m[1]}
        <span className={cx('mr-0.5 align-[0.42em] text-[0.48em] font-bold opacity-80', symbolClassName)}>₦</span>
        <span>{m[2]}</span>
        <span className={cx('opacity-45', fractionClassName)}>{m[3]}</span>
      </>
    )
  }

  return (
    <span className={cx('font-amount whitespace-nowrap', className)}>
      <span className="sr-only">{exact}</span>
      <span aria-hidden>{body}</span>
    </span>
  )
}
