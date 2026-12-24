import { useState, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { usePathname, useRouter } from 'expo-router'
import { useAuth } from '../context/AuthContext.tsx'
import { useTheme } from '../context/ThemeContext.tsx'
import { useToast } from '../context/ToastContext.tsx'
import { FONTS } from '../theme/tokens.ts'
import { ApapoLogo } from './ApapoLogo.tsx'

type TabKey = 'dashboard' | 'pay' | 'receive' | 'accounts'

const TABS: { key: TabKey; label: string; route: '/(workspace)' | '/(workspace)/pay' | '/(workspace)/receive' | '/(workspace)/accounts' }[] = [
  { key: 'dashboard', label: 'Dashboard', route: '/(workspace)' },
  { key: 'pay', label: 'Split-Pay', route: '/(workspace)/pay' },
  { key: 'receive', label: 'Receive', route: '/(workspace)/receive' },
  { key: 'accounts', label: 'Accounts', route: '/(workspace)/accounts' },
]

function TabIcon({ tab, color }: { tab: TabKey; color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      {tab === 'dashboard' && (
        <>
          <Rect x={3.5} y={3.5} width={7} height={7} rx={2} stroke={color} strokeWidth={1.9} />
          <Rect x={13.5} y={3.5} width={7} height={7} rx={2} stroke={color} strokeWidth={1.9} />
          <Rect x={3.5} y={13.5} width={7} height={7} rx={2} stroke={color} strokeWidth={1.9} />
          <Rect x={13.5} y={13.5} width={7} height={7} rx={2} stroke={color} strokeWidth={1.9} />
        </>
      )}
      {tab === 'pay' && (
        <Path
          d="M6 18L18 6M18 6H9.5M18 6V14.5"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {tab === 'receive' && (
        <Path
          d="M12 4.5V11.5M12 11.5L6.5 17M12 11.5L17.5 17M6.5 17H10.5M6.5 17V13M17.5 17H13.5M17.5 17V13"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {tab === 'accounts' && (
        <Path
          d="M3.5 9.5L12 4.5L20.5 9.5M5.5 10.5V17.5M9.8 10.5V17.5M14.2 10.5V17.5M18.5 10.5V17.5M3.5 20H20.5"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  )
}

function MenuIcon({ kind, color }: { kind: 'analytics' | 'security' | 'profile' | 'signout'; color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      {kind === 'analytics' && (
        <Path
          d="M4 19V13M10 19V9M16 19V5M20 19V11"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
        />
      )}
      {kind === 'security' && (
        <Path
          d="M12 3L5 6v5.5c0 4.2 3 7.9 7 9.5 4-1.6 7-5.3 7-9.5V6l-7-3Z"
          stroke={color}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      )}
      {kind === 'profile' && (
        <>
          <Circle cx={12} cy={8.5} r={3.5} stroke={color} strokeWidth={1.8} />
          <Path
            d="M5 19.5c1.6-3.2 4.1-4.8 7-4.8s5.4 1.6 7 4.8"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'signout' && (
        <Path
          d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  )
}

function resolveActiveTab(pathname: string): TabKey {
  if (pathname.startsWith('/pay')) return 'pay'
  if (pathname.startsWith('/receive')) return 'receive'
  if (pathname.startsWith('/accounts') || pathname.startsWith('/bank-link')) return 'accounts'
  return 'dashboard'
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { tokens } = useTheme()
  const { logout } = useAuth()
  const toast = useToast()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const activeTab = resolveActiveTab(pathname)

  const navigateMenu = (route: '/profile/analytics' | '/profile/security' | '/profile') => {
    setMenuOpen(false)
    router.push(route)
  }

  async function handleSignOut() {
    setMenuOpen(false)
    await logout()
    toast.show('Signed out.', 'info')
    router.replace('/(auth)/sign-in')
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: tokens.canvas }]} edges={['top']}>
      <View style={[styles.root, { backgroundColor: tokens.canvas }]}>
        {/* Workspace header */}
        <View style={styles.header}>
          <ApapoLogo variant="onLight" size="workspace" />
          <Pressable
            testID="header-profile-pill"
            accessibilityRole="button"
            accessibilityLabel="Profile"
            accessibilityState={{ expanded: menuOpen }}
            onPress={() => setMenuOpen((open) => !open)}
            style={[
              styles.profilePill,
              {
                backgroundColor: tokens.surface,
                borderColor: tokens.borderCard,
              },
            ]}
          >
            <MenuIcon kind="profile" color={tokens.ink} />
            <Svg
              width={14}
              height={14}
              viewBox="0 0 24 24"
              fill="none"
              style={menuOpen ? { transform: [{ rotate: '180deg' }] } : undefined}
            >
              <Path
                d="M6 9L12 15L18 9"
                stroke={tokens.inkMuted}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        </View>

        <Modal
          visible={menuOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuOpen(false)}
        >
          <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={[
                styles.menuCard,
                {
                  top: insets.top + 56,
                  backgroundColor: tokens.surface,
                  borderColor: tokens.borderCard,
                },
              ]}
            >
              <Pressable
                testID="menu-item-analytics"
                accessibilityRole="button"
                accessibilityLabel="Analytics"
                onPress={() => navigateMenu('/profile/analytics')}
                style={styles.menuItem}
              >
                <MenuIcon kind="analytics" color={tokens.teal} />
                <Text style={[styles.menuItemText, { color: tokens.ink }]}>Analytics</Text>
              </Pressable>
              <Pressable
                testID="menu-item-security"
                accessibilityRole="button"
                accessibilityLabel="Security & Privacy"
                onPress={() => navigateMenu('/profile/security')}
                style={styles.menuItem}
              >
                <MenuIcon kind="security" color={tokens.teal} />
                <Text style={[styles.menuItemText, { color: tokens.ink }]}>Security & Privacy</Text>
              </Pressable>
              <View style={[styles.menuDivider, { backgroundColor: tokens.borderCard }]} />
              <Pressable
                testID="menu-item-profile"
                accessibilityRole="button"
                accessibilityLabel="Profile"
                onPress={() => navigateMenu('/profile')}
                style={styles.menuItem}
              >
                <MenuIcon kind="profile" color={tokens.inkMuted} />
                <Text style={[styles.menuItemText, { color: tokens.ink }]}>Profile</Text>
              </Pressable>
              <View style={[styles.menuDivider, { backgroundColor: tokens.borderCard }]} />
              <Pressable
                testID="menu-item-signout"
                accessibilityRole="button"
                accessibilityLabel="Sign out"
                onPress={() => void handleSignOut()}
                style={styles.menuItem}
              >
                <MenuIcon kind="signout" color={tokens.danger} />
                <Text style={[styles.menuItemText, { color: tokens.danger }]}>Sign out</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>

        <View style={styles.content}>{children}</View>

        {/* Bottom mobile icon tab bar */}
        <View
          accessibilityRole="tablist"
          style={[
            styles.tabBar,
            {
              backgroundColor: tokens.surface,
              borderTopColor: tokens.borderCard,
              paddingBottom: Math.max(insets.bottom, 8),
            },
          ]}
        >
          {TABS.map((t) => {
            const active = activeTab === t.key
            return (
              <Pressable
                key={t.key}
                testID={`nav-tab-${t.key}`}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  const targetPath = t.route === '/(workspace)' ? '/' : t.route.replace('/(workspace)', '')
                  if (pathname !== targetPath) {
                    router.dismissTo(t.route)
                  }
                }}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.tabIconPill,
                    { backgroundColor: active ? tokens.pine : 'transparent' },
                  ]}
                >
                  <TabIcon tab={t.key} color={active ? '#ffffff' : tokens.inkMuted} />
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    {
                      fontFamily: active ? FONTS.semibold : FONTS.medium,
                      color: active ? tokens.ink : tokens.inkMuted,
                    },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 24, 20, 0.14)',
  },
  menuCard: {
    position: 'absolute',
    right: 20,
    width: 214,
    borderWidth: 1,
    borderRadius: 16,
    padding: 6,
    gap: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  menuItemText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  menuDivider: {
    height: 1,
    marginHorizontal: 8,
    marginVertical: 2,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  tabIconPill: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 14,
  },
})
