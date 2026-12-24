import { ArrowRightIcon } from './Icons'

interface ClosingCtaProps {
  topPadding?: boolean
}

const ORBIT_SIZES = [
  { size: 263, top: 43.5, offset: -46.5 },
  { size: 340, top: 5, offset: -85 },
  { size: 417, top: -33.5, offset: -123.5 },
  { size: 494, top: -72, offset: -162 },
] as const

export function ClosingCta({ topPadding = true }: ClosingCtaProps) {
  return (
    <section
      className={`w-full bg-[#f8fafc] md:px-[80px] md:pb-[64px] ${
        topPadding ? 'md:pt-[60px]' : 'md:pt-0'
      }`}
    >
      <div className="mx-auto w-full max-w-[1280px]">
        <div className="relative flex w-full flex-col items-start gap-[13px] overflow-hidden bg-[#042f2e] px-[22px] pb-[28px] pt-[27px] text-left md:items-center md:gap-[16px] md:rounded-[26px] md:px-[42px] md:py-[54px] md:text-center">
          {/* Concentric corner orbits (desktop) */}
          <div aria-hidden="true" className="pointer-events-none hidden md:block">
            {ORBIT_SIZES.map((orbit) => (
              <svg
                key={`left-${orbit.size}`}
                viewBox={`0 0 ${orbit.size} ${orbit.size}`}
                fill="none"
                style={{
                  width: orbit.size,
                  height: orbit.size,
                  top: orbit.top,
                  left: orbit.offset,
                }}
                className="absolute"
              >
                <circle
                  cx={orbit.size / 2}
                  cy={orbit.size / 2}
                  r={orbit.size / 2 - 0.5}
                  stroke="#20504A"
                />
              </svg>
            ))}
            {ORBIT_SIZES.map((orbit) => (
              <svg
                key={`right-${orbit.size}`}
                viewBox={`0 0 ${orbit.size} ${orbit.size}`}
                fill="none"
                style={{
                  width: orbit.size,
                  height: orbit.size,
                  top: orbit.top,
                  right: orbit.offset,
                }}
                className="absolute"
              >
                <circle
                  cx={orbit.size / 2}
                  cy={orbit.size / 2}
                  r={orbit.size / 2 - 0.5}
                  stroke="#20504A"
                />
              </svg>
            ))}
          </div>

          <p className="relative text-[10px] font-bold leading-[15px] tracking-[1.15px] text-[#bdf1db] md:text-[12px] md:tracking-[1.44px] md:text-[#c7f9dc]">
            GET STARTED
          </p>
          <h2 className="relative text-[32px] font-bold leading-[37px] tracking-[-1.1px] text-white md:text-[57px] md:leading-[62px] md:tracking-[-2.85px]">
            Bring your banks together.
          </h2>
          <p className="relative text-[14px] font-normal leading-[21px] text-[#c5e6d9] md:text-[17px] md:text-[#d8e8e4]">
            Verify your phone and BVN, then set a security PIN.
          </p>
          <a
            href="/onboarding"
            className="relative inline-flex items-center justify-center gap-[8px] rounded-[24px] bg-[#bdf1db] px-[15px] py-[11px] text-[13px] font-semibold leading-[20px] text-[#042f2e] transition-colors hover:bg-[#c7f9dc] md:gap-[12px] md:rounded-[28px] md:bg-[#c7f9dc] md:px-[20px] md:py-[14px] md:text-[15px] md:leading-[19px] md:hover:bg-[#bdf1db]"
          >
            <span>Get started</span>
            <ArrowRightIcon className="hidden size-[17px] text-[#042f2e] md:block" />
            <span aria-hidden="true" className="md:hidden">
              →
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}
