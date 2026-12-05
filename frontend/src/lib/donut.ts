/** Apapo chart series: canary, leaf, dark cyan, sage, olive, brand green. Readable on light and dark. */
export const APAPO_SERIES = ['#ecec45', '#79b541', '#548687', '#c4e2a3', '#a6a61d', '#2b6e07']

export const BANK_COLORS: Record<string, string> = {
  'Access Bank': APAPO_SERIES[0],
  GTBank: APAPO_SERIES[1],
  'Zenith Bank': APAPO_SERIES[2],
  UBA: APAPO_SERIES[3],
  'Kuda Bank': APAPO_SERIES[4],
  'First Bank': APAPO_SERIES[5],
  'Apex Bank': APAPO_SERIES[0],
  'Delta Trust Bank': APAPO_SERIES[1],
  'Savanna Bank': APAPO_SERIES[2],
  'Harbor MFB': APAPO_SERIES[3],
}

export const FALLBACK_BANK_COLORS = APAPO_SERIES

export const DONUT_RADIUS = 56

/** Turns amounts into SVG stroke-dash slices that sit end to end around a circle. */
export function buildDonutSegments<T extends { amountKobo: number }>(items: T[], radius: number) {
  const circumference = 2 * Math.PI * radius
  const total = items.reduce((sum, item) => sum + item.amountKobo, 0) || 1
  let accumulated = 0
  return items.map((item) => {
    const sliceLength = (item.amountKobo / total) * circumference
    const slice = {
      ...item,
      radius,
      circumference,
      strokeDasharray: `${sliceLength} ${circumference}`,
      strokeDashoffset: -accumulated,
    }
    accumulated += sliceLength
    return slice
  })
}
