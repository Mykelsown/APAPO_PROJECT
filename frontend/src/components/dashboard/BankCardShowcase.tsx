import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Account, BankCard as BankCardData } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { APAPO_SERIES, BANK_COLORS } from '../../lib/donut'
import { formatKobo } from '../../lib/money'
import { Icon } from '../icons/ApapoIcons'
import { Amount, Badge, cx } from '../ui'

interface Props {
  cards: BankCardData[]
  accounts?: Account[]
}

interface BankTheme {
  tag: string
}

const bankThemes: Record<string, BankTheme> = {
  'Access Bank': { tag: 'Access Direct' },
  GTBank: { tag: 'GT Connect' },
  'Zenith Bank': { tag: 'Zenith Direct' },
  UBA: { tag: 'UBA Global' },
  'Kuda Bank': { tag: 'Kuda Vault' },
  'First Bank': { tag: 'First Direct' },
  'Apex Bank': { tag: 'Apex Direct' },
  'Delta Trust Bank': { tag: 'Delta Vault' },
  'Savanna Bank': { tag: 'Savanna Rail' },
  'Harbor MFB': { tag: 'Harbor MFB' },
}

const defaultTheme: BankTheme = { tag: 'Open Rail' }

/** Short balance for the small thumbnails, for example ₦185k. The full amount is in the tooltip. */
function compactNaira(kobo: number): string {
  const naira = Math.round(kobo / 100)
  if (naira >= 1_000_000) return `₦${+(naira / 1_000_000).toFixed(1)}M`
  if (naira >= 1_000) return `₦${+(naira / 1_000).toFixed(1)}k`
  return `₦${naira}`
}

