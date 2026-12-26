import { useState } from 'react'
import { Platform, Pressable, Text, TextInput, View, type TextStyle } from 'react-native'
import { useTheme } from '../context/ThemeContext.tsx'
import { FONTS, TABULAR_NUMS } from '../theme/tokens.ts'

function shuffleDigits(): number[] {
  const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function PinBoxes({
  pin,
  onChangePin,
  testIDPrefix = 'pin',
}: {
  pin: string
  onChangePin: (next: string) => void
  testIDPrefix?: string
}) {
  const { tokens } = useTheme()
  const [useKeypad, setUseKeypad] = useState(true)
  const [focused, setFocused] = useState(false)
  const [digits, setDigits] = useState<number[]>(() => shuffleDigits())

  const boxCount = pin.length > 4 ? 6 : 4
  const boxWidth = boxCount === 6 ? 43 : 49

  function appendDigit(d: number) {
    if (pin.length < 6) onChangePin(`${pin}${d}`)
  }

  return (
    <View
      style={{
        backgroundColor: tokens.surface,
        borderColor: tokens.borderCard,
        borderWidth: 1,
        borderRadius: 15,
        padding: 15,
        gap: 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Security PIN</Text>
        <Pressable
          testID={`${testIDPrefix}-mode-toggle`}
          accessibilityRole="button"
          onPress={() => setUseKeypad((v) => !v)}
          style={{
            borderWidth: 1,
            borderColor: tokens.borderCard,
            backgroundColor: tokens.surfaceMuted,
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>
            {useKeypad ? 'Use Keyboard' : 'Use Keypad'}
          </Text>
        </Pressable>
      </View>

      {useKeypad ? (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
            {Array.from({ length: boxCount }).map((_, idx) => {
              const filled = pin.length > idx
              const isActive = pin.length === idx
              return (
                <View
                  key={idx}
                  style={{
                    width: boxWidth,
                    height: 49,
                    borderRadius: 8,
                    borderWidth: isActive ? 1.5 : 1,
                    borderColor: isActive ? tokens.borderFocus : tokens.borderCard,
                    backgroundColor: tokens.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {filled ? (
                    <Text style={{ fontFamily: FONTS.monoBold, fontSize: 20, color: tokens.ink }}>•</Text>
                  ) : isActive ? (
                    <View style={{ width: 2, height: 18, backgroundColor: tokens.teal }} />
                  ) : null}
                </View>
              )
            })}
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
              Anti-shoulder-surfing keypad (4–6 digits)
            </Text>
            <Pressable accessibilityRole="button" onPress={() => setDigits(shuffleDigits())}>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>Shuffle</Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
            {digits.slice(0, 9).map((d) => (
              <Pressable
                key={d}
                testID={`${testIDPrefix}-key-${d}`}
                accessibilityRole="button"
                onPress={() => appendDigit(d)}
                style={{
                  width: '31%',
                  height: 46,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: tokens.borderCard,
                  backgroundColor: tokens.surfaceMuted,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[{ fontFamily: FONTS.monoBold, fontSize: 16, color: tokens.ink }, TABULAR_NUMS]}>
                  {d}
                </Text>
              </Pressable>
            ))}
            <Pressable
              testID={`${testIDPrefix}-key-clear`}
              accessibilityRole="button"
              onPress={() => onChangePin('')}
              style={{
                width: '31%',
                height: 46,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: tokens.borderCard,
                backgroundColor: tokens.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.inkMuted }}>Clear</Text>
            </Pressable>
            <Pressable
              testID={`${testIDPrefix}-key-${digits[9]}`}
              accessibilityRole="button"
              onPress={() => appendDigit(digits[9])}
              style={{
                width: '31%',
                height: 46,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: tokens.borderCard,
                backgroundColor: tokens.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[{ fontFamily: FONTS.monoBold, fontSize: 16, color: tokens.ink }, TABULAR_NUMS]}>
                {digits[9]}
              </Text>
            </Pressable>
            <Pressable
              testID={`${testIDPrefix}-key-backspace`}
              accessibilityRole="button"
              accessibilityLabel="Delete last digit"
              onPress={() => onChangePin(pin.slice(0, -1))}
              style={{
                width: '31%',
                height: 46,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: tokens.borderCard,
                backgroundColor: tokens.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.inkMuted }}>⌫</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <TextInput
            testID={`${testIDPrefix}-keyboard-input`}
            accessibilityLabel="Security PIN"
            value={pin}
            onChangeText={(v) => onChangePin(v.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            placeholder="Enter 4–6 digit PIN"
            placeholderTextColor={tokens.inkMuted}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[
              {
                borderWidth: focused ? 1.5 : 1,
                borderColor: focused ? tokens.borderFocus : tokens.borderInput,
                borderRadius: 11,
                padding: 13,
                fontFamily: FONTS.monoMedium,
                fontSize: 16,
                color: tokens.ink,
                backgroundColor: tokens.surface,
              },
              TABULAR_NUMS,
              Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : null,
            ]}
          />
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, color: tokens.inkMuted }}>
            Your PIN stays hidden as you type.
          </Text>
        </View>
      )}
    </View>
  )
}
