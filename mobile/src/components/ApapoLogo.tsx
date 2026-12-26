import { StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '../context/ThemeContext.tsx'
import { FONTS } from '../theme/tokens.ts'

interface ApapoLogoProps {
  variant?: 'onDark' | 'onLight'
  size?: 'auth' | 'workspace'
}

export function ApapoLogo({ variant = 'onLight', size = 'workspace' }: ApapoLogoProps) {
  const { tokens } = useTheme()
  const isDarkBg = variant === 'onDark'
  const stroke = isDarkBg ? tokens.logoDarkStroke : tokens.logoLightStroke
  const textColor = isDarkBg ? '#ffffff' : tokens.ink
  const iconSize = size === 'auth' ? 22.8 : 23.4
  const fontSize = size === 'auth' ? 22.8 : 23.4
  const lineHeight = size === 'auth' ? 28.88 : 29.64
  const letterSpacing = size === 'auth' ? -1.14 : -1.17
  const gap = size === 'auth' ? 6.08 : 6.24

  return (
    <View style={[styles.row, { gap }]} accessibilityLabel="Apapo">
      <Svg width={iconSize} height={iconSize} viewBox="0 0 30 30" fill="none">
        <Path
          d="M2.5 12.5H8.75L17.5 3.75H26.25M2.5 21.25H12.5L21.25 12.5H27.5M12.5 26.25H21.25L27.5 20"
          stroke={stroke}
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <Text
        style={{
          fontFamily: FONTS.semibold,
          fontSize,
          lineHeight,
          letterSpacing,
          color: textColor,
        }}
      >
        apapo
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
})
