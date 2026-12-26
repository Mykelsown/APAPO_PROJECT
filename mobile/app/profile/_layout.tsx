import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack, usePathname, useRouter } from 'expo-router'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { FONTS } from '../../src/theme/tokens.ts'

export default function ProfileLayout() {
  const { tokens } = useTheme()
  const router = useRouter()
  const pathname = usePathname()
  const isRoot = pathname === '/profile' || pathname === '/profile/'

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: tokens.canvas }]} edges={['top']}>
      <View style={[styles.topBar, { borderBottomColor: tokens.borderCard, backgroundColor: tokens.canvas }]}>
        <Pressable
          testID="profile-back-btn"
          accessibilityRole="button"
          onPress={() => (isRoot || !router.canGoBack() ? router.dismissTo('/(workspace)') : router.back())}
          hitSlop={8}
        >
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.teal }}>
            {isRoot ? '← Workspace' : '← Back'}
          </Text>
        </Pressable>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>
          {pathname.includes('security')
            ? 'Security & Privacy'
            : pathname.includes('analytics')
              ? 'Analytics'
              : 'Profile'}
        </Text>
        <View style={{ width: 64 }} />
      </View>
      <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: tokens.canvas } }} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
})
