import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../context/ThemeContext.tsx'
import { FONTS } from '../theme/tokens.ts'
import { ApapoLogo } from './ApapoLogo.tsx'
import { ModalSheet } from './ui.tsx'

export type AuthStepKey = 'phone' | 'identity' | 'security' | 'complete'

export function AuthShell({
  children,
  backLabel,
  onBack,
  progressStep,
  topStatusLabel,
}: {
  children: ReactNode
  backLabel?: string
  onBack?: () => void
  progressStep?: AuthStepKey
  topStatusLabel?: string
}) {
  const { tokens, isDark, toggleTheme } = useTheme()
  const [helpOpen, setHelpOpen] = useState(false)
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null)

  const steps: { key: AuthStepKey; label: string }[] = [
    { key: 'phone', label: 'Phone' },
    { key: 'identity', label: 'Identity' },
    { key: 'security', label: 'Security' },
  ]
  const order: Record<AuthStepKey, number> = { phone: 0, identity: 1, security: 2, complete: 3 }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: tokens.pine }]} edges={['top']}>
      <View style={[styles.root, { backgroundColor: tokens.authCanvas }]}>
        {/* Authentication header */}
        <View style={[styles.header, { backgroundColor: tokens.pine }]}>
          <ApapoLogo variant="onDark" size="auth" />
          <Pressable accessibilityRole="button" onPress={() => setHelpOpen(true)} hitSlop={8}>
            <Text style={styles.helpText}>Get help</Text>
          </Pressable>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formWrap}>
            {onBack && backLabel ? (
              <Pressable accessibilityRole="button" onPress={onBack} hitSlop={8}>
                <Text style={[styles.backLink, { color: tokens.teal }]}>{backLabel}</Text>
              </Pressable>
            ) : topStatusLabel ? (
              <Text style={[styles.backLink, { color: tokens.teal }]}>{topStatusLabel}</Text>
            ) : null}

            {progressStep ? (
              <View style={styles.progressRow}>
                {steps.map((s, idx) => {
                  const currentIdx = order[progressStep]
                  const done = idx < currentIdx || progressStep === 'complete'
                  const active = idx === currentIdx && progressStep !== 'complete'
                  const bg = active ? tokens.pine : done ? tokens.surfaceSubtle : isDark ? tokens.surfaceMuted : tokens.surfaceSubtle
                  const text = active ? '#ffffff' : done ? tokens.teal : tokens.inkMuted
                  return (
                    <View key={s.key} style={[styles.progressPill, { backgroundColor: bg }]}>
                      <Text style={[styles.progressLabel, { color: text }]}>
                        {done ? `✓  ${s.label}` : s.label}
                      </Text>
                    </View>
                  )
                })}
              </View>
            ) : null}

            {children}
          </View>
        </ScrollView>

        {/* Privacy and terms footer */}
        <View style={[styles.footer, { backgroundColor: tokens.authFooter }]}>
          <Text style={[styles.footerBrand, { color: tokens.inkMuted }]}>Apapo</Text>
          <View style={styles.footerLinks}>
            <Pressable accessibilityRole="button" onPress={() => setLegalModal('privacy')}>
              <Text style={[styles.footerLink, { color: tokens.teal }]}>Privacy notice</Text>
            </Pressable>
            <Text style={[styles.footerDot, { color: tokens.teal }]}>·</Text>
            <Pressable accessibilityRole="button" onPress={() => setLegalModal('terms')}>
              <Text style={[styles.footerLink, { color: tokens.teal }]}>Terms of use</Text>
            </Pressable>
          </View>
        </View>

        <ModalSheet visible={helpOpen} title="Apapo onboarding help" onClose={() => setHelpOpen(false)}>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20, color: tokens.ink }}>
            Verify your Nigerian mobile number, confirm your 11-digit BVN, and set a 4–6 digit PIN to authorize payments.
          </Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
            In sandbox mode, use the verification code displayed or 123456. Your BVN is used strictly for identity verification and never stored in plain text.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={toggleTheme}
            style={{
              marginTop: 4,
              borderWidth: 1,
              borderColor: tokens.borderCard,
              borderRadius: 10,
              padding: 12,
              backgroundColor: tokens.surfaceSubtle,
            }}
          >
            <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>
              Switch to {isDark ? 'light' : 'dark'} appearance
            </Text>
          </Pressable>
        </ModalSheet>

        <ModalSheet
          visible={legalModal !== null}
          title={legalModal === 'privacy' ? 'Privacy notice' : 'Terms of use'}
          onClose={() => setLegalModal(null)}
        >
          <Text style={{ fontFamily: FONTS.regular, fontSize: 14, lineHeight: 21, color: tokens.ink }}>
            {legalModal === 'privacy'
              ? 'Apapo uses Open Banking Nigeria consent tokens scoped strictly to accounts, balances, and transactions. We never ask for or store your bank login credentials.'
              : 'All Split-Pay transfers are protected by atomic two-phase execution and PIN authorization. You may revoke Open Banking consent for any linked bank at any time.'}
          </Text>
        </ModalSheet>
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
    padding: 20,
  },
  helpText: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: '#bdf1db',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 24,
  },
  formWrap: {
    gap: 20,
  },
  backLink: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 7,
  },
  progressPill: {
    flex: 1,
    borderRadius: 16,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressLabel: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    lineHeight: 17,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  footerBrand: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerLink: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  footerDot: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
})
