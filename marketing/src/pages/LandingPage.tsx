import { Link } from 'react-router-dom'
import { ApapoLogo } from '../components/ApapoLogo'
import { ClosingCta } from '../components/ClosingCta'
import {
  ArrowDownLeftShortIcon,
  ArrowRightIcon,
  ArrowUpRightShortIcon,
  BankIcon,
  BellIcon,
  ChartLineIcon,
  CheckIcon,
  EyeIcon,
  SafeShieldIcon,
  SendDiagonalIcon,
  ShieldVerifyIcon,
  SignalIcon,
  SlidersIcon,
  SplitBranchIcon,
  AuditLogIcon,
  KeyIcon,
} from '../components/Icons'
import { RibbonBackdrop, StaticFourBankRibbons } from '../components/RibbonBackdrop'
import { SplitPayReviewCard } from '../components/SplitPayReviewCard'

const HIGHLIGHTS = [
  { num: '01', label: 'See your balances together' },
  { num: '02', label: 'Split-Pay across banks' },
  { num: '03', label: 'Route confirmed inflows' },
  { num: '04', label: 'Stay in control' },
] as const

const PREVIEW_BANKS = [
  { name: 'Apex Bank', color: '#d34b17', amount: '₦70000' },
  { name: 'Delta Trust Bank', color: '#b73413', amount: '₦45000' },
  { name: 'Harbor Bank', color: '#a41e28', amount: '₦25000' },
  { name: 'Summit Bank', color: '#a41e28', amount: '₦10000' },
] as const

const SUPPORTING_FEATURES = [
  {
    id: 'split-receive',
    title: 'Split-Receive',
    description:
      'Automatically divide bank-confirmed deposits across up to five destinations using percentages or fixed amounts.',
    Icon: SplitBranchIcon,
  },
  {
    id: 'safe-send',
    title: 'Safe Send',
    description:
      'See recipient risk signals before paying. Scam Shield warns you before you refund an unverified credit.',
    Icon: SafeShieldIcon,
  },
  {
    id: 'spending-insights',
    title: 'Spending insights',
    description:
      'See what changed in your spending, which merchants drove it, and which transactions explain it.',
    Icon: ChartLineIcon,
  },
] as const

const SPLIT_PAY_STEPS = [
  {
    num: '01',
    title: 'Choose who to pay',
    description: 'Enter a bank account or an Apapo user’s phone number.',
  },
  {
    num: '02',
    title: 'Review the split',
    description: 'Check each bank’s share and fees. Adjust the amounts if needed.',
  },
  {
    num: '03',
    title: 'Confirm with your PIN',
    description: 'Follow the transfer and get a shareable receipt when it’s sent.',
  },
] as const

const SECURITY_CARDS = [
  {
    title: '90-day bank consent',
    description: 'You choose which accounts to connect and can disconnect them at any time.',
    Icon: ShieldVerifyIcon,
  },
  {
    title: 'Identity and PIN',
    description:
      'Verify your phone number and BVN when you sign up. Confirm payments with your security PIN.',
    Icon: KeyIcon,
  },
  {
    title: 'Daily transfer limit',
    description:
      'Set a daily limit shared across Split-Pay and Split-Receive. Changing it requires your PIN.',
    Icon: SlidersIcon,
  },
  {
    title: 'Sessions and audit log',
    description:
      'Review account activity and signed-in devices, or sign out everywhere from the Security Center.',
    Icon: AuditLogIcon,
  },
] as const

const LANDING_FAQS = [
  {
    question: 'Can I disconnect a bank account?',
    answer:
      'Yes. You can revoke your Open Banking consent and disconnect a linked account at any time.',
  },
  {
    question: 'What if part of a Split-Pay transfer fails?',
    answer:
      'Apapo reverses earlier debits. If a bank reversal doesn’t go through right away, Apapo holds the funds and retries it.',
  },
  {
    question: 'Which deposits can Split-Receive divide?',
    answer:
      'Only bank-confirmed credits received after you authorize a rule are eligible. Unverified credits are not split.',
  },
] as const

const ORBIT_DIAMETERS = [
  { size: 608, left: 65, top: -31 },
  { size: 502, left: 118, top: 22 },
  { size: 396, left: 171, top: 75 },
  { size: 290, left: 224, top: 128 },
] as const

