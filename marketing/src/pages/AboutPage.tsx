import { ClosingCta } from '../components/ClosingCta'

const THREE_JOBS = [
  {
    num: '01',
    title: 'See your money',
    description: 'Balances and transactions across banks.',
  },
  {
    num: '02',
    title: 'Pay from your banks',
    description: 'Multiple balances, one payment.',
  },
  {
    num: '03',
    title: 'Route incoming money',
    description: 'Your rules for confirmed deposits.',
  },
] as const

const AUDIENCES = [
  {
    eyebrow: '01 / INDIVIDUALS',
    title: 'For everyday banking',
    description:
      'See what you have across your banks, pay from more than one balance when needed, and review your spending in one place.',
  },
  {
    eyebrow: '02 / SMALL BUSINESSES',
    title: 'For people running a business',
    description:
      'Pay suppliers from multiple accounts and set rules that direct confirmed incoming money toward costs such as salaries, taxes, or savings.',
  },
] as const

export function AboutPage() {
  return (
    <div className="w-full bg-white">
      {/* Hero */}
      <section className="w-full bg-[#042f2e]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[24px] px-[20px] py-[28px] lg:flex-row lg:items-center lg:justify-between lg:px-[80px] lg:py-[57px]">
          <div className="flex w-full flex-col items-start gap-[14px] lg:w-[676px] lg:gap-[16px]">
            <span className="inline-flex rounded-[18px] bg-[#164642] px-[12px] py-[7px] text-[11px] font-bold leading-[15px] tracking-[0.99px] text-[#c7f9dc]">
              ABOUT APAPO
            </span>
            <h1 className="text-[44px] font-bold leading-[48px] tracking-[-2.2px] lg:text-[66px] lg:leading-[76px] lg:tracking-[-3.3px]">
              <span className="block text-white">Built for life</span>
              <span className="block text-[#c7f9dc]">across banks.</span>
            </h1>
            <p className="max-w-[510px] text-[15px] font-normal leading-[23px] text-[#d8eae5] lg:text-[19px] lg:leading-[29px]">
              Apapo brings linked Nigerian bank accounts into one place so people and businesses can
              see their money and move it.
            </p>
          </div>

          {/* Meaning of Apapo */}
          <div className="flex w-full shrink-0 flex-col items-start gap-[14px] rounded-[20px] border border-[#2f5b55] bg-[#0b3b38] px-[22px] py-[22px] md:gap-[16px] md:rounded-[25px] md:px-[28px] md:py-[25px] lg:w-[516px]">
            <span className="inline-flex rounded-[18px] bg-[#c7f9dc] px-[12px] py-[7px] text-[11px] font-bold leading-[15px] tracking-[0.99px] text-[#042f2e]">
              A NAME WITH A PURPOSE
            </span>
            <p className="text-[52px] font-bold leading-[58px] tracking-[-3.2px] text-white md:text-[77px] md:leading-[88px] md:tracking-[-5.39px]">
              Apapo
            </p>
            <p className="text-[20px] font-semibold leading-[26px] tracking-[-0.4px] text-[#c7f9dc] md:text-[24px] md:leading-[32px] md:tracking-[-0.48px]">
              Yoruba for “combined.”
            </p>
            <p className="max-w-[405px] text-[15px] font-normal leading-[22px] text-[#d8eae5] md:text-[16px] md:leading-[24px]">
              Many bank accounts. One place to see and use them.
            </p>
          </div>
        </div>
      </section>

      {/* Why Apapo exists */}
      <section className="w-full bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[28px] px-[20px] py-[36px] lg:flex-row lg:items-center lg:justify-between lg:px-[80px] lg:py-[75px]">
          <div className="flex w-full flex-col gap-[13px] lg:w-[607px]">
            <p className="text-[11px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e] md:text-[12px]">
              WHY APAPO EXISTS
            </p>
            <h2 className="text-[32px] font-bold leading-[38px] tracking-[-1.3px] text-[#042f2e] md:text-[44px] md:leading-[54px] md:tracking-[-2.2px]">
              <span className="block">Money can be spread out.</span>
              <span className="block">Managing it shouldn’t be.</span>
            </h2>
            <p className="max-w-[550px] text-[15px] font-normal leading-[24px] text-[#475569] md:text-[17px] md:leading-[26px]">
              Your balances, deposits, and payments can sit in several banks. Seeing them together
              helps, but it doesn’t solve the work of moving money between them.
            </p>
            <p className="max-w-[550px] text-[15px] font-normal leading-[24px] text-[#475569] md:text-[17px] md:leading-[26px]">
              Apapo connects linked accounts through Open Banking so you can view balances, make a
              payment from more than one account, or set rules for where confirmed deposits go.
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-[11px] rounded-[22px] border border-[#d6e4e0] bg-[#eaf8f1] p-[20px] md:p-[24px] lg:w-[550px]">
            <p className="text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
              ONE APP, THREE JOBS
            </p>
            {THREE_JOBS.map((job) => (
              <div
                key={job.num}
                className="flex w-full items-start gap-[14px] rounded-[10px] border border-[#d6e4e0] bg-white px-[13px] py-[11px]"
              >
                <span className="font-mono text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
                  {job.num}
                </span>
                <div className="flex flex-col gap-[2px]">
                  <p className="text-[15px] font-bold leading-[20px] text-[#042f2e]">
                    {job.title}
                  </p>
                  <p className="text-[14px] font-normal leading-[19px] text-[#475569]">
                    {job.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who Apapo is for */}
      <section className="w-full bg-[#ddf4e9]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[22px] px-[20px] py-[36px] md:gap-[28px] md:px-[80px] md:py-[61px]">
          <div className="flex flex-col gap-[7px]">
            <p className="text-[11px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e] md:text-[12px]">
              WHO APAPO IS FOR
            </p>
            <h2 className="text-[32px] font-bold leading-[38px] tracking-[-1.3px] text-[#042f2e] md:text-[45px] md:leading-[55px] md:tracking-[-2.25px]">
              Built for how Nigerians bank.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
            {AUDIENCES.map((item) => (
              <article
                key={item.eyebrow}
                className="flex flex-col gap-[10px] rounded-[18px] border border-[#d6e4e0] bg-white px-[23px] py-[22px] md:min-h-[202px]"
              >
                <p className="font-mono text-[12px] font-bold leading-[16px] tracking-[1.2px] text-[#0f766e]">
                  {item.eyebrow}
                </p>
                <h3 className="text-[22px] font-bold leading-[28px] tracking-[-0.6px] text-[#042f2e] md:text-[26px] md:leading-[33px] md:tracking-[-0.78px]">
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
