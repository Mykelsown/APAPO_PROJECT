import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Account, BankCard as BankCardData } from '../../api/types'
import { useBalancePrivacy } from '../../context/useBalancePrivacy'
import { formatKobo } from '../../lib/money'
import { cx } from '../ui'

interface Props {
  cards: BankCardData[]
  accounts?: Account[]
}

const CARD_SURFACE = [
  'bg-[#083b38] border-[#376962]',
  'bg-[#145b54] border-[#2c6b64]',
  'bg-[#1c4f47] border-[#376962]',
  'bg-[#0f4541] border-[#2d6158]',
]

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
  const safeIdx = Math.min(activeBankIndex, Math.max(0, count - 1))
  const currentCard = cards[safeIdx] ?? cards[0]
  const currentAccount = accounts.find((a) => a.bank_name === currentCard?.bank_name)
  const masked = currentAccount?.masked_number ?? '••••••3241'
  const cardSurface = CARD_SURFACE[safeIdx % CARD_SURFACE.length]

  function triggerCardFlip(targetIndex: number) {
    if (targetIndex === safeIdx || isFlipping || count <= 1) return
    setIsFlipping(true)
    setTimeout(() => {
      setActiveBankIndex(targetIndex)
      setIsBack(false)
    }, 200)
    setTimeout(() => {
      setIsFlipping(false)
    }, 420)
  }

  function handleNext() {
    if (isFlipping || count <= 1) return
    triggerCardFlip((safeIdx + 1) % count)
  }

  function handlePrev() {
    if (isFlipping || count <= 1) return
    triggerCardFlip((safeIdx - 1 + count) % count)
  }

  if (!currentCard) return null

  return (
    <div className="@container flex h-full flex-col justify-between rounded-[19px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-5 py-[18px] space-y-4">
      <style>{`
        @keyframes apapoCardFlip {
          0% { transform: perspective(1200px) rotateY(0deg) scale(1); }
          50% { transform: perspective(1200px) rotateY(90deg) scale(0.94); opacity: 0.8; }
          100% { transform: perspective(1200px) rotateY(0deg) scale(1); opacity: 1; }
        }
        .animate-card-flip {
          animation: apapoCardFlip 420ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-card)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="type-section-title text-[var(--color-ink)]">Connected Accounts</h2>
            <span className="type-support rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-[var(--color-teal)]">
              Card {safeIdx + 1} of {count}
            </span>
          </div>
          <p className="type-support text-[var(--color-ink-muted)]">Your connected banks and real-time balances</p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous bank card"
              className="flex size-7 items-center justify-center rounded-[7px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
            >
              <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next bank card"
              className="flex size-7 items-center justify-center rounded-[7px] border border-[var(--color-border-card)] bg-[var(--color-surface-muted)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
            >
              <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          </div>
          <Link to="/banks" className="type-support text-[var(--color-teal)] hover:underline whitespace-nowrap font-semibold">
            Manage accounts →
          </Link>
        </div>
      </div>

      {/* 3D Flip Showcase Card */}
      <div className="flex justify-center py-1">
        <div style={{ perspective: '1200px' }} className="w-full max-w-[328px] aspect-[1.6/1] min-h-[184px]">
          <div
            onClick={() => !isFlipping && setIsBack((p) => !p)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                if (!isFlipping) setIsBack((p) => !p)
              }
            }}
            aria-label={`Flip ${currentCard.bank_name} card details`}
            style={{
              transformStyle: 'preserve-3d',
              transform: isBack ? 'rotateY(180deg)' : 'rotateY(0deg)',
              transition: 'transform 550ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            className={cx(
              'relative size-full rounded-[13px] cursor-pointer motion-reduce:transition-none',
              isFlipping && 'animate-card-flip motion-reduce:animate-none',
            )}
          >
            {/* Front Face */}
            <div
              style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
              className={cx(
                'absolute inset-0 flex flex-col justify-between rounded-[13px] border p-4 text-white',
                currentCard.unavailable ? 'border-[#6b3e34] bg-[#262d2c]' : cardSurface,
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="type-support text-[#c7f9dc]">{currentCard.bank_name}</p>
                  <p className="type-support text-[#9fc4b8] font-medium">
                    {currentAccount?.bank_code
                      ? `${currentAccount.bank_code.charAt(0).toUpperCase()}${currentAccount.bank_code.slice(1).toLowerCase()} Direct`
                      : 'Open Direct'}
                  </p>
                </div>
                {currentCard.unavailable ? (
                  <span className="type-support rounded-full bg-[#fae8df] px-2.5 py-0.5 text-[#743b2e]">
                    Offline
                  </span>
                ) : (
                  <span className="type-support rounded-full border border-white/20 bg-[#042f2e]/70 px-2.5 py-0.5 text-[#e0f3eb] font-semibold">
                    Flip Details
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div aria-hidden="true" className="h-6 w-8 rounded-[5px] border border-[#9be3c6] bg-[#c7f9dc]/90 p-1">
                  <div className="size-full border border-[#0f766e]/40 rounded-[2px]" />
                </div>
                <span className="type-support tracking-widest text-[#e0f3eb] font-semibold font-mono">{masked}</span>
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <span className="type-support text-[#b8d7ce]">Available Balance</span>
                  <span className="type-support inline-flex items-center gap-1 text-[#c7f9dc] font-medium">
                    {currentCard.unavailable ? (
                      <svg className="size-3.5 shrink-0 text-[#f2b7a3]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9.303 3.376c.866 1.5-.217 3.374-1.948 3.374H4.645c-1.73 0-2.813-1.874-1.948-3.374L10.05 3.378c.866-1.5 3.032-1.5 3.898 0l7.355 12.748ZM12 15.75h.007v.008H12v-.008Z" />
                      </svg>
                    ) : (
                      <svg className="size-3.5 shrink-0 text-[#c7f9dc]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                      </svg>
                    )}
                    {currentCard.unavailable ? 'Temporarily offline' : 'Verified & Active'}
                  </span>
                </div>
                {currentCard.unavailable ? (
                  <p className="type-support mt-0.5 text-[#f4bca6] font-semibold">Unavailable</p>
                ) : (
                  <p className="type-section-title mt-0.5 tabular-nums text-white">
                    {formatKobo(currentCard.balance_kobo, hideBalance)}
                  </p>
                )}
              </div>
            </div>

            {/* Back Face */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
              className={cx(
                'absolute inset-0 flex flex-col justify-between rounded-[13px] border py-4 text-white overflow-hidden',
                cardSurface,
              )}
            >
              <div className="h-8 w-full bg-[#021d1c] border-y border-[#25554e]" />
              <div className="type-support px-4 grid grid-cols-2 gap-3">
                <div>
                  <span className="type-support block text-[#9fc4b8]">Account ID</span>
                  <span className="text-white font-semibold tabular-nums">{currentAccount?.account_id ?? 'LINKED'}</span>
                </div>
                <div>
                  <span className="type-support block text-[#9fc4b8]">Settlement Rail</span>
                  <span className="text-white font-semibold">NIBSS / Open Rail</span>
                </div>
              </div>
              <div className="type-support px-4 flex items-center justify-between border-t border-white/10 pt-2 text-[#b8d7ce]">
                <span>Open Banking Consent Active</span>
                <span className="rounded-full border border-white/20 bg-[#042f2e]/70 px-2.5 py-0.5 text-white font-semibold">
                  Flip to Front
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Thumbnails */}
      <div className="space-y-1.5">
        <div className="type-support flex items-center justify-between">
          <span className="text-[var(--color-ink)] font-semibold">All Linked Bank Accounts</span>
          <span className="type-support text-[var(--color-ink-muted)]">Select a thumbnail to view its card</span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {cards.map((c, idx) => {
            const isActive = idx === safeIdx
            return (
              <button
                key={c.bank_name}
                type="button"
                onClick={() => triggerCardFlip(idx)}
                aria-label={`Select ${c.bank_name} card`}
                className={cx(
                  'flex w-[78px] shrink-0 flex-col items-start justify-between rounded-[10px] border p-2 text-left text-white transition-colors cursor-pointer',
                  c.unavailable
                    ? 'border-[#5a3b34] bg-[#275852]'
                    : isActive
                      ? 'border-2 border-[#49a98b] bg-[#042f2e]'
                      : 'border-[#2c6b64] bg-[#145b54] hover:bg-[#196b63]',
                )}
              >
                <span className="type-support w-full truncate text-[#c7f9dc] font-semibold">{c.bank_name}</span>
                <span className="type-support mt-1 w-full truncate tabular-nums text-white">
                  {c.unavailable ? 'Offline' : hideBalance ? '••••' : compactNaira(c.balance_kobo)}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
