import { ClosingCta } from '../components/ClosingCta'
import { SplitPayReviewCard } from '../components/SplitPayReviewCard'

const PRIMARY_CAPABILITIES = [
  {
    id: 'accounts',
    eyebrow: '01 / ACCOUNTS',
    title: 'See all your linked accounts',
    description:
      'See a combined balance and filter transactions across linked banks. If one bank is temporarily unavailable, its balance is marked and omitted from the total.',
    footer: 'Combined balances · Unified transaction feed',
    variant: 'mint' as const,
  },
  {
    id: 'split-pay',
    eyebrow: '02 / PAYMENTS',
    title: 'Split-Pay',
    description:
      'Combine funds from linked accounts to make one payment. Review each bank’s share and fee, then adjust the split before confirming with your PIN.',
    footer: 'Bank account or Apapo phone number',
    variant: 'dark' as const,
  },
] as const

const SECONDARY_CAPABILITIES = [
  {
    id: 'split-receive',
    eyebrow: '03 / INCOMING MONEY',
    title: 'Split-Receive',
    description:
      'Automatically distribute bank-confirmed deposits to up to five destinations. Set percentages or fixed Naira amounts.',
    footer: 'Any remainder stays in your receiving account.',
  },
  {
    id: 'safe-send',
    eyebrow: '04 / RECIPIENT CHECKS',
    title: 'Safe Send',
    description:
      'See recipient risk signals before paying. Scam Shield warns you before you send money back on an unverified credit.',
    footer: 'Risk signals are clearly labeled.',
  },
  {
    id: 'spending-insights',
    eyebrow: '05 / ANALYTICS',
    title: 'Spending insights',
    description:
      'See which categories and merchants drove changes in your spending, then review the transactions behind them.',
    footer: 'Filter your activity or export a CSV.',
  },
] as const

const PRACTICE_STEPS = [
  {
    step: 'STEP 01',
    title: 'Choose a recipient',
    description: 'Enter a bank account or another Apapo user’s phone number.',
  },
  {
    step: 'STEP 02',
    title: 'Review the split',
    description: 'Check each bank’s share and fees. Adjust the amounts if needed.',
  },
  {
    step: 'STEP 03',
    title: 'Confirm and track',
    description: 'Confirm with your PIN, follow the transfer, and share the receipt once it’s sent.',
  },
] as const