export function BankCardShowcase({ cards, accounts = [] }: Props) {
  const { hideBalance } = useBalancePrivacy()
  const [activeBankIndex, setActiveBankIndex] = useState(0)
  const [isFlipping, setIsFlipping] = useState(false)
  const [isBack, setIsBack] = useState(false)

  const count = cards.length
  const currentCard = cards[activeBankIndex] ?? cards[0]
  const currentAccount = accounts.find((a) => a.bank_name === currentCard?.bank_name)
  const theme = currentCard ? (bankThemes[currentCard.bank_name] ?? defaultTheme) : defaultTheme
  const masked = currentAccount?.masked_number ?? '•••• 0000'
  const accentOf = (name: string, i: number) => BANK_COLORS[name] ?? APAPO_SERIES[i % APAPO_SERIES.length]
  const accent = currentCard ? accentOf(currentCard.bank_name, activeBankIndex) : APAPO_SERIES[0]
  /** Dark glass card lit from one corner by the bank's colour, over adire cloth. */
  const cardFace = {
    backgroundColor: '#11140f',
    backgroundImage: `radial-gradient(120% 90% at 100% 0%, ${accent}55 0%, transparent 55%), radial-gradient(80% 70% at 0% 100%, rgb(43 110 7 / 0.45) 0%, transparent 60%)`,
  }

  function triggerCardFlip(targetIndex: number) {
    if (targetIndex === activeBankIndex || isFlipping || count <= 1) return
    setIsFlipping(true)
    setTimeout(() => {
      setActiveBankIndex(targetIndex)
      setIsBack(false)
    }, 250)
    setTimeout(() => {
      setIsFlipping(false)
    }, 500)
  }

  function handleNext() {
    if (isFlipping || count <= 1) return
    const next = (activeBankIndex + 1) % count
    triggerCardFlip(next)
  }

  function handlePrev() {
    if (isFlipping || count <= 1) return
    const prev = (activeBankIndex - 1 + count) % count
    triggerCardFlip(prev)
  }

  function toggleFlipSide() {
    if (isFlipping) return
    setIsBack((prev) => !prev)
  }

  if (!currentCard) return null

  return (
    <div
      className="@container surface rounded-[1.75rem] ring-1 ring-slate-200/80 dark:ring-slate-800 bg-white/90 dark:bg-slate-900/80 p-5 sm:p-6 space-y-4"
    >
      <style>{`
        @keyframes apapoCardFlip {
          0% {
            transform: perspective(1200px) rotateY(0deg) scale(1);
          }
          50% {
            transform: perspective(1200px) rotateY(90deg) scale(0.92);
            opacity: 0.8;
          }
          100% {
            transform: perspective(1200px) rotateY(0deg) scale(1);
            opacity: 1;
          }
        }
        .animate-card-flip {
          animation: apapoCardFlip 500ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
      `}</style>

      {/* HEADER: Title, Counter, Flip Next/Prev & Manage Link */}
      <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white whitespace-nowrap">Connected Accounts</h2>
            <span className="whitespace-nowrap rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
              Card {activeBankIndex + 1} of {count}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            Your connected banks and real-time balances
          </p>
        </div>

        <div className="flex items-center justify-between @2xl:justify-end gap-3 w-full @2xl:w-auto">

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              title="Previous bank card"
              aria-label="Previous bank card"
              className="press flex size-8 items-center justify-center rounded-xl ring-1 ring-slate-200 dark:ring-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:ring-teal-300 hover:text-teal-800 dark:hover:text-white"
            >
              <Icon.ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              title="Next bank card"
              aria-label="Next bank card"
              className="press flex size-8 items-center justify-center rounded-xl ring-1 ring-slate-200 dark:ring-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:ring-teal-300 hover:text-teal-800 dark:hover:text-white"
            >
              <Icon.ChevronRight className="size-4" />
            </button>
          </div>

          <Link
            to="/banks"
            className="whitespace-nowrap text-xs font-bold text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300 transition-colors"
          >
            Manage accounts →
          </Link>
        </div>
      </div>

      {/* 3D FLIP SHOWCASE CARD */}
      <div className="flex justify-center">
        <div
          style={{ perspective: '1200px' }}
          className="w-full max-w-[19rem] aspect-[1.586/1] min-h-[176px]"
        >
          <div
            onClick={toggleFlipSide}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === '') {
                e.preventDefault()
                toggleFlipSide()
              }
            }}
            aria-label={`Flip ${currentCard.bank_name} card details`}
            title="Click card to flip front/back"
            style={{
              transformStyle: 'preserve-3d',
              transform: isBack ? 'rotateY(180deg)' : 'rotateY(0deg)',
              transition: 'transform 600ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            className={cx(
              'relative size-full rounded-2xl cursor-pointer motion-reduce:transition-none focus:outline-hidden focus:ring-2 focus:ring-teal-400',
              isFlipping && 'animate-card-flip motion-reduce:animate-none',
            )}
          >
            {/* FRONT FACE */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                ...(currentCard.unavailable ? {} : cardFace),
              }}
              className={cx(
                'on-dark absolute inset-0 flex flex-col justify-between rounded-[1.4rem] p-4 text-white border shadow-[0_24px_40px_-20px_rgb(0_0_0/0.6)]',
                currentCard.unavailable
                  ? 'bg-slate-800 border-slate-700 opacity-80'
                  : 'border-white/10',
              )}
            >
              {/* Top Row: Bank identity & Contactless icon & Flip pill */}
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm sm:text-base font-extrabold tracking-tight" style={{ color: accent }}>
                      {currentCard.bank_name}
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-white/70 tracking-wider uppercase">
                    {theme.tag}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {currentCard.unavailable ? (
                    <Badge tone="amber">Unavailable</Badge>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-white/75" title="Open Banking Contactless Rail">
                        <Icon.Contactless className="size-4" />
                      </div>
                      <span
                        className="rounded-full bg-black/25 hover:bg-black border border-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white transition-colors flex items-center gap-1"
                      >
                        <span>Flip Details</span>
                        <Icon.Flip className="size-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Middle: Solid EMV Microchip Graphic & Masked Number */}
              <div className="flex items-center justify-between">
                <div
                  aria-hidden="true"
                  className="relative h-7 w-9 rounded-md bg-gradient-to-br from-canary-200 to-canary-500 border border-canary-600/60 p-0.5"
                >
                  <div className="size-full rounded-[3px] border border-canary-700/50 flex items-center justify-center">
                    <div className="h-full w-px bg-canary-800/60" />
                    <div className="w-full h-px bg-canary-800/60 absolute" />
                  </div>
                </div>

                <span className="font-mono text-xs tracking-widest text-white/90 font-bold">
                  {masked}
                </span>
              </div>

              {/* Bottom Row: Balance & Status */}
              <div className="space-y-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-[10px] font-medium text-white/70">
                    Available Balance
                  </span>
                  <span className="text-[10px] font-mono text-canary-300 font-medium flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-canary-400 animate-breathe" />
                    Verified & Active
                  </span>
                </div>

                {currentCard.unavailable ? (
                  <p className="text-xs text-amber-200 font-medium">Bank rail offline. Reconnecting...</p>
                ) : (
                  <p className="text-2xl font-extrabold text-white">
                    <Amount key={currentCard.bank_name} kobo={currentCard.balance_kobo} hide={hideBalance} animate />
                  </p>
                )}
              </div>
            </div>

            {/* BACK FACE */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                ...(currentCard.unavailable ? {} : cardFace),
              }}
              className={cx(
                'on-dark absolute inset-0 flex flex-col justify-between rounded-[1.4rem] py-4 sm:py-5 text-white border overflow-hidden',
                currentCard.unavailable
                  ? 'bg-slate-800 border-slate-700 opacity-80'
                  : 'border-white/10',
              )}
            >
              {/* Magnetic Stripe */}
              <div className="h-9 sm:h-10 bg-slate-950 w-full border-y border-black" />

              {/* Signature Panel & Details */}
              <div className="px-5 sm:px-6 space-y-2">
                <div className="bg-slate-100 rounded-sm px-3 py-1.5 flex items-center justify-between text-slate-800 text-[11px] font-mono">
                  <span className="italic text-[10px] text-slate-500 font-sans">Authorized Signature</span>
                  <span className="font-bold tracking-widest">CVV •••</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-white/80 pt-1">
                  <div>
                    <span className="text-[10px] font-medium text-white/70 block">Account ID</span>
                    <span className="font-mono font-bold text-white">{currentAccount?.account_id ?? 'ACCT-LINKED'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-white/70 block">Settlement Rail</span>
                    <span className="font-semibold text-white">NIBSS / Instant Rail</span>
                  </div>
                </div>
              </div>

              {/* Back Bottom */}
              <div className="px-5 sm:px-6 flex items-center justify-between text-[10px] text-white/70 border-t border-white/10 pt-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-canary-400 animate-breathe" />
                  <span>Open Banking Consent Active</span>
                </div>

                <span
                  className="rounded-full bg-black/25 hover:bg-black border border-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white transition-colors flex items-center gap-1"
                >
                  <span>Flip to Front</span>
                  <Icon.Flip className="size-3.5" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* THUMBNAILS FOR EACH CONNECTED CARD BELOW */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
          <span>All Linked Bank Accounts</span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Tap thumbnail to flip card
          </span>
        </div>

        <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-1 pt-2 pb-2">
          {cards.map((c, idx) => {
            const isActive = idx === activeBankIndex
            const tone = accentOf(c.bank_name, idx)

            return (
              <button
                key={c.bank_name}
                type="button"
                onClick={() => triggerCardFlip(idx)}
                aria-label={`Select ${c.bank_name} card`}
                title={hideBalance ? c.bank_name : `${c.bank_name}: ${formatKobo(c.balance_kobo)}`}
                className={cx(
                  'press group relative flex h-[4.5rem] w-[5.25rem] shrink-0 flex-col items-start justify-end gap-0.5 rounded-2xl bg-slate-950 p-2.5 text-left text-white cursor-pointer overflow-hidden transition-all duration-300',
                  isActive
                    ? 'opacity-100 -translate-y-1 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
                    : 'opacity-60 hover:opacity-95 hover:-translate-y-0.5',
                )}
                style={{ backgroundImage: `radial-gradient(90% 90% at 100% 0%, ${tone}66, transparent 60%)`, ['--tw-ring-color' as string]: tone }}
              >
                <span className="w-full truncate text-[10px] font-extrabold uppercase tracking-wide" style={{ color: tone }}>
                  {c.bank_name.replace(/ (Bank|Trust Bank|MFB)$/, '')}
                </span>
                <span className="font-amount w-full truncate text-sm font-bold text-white">
                  {hideBalance ? '••••' : compactNaira(c.balance_kobo)}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
