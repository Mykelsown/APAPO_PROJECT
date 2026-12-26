import { useState } from 'react'
import { api } from '../../api/client'
import { toApiError } from '../../api/errors'
import type { FeedRow } from '../../api/types'
import { Button, useToast } from '../ui'

interface Props {
  open: boolean
  row: FeedRow | null
  onClose: () => void
  onSuccess: () => void
}

const CATEGORIES = [
  'Transport',
  'Food & Dining',
  'Bills',
  'Shopping',
  'Transfer',
  'Airtime & Data',
  'Income',
  'Other',
]

export function CategoryOverrideModal(props: Props) {
  return props.open && props.row ? (
    <CategoryOverrideBody
      key={`${props.row.id ?? ''}-${props.row.counterparty ?? ''}-${props.row.category}`}
      {...props}
      row={props.row}
    />
  ) : null
}

function CategoryOverrideBody({ row, onClose, onSuccess }: Omit<Props, 'open' | 'row'> & { row: FeedRow }) {
  const toast = useToast()
  const [selected, setSelected] = useState(row.category || 'Other')
  const [saving, setSaving] = useState(false)

  const merchant = row.counterparty || row.category

  async function handleSave() {
    setSaving(true)
    try {
      await api.dashboard.overrideCategory({ merchant, category: selected })
      toast.show(`All transactions from "${merchant}" updated to ${selected}.`, 'success')
      onSuccess()
      onClose()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-sm space-y-4 rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-5">
        <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-2.5">
          <div>
            <h2 className="type-section-title text-[var(--color-ink)]">Change category</h2>
            <p className="type-support text-[var(--color-ink-muted)]">For {merchant}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="type-support text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer font-semibold"
          >
            Close
          </button>
        </div>

        <p className="type-support text-[var(--color-ink-muted)]">
          Pick a category for <strong className="text-[var(--color-ink)]">{merchant}</strong>. Apapo applies this rule to past and future transactions from this merchant.
        </p>

        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((cat) => {
            const active = selected.toLowerCase() === cat.toLowerCase()
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(cat)}
                className={`type-support rounded-[10px] border px-3 py-2 text-left font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#042f2e] bg-[#042f2e] text-white'
                    : 'border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)]'
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>

        <div className="flex gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving} className="flex-1">
            Save rule
          </Button>
        </div>
      </div>
    </div>
  )
}
