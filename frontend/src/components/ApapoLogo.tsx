interface ApapoLogoProps {
  tone?: 'auto' | 'dark' | 'light'
  size?: 'nav' | 'auth' | 'compact'
  subtitle?: string
}

const SIZE_STYLES = {
  nav: {
    gap: 'gap-[8px]',
    icon: 'size-[30px]',
    text: 'text-[30px] leading-[36px] tracking-[-1.5px]',
  },
  auth: {
    gap: 'gap-[8px]',
    icon: 'size-[30px]',
    text: 'text-[30px] leading-[36px] tracking-[-1.5px]',
  },
  compact: {
    gap: 'gap-[6px]',
    icon: 'size-[22px]',
    text: 'text-[22px] leading-[26px] tracking-[-1.1px]',
  },
} as const

export function ApapoLogo({ tone = 'auto', size = 'nav', subtitle }: ApapoLogoProps) {
  const styles = SIZE_STYLES[size]
  const strokeClass =
    tone === 'dark'
      ? 'stroke-[#C7F9DC]'
      : tone === 'light'
        ? 'stroke-[#0F766E]'
        : 'stroke-[#0F766E] dark:stroke-[#C7F9DC]'
  const textColor = tone === 'dark' ? 'text-white' : tone === 'light' ? 'text-[#042f2e]' : 'text-[var(--color-ink)]'
  const subColor = tone === 'dark' ? 'text-[#bdf1db]' : tone === 'light' ? 'text-[#0f766e]' : 'text-[var(--color-teal)]'

  return (
    <div className="inline-flex flex-col">
      <span className={`inline-flex items-center ${styles.gap}`}>
        <svg viewBox="0 0 30 30" fill="none" aria-hidden="true" className={`shrink-0 ${styles.icon}`}>
          <path
            d="M2.5 12.5H8.75L17.5 3.75H26.25M2.5 21.25H12.5L21.25 12.5H27.5M12.5 26.25H21.25L27.5 20"
            className={strokeClass}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className={`font-bold ${styles.text} ${textColor}`}>apapo</span>
      </span>
      {subtitle && (
        <span className={`mt-0.5 text-[8px] font-bold uppercase tracking-[0.8px] leading-[11px] ${subColor}`}>
          {subtitle}
        </span>
      )}
    </div>
  )
}
