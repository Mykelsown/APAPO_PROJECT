import { describe, expect, it } from 'vitest'
import type { FeedRow, ReconciliationResponse } from '../api/types.ts'
import { BANK_COLORS, DONUT_RADIUS, buildDonutSegments } from './donut.ts'
import { DEMO_NUMBERS, demoPayees, describeRecipient } from './demoPayees.ts'
import { answerHabitQuestion } from './habitAssistant.ts'
import { ledgerToCsv } from './ledgerCsv.ts'
import { computeRunway } from './runway.ts'
import { computeSpending, filterFeedByTimeRange } from './spendingStats.ts'
import { timeAgo } from './time.ts'

const NOW = new Date('2026-11-04T12:00:00Z').getTime()
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000).toISOString()

const row = (over: Partial<FeedRow>): FeedRow => ({
  bank_name: 'Access Bank',
  amount_kobo: -100_000,
  direction: 'outgoing',
  category: 'Food & Dining',
  verification: 'confirmed',
  counterparty: 'Mama Put Kitchen',
  created_at: daysAgo(1),
  ...over,
})

const FEED: FeedRow[] = [
  row({}),
  row({ amount_kobo: -300_000, category: 'Transport', counterparty: 'Bolt', bank_name: 'GTBank', created_at: daysAgo(3) }),
  row({ amount_kobo: -50_000, category: 'Bills', counterparty: 'IKEDC', created_at: daysAgo(10) }),
  row({ amount_kobo: 2_000_000, direction: 'incoming', category: 'Salary', counterparty: 'Northwind', created_at: daysAgo(2) }),
  row({ amount_kobo: -999_000, created_at: daysAgo(60) }), // outside the 30 day window
]

describe('computeSpending', () => {
  it('totals money in and out for the window and ignores older rows', () => {
    const s = computeSpending(FEED, '30d', 5_000_000, NOW)
    expect(s.totalInflowKobo).toBe(2_000_000)
    expect(s.totalOutflowKobo).toBe(450_000)
    expect(s.incomingCount).toBe(1)
    expect(s.outgoingCount).toBe(3)
    expect(s.netCashflowKobo).toBe(1_550_000)
    expect(s.savingsRate).toBe(78)
  })

  it('includes everything for "all" and narrows for 7 days', () => {
    expect(computeSpending(FEED, 'all', 0, NOW).totalOutflowKobo).toBe(450_000 + 999_000)
    expect(computeSpending(FEED, '7d', 0, NOW).totalOutflowKobo).toBe(400_000)
  })

  it('ranks categories and banks by spend and their shares add up', () => {
    const s = computeSpending(FEED, '30d', 0, NOW)
    expect(s.categoryStats.map((c) => c.category)).toEqual(['Transport', 'Food & Dining', 'Bills'])
    expect(s.categoryStats.reduce((sum, c) => sum + c.percent, 0)).toBeGreaterThanOrEqual(99)
    expect(s.bankComparisonStats[0].bankName).toBe('GTBank')
    expect(s.merchantStats[0].merchant).toBe('Bolt')
  })

  it('spots recurring bills and builds a 14 day series that holds every outgoing payment', () => {
    const s = computeSpending(FEED, '30d', 0, NOW)
    expect(s.recurringCharges.map((r) => r.name)).toContain('IKEDC')
    expect(s.dailySeries.series).toHaveLength(14)
    expect(s.dailySeries.series.reduce((sum, d) => sum + d.amountKobo, 0)).toBe(450_000)
  })

  it('is a pure function of its inputs', () => {
    expect(computeSpending(FEED, '30d', 1, NOW)).toEqual(computeSpending(FEED, '30d', 1, NOW))
  })

  it('classifies positive outgoing rows as outgoing and skips >14-day-old expenses from today bucket', () => {
    const now = new Date('2026-11-15T12:00:00Z').getTime()
    const posOutgoing = computeSpending(
      [
        row({ amount_kobo: 50_000, direction: 'outgoing', created_at: '2026-11-14T10:00:00Z' }),
        row({ amount_kobo: -75_000, direction: 'outgoing', category: 'Transport', created_at: '2026-10-25T10:00:00Z' }),
      ],
      '30d',
      100_000,
      now,
    )
    expect(posOutgoing.totalInflowKobo).toBe(0)
    expect(posOutgoing.totalOutflowKobo).toBe(125_000)
    expect(posOutgoing.outgoingCount).toBe(2)
    expect(posOutgoing.dailySeries.series[13].amountKobo).toBe(0)
  })

  it('does not divide by zero on an empty feed', () => {
    const s = computeSpending([], '30d', 0, NOW)
    expect(s.totalOutflowKobo).toBe(0)
    expect(s.runwayDays).toBe(999)
    expect(s.categoryStats).toEqual([])
  })
})

