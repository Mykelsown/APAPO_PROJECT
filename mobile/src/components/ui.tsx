import { useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../context/ThemeContext.tsx'
import { FONTS } from '../theme/tokens.ts'

export function Eyebrow({ children }: { children: string }) {
  const { tokens } = useTheme()
  return (
    <Text
      style={{
        fontFamily: FONTS.bold,
        fontSize: 11,
        lineHeight: 16,
        letterSpacing: 1.1,
        textTransform: 'uppercase',
        color: tokens.teal,
      }}
    >
      {children}
    </Text>
  )
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const { tokens } = useTheme()
  return (
    <View style={{ gap: 6 }}>
      <Text
        style={{
          fontFamily: FONTS.bold,
          fontSize: 32,
          lineHeight: 36,
          letterSpacing: -1.2,
          color: tokens.ink,
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={{
            fontFamily: FONTS.regular,
            fontSize: 14,
            lineHeight: 21,
            color: tokens.inkMuted,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  )
}

export function Card({
  children,
  style,
  subtle = false,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
  subtle?: boolean
}) {
  const { tokens } = useTheme()
  return (
    <View
      style={[
        {
          backgroundColor: subtle ? tokens.surfaceSubtle : tokens.surface,
          borderColor: tokens.borderCard,
          borderWidth: 1,
          borderRadius: 16,
          padding: 16,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

export function PineCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { tokens } = useTheme()
  return (
    <View
      style={[
        {
          backgroundColor: tokens.pine,
          borderColor: tokens.pineBorder,
          borderWidth: 1,
          borderRadius: 20,
          padding: 18,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

export type ButtonVariant = 'pine' | 'mint' | 'peach' | 'secondary' | 'danger' | 'ghost'

export function AppButton({
  label,
  onPress,
  variant = 'pine',
  disabled = false,
  loading = false,
  testID,
  pill = false,
  style,
}: {
  label: string
  onPress: () => void
  variant?: ButtonVariant
  disabled?: boolean
  loading?: boolean
  testID?: string
  pill?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const { tokens } = useTheme()
  const isDisabled = disabled || loading

  let bg = tokens.btnPrimaryBg
  let textColor = tokens.btnPrimaryText
  let borderColor = tokens.btnPrimaryBg
  let borderWidth = 0

  if (variant === 'mint') {
    bg = tokens.mint
    textColor = '#042f2e'
  } else if (variant === 'peach') {
    bg = tokens.peach
    textColor = '#042f2e'
  } else if (variant === 'secondary') {
    bg = tokens.surface
    textColor = tokens.ink
    borderColor = tokens.borderCard
    borderWidth = 1
  } else if (variant === 'danger') {
    bg = tokens.dangerSurface
    textColor = tokens.danger
    borderColor = tokens.dangerBorder
    borderWidth = 1
  } else if (variant === 'ghost') {
    bg = tokens.surfaceSubtle
    textColor = tokens.ink
    borderColor = tokens.borderCard
    borderWidth = 1
  }

  if (isDisabled) {
    bg = tokens.disabledBg
    textColor = tokens.disabledText
    borderWidth = 0
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderColor,
          borderWidth,
          borderRadius: pill ? 24 : 12,
          paddingVertical: 14,
          paddingHorizontal: 16,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          opacity: pressed && !isDisabled ? 0.88 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={textColor} /> : null}
      <Text
        style={{
          fontFamily: FONTS.semibold,
          fontSize: 15,
          lineHeight: 22,
          color: textColor,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  )
}

export function FieldInput({
  label,
  accessibilityLabel,
  value,
  onChangeText,
  placeholder,
  prefix,
  error,
  hint,
  keyboardType,
  secureTextEntry,
  maxLength,
  mono = false,
  testID,
  editable = true,
}: {
  label?: string
  accessibilityLabel?: string
  value: string
  onChangeText: (v: string) => void
  placeholder?: string
  prefix?: string
  error?: boolean
  hint?: string
  keyboardType?: KeyboardTypeOptions
  secureTextEntry?: boolean
  maxLength?: number
  mono?: boolean
  testID?: string
  editable?: boolean
}) {
  const { tokens } = useTheme()
  const [focused, setFocused] = useState(false)

  return (
    <View style={{ gap: 7 }}>
      {label ? (
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, lineHeight: 20, color: tokens.ink }}>
          {label}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: tokens.surface,
          borderWidth: error || focused ? 1.5 : 1,
          borderColor: error ? tokens.borderError : focused ? tokens.borderFocus : tokens.borderInput,
          borderRadius: 11,
          paddingHorizontal: 14,
          paddingVertical: 11,
        }}
      >
        {prefix ? (
          <Text
            style={{
              fontFamily: FONTS.monoMedium,
              fontSize: 14,
              lineHeight: 20,
              color: tokens.ink,
              fontVariant: ['tabular-nums'],
            }}
          >
            {prefix}
          </Text>
        ) : null}
        <TextInput
          testID={testID}
          accessibilityLabel={accessibilityLabel ?? label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={tokens.inkMuted}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          maxLength={maxLength}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            {
              flex: 1,
              fontFamily: mono ? FONTS.monoMedium : FONTS.regular,
              fontSize: 15,
              lineHeight: 22,
              color: tokens.ink,
              padding: 0,
              ...(mono ? { fontVariant: ['tabular-nums'] as ['tabular-nums'] } : {}),
            },
            Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : null,
          ]}
        />
      </View>
      {hint ? (
        <Text style={{ fontFamily: FONTS.regular, fontSize: 12, lineHeight: 18, color: tokens.inkMuted }}>
          {hint}
        </Text>
      ) : null}
    </View>
  )
}

export function AlertBanner({
  title,
  body,
  tone = 'peach',
  actionLabel,
  onAction,
  children,
  testID,
}: {
  title: string
  body?: string
  tone?: 'peach' | 'mint' | 'danger'
  actionLabel?: string
  onAction?: () => void
  children?: ReactNode
  testID?: string
}) {
  const { tokens } = useTheme()
  const bg = tone === 'mint' ? tokens.surfaceSubtle : tone === 'danger' ? tokens.dangerSurface : tokens.peachSurface
  const border =
    tone === 'mint' ? tokens.borderCard : tone === 'danger' ? tokens.dangerBorder : tokens.peachBorder
  const titleColor = tone === 'mint' ? tokens.ink : tone === 'danger' ? tokens.danger : tokens.peachInk
  const bodyColor = tone === 'mint' ? tokens.inkMuted : tone === 'danger' ? tokens.danger : tokens.peachInk

  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={{
        backgroundColor: bg,
        borderColor: border,
        borderWidth: 1,
        borderRadius: 15,
        padding: 15,
        gap: 6,
      }}
    >
      <Text style={{ fontFamily: FONTS.bold, fontSize: 14, lineHeight: 20, color: titleColor }}>{title}</Text>
      {body ? (
        <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: bodyColor }}>{body}</Text>
      ) : null}
      {children}
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={{ paddingTop: 4 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export function ModalSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const { tokens } = useTheme()
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={modalStyles.backdrop}>
        <View
          style={[
            modalStyles.sheet,
            { backgroundColor: tokens.surface, borderColor: tokens.borderCard },
          ]}
        >
          <View style={[modalStyles.header, { borderBottomColor: tokens.borderCard }]}>
            <Text style={{ fontFamily: FONTS.bold, fontSize: 17, color: tokens.ink, flex: 1 }}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              accessibilityLabel="Close modal"
              style={{ paddingHorizontal: 8, paddingVertical: 4 }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Close</Text>
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ padding: 16, gap: 12 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

const modalStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 47, 46, 0.52)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
})
