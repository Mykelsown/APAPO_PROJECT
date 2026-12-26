import type { ReactNode } from 'react'
import type { RiskTier } from '../../api/types'
import { cx } from './cx'

type Tone = 'neutral' | 'green' | 'amber' | 'red' | 'blue' | 'purple'

const tones: Record<Tone, string> = {
  neutral: 'bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)] border border-[var(--color-border-card)]',
  green: 'bg-[var(--color-mint-soft)] text-[var(--color-ink)] border border-[var(--color-map-inset-border)]',
  amber: 'bg-[var(--color-peach-surface)] text-[var(--color-peach-ink)] border border-[var(--color-peach-border)]',
  red: 'bg-[var(--color-danger-surface)] text-[var(--color-danger)] border border-[var(--color-danger-border)]',
  blue: 'bg-[var(--color-surface-subtle)] text-[var(--color-teal)] border border-[var(--color-border-card)]',
  purple: 'bg-[var(--color-mint)] text-[#042f2e] border border-[#9be3c6]',
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx('type-support inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold', tones[tone])}>
      {children}
    </span>
  )
}

const risk: Record<RiskTier, { tone: Tone; label: string }> = {
  low: { tone: 'green', label: 'Low risk' },
  unknown: { tone: 'amber', label: 'Not enough history' },
  high: { tone: 'red', label: 'High risk' },
}

/** Text label always accompanies the colour so risk is not conveyed by colour alone. */
export function RiskBadge({ tier }: { tier: RiskTier }) {
  return <Badge tone={risk[tier].tone}>{risk[tier].label}</Badge>
}
