import { ApapoMark, Icon } from '../icons/ApapoIcons'

const SEEDS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2
  const dist = 46 + (i % 3) * 10
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, color: i % 2 ? '#ecec45' : '#79b541', delay: (i % 4) * 40 }
})

/** The Apapo ring closes, the tick draws in, and seeds burst outward. Decorative. */
export function SuccessBurst() {
  return (
    <div aria-hidden className="relative mx-auto grid size-24 place-items-center">
      <style>{`
        @keyframes apapo-seed-burst { 0% { transform: translate(0,0) scale(0.2); opacity: 0 } 30% { opacity: 1 } 100% { transform: translate(var(--x), var(--y)) scale(1); opacity: 0 } }
      `}</style>
      {SEEDS.map((s, i) => (
        <span
          key={i}
          className="absolute size-2 rounded-full motion-reduce:hidden"
          style={{
            background: s.color,
            ['--x' as string]: `${s.x}px`,
            ['--y' as string]: `${s.y}px`,
            animation: `apapo-seed-burst 900ms ${250 + s.delay}ms cubic-bezier(0.16,1,0.3,1) both`,
          }}
        />
      ))}
      <span className="animate-pop absolute inset-0 rounded-full bg-slate-950" />
      <ApapoMark className="animate-pop absolute inset-0 size-full p-1" spin />
      <span className="animate-pop relative grid size-14 place-items-center rounded-full bg-teal-700 text-white [animation-delay:150ms]">
        <Icon.Check className="size-7" draw />
      </span>
    </div>
  )
}
