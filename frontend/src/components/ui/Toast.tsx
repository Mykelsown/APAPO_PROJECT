import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { cx } from './cx'
import { ToastContext, type ToastKind } from './useToast'

interface ToastItem {
  id: number
  kind: ToastKind
  text: string
}
let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const show = useCallback((text: string, kind: ToastKind = 'info') => {
    const id = ++seq
    setItems((cur) => [...cur, { id, kind, text }])
    setTimeout(() => setItems((cur) => cur.filter((t) => t.id !== id)), 4500)
  }, [])

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))]"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={cx(
              'type-support pointer-events-auto w-full max-w-sm rounded-[14px] border px-4 py-3 font-medium shadow-none',
              t.kind === 'error'
                ? 'border-[var(--color-danger-border)] bg-[#9f2d36] text-white'
                : t.kind === 'success'
                  ? 'border-[#25554e] bg-[#042f2e] text-[#e0f3eb]'
                  : 'border-[var(--color-border-card)] bg-[var(--color-surface)] text-[var(--color-ink)]',
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
