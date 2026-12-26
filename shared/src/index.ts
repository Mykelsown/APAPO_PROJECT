export type * from './api/types.ts'
export { ApiError, toApiError } from './api/errors.ts'
export type { Api, ApiClientConfig, TokenStorage } from './api/client.ts'
export {
  CATEGORY_LABEL,
  REASON_TEXT,
  categoryLabel,
  categorySlug,
  createRealApi,
  reasonText,
} from './api/real.ts'
export { formatKobo, parseNairaToKobo } from './lib/money.ts'
export { BANK_COLORS, DONUT_RADIUS, FALLBACK_BANK_COLORS, buildDonutSegments } from './lib/donut.ts'
export { computeRunway } from './lib/runway.ts'
export type { RunwayShare } from './lib/runway.ts'
export { CATEGORY_COLORS, computeSpending, filterFeedByTimeRange } from './lib/spendingStats.ts'
export type {
  BankFlowStat,
  CategoryStat,
  DayBucket,
  ExpenseItem,
  MerchantStat,
  RecurringCharge,
  SpendingStats,
  TimeRange,
  WeekendSplit,
} from './lib/spendingStats.ts'
export { answerHabitQuestion } from './lib/habitAssistant.ts'
export { ledgerToCsv } from './lib/ledgerCsv.ts'
export { DEMO_NUMBERS, demoPayees, describeRecipient } from './lib/demoPayees.ts'
export type { DemoPayee } from './lib/demoPayees.ts'
export { timeAgo } from './lib/time.ts'
export { FONT_FAMILIES, TYPE_ROLES } from './theme/typography.ts'
export type { FontFamilyKey, TypeRole, TypeRoleKey } from './theme/typography.ts'
