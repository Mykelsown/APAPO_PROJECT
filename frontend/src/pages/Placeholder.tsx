import { Card } from '../components/ui'

export function Placeholder({ title, phase }: { title: string; phase: string }) {
  return (
    <Card className="mt-4">
      <h1 className="type-page-title text-[var(--color-ink)]">{title}</h1>
      <p className="type-support mt-1 text-[var(--color-ink-muted)] font-medium">Built in phase {phase}.</p>
    </Card>
  )
}