describe('answerHabitQuestion', () => {
  it('answers from the same numbers the charts show', () => {
    const s = computeSpending(FEED, '30d', 5_000_000, NOW)
    expect(answerHabitQuestion('Which bank is draining fastest?', s, 4)).toContain('GTBank')
    expect(answerHabitQuestion('What are my recurring bills?', s, 4)).toContain('IKEDC')
    expect(answerHabitQuestion('what are my bills', s, 2)).toContain('IKEDC')
    expect(answerHabitQuestion('whats my highest expense', s, 4)).toContain('Bolt')
    expect(answerHabitQuestion('who did i pay most', s, 4)).toContain('Bolt')
    expect(answerHabitQuestion('Can I afford 30k?', s, 4)).toContain('Yes, you can afford')
    expect(answerHabitQuestion('Can I spend ₦100,000?', s, 4)).toContain('cannot currently afford')
    expect(answerHabitQuestion('how does split-pay work?', s, 4)).toContain('Split-Pay debits multiple linked')
    expect(answerHabitQuestion('how much alert entered?', s, 4)).toContain('total consolidated inflow')
    expect(answerHabitQuestion('something unrelated', s, 4)).toContain('4 linked accounts')
  })

  it('handles zero linked accounts cleanly without falling back to 4', () => {
    const empty = computeSpending([], '30d', 0, NOW)
    expect(answerHabitQuestion('balance', empty, 0)).toContain('0 linked bank accounts')
    expect(answerHabitQuestion('Can I spend ₦1,000?', empty, 0)).toContain('0 linked accounts')
    expect(answerHabitQuestion('something unrelated', empty, 0)).toContain('0 linked accounts')
  })

  it('ignores non-safe overflow numbers and time phrases like "in 2 days"', () => {
    const s = computeSpending(FEED, '30d', 5_000_000, NOW)
    expect(() => answerHabitQuestion(`Can I afford 1${'0'.repeat(305)}m?`, s, 4)).not.toThrow()
    expect(answerHabitQuestion(`Can I afford 1${'0'.repeat(305)}m?`, s, 4)).toContain('Across all 4 linked accounts')

    const daysAns = answerHabitQuestion('Can I afford rent in 2 days?', s, 4)
    expect(daysAns).not.toContain('₦2.00')
    expect(daysAns).toContain('Across all 4 linked accounts')
  })
})

describe('computeRunway', () => {
  it('splits the balance into shares that add up to the total', () => {
    const r = computeRunway(32_850_000)
    expect(r.shares.reduce((sum, x) => sum + x.amountKobo, 0)).toBe(32_850_000)
    expect(r.runwayDays).toBeGreaterThan(0)
  })
})

describe('ledgerToCsv', () => {
  it('exports totals and one line per credit', () => {
    const rec: ReconciliationResponse = {
      totals: { credits: 1, credit_kobo: 10_000_000, sent_kobo: 5_000_000, held_kobo: 0, kept_kobo: 5_000_000, fees_kobo: 2_000 },
      credits: [
        {
          run_id: 'r1',
          credit_id: 'c1',
          received_at: '2026-11-04T10:00:00Z',
          amount_kobo: 10_000_000,
          run_state: 'settled',
          entries: [],
          sent_kobo: 5_000_000,
          held_kobo: 0,
          kept_kobo: 5_000_000,
          balanced: true,
        },
      ],
    }
    const csv = ledgerToCsv(rec, new Date('2026-11-04T12:00:00Z'))
    expect(csv).toContain('Total Inflow (NGN),100000.00')
    expect(csv).toContain('Platform Fees (NGN),20.00')
    expect(csv).toContain('r1,c1,2026-11-04T10:00:00Z,100000.00,settled,50000.00,50000.00,0.00,YES')
  })

  it('escapes RFC 4180 delimiters and neutralizes CSV formula injection', () => {
    const rec: ReconciliationResponse = {
      totals: { credits: 2, credit_kobo: 2_000, sent_kobo: 1_000, held_kobo: 0, kept_kobo: 1_000, fees_kobo: 0 },
      credits: [
        {
          run_id: '=CMD|" /C calc"!A0',
          credit_id: 'cred,with"comma\nandnewline',
          received_at: '+2026-11-04T10:00:00Z',
          amount_kobo: 1_000,
          run_state: 'settled',
          entries: [],
          sent_kobo: 500,
          held_kobo: 0,
          kept_kobo: 500,
          balanced: true,
        },
        {
          run_id: '-SUM(A1:A2)',
          credit_id: '@evil',
          received_at: '\t2026-11-04T10:00:00Z',
          amount_kobo: 1_000,
          run_state: 'settled',
          entries: [],
          sent_kobo: 500,
          held_kobo: 0,
          kept_kobo: 500,
          balanced: true,
        },
      ],
    }
    const csv = ledgerToCsv(rec, new Date('2026-11-04T12:00:00Z'))
    expect(csv).toContain(`"'=CMD|"" /C calc""!A0","cred,with""comma\nandnewline",'+2026-11-04T10:00:00Z,10.00`)
    expect(csv).toContain(`'-SUM(A1:A2),'@evil,'\t2026-11-04T10:00:00Z,10.00`)
  })
})

