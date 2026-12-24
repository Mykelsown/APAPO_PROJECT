import { ShieldVerifyIcon } from './Icons'

interface SplitPayReviewCardProps {
  widthClass?: string
  compactMobile?: boolean
}

const FUNDING_BREAKDOWN = [
  { bank: 'Apex Bank', amount: '₦70,000.00', barColor: '#084a45', dotColor: '#0f766e', pct: '46.67%' },
  { bank: 'Delta Trust Bank', amount: '₦45,000.00', barColor: '#367a6e', dotColor: '#2b9f8c', pct: '30%' },
  { bank: 'Harbor Bank', amount: '₦25,000.00', barColor: '#63a191', dotColor: '#9addbf', pct: '16.67%' },
  { bank: 'Summit Bank', amount: '₦10,000.00', barColor: '#94bfb0', dotColor: '#9addbf', pct: '6.67%' },
] as const

export function SplitPayReviewCard({
  widthClass = 'w-full lg:w-[550px]',
  compactMobile = false,
}: SplitPayReviewCardProps) {
  return (
    <div
      className={`flex shrink-0 flex-col gap-[10px] rounded-[15px] border border-[#d9e6de] bg-white p-[16px] md:gap-[14px] md:rounded-[24px] md:border-[#c4ded4] md:px-[25px] md:py-[22px] ${widthClass}`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <p className="text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#2c7567] md:text-[12px] md:tracking-[1.44px] md:text-[#0f766e]">
          {compactMobile ? (
            <>
              <span className="md:hidden">SPLIT-PAY REVIEW &nbsp;/&nbsp; ILLUSTRATIVE</span>
              <span className="hidden md:inline">SPLIT-PAY REVIEW</span>
            </>
          ) : (
            'SPLIT-PAY REVIEW'
          )}
        </p>
        <span
          className={`${
            compactMobile ? 'hidden md:inline-flex' : 'inline-flex'
          } items-center rounded-[20px] bg-[#e5f4ec] px-[8px] py-[5px] text-[10px] font-semibold leading-[13px] text-[#042f2e]`}
        >
          Illustrative data
        </span>
      </div>

      <div className="flex flex-col gap-[2px]">
        <p className={`${compactMobile ? 'hidden md:block' : ''} text-[13px] font-medium leading-[16px] text-[#475569]`}>
          You’re sending
        </p>
        <p className="font-mono text-[29px] font-medium leading-[35px] tracking-[-0.9px] text-[#042f2e] md:text-[39px] md:leading-[49px] md:tracking-[-1.17px]">
          ₦150,000.00
        </p>
      </div>

      {/* Segmented share bar */}
      <div
        aria-hidden="true"
        className={`${compactMobile ? 'hidden md:flex' : 'flex'} w-full gap-[4px]`}
      >
        {FUNDING_BREAKDOWN.map((item) => (
          <div
            key={item.bank}
            style={{ width: item.pct, backgroundColor: item.barColor }}
            className="h-[9px] rounded-[4px]"
          />
        ))}
      </div>

      {/* Bank rows */}
      <div className="flex w-full flex-col gap-[10px] md:gap-0">
        {FUNDING_BREAKDOWN.map((item) => (
          <div key={item.bank} className="w-full">
            <div className="hidden h-px w-full bg-[#d6e4e0] md:block" />
            <div className="flex w-full items-center justify-between md:py-[11px]">
              <div className="flex items-center gap-[8px]">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: item.dotColor }}
                  className="hidden size-[8px] shrink-0 rounded-[4px] md:inline-block"
                />
                <span className="text-[13px] font-semibold leading-[19px] text-[#042f2e] md:text-[14px] md:leading-[18px]">
                  {item.bank}
                </span>
              </div>
              <span className="font-mono text-[13px] font-medium leading-[19px] text-[#042f2e] md:text-[14px] md:leading-[18px]">
                {item.amount}
              </span>
            </div>
          </div>
        ))}
      </div>

      {compactMobile && <div className="h-px w-full bg-[#d9e6de] md:hidden" />}

      <div
        className={`flex w-full items-center gap-[9px] ${
          compactMobile
            ? 'md:rounded-[10px] md:bg-[#eaf8f1] md:px-[11px] md:py-[10px]'
            : 'rounded-[10px] bg-[#eaf8f1] px-[11px] py-[10px]'
        }`}
      >
        <ShieldVerifyIcon
          className={`${
            compactMobile ? 'hidden md:block' : 'block'
          } size-[17px] shrink-0 text-[#0f766e]`}
        />
        <p className="text-[12px] font-normal leading-[18px] text-[#4c615a] md:font-medium md:leading-[15px] md:text-[#042f2e]">
          If a step fails, Apapo reverses earlier debits.
        </p>
      </div>
    </div>
  )
}
