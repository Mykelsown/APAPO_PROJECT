import { useState } from 'react'
import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError } from '@apapo/shared'
import { api } from '../../src/api/client.ts'
import { AuthShell } from '../../src/components/AuthShell.tsx'
import { AlertBanner, AppButton, FieldInput } from '../../src/components/ui.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'
import { useToast } from '../../src/context/ToastContext.tsx'
import { FONTS, TABULAR_NUMS } from '../../src/theme/tokens.ts'

export default function SetPinScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const toast = useToast()
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [pinMismatch, setPinMismatch] = useState(false)
  const [pinError, setPinError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const canSubmit = pin.length >= 4 && pin.length <= 6 && confirmPin.length >= 4

  async function handleFinishSetup() {
    setPinError(null)
    if (pin.length < 4 || pin.length > 6) {
      setPinError('PIN must be 4 to 6 digits.')
      return
    }
    if (pin !== confirmPin) {
      setPinMismatch(true)
      return
    }
    setPinMismatch(false)
    setLoading(true)
    try {
      await api.auth.setPin({
        pin,
        confirm_pin: confirmPin,
        ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
      })
      toast.show('Security PIN configured.', 'success')
      router.replace('/(auth)/account-ready')
    } catch (e) {
      setPinError(toApiError(e).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      backLabel="←  Back to identity verification"
      onBack={() => router.back()}
      progressStep="security"
    >
      <View style={{ gap: 7 }}>
        <Text
          style={{
            fontFamily: FONTS.semibold,
            fontSize: 32,
            lineHeight: 39,
            letterSpacing: -1.15,
            color: tokens.ink,
          }}
        >
          Set your security PIN
        </Text>
        <Text style={{ fontFamily: FONTS.regular, fontSize: 16, lineHeight: 23, color: tokens.inkMuted }}>
          Choose a 4–6 digit PIN to authorize payments and sensitive account changes.
        </Text>
      </View>

      <FieldInput
        testID="set-pin-input"
        label="Security PIN"
        value={pin}
        onChangeText={(v) => {
          setPin(v.replace(/\D/g, '').slice(0, 6))
          setPinMismatch(false)
          setPinError(null)
        }}
        placeholder="Enter 4–6 digits"
        keyboardType="number-pad"
        secureTextEntry
        maxLength={6}
        mono
        error={pinMismatch || Boolean(pinError)}
      />

      <View style={{ gap: 6 }}>
        <FieldInput
          testID="confirm-pin-input"
          label="Confirm security PIN"
          value={confirmPin}
          onChangeText={(v) => {
            setConfirmPin(v.replace(/\D/g, '').slice(0, 6))
            setPinMismatch(false)
            setPinError(null)
          }}
          placeholder="Re-enter your PIN"
          keyboardType="number-pad"
          secureTextEntry
          maxLength={6}
          mono
          error={pinMismatch}
        />
        {pinMismatch ? (
          <Text
            testID="pin-mismatch-error"
            style={[
              {
                fontFamily: FONTS.monoMedium,
                fontSize: 13,
                lineHeight: 18,
                color: tokens.peachInk,
              },
              TABULAR_NUMS,
            ]}
          >
            PINs do not match. Re-enter the same 4–6 digit PIN.
          </Text>
        ) : null}
      </View>

      <FieldInput
        testID="display-name-input"
        label="Display name (optional)"
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="Enter a display name"
      />

      {pinError ? <AlertBanner testID="set-pin-error" title="Could not set PIN" body={pinError} /> : null}

      <AppButton
        testID="finish-setup-btn"
        label="Finish setup"
        disabled={!canSubmit}
        loading={loading}
        onPress={handleFinishSetup}
      />
    </AuthShell>
  )
}
