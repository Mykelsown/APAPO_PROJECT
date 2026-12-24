import { Card } from '../components/ui'

export function Placeholder({ title, phase }: { title: string; phase: string }) {
  return (
    <Card className="mt-4">
      <h1 className="text-xl font-semibold text-[var(--color-ink)]">{title}</h1>
      <p className="mt-1 text-sm font-medium text-[var(--color-ink-muted)]">Built in phase {phase}.</p>
    </Card>
  )
}
