import { useState, type Dispatch, type SetStateAction } from 'react'
import { Icon } from '../icons/ApapoIcons'
import { Amount, cx } from '../ui'

/** The amount being typed, shown large like a price tag. Display only. */
export function AmountDisplay({ kobo }: { kobo: number | null }) {
  const valid = kobo !== null && kobo > 0
  return (
    <div aria-hidden className="relative -mx-6 -mt-6 mb-5 overflow-hidden rounded-t-[1.75rem] bg-slate-950 px-6 pt-6 pb-5 text-center text-white">
      <div className="adire absolute inset-0 opacity-70" />
      <div className="absolute inset-0 bg-[radial-gradient(28rem_12rem_at_50%_120%,rgb(236_236_69/0.25),transparent_70%)]" />
      <p className="relative text-[11px] font-bold tracking-[0.18em] text-white/60 uppercase">You are sending</p>
      <p className="relative mt-1 text-5xl font-extrabold sm:text-6xl">
        {valid ? (
          <Amount key={kobo} kobo={kobo} className="inline-block animate-pop" fractionClassName="opacity-40" />
        ) : (
          <span className="font-amount text-white/30">
            <span className="mr-0.5 align-[0.42em] text-[0.48em]">₦</span>0<span className="opacity-60">.00</span>
          </span>
        )}
      </p>
      <p className="relative mt-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-canary-300">
        <Icon.SplitPay className="size-3.5" /> Drawn from all your linked banks
      </p>
    </div>
  )
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const

/** Applies one key press to the typed naira text, keeping at most two decimals. */
function applyKey(value: string, key: (typeof KEYS)[number]): string {
  const raw = value.replace(/,/g, '')
  let next = raw
  if (key === 'del') next = raw.slice(0, -1)
  else if (key === '.') next = raw.includes('.') ? raw : (raw || '0') + '.'
  else {
    const [, frac] = raw.split('.')
    if (frac !== undefined && frac.length >= 2) return value
    next = raw === '0' ? key : raw + key
  }
  if (next.replace('.', '').length > 12) return value
  const [whole, frac] = next.split('.')
  const grouped = whole ? Number(whole).toLocaleString('en-NG') : ''
  return frac !== undefined ? `${grouped || '0'}.${frac}` : grouped
}

/** Big number keys for phones. Edits the same amount text as the field above it. */
export function AmountKeypad({ onChange }: { onChange: Dispatch<SetStateAction<string>> }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-3 md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="press flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300"
      >
        <Icon.Spark className="size-4" />
        {open ? 'Hide number pad' : 'Type with the number pad'}
      </button>
      <div
        className={cx(
          'grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease-out-expo)]',
          open ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <div className="on-dark grid grid-cols-3 gap-1.5 rounded-[1.75rem] bg-slate-950 p-3">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => onChange((v) => applyKey(v, k))}
                aria-label={k === 'del' ? 'Delete last digit of amount' : `Amount key ${k}`}
                className="press font-amount flex h-14 items-center justify-center rounded-2xl text-2xl font-semibold text-white hover:bg-white/10 active:bg-canary-400 active:text-slate-950"
              >
                {k === 'del' ? <Icon.Backspace className="size-6" /> : k}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