export function LandingPage() {
  return (
    <div className="w-full bg-[#faf9f5] md:bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#042f2e]">
        <div className="hidden lg:block">
          <RibbonBackdrop />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-[18px] px-[20px] pb-[24px] pt-[19px] lg:flex-row lg:items-center lg:justify-between lg:gap-[32px] lg:px-[80px] lg:py-[62px]">
          {/* Left hero message */}
          <div className="flex w-full flex-col items-start gap-[18px] lg:w-[603px] lg:gap-[24px]">
            <div className="flex flex-col items-start gap-[9px] lg:gap-[24px]">
              {/* Pill on desktop, clean eyebrow on mobile */}
              <div className="inline-flex items-center gap-[8px] lg:rounded-[20px] lg:border lg:border-[#34615c] lg:bg-[#103c39] lg:px-[12px] lg:py-[7px]">
                <span
                  aria-hidden="true"
                  className="hidden size-[7px] rounded-[4px] bg-[#c7f9dc] lg:inline-block"
                />
                <span className="text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#bdf1db] lg:text-[11px] lg:font-semibold lg:leading-[14px] lg:tracking-[0.99px] lg:text-[#c7f9dc]">
                  OPEN BANKING FOR NIGERIA
                </span>
              </div>

              <h1 className="text-[47px] font-bold leading-[50px] tracking-[-2.4px] lg:text-[77px] lg:leading-[88px] lg:tracking-[-4.62px]">
                <span className="block text-white">All your banks.</span>
                <span className="block leading-[48px] text-[#bdf1db] lg:leading-[88px] lg:text-[#c7f9dc]">
                  One payment.
                </span>
              </h1>

              <p className="max-w-[480px] text-[15px] font-normal leading-[23px] text-[#c5e6d9] lg:text-[20px] lg:leading-[30px] lg:text-[#daeae7]">
                See your linked balances, pay from multiple banks with Split-Pay, and route incoming
                deposits with Split-Receive.
              </p>
            </div>

            <div className="flex flex-wrap items-start gap-[8px] lg:gap-[12px]">
              <a
                href="/onboarding"
                className="inline-flex items-center justify-center gap-[8px] rounded-[24px] bg-[#bdf1db] px-[15px] py-[11px] text-[13px] font-semibold leading-[20px] text-[#042f2e] transition-colors hover:bg-[#c7f9dc] lg:gap-[12px] lg:rounded-[28px] lg:bg-[#c7f9dc] lg:px-[21px] lg:py-[14px] lg:text-[15px] lg:leading-[19px] lg:hover:bg-[#bdf1db]"
              >
                <span>Get started</span>
                <ArrowRightIcon className="hidden size-[17px] text-[#042f2e] lg:block" />
                <span aria-hidden="true" className="lg:hidden">
                  →
                </span>
              </a>
              <Link
                to="/features#split-pay"
                className="inline-flex items-center justify-center gap-[12px] rounded-[24px] border border-[#45776c] bg-[#042f2e] px-[15px] py-[11px] text-[13px] font-semibold leading-[20px] text-white transition-colors hover:border-[#c7f9dc] lg:rounded-[28px] lg:border-[#54817b] lg:bg-transparent lg:px-[21px] lg:py-[14px] lg:text-[15px] lg:leading-[19px]"
              >
                <span>Explore Split-Pay</span>
                <ArrowRightIcon className="hidden size-[17px] text-white lg:block" />
              </Link>
            </div>

            <p className="text-[12px] font-normal leading-[18px] text-[#c5e6d9] lg:text-[14px] lg:font-medium lg:text-[#b9d9d3]">
              For Nigerian businesses and individuals.
            </p>
          </div>

          {/* Mobile compact product preview */}
          <div className="relative flex w-full flex-col gap-[12px] overflow-hidden rounded-[16px] border border-[#266058] bg-[#104540] p-[15px] lg:hidden">
            <StaticFourBankRibbons />
            <p className="relative text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#bdf1db]">
              01 &nbsp;/&nbsp; APAPO DASHBOARD
            </p>
            <div className="relative flex w-full flex-col gap-[4px] rounded-[11px] bg-[#042f2e] p-[14px]">
              <p className="text-[13px] font-semibold leading-[18px] text-[#c5e6d9]">
                Total combined balance
              </p>
              <p className="font-mono text-[25px] font-medium leading-[33px] tracking-[-1px] text-white">
                ₦200,000.00
              </p>
              <p className="text-[12px] font-normal leading-[17px] text-[#bdf1db]">
                Across 4 linked banks
              </p>
            </div>
            <div className="relative flex items-start gap-[8px]">
              <Link
                to="/features#split-pay"
                className="inline-flex items-center justify-center rounded-[24px] bg-[#d7f1e6] px-[15px] py-[11px] text-[13px] font-semibold leading-[20px] text-[#042f2e]"
              >
                Split-Pay
              </Link>
              <Link
                to="/features#split-receive"
                className="inline-flex items-center justify-center rounded-[24px] bg-[#e9f6ef] px-[15px] py-[11px] text-[13px] font-semibold leading-[20px] text-[#042f2e]"
              >
                Split-Receive
              </Link>
            </div>
            <p className="relative text-[11px] font-normal leading-[17px] text-white">
              Illustrative data
            </p>
          </div>

          {/* Desktop layered product preview */}
          <div className="relative hidden h-[534px] w-[642px] shrink-0 overflow-hidden rounded-[28px] border border-[#2e5c56] bg-[#0b3b3863] lg:block">
            {ORBIT_DIAMETERS.map((orbit) => (
              <svg
                key={orbit.size}
                aria-hidden="true"
                viewBox={`0 0 ${orbit.size} ${orbit.size}`}
                fill="none"
                style={{
                  width: orbit.size,
                  height: orbit.size,
                  left: orbit.left,
                  top: orbit.top,
                }}
                className="pointer-events-none absolute"
              >
                <circle
                  cx={orbit.size / 2}
                  cy={orbit.size / 2}
                  r={orbit.size / 2 - 0.5}
                  stroke="#275752"
                  opacity="0.42"
                />
              </svg>
            ))}

            <div className="absolute left-[24px] top-[23px] flex items-center gap-[8px]">
              <span aria-hidden="true" className="size-[6px] rounded-[3px] bg-[#c7f9dc]" />
              <p className="text-[10px] font-semibold leading-[13px] tracking-[1px] text-[#c7f9dc]">
                01 &nbsp;/&nbsp; APAPO DASHBOARD
              </p>
            </div>

            {/* Phone mockup */}
            <div className="absolute left-[238px] top-[39px] w-[310px] rounded-[35px] border border-[#9bb8b3] bg-[#e6f2ef] p-[6px]">
              <div className="flex w-full flex-col gap-[14px] rounded-[29px] bg-[#f8fafc] px-[15px] py-[14px]">
                <div className="flex w-full items-center justify-between">
                  <span className="text-[10px] font-bold leading-[13px] text-[#042f2e]">9:41</span>
                  <span aria-hidden="true" className="h-[12px] w-[55px] rounded-[9px] bg-[#042f2e]" />
                  <SignalIcon className="size-[16px] text-[#042f2e]" />
                </div>

                <div className="flex w-full items-center justify-between">
                  <ApapoLogo tone="light" size="phone" />
                  <BellIcon className="size-[20px] text-[#0f766e]" />
                </div>

                <div className="flex w-full flex-col gap-[7px] rounded-[13px] bg-[#042f2e] px-[13px] py-[14px]">
                  <div className="flex w-full items-center justify-between">
                    <span className="text-[11px] font-medium leading-[14px] text-[#d2e8e2]">
                      Total combined balance
                    </span>
                    <EyeIcon className="size-[15px] text-[#c7f9dc]" />
                  </div>
                  <p className="font-mono text-[30px] font-medium leading-[38px] tracking-[-0.9px] text-white">
                    ₦200,000.00
                  </p>
                  <p className="text-[10px] font-medium leading-[13px] text-[#c7f9dc]">
                    Across 4 linked banks
                  </p>
                </div>

                <div className="flex w-full gap-[7px]">
                  <div className="flex flex-1 items-center gap-[5px] rounded-[8px] bg-[#eaf8f1] px-[7px] py-[8px]">
                    <ArrowUpRightShortIcon className="size-[13px] text-[#0f766e]" />
                    <span className="text-[10px] font-semibold leading-[13px] text-[#042f2e]">
                      Split-Pay
                    </span>
                  </div>
                  <div className="flex flex-1 items-center gap-[5px] rounded-[8px] bg-[#eaf8f1] px-[7px] py-[8px]">
                    <ArrowDownLeftShortIcon className="size-[13px] text-[#0f766e]" />
                    <span className="text-[10px] font-semibold leading-[13px] text-[#042f2e]">
                      Split-Receive
                    </span>
                  </div>
                </div>

                <div className="flex w-full flex-col gap-[7px]">
                  <div className="flex w-full items-center justify-between">
                    <span className="text-[13px] font-bold leading-[16px] text-[#020617]">
                      Recent activity
                    </span>
                    <span className="text-[10px] font-semibold leading-[13px] text-[#0f766e]">
                      View all
                    </span>
                  </div>
                  <div className="flex w-full items-center justify-between rounded-[7px] border border-[#dae5e4] bg-white p-[7px]">
                    <div className="flex flex-col gap-px">
                      <span className="text-[10px] font-semibold leading-[13px] text-[#020617]">
                        Incoming transfer
                      </span>
                      <span className="text-[9px] font-medium leading-[11px] text-[#475569]">
                        Apex Bank · Verified
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-medium leading-[13px] text-[#0f766e]">
                      +₦85,000
                    </span>
                  </div>
                  <div className="flex w-full items-center justify-between rounded-[7px] border border-[#dae5e4] bg-white p-[7px]">
                    <div className="flex flex-col gap-px">
                      <span className="text-[10px] font-semibold leading-[13px] text-[#020617]">
                        Supplier payment
                      </span>
                      <span className="text-[9px] font-medium leading-[11px] text-[#475569]">
                        Delta Trust Bank · Completed
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-medium leading-[13px] text-[#020617]">
                      −₦24,500
                    </span>
                  </div>
                </div>

                <div className="flex w-full justify-center">
                  <span aria-hidden="true" className="h-[3px] w-[76px] rounded-[4px] bg-[#789390]" />
                </div>
              </div>
            </div>

            {/* Split-Pay preview overlay */}
            <div className="absolute left-[26px] top-[248px] flex w-[231px] flex-col gap-[7px] rounded-[15px] border border-[#d1e3de] bg-white p-[12px]">
              <div className="flex w-full items-center justify-between">
                <span className="text-[13px] font-bold leading-[16px] text-[#042f2e]">
                  Split-Pay preview
                </span>
                <span className="font-mono text-[11px] font-medium leading-[14px] text-[#0f766e]">
                  ₦150,000
                </span>
              </div>
              {PREVIEW_BANKS.map((bank) => (
                <div
                  key={bank.name}
                  className="flex w-full items-center gap-[6px] rounded-[7px] bg-[#f1f5f5] px-[7px] py-[6px]"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: bank.color }}
                    className="h-[18px] w-[4px] shrink-0 rounded-[2px]"
                  />
                  <span className="flex-1 text-[10px] font-semibold leading-[13px] text-[#020617]">
                    {bank.name}
                  </span>
                  <span className="font-mono text-[10px] font-medium leading-[13px] text-[#020617]">
                    {bank.amount}
                  </span>
                </div>
              ))}
            </div>

            {/* Illustrative data badge */}
            <div className="absolute left-[490px] top-[479px] inline-flex items-center gap-[6px] rounded-[20px] bg-[#c7f9dc] px-[10px] py-[6px]">
              <CheckIcon className="size-[13px] text-[#0f766e]" />
              <span className="text-[11px] font-semibold leading-[14px] text-[#042f2e]">
                Illustrative data
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Product highlights rail */}
      <section className="w-full bg-[#ddf4e9]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[9px] px-[20px] py-[17px] md:flex-row md:flex-wrap md:items-center md:justify-between md:px-[80px] md:py-[22px]">
          {HIGHLIGHTS.map((item) => (
            <div key={item.num} className="flex items-center gap-[10px]">
              <span className="font-mono text-[11px] font-medium leading-[17px] text-[#285e55] md:text-[12px] md:leading-[15px] md:text-[#0f766e]">
                {item.num}
              </span>
              <span className="text-[13px] font-semibold leading-[19px] text-[#042f2e] md:text-[15px]">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 01 / FEATURES */}
      <section className="w-full bg-[#faf9f5] md:bg-[#f8fafc]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[14px] px-[20px] pb-[28px] pt-[31px] md:gap-[34px] md:px-[80px] md:py-[92px]">
          <div className="flex flex-col justify-between gap-[14px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[11px]">
              <p className="text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#2c7567] md:text-[12px] md:tracking-[1.44px] md:text-[#0f766e]">
                01 &nbsp;/&nbsp; FEATURES
              </p>
              <h2 className="text-[30px] font-bold leading-[34px] tracking-[-1.1px] text-[#042f2e] md:text-[55px] md:leading-[58px] md:tracking-[-2.75px]">
                <span className="block">See what you have.</span>
                <span className="block">Move it where it’s needed.</span>
              </h2>
            </div>
            <p className="max-w-[365px] text-[14px] font-normal leading-[21px] text-[#4c615a] md:text-[17px] md:leading-[26px] md:text-[#475569]">
              Apapo does more than show your balances. It helps you pay from multiple accounts and
              decide where incoming money goes.
            </p>
          </div>

          {/* Primary feature cards (2-up desktop, stacked clean cards mobile) */}
          <div className="grid grid-cols-1 gap-[14px] md:grid-cols-2 md:gap-[16px]">
            <article className="flex flex-col justify-between gap-[6px] rounded-[14px] border border-[#d9e6de] bg-white p-[15px] md:min-h-[293px] md:gap-[10px] md:rounded-[22px] md:border-[#d6e4e0] md:bg-[#eaf8f1] md:px-[25px] md:py-[23px]">
              <div className="flex flex-col gap-[6px] md:gap-[10px]">
                <div className="hidden size-[42px] items-center justify-center rounded-[12px] bg-[#d9efe5] md:inline-flex">
                  <BankIcon className="size-[22px] text-[#0f766e]" />
                </div>
                <h3 className="text-[16px] font-bold leading-[22px] text-[#042f2e] md:text-[26px] md:leading-[33px] md:tracking-[-0.78px]">
                  One view of your banks
                </h3>
                <p className="text-[13px] font-normal leading-[20px] text-[#4c615a] md:text-[15px] md:leading-[22px] md:text-[#475569]">
                  See your combined balance, individual accounts, and a single transaction feed.
                </p>
              </div>
              <div className="mt-2 hidden w-full items-center justify-between rounded-[11px] border border-[#d6e4e0] bg-white px-[14px] py-[10px] md:flex">
                <div className="flex flex-col gap-[2px]">
                  <span className="text-[9px] font-bold leading-[11px] tracking-[0.63px] text-[#0f766e]">
                    TOTAL COMBINED BALANCE
                  </span>
                  <span className="font-mono text-[21px] font-medium leading-[26px] text-[#042f2e]">
                    ₦200,000.00
                  </span>
                </div>
                <span className="rounded-[18px] bg-[#eaf8f1] px-[8px] py-[5px] text-[10px] font-semibold leading-[13px] text-[#042f2e]">
                  4 linked banks
                </span>
              </div>
            </article>

            <article className="flex flex-col justify-between gap-[6px] rounded-[14px] border border-[#d9e6de] bg-white p-[15px] md:min-h-[293px] md:gap-[10px] md:rounded-[22px] md:border-[#305e57] md:bg-[#042f2e] md:px-[25px] md:py-[23px]">
              <div className="flex flex-col gap-[6px] md:gap-[10px]">
                <div className="hidden size-[42px] items-center justify-center rounded-[12px] bg-[#18504a] md:inline-flex">
                  <SendDiagonalIcon className="size-[22px] text-[#c7f9dc]" />
                </div>
                <h3 className="text-[16px] font-bold leading-[22px] text-[#042f2e] md:text-[26px] md:leading-[33px] md:tracking-[-0.78px] md:text-white">
                  Split-Pay
                </h3>
                <p className="text-[13px] font-normal leading-[20px] text-[#4c615a] md:text-[15px] md:leading-[22px] md:text-[#d6e9e4]">
                  Make one payment from several linked banks. Review each bank’s share and fees
                  before you confirm.
                </p>
              </div>
              <div className="mt-2 hidden w-full items-center justify-between rounded-[11px] border border-[#34635d] bg-[#10413b] px-[14px] py-[10px] md:flex">
                <div className="flex flex-col gap-[2px]">
                  <span className="text-[9px] font-bold leading-[11px] tracking-[0.63px] text-[#c7f9dc]">
                    SPLIT-PAY TOTAL
                  </span>
                  <span className="font-mono text-[21px] font-medium leading-[26px] text-white">
                    ₦150,000.00
                  </span>
                </div>
                <span className="rounded-[18px] bg-[#c7f9dc] px-[8px] py-[5px] text-[10px] font-semibold leading-[13px] text-[#042f2e]">
                  4 source accounts
                </span>
              </div>
            </article>
          </div>

          {/* Supporting feature cards (3-up desktop) */}
          <div className="grid grid-cols-1 gap-[14px] md:grid-cols-3 md:gap-[16px]">
            {SUPPORTING_FEATURES.map(({ id, title, description, Icon }) => (
              <article
                key={id}
                className="flex flex-col gap-[6px] rounded-[14px] border border-[#d9e6de] bg-white p-[15px] md:min-h-[226px] md:gap-[10px] md:rounded-[22px] md:border-[#d6e4e0] md:px-[25px] md:py-[23px]"
              >
                <div className="hidden size-[42px] items-center justify-center rounded-[12px] bg-[#d9efe5] md:inline-flex">
                  <Icon className="size-[22px] text-[#0f766e]" />
                </div>
                <h3 className="text-[16px] font-bold leading-[22px] text-[#042f2e] md:text-[26px] md:leading-[33px] md:tracking-[-0.78px]">
                  {title}
                </h3>
                <p className="text-[13px] font-normal leading-[20px] text-[#4c615a] md:text-[15px] md:leading-[22px] md:text-[#475569]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 02 / HOW SPLIT-PAY WORKS */}
      <section className="w-full bg-[#def2e7] md:bg-[#ddf4e9]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[15px] px-[20px] pb-[27px] pt-[28px] lg:flex-row lg:items-center lg:justify-between lg:gap-[48px] lg:px-[80px] lg:py-[84px]">
          <div className="order-2 w-full lg:order-1 lg:w-auto">
            <SplitPayReviewCard compactMobile widthClass="w-full lg:w-[550px]" />
          </div>

          <div className="order-1 flex w-full flex-col gap-[15px] lg:order-2 lg:w-[560px] lg:gap-[18px]">
            <p className="text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#2c7567] md:text-[12px] md:tracking-[1.44px] md:text-[#0f766e]">
              02 &nbsp;/&nbsp; HOW SPLIT-PAY WORKS
            </p>
            <h2 className="text-[30px] font-bold leading-[34px] tracking-[-1.1px] text-[#042f2e] md:text-[51px] md:leading-[54px] md:tracking-[-2.55px]">
              <span className="block">One payment.</span>
              <span className="block">No manual transfers.</span>
            </h2>
            <p className="max-w-[500px] text-[14px] font-normal leading-[21px] text-[#4c615a] md:text-[17px] md:leading-[25px] md:text-[#475569]">
              Pay from multiple linked accounts without moving money between them yourself.
            </p>

            {/* Desktop steps live here; mobile renders them below the review card */}
            <div className="hidden flex-col gap-[11px] lg:flex">
              {SPLIT_PAY_STEPS.map((step) => (
                <div key={step.num} className="flex items-start gap-[12px]">
                  <span className="shrink-0 rounded-[16px] bg-[#042f2e] px-[9px] py-[7px] font-mono text-[12px] font-medium leading-[15px] text-white">
                    {step.num}
                  </span>
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-[15px] font-bold leading-[19px] text-[#042f2e]">
                      {step.title}
                    </p>
                    <p className="text-[14px] font-normal leading-[20px] text-[#475569]">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile steps below review card matching 1052:706 */}
          <div className="order-3 flex flex-col gap-[15px] lg:hidden">
            {SPLIT_PAY_STEPS.map((step) => (
              <div key={step.num} className="flex items-start gap-[12px]">
                <span className="shrink-0 rounded-[14px] bg-[#042f2e] p-[7px] font-mono text-[11px] font-medium leading-[16px] text-[#bdf1db]">
                  {step.num}
                </span>
                <div className="flex flex-1 flex-col gap-[3px]">
                  <p className="text-[14px] font-semibold leading-[20px] text-[#042f2e]">
                    {step.title}
                  </p>
                  <p className="text-[13px] font-normal leading-[19px] text-[#4c615a]">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 03 / SECURITY */}
      <section className="w-full bg-[#faf9f5] md:bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[14px] px-[20px] pb-[28px] pt-[30px] md:gap-[30px] md:p-[80px]">
          <div className="flex flex-col justify-between gap-[14px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[11px]">
              <p className="text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#2c7567] md:text-[12px] md:tracking-[1.44px] md:text-[#0f766e]">
                03 &nbsp;/&nbsp; SECURITY
              </p>
              <h2 className="text-[30px] font-bold leading-[34px] tracking-[-1.1px] text-[#042f2e] md:text-[52px] md:leading-[62px] md:tracking-[-2.6px]">
                You stay in control.
              </h2>
            </div>
            <p className="max-w-[410px] text-[14px] font-normal leading-[21px] text-[#4c615a] md:text-[17px] md:leading-[25px] md:text-[#475569]">
              Decide which accounts to link, what you authorize, and how much can move each day.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2 lg:grid-cols-4 lg:gap-[16px]">
            {SECURITY_CARDS.map(({ title, description, Icon }) => (
              <article
                key={title}
                className="flex flex-col gap-[6px] rounded-[14px] border border-[#d9e6de] bg-white p-[15px] md:min-h-[216px] md:gap-[11px] md:rounded-[17px] md:border-[#d6e4e0] md:bg-[#f5faf8] md:p-[20px]"
              >
                <div className="hidden size-[38px] items-center justify-center rounded-[10px] bg-[#dbefe7] md:inline-flex">
                  <Icon className="size-[20px] text-[#0f766e]" />
                </div>
                <h3 className="text-[16px] font-bold leading-[22px] text-[#042f2e] md:text-[19px] md:leading-[24px] md:tracking-[-0.38px]">
                  {title}
                </h3>
                <p className="text-[13px] font-normal leading-[20px] text-[#4c615a] md:text-[14px] md:leading-[21px] md:text-[#475569]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 04 / FAQ */}
      <section className="w-full bg-[#eef5f0] md:bg-[#f8fafc]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[14px] px-[20px] pb-[28px] pt-[29px] lg:flex-row lg:items-start lg:justify-between lg:px-[80px] lg:py-[81px]">
          <div className="flex flex-col gap-[12px]">
            <p className="text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#2c7567] md:text-[12px] md:tracking-[1.44px] md:text-[#0f766e]">
              04 &nbsp;/&nbsp; FAQ
            </p>
            <h2 className="text-[30px] font-bold leading-[34px] tracking-[-1.1px] text-[#042f2e] md:text-[49px] md:leading-[54px] md:tracking-[-2.45px]">
              Good to know.
            </h2>
            <p className="max-w-[310px] text-[14px] font-normal leading-[21px] text-[#4c615a] md:text-[16px] md:leading-[24px] md:text-[#475569]">
              A few things to know before linking your banks.
            </p>
          </div>

          <div className="flex w-full flex-col gap-[14px] md:gap-0 lg:w-[745px]">
            <div className="hidden h-px w-full bg-[#d6e4e0] md:block" />
            {LANDING_FAQS.map((item) => (
              <div key={item.question} className="w-full">
                <div className="flex flex-col gap-[6px] rounded-[14px] border border-[#d9e6de] bg-white p-[15px] md:gap-[8px] md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-[17px]">
                  <h3 className="text-[16px] font-bold leading-[22px] text-[#042f2e] md:text-[18px] md:leading-[23px] md:tracking-[-0.36px]">
                    {item.question}
                  </h3>
                  <p className="text-[13px] font-normal leading-[20px] text-[#4c615a] md:text-[15px] md:leading-[23px] md:text-[#475569]">
                    {item.answer}
                  </p>
                </div>
                <div className="hidden h-px w-full bg-[#d6e4e0] md:block" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <ClosingCta topPadding={false} />
    </div>
  )
}
