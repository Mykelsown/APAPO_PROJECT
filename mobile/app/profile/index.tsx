import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError, type MeResponse } from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AppButton, Card, FieldInput, PageTitle, PineCard } from '../../src/components/ui.tsx'
import { useAuth } from '../../src/context/AuthContext.tsx'
import { usePrivacy } from '../../src/context/PrivacyContext.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../src/theme/tokens.ts'

export default function ProfileHubScreen() {
  const router = useRouter()
  const { tokens, isDark, toggleTheme } = useTheme()
  const { hideBalance, toggleHideBalance } = usePrivacy()
  const { logout } = useAuth()
  const toast = useToast()

  const [me, setMe] = useState<MeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [editingName, setEditingName] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [savingName, setSavingName] = useState(false)

  useEffect(() => {
    api.me
      .get()
      .then((res) => {
        setMe(res)
        setDisplayName(res.display_name ?? res.user.display_name ?? '')
      })
      .catch((e) => toast.show(toApiError(e).message, 'error'))
      .finally(() => setLoading(false))
  }, [toast])

  async function handleSaveName() {
    if (!displayName.trim()) {
      toast.show('Enter a display name.', 'error')
      return
    }
    setSavingName(true)
    try {
      const updated = await api.me.updateProfile({ display_name: displayName.trim() })
      setMe((prev) =>
        prev
          ? {
              ...prev,
              display_name: updated.user.display_name,
              user: { ...prev.user, display_name: updated.user.display_name },
            }
          : prev,
      )
      setEditingName(false)
      toast.show('Display name updated.', 'success')
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSavingName(false)
    }
  }

  async function handleSignOut() {
    await logout()
    toast.show('Signed out.', 'info')
    router.replace('/(auth)/sign-in')
  }

  if (loading && !me) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={tokens.teal} />
      </View>
    )
  }

  const resolvedName = me?.display_name || me?.user.display_name || 'Apapo User'

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 16 }}>
      <PageTitle title="Profile" subtitle="Account preferences, security controls, and spending analytics." />

      <PineCard style={{ gap: 8 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
          APAPO ACCOUNT
        </Text>
        <Text style={{ fontFamily: FONTS.display, fontSize: 20, color: '#ffffff' }}>{resolvedName}</Text>
        <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.inkOnDarkMuted }, TABULAR_NUMS]}>
          {me?.user.phone ?? '—'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, paddingTop: 4 }}>
          <View style={{ backgroundColor: tokens.pineTile, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
              {me?.onboarding.bvn_verified ? 'BVN verified' : 'BVN pending'}
            </Text>
          </View>
          <View style={{ backgroundColor: tokens.pineTile, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.mint }}>
              {me?.onboarding.pin_set ? 'PIN active' : 'PIN unset'}
            </Text>
          </View>
        </View>
      </PineCard>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Display name</Text>
          {!editingName ? (
            <Pressable accessibilityRole="button" onPress={() => setEditingName(true)}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Edit</Text>
            </Pressable>
          ) : null}
        </View>
        {editingName ? (
          <View style={{ gap: 10 }}>
            <FieldInput
              testID="profile-display-name-input"
              accessibilityLabel="Display name"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Your display name"
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <AppButton variant="secondary" label="Cancel" onPress={() => setEditingName(false)} style={{ flex: 1 }} />
              <AppButton label="Save" loading={savingName} onPress={handleSaveName} style={{ flex: 1 }} />
            </View>
          </View>
        ) : (
          <Text style={{ fontFamily: FONTS.regular, fontSize: 14, color: tokens.inkMuted }}>{resolvedName}</Text>
        )}
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Dark mode</Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
              Deep forest-pine appearance
            </Text>
          </View>
          <Switch
            testID="profile-dark-mode-switch"
            accessibilityLabel="Dark mode"
            accessibilityRole="switch"
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: tokens.borderInput, true: tokens.teal }}
            thumbColor="#ffffff"
          />
        </View>

        <View style={{ height: 1, backgroundColor: tokens.borderCard }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Hide balances</Text>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
              Mask ₦ figures across Dashboard and Accounts
            </Text>
          </View>
          <Switch
            testID="profile-hide-balance-switch"
            accessibilityLabel="Hide balances"
            accessibilityRole="switch"
            value={hideBalance}
            onValueChange={toggleHideBalance}
            trackColor={{ false: tokens.borderInput, true: tokens.teal }}
            thumbColor="#ffffff"
          />
        </View>
      </Card>

      <Pressable
        testID="profile-security-link"
        accessibilityRole="link"
        onPress={() => router.push('/profile/security')}
        style={{
          backgroundColor: tokens.surface,
          borderColor: tokens.borderCard,
          borderWidth: 1,
          borderRadius: 16,
          padding: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1, paddingRight: 10, gap: 2 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Security & Privacy</Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
            Daily transfer limits, active sessions, audit log
          </Text>
        </View>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.teal }}>→</Text>
      </Pressable>

      <Pressable
        testID="profile-analytics-link"
        accessibilityRole="link"
        onPress={() => router.push('/profile/analytics')}
        style={{
          backgroundColor: tokens.surface,
          borderColor: tokens.borderCard,
          borderWidth: 1,
          borderRadius: 16,
          padding: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1, paddingRight: 10, gap: 2 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Spending Analytics</Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
            Cash flow KPIs, charts, category override, Habits Assistant
          </Text>
        </View>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.teal }}>→</Text>
      </Pressable>

      <AppButton testID="profile-sign-out-btn" variant="danger" label="Sign out" onPress={handleSignOut} />
    </ScrollView>
  )
}
