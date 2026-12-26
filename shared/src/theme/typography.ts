export const FONT_FAMILIES = {
  display: 'Bricolage Grotesque',
  sans: 'Plus Jakarta Sans',
  mono: 'JetBrains Mono',
} as const

export type FontFamilyKey = keyof typeof FONT_FAMILIES

export interface TypeRole {
  readonly label: string
  readonly size: number
  readonly sizeDesktop?: number
  readonly lineHeight: number
  readonly weight: '400' | '600'
  readonly family: FontFamilyKey
  readonly tabularNums?: boolean
}

export const TYPE_ROLES = {
  pageTitle: {
    label: 'Page title',
    size: 32,
    sizeDesktop: 36,
    lineHeight: 1.15,
    weight: '600',
    family: 'display',
  },
  sectionTitle: {
    label: 'Section title',
    size: 20,
    lineHeight: 1.3,
    weight: '600',
    family: 'display',
  },
  mainFigure: {
    label: 'Main figure',
    size: 28,
    sizeDesktop: 32,
    lineHeight: 1.15,
    weight: '600',
    family: 'display',
    tabularNums: true,
  },
  text: {
    label: 'Text',
    size: 16,
    lineHeight: 1.5,
    weight: '400',
    family: 'sans',
  },
  support: {
    label: 'Support',
    size: 13,
    sizeDesktop: 14,
    lineHeight: 1.45,
    weight: '400',
    family: 'sans',
  },
} as const satisfies Record<string, TypeRole>

export type TypeRoleKey = keyof typeof TYPE_ROLES
