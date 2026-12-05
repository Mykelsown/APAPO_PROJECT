import { useEffect, useRef, useState } from 'react'

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
}

/** Counts from the last shown value to the new one with an ease out. Display only. */
export function useCountUp(target: number, duration = 1100): number {
  const [value, setValue] = useState(target)
  const from = useRef(0)
  const still = prefersReducedMotion() || typeof requestAnimationFrame === 'undefined'
  useEffect(() => {
    if (still) {
      from.current = target
      return
    }
    const start = performance.now()
    const begin = from.current
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 4)
      setValue(Math.round(begin + (target - begin) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, still])
  return still ? target : value
}