describe('buildDonutSegments', () => {
  it('computes contiguous dash segments around the circumference', () => {
    const segments = buildDonutSegments(
      [
        { name: 'Apex Bank', amountKobo: 75_000 },
        { name: 'Delta Trust Bank', amountKobo: 25_000 },
      ],
      DONUT_RADIUS,
    )
    const circumference = 2 * Math.PI * DONUT_RADIUS
    expect(segments).toHaveLength(2)
    expect(segments[0].strokeDashoffset).toBe(-0)
    expect(segments[0].strokeDasharray).toBe(`${0.75 * circumference} ${circumference}`)
    expect(segments[1].strokeDashoffset).toBeCloseTo(-0.75 * circumference, 6)
    expect(BANK_COLORS['Apex Bank']).toBe('#0f766e')
  })

  it('handles zero total without NaN', () => {
    const segments = buildDonutSegments([{ amountKobo: 0 }], 50)
    expect(segments[0].strokeDasharray).toContain('0 ')
  })
})

describe('demoPayees & describeRecipient', () => {
  it('returns real backend bank codes in real mode and mock codes in mock mode', () => {
    const real = demoPayees('real')
    const mock = demoPayees('mock')
    expect(real.map((d) => d.tier)).toEqual(['low', 'unknown', 'high'])
    expect(real[0].recipient.bank_code).toBe('apex')
    expect(real[1].recipient.bank_code).toBe('delta')
    expect(real[2].recipient.account_number).toBe(DEMO_NUMBERS.high)
    expect(mock[0].recipient.bank_code).toBe('access')
  })

  it('formats Apapo P2P and outside recipients cleanly', () => {
    expect(describeRecipient({ apapo_phone: '+2348098765432', masked_display_name: 'Bola A.' })).toBe(
      'Bola A. (+2348098765432)',
    )
    expect(describeRecipient({ apapo_phone: '+2348098765432' })).toBe('+2348098765432')
    expect(describeRecipient({ account_name: 'Ada Okafor', account_number: '1000000001' })).toBe('Ada Okafor (1000000001)')
    expect(describeRecipient({ account_number: '2000000001' })).toBe('2000000001')
  })
})

describe('timeAgo', () => {
  it('formats elapsed time labels cleanly', () => {
    expect(timeAgo(undefined)).toBe('')
    expect(timeAgo('invalid')).toBe('')
    expect(timeAgo(new Date(NOW_SAFE()).toISOString())).toBe('Just now')
    expect(timeAgo(new Date(NOW_SAFE() - 12 * 60_000).toISOString())).toBe('12 min ago')
    expect(timeAgo(new Date(NOW_SAFE() - 3 * 3_600_000).toISOString())).toBe('3 hr ago')
    expect(timeAgo(new Date(NOW_SAFE() - 24 * 3_600_000).toISOString())).toBe('Yesterday')
    expect(timeAgo(new Date(NOW_SAFE() - 5 * 86_400_000).toISOString())).toBe('5 days ago')
  })
})

function NOW_SAFE() {
  return Date.now()
}

describe('filterFeedByTimeRange', () => {
  it('excludes transactions older than 30 days while keeping recent and undated rows', () => {
    const undated = row({ id: 'undated', created_at: undefined })
    const result = filterFeedByTimeRange([...FEED, undated], '30d', NOW)
    expect(result.some((r) => r.amount_kobo === -999_000)).toBe(false)
    expect(result.some((r) => r.id === 'undated')).toBe(true)
    expect(result).toHaveLength(FEED.length)
  })
})
