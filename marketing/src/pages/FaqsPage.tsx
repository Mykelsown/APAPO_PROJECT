import { ClosingCta } from '../components/ClosingCta'

const FAQ_CATEGORIES = [
  {
    id: 'linking-banks',
    num: '01',
    eyebrow: 'CATEGORY 01',
    title: 'Linking banks',
    items: [
      {
        question: 'What can I see when I link accounts?',
        answer:
          'Apapo shows a combined balance, individual balances, and a single, filterable transaction feed across your linked accounts.',
      },
      {
        question: 'Can I disconnect a bank account?',
        answer:
          'Yes. Open Banking consent lasts 90 days. You can revoke it and disconnect a linked account at any time.',
      },
      {
        question: 'What if one of my banks is temporarily unavailable?',
        answer:
          'The account is marked unavailable, and its balance is left out of the combined total until Apapo can reach it again.',
      },
    ],
  },
  {
    id: 'payments-and-incoming-money',
    num: '02',
    eyebrow: 'CATEGORY 02',
    title: 'Payments and incoming money',
    items: [
      {
        question: 'How does Split-Pay work?',
        answer:
          'Apapo combines funds from several linked accounts into one payment. Review each bank’s share and fees, then confirm with your PIN.',
      },
      {
        question: 'What if part of a Split-Pay transfer fails?',
        answer:
          'Apapo reverses earlier debits. If a reversal doesn’t go through right away, Apapo holds the funds and retries it.',
      },
      {
        question: 'Which deposits can Split-Receive divide?',
        answer:
          'Only bank-confirmed credits received after you authorize a rule are eligible. You can route to up to five destinations; any remainder stays in your receiving account.',
      },
    ],
  },
  {
    id: 'identity-and-security',
    num: '03',
    eyebrow: 'CATEGORY 03',
    title: 'Identity and security',
    items: [
      {
        question: 'What do I need to get started?',
        answer:
          'Verify your phone number and your 11-digit BVN, then set a 4–6 digit security PIN.',
      },
      {
        question: 'Can I control how much money moves each day?',
        answer:
          'Yes. Set a daily transfer limit shared across Split-Pay and Split-Receive in the Security Center. Changing it requires your PIN.',
      },
      {
        question: 'What if someone asks me to return a transfer I can’t verify?',
        answer:
          'Avoid sending money back yourself. Scam Shield warns you when a refund appears to match an unverified credit and shows how to request a reversal through your bank.',
      },
    ],
  },
] as const

export function FaqsPage() {
  return (
    <div className="w-full bg-[#f8fafc]">
      {/* Hero */}
      <section className="w-full bg-[#042f2e]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[24px] px-[20px] py-[28px] lg:flex-row lg:items-center lg:justify-between lg:px-[80px] lg:py-[57px]">
          <div className="flex w-full flex-col items-start gap-[14px] lg:w-[676px] lg:gap-[16px]">
            <span className="inline-flex rounded-[18px] bg-[#164642] px-[12px] py-[7px] text-[11px] font-bold leading-[15px] tracking-[0.99px] text-[#c7f9dc]">
              FAQS
            </span>
            <h1 className="text-[44px] font-bold leading-[48px] tracking-[-2.2px] lg:text-[66px] lg:leading-[76px] lg:tracking-[-3.3px]">
              <span className="block text-white">Answers before</span>
              <span className="block text-[#c7f9dc]">you get started.</span>
            </h1>
            <p className="max-w-[510px] text-[15px] font-normal leading-[23px] text-[#d8eae5] lg:text-[19px] lg:leading-[29px]">
              What to expect when you link a bank, make a payment, or set rules for incoming money.
            </p>
          </div>

          {/* In This Guide */}
          <nav
            aria-label="FAQ categories"
            className="flex w-full shrink-0 flex-col gap-[16px] rounded-[20px] border border-[#2f5b55] bg-[#0b3b38] px-[20px] py-[20px] md:rounded-[25px] md:px-[28px] md:py-[25px] lg:w-[516px]"
          >
            <p className="text-[11px] font-bold leading-[16px] tracking-[1.1px] text-[#c7f9dc]">
              IN THIS GUIDE
            </p>
            {FAQ_CATEGORIES.map((category) => (
              <a
                key={category.id}
                href={`#${category.id}`}
                className="flex w-full items-start gap-[15px] rounded-[9px] border border-[#365f5a] bg-[#123f3b] p-[14px] transition-colors hover:border-[#c7f9dc]"
              >
                <span className="font-mono text-[13px] font-bold leading-[17px] text-[#c7f9dc]">
                  {category.num}
                </span>
                <span className="text-[15px] font-semibold leading-[21px] text-white md:text-[16px]">
                  {category.title}
                </span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* FAQ categories */}
      <section className="w-full bg-[#f8fafc]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[32px] px-[20px] py-[36px] md:gap-[48px] md:px-[80px] md:py-[66px]">
          {FAQ_CATEGORIES.map((category) => (
            <div
              key={category.id}
              id={category.id}
              className="flex scroll-mt-8 flex-col justify-between gap-[16px] lg:flex-row lg:items-start"
            >
              <div className="flex w-full flex-col gap-[9px] lg:w-[340px]">
                <p className="font-mono text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
                  {category.eyebrow}
                </p>
                <h2 className="text-[26px] font-bold leading-[32px] tracking-[-0.9px] text-[#042f2e] md:text-[31px] md:leading-[38px] md:tracking-[-1.24px]">
                  {category.title}
                </h2>
              </div>

              <div className="flex w-full flex-col rounded-[18px] border border-[#d6e4e0] bg-white px-[20px] py-[4px] md:px-[24px] md:py-[6px] lg:w-[818px]">
                {category.items.map((item, idx) => (
                  <div key={item.question} className="w-full">
                    {idx > 0 && <div className="h-px w-full bg-[#d6e4e0]" />}
                    <div className="flex flex-col gap-[7px] py-[17px]">
                      <h3 className="text-[16px] font-bold leading-[22px] tracking-[-0.18px] text-[#042f2e] md:text-[18px] md:leading-[24px]">
                        {item.question}
                      </h3>
                      <p className="text-[14px] font-normal leading-[21px] text-[#475569] md:text-[15px] md:leading-[23px]">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <ClosingCta topPadding={false} />
    </div>
  )
}
