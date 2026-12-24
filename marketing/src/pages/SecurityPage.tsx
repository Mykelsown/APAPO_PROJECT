import { ClosingCta } from '../components/ClosingCta'

const SECURITY_CENTER_ROWS = [
  {
    title: 'Bank consent',
    badge: 'Revocable',
    description: 'Choose what your linked banks share.',
  },
  {
    title: 'Transfer limits',
    badge: 'PIN required',
    description: 'Set a daily cap for outgoing transfers.',
  },
  {
    title: 'Active sessions',
    badge: 'In your control',
    description: 'See signed-in devices and sign out everywhere.',
  },
] as const

const SECURITY_CONTROLS = [
  {
    eyebrow: '01 / BANK ACCESS',
    title: 'Bank consent',
    description:
      'Choose which banks to link and what data to share. Consent lasts 90 days and can be revoked anytime.',
  },
  {
    eyebrow: '02 / IDENTITY',
    title: 'Phone and BVN',
    description:
      'Verify your phone number and your 11-digit BVN when you sign up. Apapo stores the BVN only as a cryptographic hash.',
  },
  {
    eyebrow: '03 / CONFIRMATION',
    title: 'Security PIN',
    description:
      'Use your 4–6 digit PIN to confirm payments, save Split-Receive rules, and change your daily transfer limit.',
  },
  {
    eyebrow: '04 / LIMITS',
    title: 'Daily transfer cap',
    description:
      'Set a single daily limit that covers outgoing Split-Pay and Split-Receive transfers.',
  },
  {
    eyebrow: '05 / DEVICES',
    title: 'Active sessions',
    description:
      'Review signed-in devices and use “Sign out everywhere” when you need to end every session.',
  },
  {
    eyebrow: '06 / HISTORY',
    title: 'Audit log',
    description:
      'Review a record of account links, consents, payments, limit changes, and sign-outs.',
  },
] as const

const ATTENTION_SCENARIOS = [
  {
    eyebrow: '01 / SPLIT-PAY',
    title: 'If a payment step fails',
    description:
      'Apapo reverses earlier debits. If a reversal doesn’t go through right away, Apapo holds the funds and retries it.',
  },
  {
    eyebrow: '02 / SAFE SEND',
    title: 'If a recipient looks unusual',
    description:
      'Apapo flags signals such as a name mismatch or possible duplicate so you can review before continuing.',
  },
  {
    eyebrow: '03 / SCAM SHIELD',
    title: 'If a credit is unverified',
    description:
      'Apapo warns you before returning money from an unverified credit and explains how to request a bank reversal.',
  },
] as const

export function SecurityPage() {
  return (
    <div className="w-full bg-white">
      {/* Hero */}
      <section className="w-full bg-[#042f2e]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[24px] px-[20px] py-[28px] lg:flex-row lg:items-center lg:justify-between lg:px-[80px] lg:py-[57px]">
          <div className="flex w-full flex-col items-start gap-[14px] lg:w-[676px] lg:gap-[16px]">
            <span className="inline-flex rounded-[18px] bg-[#164642] px-[12px] py-[7px] text-[11px] font-bold leading-[15px] tracking-[0.99px] text-[#c7f9dc]">
              SECURITY
            </span>
            <h1 className="text-[44px] font-bold leading-[48px] tracking-[-2.2px] lg:text-[66px] lg:leading-[76px] lg:tracking-[-3.3px]">
              <span className="block text-white">You decide what’s</span>
              <span className="block text-[#c7f9dc]">connected.</span>
            </h1>
            <p className="max-w-[510px] text-[15px] font-normal leading-[23px] text-[#d8eae5] lg:text-[19px] lg:leading-[29px]">
              Control which accounts Apapo can access, what it can do, and how much can move each
              day.
            </p>
          </div>

          {/* Security Center preview */}
          <div className="flex w-full shrink-0 flex-col gap-[16px] rounded-[20px] border border-[#2f5b55] bg-[#0b3b38] px-[20px] py-[20px] md:rounded-[25px] md:px-[28px] md:py-[25px] lg:w-[516px]">
            <div className="flex w-full items-center justify-between gap-2">
              <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.5px] text-white md:text-[23px] md:leading-[29px] md:tracking-[-0.69px]">
                Security Center
              </h2>
              <span className="inline-flex rounded-[18px] bg-[#c7f9dc] px-[12px] py-[7px] text-[11px] font-bold leading-[15px] tracking-[0.99px] text-[#042f2e]">
                PRODUCT PREVIEW
              </span>
            </div>

            {SECURITY_CENTER_ROWS.map((row) => (
              <div
                key={row.title}
                className="flex w-full flex-col gap-[5px] rounded-[10px] border border-[#365f5a] bg-[#123f3b] px-[14px] py-[11px]"
              >
                <div className="flex w-full items-start justify-between gap-2 font-semibold">
                  <span className="text-[14px] leading-[18px] text-white">{row.title}</span>
                  <span className="text-[12px] leading-[16px] text-[#c7f9dc]">{row.badge}</span>
                </div>
                <p className="text-[13px] font-normal leading-[17px] text-[#d8eae5]">
                  {row.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Controls and safeguards */}
      <section className="w-full bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[22px] px-[20px] py-[36px] md:gap-[27px] md:px-[80px] md:py-[70px]">
          <div className="flex flex-col justify-between gap-[14px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[8px]">
              <p className="text-[11px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e] md:text-[12px]">
                SECURITY CONTROLS
              </p>
              <h2 className="text-[32px] font-bold leading-[36px] tracking-[-1.3px] text-[#042f2e] md:text-[45px] md:leading-[54px] md:tracking-[-2.25px]">
                What you can control.
              </h2>
            </div>
            <p className="max-w-[392px] text-[15px] font-normal leading-[23px] text-[#475569] md:text-[17px] md:leading-[25px]">
              Security settings are built around clear consent, confirmation, and a record of what
              changed.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
            {SECURITY_CONTROLS.map((item) => (
              <article
                key={item.eyebrow}
                className="flex flex-col gap-[11px] rounded-[18px] border border-[#d6e4e0] bg-[#f5faf8] px-[24px] py-[23px] md:min-h-[188px]"
              >
                <p className="font-mono text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
                  {item.eyebrow}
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

      {/* When something needs attention */}
      <section className="w-full bg-[#ddf4e9]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[22px] px-[20px] py-[36px] md:gap-[27px] md:px-[80px] md:py-[58px]">
          <div className="flex flex-col justify-between gap-[14px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[8px]">
              <p className="text-[11px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e] md:text-[12px]">
                WHEN SOMETHING NEEDS ATTENTION
              </p>
              <h2 className="text-[32px] font-bold leading-[36px] tracking-[-1.3px] text-[#042f2e] md:text-[45px] md:leading-[54px] md:tracking-[-2.25px]">
                What happens next.
              </h2>
            </div>
            <p className="max-w-[392px] text-[15px] font-normal leading-[23px] text-[#475569] md:text-[17px] md:leading-[25px]">
              Know what Apapo does when a bank transfer or incoming credit needs a closer look.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
            {ATTENTION_SCENARIOS.map((item) => (
              <article
                key={item.eyebrow}
                className="flex flex-col gap-[11px] rounded-[18px] border border-[#d6e4e0] bg-white px-[24px] py-[23px] md:min-h-[204px]"
              >
                <p className="font-mono text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
                  {item.eyebrow}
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