export function FeaturesPage() {
  return (
    <div className="w-full bg-[#f8fafc]">
      {/* Hero */}
      <section className="w-full bg-[#042f2e]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[24px] px-[20px] py-[28px] lg:flex-row lg:items-center lg:justify-between lg:px-[80px] lg:py-[57px]">
          <div className="flex w-full flex-col items-start gap-[14px] lg:w-[676px] lg:gap-[16px]">
            <span className="inline-flex rounded-[18px] bg-[#164642] px-[12px] py-[7px] text-[11px] font-bold leading-[15px] tracking-[0.99px] text-[#c7f9dc]">
              FEATURES
            </span>
            <h1 className="text-[44px] font-bold leading-[48px] tracking-[-2.2px] lg:text-[66px] lg:leading-[76px] lg:tracking-[-3.3px]">
              <span className="block text-white">See it together.</span>
              <span className="block text-[#c7f9dc]">Move it together.</span>
            </h1>
            <p className="max-w-[510px] text-[15px] font-normal leading-[23px] text-[#d8eae5] lg:text-[19px] lg:leading-[29px]">
              Link accounts, pay across banks, and direct incoming money without switching between
              banking apps.
            </p>
          </div>

          <SplitPayReviewCard widthClass="w-full lg:w-[516px]" />
        </div>
      </section>

      {/* Five product pillars */}
      <section className="w-full bg-[#f8fafc]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[22px] px-[20px] py-[36px] md:gap-[27px] md:px-[80px] md:py-[70px]">
          <div className="flex flex-col justify-between gap-[14px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[8px]">
              <p className="text-[11px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e] md:text-[12px]">
                THE PRODUCT
              </p>
              <h2 className="text-[32px] font-bold leading-[36px] tracking-[-1.3px] text-[#042f2e] md:text-[45px] md:leading-[54px] md:tracking-[-2.25px]">
                Five ways to use Apapo.
              </h2>
            </div>
            <p className="max-w-[392px] text-[15px] font-normal leading-[23px] text-[#475569] md:text-[17px] md:leading-[25px]">
              From a single view of your balances to tools that let you act on what you see.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
            {PRIMARY_CAPABILITIES.map((item) => {
              const isDark = item.variant === 'dark'
              return (
                <article
                  key={item.id}
                  id={item.id}
                  className={`flex flex-col justify-between gap-[11px] rounded-[18px] border px-[24px] py-[23px] md:min-h-[226px] ${
                    isDark
                      ? 'border-[#345f59] bg-[#042f2e]'
                      : 'border-[#d6e4e0] bg-[#eaf8f1]'
                  }`}
                >
                  <div className="flex flex-col gap-[11px]">
                    <p
                      className={`text-[12px] font-bold leading-[16px] tracking-[1.2px] ${
                        isDark ? 'text-[#c7f9dc]' : 'text-[#0f766e]'
                      }`}
                    >
                      {item.eyebrow}
                    </p>
                    <h3
                      className={`text-[22px] font-bold leading-[28px] tracking-[-0.6px] md:text-[25px] md:leading-[32px] md:tracking-[-0.75px] ${
                        isDark ? 'text-white' : 'text-[#042f2e]'
                      }`}
                    >
                      {item.title}
                    </h3>
                    <p
                      className={`text-[15px] font-normal leading-[22px] md:text-[16px] md:leading-[24px] ${
                        isDark ? 'text-[#d8eae5]' : 'text-[#475569]'
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                  <div className="flex flex-col gap-[11px]">
                    <div className={`h-px w-full ${isDark ? 'bg-[#345f59]' : 'bg-[#d6e4e0]'}`} />
                    <p
                      className={`text-[13px] font-semibold leading-[19px] ${
                        isDark ? 'text-[#c7f9dc]' : 'text-[#0f766e]'
                      }`}
                    >
                      {item.footer}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
            {SECONDARY_CAPABILITIES.map((item) => (
              <article
                key={item.id}
                id={item.id}
                className="flex flex-col justify-between gap-[11px] rounded-[18px] border border-[#d6e4e0] bg-white px-[24px] py-[23px] md:min-h-[230px]"
              >
                <div className="flex flex-col gap-[11px]">
                  <p className="text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
                    {item.eyebrow}
                  </p>
                  <h3 className="text-[22px] font-bold leading-[28px] tracking-[-0.6px] text-[#042f2e] md:text-[25px] md:leading-[32px] md:tracking-[-0.75px]">
                    {item.title}
                  </h3>
                  <p className="text-[15px] font-normal leading-[22px] text-[#475569] md:text-[16px] md:leading-[24px]">
                    {item.description}
                  </p>
                </div>
                <div className="flex flex-col gap-[11px]">
                  <div className="h-px w-full bg-[#d6e4e0]" />
                  <p className="text-[13px] font-semibold leading-[19px] text-[#0f766e]">
                    {item.footer}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Split-Pay in practice */}
      <section className="w-full bg-[#ddf4e9]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[22px] px-[20px] py-[36px] md:gap-[27px] md:px-[80px] md:py-[58px]">
          <div className="flex flex-col justify-between gap-[14px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[8px]">
              <p className="text-[11px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e] md:text-[12px]">
                SPLIT-PAY IN PRACTICE
              </p>
              <h2 className="text-[32px] font-bold leading-[36px] tracking-[-1.3px] text-[#042f2e] md:text-[45px] md:leading-[54px] md:tracking-[-2.25px]">
                One transfer, three steps.
              </h2>
            </div>
            <p className="max-w-[392px] text-[15px] font-normal leading-[23px] text-[#475569] md:text-[17px] md:leading-[25px]">
              Pay from multiple linked accounts without first moving the money between them.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
            {PRACTICE_STEPS.map((item) => (
              <article
                key={item.step}
                className="flex flex-col gap-[11px] rounded-[18px] border border-[#d6e4e0] bg-white px-[24px] py-[23px] md:min-h-[178px]"
              >
                <p className="font-mono text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
                  {item.step}
                </p>
                <h3 className="text-[22px] font-bold leading-[28px] tracking-[-0.6px] text-[#042f2e] md:text-[25px] md:leading-[32px] md:tracking-[-0.75px]">
                  {item.title}
                </h3>
                <p className="text-[15px] font-normal leading-[22px] text-[#475569] md:text-[16px] md:leading-[24px]">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <ClosingCta />
    </div>
  )
}
