import { View } from 'react-native'

export interface RibbonLeg {
  id: string
  share: number // 0..1 for active legs; 0 for inactive/unused
  active?: boolean
}

export const LEG_COLORS = ['#bdf1db', '#6ee0be', '#2da88e', '#f2b7a3'] as const

export function getLegColor(index: number): string {
  return LEG_COLORS[index % LEG_COLORS.length]
}

export function RibbonFlow({ legs }: { legs: RibbonLeg[] }) {
  if (legs.length === 0) return null
  const visible = legs.slice(0, 6)

  return (
    <View
      style={{
        width: '100%',
        height: 10,
        borderRadius: 999,
        flexDirection: 'row',
        gap: 3,
        overflow: 'hidden',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      }}
    >
      {visible.map((leg, idx) => {
        if (leg.active === false || leg.share <= 0) return null
        return (
          <View
            key={leg.id}
            testID={`ribbon-seg-${leg.id}`}
            style={{
              flex: Math.max(leg.share, 0.04),
              height: '100%',
              borderRadius: 999,
              backgroundColor: getLegColor(idx),
            }}
          />
        )
      })}
    </View>
  )
}
