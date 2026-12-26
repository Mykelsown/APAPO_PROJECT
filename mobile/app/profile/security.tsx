import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import {
  formatKobo,
  parseNairaToKobo,
  timeAgo,
  toApiError,
  type AuditEntry,
  type Limits,
  type Session,
} from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AlertBanner, AppButton, Card, FieldInput, ModalSheet, PageTitle } from '../../src/components/ui.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../src/theme/tokens.ts'

export default function SecurityPrivacyScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()

  const [limits, setLimits] = useState<Limits | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [editingLimits, setEditingLimits] = useState(false)
  const [dailyNaira, setDailyNaira] = useState('500,000')
  const [pin, setPin] = useState('')
  const [savingLimits, setSavingLimits] = useState(false)
  const [logoutAllOpen, setLogoutAllOpen] = useState(false)
  const [loggingOutAll, setLoggingOutAll] = useState(false)
  const [auditLimit, setAuditLimit] = useState(6)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [lim, ses, aud] = await Promise.all([
        api.security.getLimits(),
        api.security.sessions(),
        api.security.audit(),
      ])
      setLimits(lim)
      setDailyNaira(String(Math.round(lim.daily_limit_kobo / 100)))
      setSessions(ses)
      setAudit(aud)
      setLoaded(true)
    } catch (e) {
      const msg = toApiError(e).message
      setError(msg)
      toast.show(msg, 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  async function handleSaveLimits() {
    const kobo = parseNairaToKobo(dailyNaira)
    const min = limits?.min_limit_kobo ?? 100_000
    const max = limits?.max_limit_kobo ?? 1_000_000_000
    if (!kobo || kobo < min || kobo > max) {
      toast.show(`Limit must be between ${formatKobo(min)} and ${formatKobo(max)}.`, 'error')
      return
    }
    if (pin.length < 4) {
      toast.show('Enter your 4–6 digit PIN to update limits.', 'error')
      return
    }
    setSavingLimits(true)
    try {
      await api.security.setLimits({ daily_limit_kobo: kobo }, pin)
      setPin('')
      setEditingLimits(false)
      toast.show('Daily transfer limit updated.', 'success')
      await load()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSavingLimits(false)
    }
  }

  async function handleLogoutAll() {
    setLoggingOutAll(true)
    try {
      await api.security.logoutAll()
      setLogoutAllOpen(false)
      toast.show('Signed out of all active devices.', 'info')
      router.replace('/(auth)/sign-in')
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setLoggingOutAll(false)
    }
  }

  if (loading && !loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={tokens.teal} />
      </View>
    )
  }

  if (error && !loaded) {
    return (
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 16 }}>
        <PageTitle
          title="Security & Privacy"
          subtitle="Daily transfer limits, active sessions, and immutable audit trail."
        />
        <AlertBanner testID="security-load-error" title="Could not load security settings" body={error} />
        <AppButton label="Retry" onPress={() => void load()} />
      </ScrollView>
    )
  }

  const dailyKobo = limits?.daily_limit_kobo ?? 50_000_000
  const spentToday = limits?.spent_today_kobo ?? 0
  const remaining = limits?.remaining_kobo ?? Math.max(0, dailyKobo - spentToday)

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 16 }}>
      <PageTitle
        title="Security & Privacy"
        subtitle="Daily transfer limits, active sessions, and immutable audit trail."
      />

      {/* Daily transfer limits */}
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Daily transfer limit</Text>
          {!editingLimits ? (
            <Pressable testID="edit-limits-btn" accessibilityRole="button" onPress={() => setEditingLimits(true)}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Edit limits</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>Current daily limit</Text>
          <Text style={[{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }, TABULAR_NUMS]}>
            {formatKobo(dailyKobo)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>Spent today</Text>
          <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }, TABULAR_NUMS]}>
            {formatKobo(spentToday)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>Remaining today</Text>
          <Text style={[{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }, TABULAR_NUMS]}>
            {formatKobo(remaining)}
          </Text>
        </View>

        {editingLimits ? (
          <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: tokens.borderCard, paddingTop: 10 }}>
            <FieldInput
              testID="daily-limit-input"
              label="New daily limit (NGN)"
              prefix="₦"
              value={dailyNaira}
              onChangeText={setDailyNaira}
              keyboardType="decimal-pad"
              mono
            />
            <FieldInput
              testID="daily-limit-pin-input"
              label="Confirm with Security PIN"
              value={pin}
              onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 4–6 digit PIN"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
              mono
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <AppButton variant="secondary" label="Cancel" onPress={() => setEditingLimits(false)} style={{ flex: 1 }} />
              <AppButton
                testID="save-limits-btn"
                label="Save limit"
                loading={savingLimits}
                onPress={handleSaveLimits}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}
      </Card>

      {/* Active sessions */}
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>
            Active sessions ({sessions.length})
          </Text>
        </View>

        {sessions.map((s) => (
          <View
            key={s.id}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTopWidth: 1,
              borderTopColor: tokens.borderCard,
              paddingTop: 8,
            }}
          >
            <View>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink }}>
                {s.current ? 'This device' : s.device || 'Signed-in session'}
              </Text>
              <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                {s.id.slice(0, 12)}…
              </Text>
            </View>
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: s.current ? tokens.teal : tokens.inkMuted }}>
              {s.current ? 'Current' : 'Active'}
            </Text>
          </View>
        ))}

        <AppButton
          testID="logout-everywhere-btn"
          variant="danger"
          label="Log out everywhere"
          onPress={() => setLogoutAllOpen(true)}
        />
      </Card>

      {/* Audit trail */}
      <Card style={{ gap: 10 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>Audit trail</Text>
        {audit.length === 0 ? (
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>No security events recorded.</Text>
        ) : (
          <>
            {audit.slice(0, auditLimit).map((a, idx) => (
              <View
                key={`${a.timestamp}-${idx}`}
                style={{
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: tokens.borderCard,
                  paddingTop: idx === 0 ? 2 : 8,
                  gap: 2,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.ink, flex: 1 }}>
                    {a.action.replace(/[._]/g, ' ')}
                  </Text>
                  <Text style={[{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }, TABULAR_NUMS]}>
                    {timeAgo(a.timestamp)}
                  </Text>
                </View>
                {a.details ? (
                  <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>{a.details}</Text>
                ) : null}
              </View>
            ))}
            {audit.length > auditLimit ? (
              <Pressable accessibilityRole="button" onPress={() => setAuditLimit((n) => n + 10)}>
                <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Show more events</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </Card>

      {/* Open Banking notice */}
      <Card subtle style={{ gap: 6 }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Open Banking & bank credentials</Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
          Apapo never collects or stores your bank login credentials. Manage or revoke consent from Linked Accounts at any time.
        </Text>
        <Pressable accessibilityRole="link" onPress={() => router.dismissTo('/(workspace)/accounts')}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Manage Open Banking consent →</Text>
        </Pressable>
      </Card>

      <ModalSheet
        visible={logoutAllOpen}
        title="Log out everywhere?"
        onClose={() => setLogoutAllOpen(false)}
      >
        <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.ink }}>
          This revokes every active session token across all devices, including this one. You will need to sign in again.
        </Text>
        <AppButton
          testID="confirm-logout-all-btn"
          variant="danger"
          label="Confirm log out everywhere"
          loading={loggingOutAll}
          onPress={handleLogoutAll}
        />
        <AppButton variant="secondary" label="Cancel" onPress={() => setLogoutAllOpen(false)} />
      </ModalSheet>
    </ScrollView>
  )
}
