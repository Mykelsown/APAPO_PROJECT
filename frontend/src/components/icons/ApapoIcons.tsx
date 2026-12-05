import type { ReactNode, SVGProps } from 'react'
import { cx } from '../ui/cx'

/*
  Apapo glyphs: one hand drawn icon family for the whole app.
  Rules: 24 grid, 1.7 stroke, round ends, soft corners. Every glyph carries one "seed",
  a small accent (dot or short stroke) drawn in --icon-accent (canary by default). The seed
  is the Apapo signature: the one point where your money comes together.
  Several shapes come from home: the danfo bus, the market basket, the kolo savings pot,
  the domed banking hall.
*/

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  /** Strokes draw themselves in when the icon first appears. */
  draw?: boolean
  title?: string
}

function Glyph({ children, className, draw, title, strokeWidth = 1.7, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      className={cx('apapo-icon shrink-0', draw && 'icon-draw', className ?? 'size-4')}
      {...rest}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  )
}

/** Path with pathLength=1 so the draw-in animation works for any length. */
function P(props: SVGProps<SVGPathElement>) {
  return <path pathLength={1} {...props} />
}
/** The accent seed: a filled dot in the accent colour. */
function Seed({ cx: x, cy: y, r = 1.6 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} className="apapo-seed" stroke="none" />
}
/** An accent stroke. */
function AccPath(props: SVGProps<SVGPathElement>) {
  return <path pathLength={1} className="apapo-seed-stroke" {...props} />
}

type G = (p: IconProps) => ReactNode

