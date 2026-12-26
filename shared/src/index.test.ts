import { describe, expect, it } from 'vitest'
import {
  ApiError,
  BANK_COLORS,
  CATEGORY_COLORS,
  CATEGORY_LABEL,
  DEMO_NUMBERS,
  DONUT_RADIUS,
  FALLBACK_BANK_COLORS,
  FONT_FAMILIES,
  REASON_TEXT,
  TYPE_ROLES,
  answerHabitQuestion,
  buildDonutSegments,
  categoryLabel,
  categorySlug,
  computeRunway,
  computeSpending,
  createRealApi,
  demoPayees,
  describeRecipient,
  formatKobo,
  ledgerToCsv,
  parseNairaToKobo,
  reasonText,
  timeAgo,
  toApiError,
} from './index.ts'

describe('@apapo/shared barrel exports', () => {
  it('re-exports all runtime API and domain utility symbols cleanly', () => {
    expect(typeof createRealApi).toBe('function')
    expect(typeof ApiError).toBe('function')
    expect(typeof toApiError).toBe('function')
    expect(typeof categoryLabel).toBe('function')
    expect(typeof categorySlug).toBe('function')
    expect(typeof reasonText).toBe('function')
    expect(CATEGORY_LABEL.food).toBe('Food & Dining')
    expect(REASON_TEXT.reported_by_multiple_people).toBeTruthy()
    expect(typeof formatKobo).toBe('function')
    expect(typeof parseNairaToKobo).toBe('function')
    expect(BANK_COLORS['Apex Bank']).toBe('#0f766e')
    expect(FALLBACK_BANK_COLORS.length).toBeGreaterThan(0)
    expect(DONUT_RADIUS).toBe(56)
    expect(typeof buildDonutSegments).toBe('function')
    expect(typeof computeRunway).toBe('function')
    expect(CATEGORY_COLORS.Transport).toBe('#2563eb')
    expect(typeof computeSpending).toBe('function')
    expect(typeof answerHabitQuestion).toBe('function')
    expect(typeof ledgerToCsv).toBe('function')
    expect(DEMO_NUMBERS.low).toBe('1000000001')
    expect(typeof demoPayees).toBe('function')
    expect(typeof describeRecipient).toBe('function')
    expect(typeof timeAgo).toBe('function')
    expect(FONT_FAMILIES.display).toBe('Bricolage Grotesque')
    expect(FONT_FAMILIES.sans).toBe('Plus Jakarta Sans')
    expect(Object.keys(TYPE_ROLES)).toEqual([
      'pageTitle',
      'sectionTitle',
      'mainFigure',
      'text',
      'support',
    ])
    for (const role of Object.values(TYPE_ROLES)) {
      expect(role.size).toBeGreaterThanOrEqual(13)
    }
  })
})
