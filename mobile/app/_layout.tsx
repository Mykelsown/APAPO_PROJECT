import { useEffect, useRef } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque'
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans'
import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
} from '@expo-google-fonts/ibm-plex-mono'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '../src/context/AuthContext.tsx'
import { FlowProvider, useFlow } from '../src/context/FlowContext.tsx'
import { PrivacyProvider } from '../src/context/PrivacyContext.tsx'
import { ThemeProvider, useTheme } from '../src/context/ThemeContext.tsx'
import { ToastProvider } from '../src/context/ToastContext.tsx'

void SplashScreen.preventAutoHideAsync().catch(() => undefined)

function RootNavigator() {
  const { isAuthenticated, isHydrating } = useAuth()
  const { resetOnboarding, resetSplitPay, resetBankLink, resetRevokedThisSession } = useFlow()
  const { tokens, isDark } = useTheme()
  const segments = useSegments()
  const router = useRouter()
  const prevAuthRef = useRef(isAuthenticated)

  const [fontsLoaded] = useFonts({
    BricolageGrotesque_600SemiBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
  })

  useEffect(() => {
    if (fontsLoaded && !isHydrating) {
      void SplashScreen.hideAsync().catch(() => undefined)
    }
  }, [fontsLoaded, isHydrating])

  useEffect(() => {
    if (!fontsLoaded || isHydrating) return
    const wasAuth = prevAuthRef.current
    prevAuthRef.current = isAuthenticated
    if (wasAuth && !isAuthenticated) {
      resetOnboarding()
      resetSplitPay()
      resetBankLink()
      resetRevokedThisSession()
      router.replace('/(auth)/sign-in')
      return
    }
    const first = segments[0]
    const inWorkspaceOrProfile = first === '(workspace)' || first === 'profile'
    if (!isAuthenticated && inWorkspaceOrProfile) {
      router.replace('/(auth)/sign-in')
    }
  }, [
    fontsLoaded,
    isHydrating,
    isAuthenticated,
    segments,
    router,
    resetOnboarding,
    resetSplitPay,
    resetBankLink,
    resetRevokedThisSession,
  ])

  if (!fontsLoaded || isHydrating) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: tokens.pine,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={tokens.mint} />
      </View>
    )
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: tokens.canvas } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Protected guard={isAuthenticated}>
          <Stack.Screen name="(workspace)" />
          <Stack.Screen name="profile" options={{ presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </>
  )
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <PrivacyProvider>
          <AuthProvider>
            <FlowProvider>
              <ToastProvider>
                <RootNavigator />
              </ToastProvider>
            </FlowProvider>
          </AuthProvider>
        </PrivacyProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