export const Icon = {
  /** Ile: a compound roof and arched door, with the sun as the seed. */
  Home: ((p) => (
    <Glyph {...p}>
      <P d="M3.5 11.2 12 4.5l8.5 6.7" />
      <P d="M5.5 10v8.3a1.7 1.7 0 0 0 1.7 1.7h9.6a1.7 1.7 0 0 0 1.7-1.7V10" />
      <P d="M10 20v-3.4a2 2 0 0 1 4 0V20" />
      <Seed cx={19.3} cy={4.6} r={1.5} />
    </Glyph>
  )) as G,

  /** Split-Pay: three of your accounts flow together into one payment. */
  SplitPay: ((p) => (
    <Glyph {...p}>
      <P d="M3 6c4 0 5.5 6 9 6" />
      <P d="M3 12h9" />
      <P d="M3 18c4 0 5.5-6 9-6" />
      <P d="M12 12h8.5" />
      <P d="m17.5 9 3 3-3 3" />
      <Seed cx={12} cy={12} r={1.9} />
    </Glyph>
  )) as G,

  /** Split-Receive: one credit fans out into your accounts. */
  SplitReceive: ((p) => (
    <Glyph {...p}>
      <P d="M3 12h8" />
      <P d="M11 12c3.5 0 5-6 9-6" />
      <P d="M11 12h9" />
      <P d="M11 12c3.5 0 5 6 9 6" />
      <P d="m18 4 2 2-2 2" />
      <Seed cx={11} cy={12} r={1.9} />
    </Glyph>
  )) as G,

  /** Insights: three pill bars, the tallest crowned by the seed. */
  Insights: ((p) => (
    <Glyph {...p}>
      <rect x="3.5" y="12" width="4" height="8.5" rx="2" pathLength={1} />
      <rect x="10" y="8" width="4" height="12.5" rx="2" pathLength={1} />
      <rect x="16.5" y="10.5" width="4" height="10" rx="2" pathLength={1} />
      <Seed cx={12} cy={4.2} r={1.6} />
    </Glyph>
  )) as G,

  /** Banking hall: a dome over three columns. */
  Bank: ((p) => (
    <Glyph {...p}>
      <P d="M4 10.5a8 6 0 0 1 16 0Z" />
      <P d="M6.5 13v5M12 13v5M17.5 13v5" />
      <P d="M3.5 20.5h17" />
      <Seed cx={12} cy={8} r={1.4} />
    </Glyph>
  )) as G,

  /** Shield with an adire ring inside. */
  Shield: ((p) => (
    <Glyph {...p}>
      <P d="M12 3.2 19 6v5.3c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6Z" />
      <circle cx="12" cy="11.5" r="3.4" pathLength={1} />
      <Seed cx={12} cy={11.5} r={1.3} />
    </Glyph>
  )) as G,

  Eye: ((p) => (
    <Glyph {...p}>
      <P d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3.6" pathLength={1} />
      <Seed cx={12} cy={12} r={1.4} />
    </Glyph>
  )) as G,

  EyeOff: ((p) => (
    <Glyph {...p}>
      <P d="M6.2 7.4C3.9 9.2 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.5-.6 4.9-1.5M9.6 5.8c.8-.2 1.6-.3 2.4-.3 6 0 9.5 6.5 9.5 6.5s-.9 1.6-2.5 3.3" />
      <P d="M9.6 9.7a3.6 3.6 0 0 0 4.9 4.9" />
      <AccPath d="M3.5 3.5l17 17" />
    </Glyph>
  )) as G,

  Sun: ((p) => (
    <Glyph {...p}>
      <circle cx="12" cy="12" r="4.2" pathLength={1} />
      <P d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2" />
      <Seed cx={5.6} cy={5.6} r={1.1} />
      <Seed cx={18.4} cy={5.6} r={1.1} />
      <Seed cx={5.6} cy={18.4} r={1.1} />
      <Seed cx={18.4} cy={18.4} r={1.1} />
    </Glyph>
  )) as G,

  Moon: ((p) => (
    <Glyph {...p}>
      <P d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z" />
      <Seed cx={17.5} cy={5.5} r={1.5} />
    </Glyph>
  )) as G,

  Sync: ((p) => (
    <Glyph {...p}>
      <P d="M19.5 10a7.7 7.7 0 0 0-14-2.4" />
      <P d="M4.5 14a7.7 7.7 0 0 0 14 2.4" />
      <P d="M5 3.8v4h4M19 20.2v-4h-4" />
      <Seed cx={12} cy={12} r={1.6} />
    </Glyph>
  )) as G,

  ChevronLeft: ((p) => (
    <Glyph strokeWidth={2.1} {...p}>
      <P d="M14.5 6 8.5 12l6 6" />
    </Glyph>
  )) as G,

  ChevronRight: ((p) => (
    <Glyph strokeWidth={2.1} {...p}>
      <P d="m9.5 6 6 6-6 6" />
    </Glyph>
  )) as G,

  /** Arrow that leans forward, used on primary calls to action. */
  ArrowUpRight: ((p) => (
    <Glyph strokeWidth={2} {...p}>
      <P d="M6.5 17.5 17 7" />
      <P d="M8.5 6.5H17.5V15.5" />
      <Seed cx={5.5} cy={18.5} r={1.4} />
    </Glyph>
  )) as G,

  ArrowDown: ((p) => (
    <Glyph strokeWidth={2} {...p}>
      <P d="M12 3.5v15" />
      <P d="m6.5 13 5.5 5.5 5.5-5.5" />
      <Seed cx={12} cy={21.2} r={1.2} />
    </Glyph>
  )) as G,

  Flip: ((p) => (
    <Glyph {...p}>
      <rect x="3.5" y="7" width="12" height="8.5" rx="2" pathLength={1} />
      <P d="M18 9.5a6 6 0 0 1-1 9.3" />
      <P d="m14.8 17.6 2.3 1.4-1.2 2.3" />
      <Seed cx={6.8} cy={11.3} r={1.2} />
    </Glyph>
  )) as G,

  Contactless: ((p) => (
    <Glyph {...p}>
      <P d="M9 8.5a5 5 0 0 1 0 7" />
      <P d="M12.5 6a8.5 8.5 0 0 1 0 12" />
      <P d="M16 3.5a12 12 0 0 1 0 17" />
      <Seed cx={5.5} cy={12} r={1.6} />
    </Glyph>
  )) as G,

  Download: ((p) => (
    <Glyph {...p}>
      <P d="M12 3.5v11" />
      <P d="m7.5 10 4.5 4.5 4.5-4.5" />
      <P d="M4 15.5v2.3A2.7 2.7 0 0 0 6.7 20.5h10.6a2.7 2.7 0 0 0 2.7-2.7v-2.3" />
      <Seed cx={12} cy={17.6} r={1.1} />
    </Glyph>
  )) as G,

  Copy: ((p) => (
    <Glyph {...p}>
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="3" pathLength={1} />
      <P d="M15.5 8.5V6.5a2.5 2.5 0 0 0-2.5-2.5H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2" />
      <Seed cx={14.25} cy={14.25} r={1.3} />
    </Glyph>
  )) as G,

  Search: ((p) => (
    <Glyph {...p}>
      <circle cx="10.5" cy="10.5" r="6.5" pathLength={1} />
      <P d="m15.5 15.5 5 5" />
      <AccPath d="M7.6 9a3.2 3.2 0 0 1 2.4-1.8" />
    </Glyph>
  )) as G,

  Close: ((p) => (
    <Glyph strokeWidth={2} {...p}>
      <P d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />
    </Glyph>
  )) as G,

  Warning: ((p) => (
    <Glyph {...p}>
      <P d="M10.3 4.4a2 2 0 0 1 3.4 0l7.4 12.8a2 2 0 0 1-1.7 3H4.6a2 2 0 0 1-1.7-3Z" />
      <P d="M12 9.5v4" />
      <Seed cx={12} cy={16.6} r={1.3} />
    </Glyph>
  )) as G,

  Check: ((p) => (
    <Glyph strokeWidth={2.2} {...p}>
      <P d="m5 12.5 4.5 4.5L19 7.5" />
    </Glyph>
  )) as G,

  CheckCircle: ((p) => (
    <Glyph {...p}>
      <circle cx="12" cy="12" r="8.5" pathLength={1} />
      <P d="m8.3 12.2 2.5 2.5 5-5.2" />
    </Glyph>
  )) as G,

  /** A signal that keeps breaking: unstable network. */
  Signal: ((p) => (
    <Glyph {...p}>
      <P d="M8.6 15.2a5 5 0 0 1 6.8 0" />
      <P d="M5.6 12a9.2 9.2 0 0 1 5-2.5M13.4 9.5a9.2 9.2 0 0 1 5 2.5" />
      <P d="M2.8 8.8a13.3 13.3 0 0 1 18.4 0" strokeDasharray="2.5 2" />
      <Seed cx={12} cy={18.6} r={1.5} />
    </Glyph>
  )) as G,

  /** Trend line climbing to the seed. */
  Trend: ((p) => (
    <Glyph {...p}>
      <P d="M3 17.5 8.5 12l3.5 3.5L19 8.5" />
      <P d="M3 20.5h18" />
      <Seed cx={19.6} cy={7.9} r={1.8} />
    </Glyph>
  )) as G,

  /** Speech bubble for the habits assistant. */
  Chat: ((p) => (
    <Glyph {...p}>
      <P d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5Z" />
      <circle cx="8.5" cy="10.5" r=".9" fill="currentColor" stroke="none" />
      <Seed cx={12} cy={10.5} r={1.2} />
      <circle cx="15.5" cy="10.5" r=".9" fill="currentColor" stroke="none" />
    </Glyph>
  )) as G,

  /** A naira coin for income. */
  Naira: ((p) => (
    <Glyph {...p}>
      <circle cx="12" cy="12" r="8.5" pathLength={1} />
      <P d="M9 16.5v-9l6 9v-9" />
      <AccPath d="M7.3 11h9.4M7.3 13.2h9.4" />
    </Glyph>
  )) as G,

  /** A bowl with steam for food. */
  Bowl: ((p) => (
    <Glyph {...p}>
      <P d="M3.5 12.5h17a8.5 7 0 0 1-17 0Z" />
      <P d="M9 9c-.8-1 .8-2 0-3.3M13 9c-.8-1 .8-2 0-3.3" />
      <Seed cx={17} cy={7} r={1.4} />
    </Glyph>
  )) as G,

  /** Danfo: the yellow Lagos bus, for transport. */
  Danfo: ((p) => (
    <Glyph {...p}>
      <P d="M3 15.5V8.5A2.5 2.5 0 0 1 5.5 6h10.3a2.5 2.5 0 0 1 2 1l2.4 3.3a2.5 2.5 0 0 1 .5 1.5v3.7a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 15.5Z" />
      <P d="M3 10.5h17" />
      <AccPath d="M3.3 13.3h16.8" strokeWidth={2.2} />
      <circle cx="7.5" cy="17" r="1.8" pathLength={1} />
      <circle cx="16" cy="17" r="1.8" pathLength={1} />
    </Glyph>
  )) as G,

  /** A bulb with a bolt for bills and utilities. */
  Bulb: ((p) => (
    <Glyph {...p}>
      <P d="M9 17.5h6M10 20.5h4" />
      <P d="M8.5 15a6.5 6.5 0 1 1 7 0" />
      <AccPath d="m12.6 7.5-2 3.3h3l-2 3.2" />
    </Glyph>
  )) as G,

  /** A woven market basket for shopping. */
  Basket: ((p) => (
    <Glyph {...p}>
      <P d="M3.5 10h17l-1.6 8.3a2 2 0 0 1-2 1.7H7.1a2 2 0 0 1-2-1.7Z" />
      <P d="M8 10a4 4 0 0 1 8 0" />
      <P d="M9 13.5v3M12 13.5v3M15 13.5v3" />
      <Seed cx={12} cy={6.2} r={1.3} />
    </Glyph>
  )) as G,

  /** Two arrows passing each other: a transfer. */
  Transfer: ((p) => (
    <Glyph {...p}>
      <P d="M4 8.5h14.5M15 5l3.5 3.5L15 12" />
      <P d="M20 15.5H5.5M9 12l-3.5 3.5L9 19" />
      <Seed cx={4} cy={8.5} r={1.3} />
    </Glyph>
  )) as G,

  /** A loop between two of your own accounts. */
  Loop: ((p) => (
    <Glyph {...p}>
      <P d="M7 7.5h8.5a4.5 4.5 0 0 1 0 9H13" />
      <P d="M17 16.5H8.5a4.5 4.5 0 0 1 0-9H11" />
      <P d="m13.5 14 -2.3 2.5 2.3 2.5" />
      <Seed cx={12} cy={12} r={1.4} />
    </Glyph>
  )) as G,

  /** Kolo: the clay savings pot, for runway and savings. */
  Kolo: ((p) => (
    <Glyph {...p}>
      <P d="M8 5.5h8M9 5.5c-3.5 1.5-5.5 4.6-5.5 8 0 4 3.8 7 8.5 7s8.5-3 8.5-7c0-3.4-2-6.5-5.5-8" />
      <AccPath d="M10.5 5.5h3" strokeWidth={2.4} />
      <P d="M7.5 13.5c1.2 1.6 2.8 2.4 4.5 2.4s3.3-.8 4.5-2.4" />
    </Glyph>
  )) as G,

  Plus: ((p) => (
    <Glyph strokeWidth={2} {...p}>
      <P d="M12 5v14M5 12h14" />
    </Glyph>
  )) as G,

  /** A door with an arrow leaving it. */
  Logout: ((p) => (
    <Glyph {...p}>
      <P d="M13.5 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h6.5" />
      <P d="M11 12h9.5M17.5 9l3 3-3 3" />
      <Seed cx={8.5} cy={12} r={1.2} />
    </Glyph>
  )) as G,

  /** Four point spark, used for the demo and smart features. */
  Spark: ((p) => (
    <Glyph {...p}>
      <P d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z" />
      <Seed cx={19} cy={19} r={1.6} />
    </Glyph>
  )) as G,

  Lock: ((p) => (
    <Glyph {...p}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="3" pathLength={1} />
      <P d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <Seed cx={12} cy={15.5} r={1.5} />
    </Glyph>
  )) as G,

  Backspace: ((p) => (
    <Glyph {...p}>
      <P d="M8.3 5.5H19a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H8.3a1.5 1.5 0 0 1-1.1-.5L2.8 12l4.4-6a1.5 1.5 0 0 1 1.1-.5Z" />
      <P d="m11 9.5 5 5M16 9.5l-5 5" />
    </Glyph>
  )) as G,
}

/**
 * The Apapo mark: four arcs (your banks) closing into one ring around the seed.
 * apapọ̀ in Yoruba means the total, everything together.
 */
export function ApapoMark({ className, spin }: { className?: string; spin?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cx('shrink-0', className ?? 'size-8')}>
      <g className={cx('origin-center', spin && 'animate-orbit')} style={{ transformBox: 'fill-box' }} fill="none" strokeWidth="3.6" strokeLinecap="round">
        <path d="M16 4.5a11.5 11.5 0 0 1 10.2 6.2" stroke="#ecec45" />
        <path d="M27.4 15a11.5 11.5 0 0 1-5.1 10.7" stroke="#9dcd6c" />
        <path d="M18 27.3A11.5 11.5 0 0 1 5.4 20.5" stroke="#ecec45" />
        <path d="M4.6 16.4A11.5 11.5 0 0 1 12 5.1" stroke="#9dcd6c" />
      </g>
      <circle cx="16" cy="16" r="4.2" fill="#ecec45" />
    </svg>
  )
}
