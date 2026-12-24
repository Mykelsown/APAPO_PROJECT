interface ApapoLogoProps {
  tone?: 'dark' | 'light'
  size?: 'nav' | 'footer' | 'phone' | 'mobileNav' | 'mobileFooter'
}

const SIZE_STYLES = {
  nav: {
    gap: 'gap-[8px]',
    icon: 'size-[30px]',
    text: 'text-[30px] leading-[38px] tracking-[-1.5px]',
  },
  footer: {
    gap: 'gap-[8px]',
    icon: 'size-[28px]',
    text: 'text-[28px] leading-[35px] tracking-[-1.4px]',
  },
  phone: {
    gap: 'gap-[8px]',
    icon: 'size-[20px]',
    text: 'text-[20px] leading-[25px] tracking-[-1px]',
  },
  mobileNav: {
    gap: 'gap-[6.56px]',
    icon: 'size-[24.6px]',
    text: 'text-[24.6px] leading-[31.16px] tracking-[-1.23px]',
  },
  mobileFooter: {
    gap: 'gap-[5.76px]',
    icon: 'size-[21.6px]',
    text: 'text-[21.6px] leading-[27.36px] tracking-[-1.08px]',
  },
} as const

export function ApapoLogo({ tone = 'dark', size = 'nav' }: ApapoLogoProps) {
  const styles = SIZE_STYLES[size]
  const stroke = tone === 'dark' ? '#C7F9DC' : '#0F766E'
  const textColor = tone === 'dark' ? 'text-white' : 'text-[#042f2e]'

  return (
    <span className={`inline-flex items-center ${styles.gap}`}>
      <svg
        viewBox="0 0 30 30"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${styles.icon}`}
      >
        <path
          d="M2.5 12.5H8.75L17.5 3.75H26.25M2.5 21.25H12.5L21.25 12.5H27.5M12.5 26.25H21.25L27.5 20"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-bold ${styles.text} ${textColor}`}>apapo</span>
    </span>
  )
}
