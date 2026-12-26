import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { toApiError, type SupportedBank } from '@apapo/shared'
import { api } from '../../../src/api/client.ts'
import { AlertBanner, AppButton, Card, Eyebrow, PageTitle } from '../../../src/components/ui.tsx'
import { useFlow } from '../../../src/context/FlowContext.tsx'
import { useTheme } from '../../../src/context/ThemeContext.tsx'
import { FONTS } from '../../../src/theme/tokens.ts'

export default function ChooseBankScreen() {
  const router = useRouter()
  const { tokens } = useTheme()
  const { bankLink, setBankLink } = useFlow()

  const [banks, setBanks] = useState<SupportedBank[]>([])
  const [linkedNames, setLinkedNames] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [sup, linked] = await Promise.all([
          api.banks.supported(),
          api.banks.linked().catch(() => ({ links: [] })),
        ])
        if (!active) return
        setBanks(sup.banks)
        const linkedSet = new Set(linked.links.map((l) => l.bank_name))
        setLinkedNames(linkedSet)
        if (!bankLink.selectedBank) {
          const firstAvailable = sup.banks.find((b) => b.supported && !linkedSet.has(b.name)) ?? sup.banks.find((b) => b.supported)
          if (firstAvailable) {
            setBankLink((prev) => ({ ...prev, selectedBank: firstAvailable.name }))
          }
        }
      } catch (e) {
        if (active) setError(toApiError(e).message)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={tokens.teal} />
      </View>
    )
  }

  const selected = bankLink.selectedBank

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Eyebrow>OPEN BANKING / 01</Eyebrow>
        <PageTitle
          title="Choose a bank"
          subtitle="Select a supported bank to link your account."
        />
      </View>

      {error ? <AlertBanner title="Could not load banks" body={error} /> : null}

      <View style={{ gap: 10 }}>
        {banks.map((b) => {
          const isSelected = selected === b.name
          const alreadyLinked = linkedNames.has(b.name)
          const disabled = !b.supported
          return (
            <Pressable
              key={b.name}
              testID={`choose-bank-${b.code ?? b.name}`}
              accessibilityRole="button"
              accessibilityState={{ disabled, selected: isSelected }}
              disabled={disabled}
              onPress={() => setBankLink((prev) => ({ ...prev, selectedBank: b.name }))}
              style={{
                backgroundColor: isSelected ? tokens.surfaceSubtle : tokens.surface,
                borderColor: isSelected ? tokens.borderSelected : tokens.borderCard,
                borderWidth: isSelected ? 1.5 : 1,
                borderRadius: 14,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: disabled ? 0.55 : 1,
              }}
            >
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 16, color: tokens.ink }}>{b.name}</Text>
              <Text style={{ fontFamily: FONTS.semibold, fontSize: 13, color: tokens.teal }}>
                {!b.supported
                  ? 'Coming soon'
                  : isSelected
                    ? 'Selected'
                    : alreadyLinked
                      ? 'Linked'
                      : 'Available'}
              </Text>
            </Pressable>
          )
        })}
      </View>

      <AppButton
        testID="choose-bank-continue-btn"
        variant="peach"
        label={selected ? `Continue with ${selected}` : 'Select a bank'}
        disabled={!selected}
        onPress={() => router.push('/(workspace)/bank-link/consent')}
      />

      {selected ? (
        <Card subtle style={{ gap: 4 }}>
          <Text style={{ fontFamily: FONTS.semibold, fontSize: 14, color: tokens.ink }}>Open Banking consent</Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: tokens.inkMuted }}>
            You’ll review what {selected} can share before you agree.
          </Text>
        </Card>
      ) : null}
    </ScrollView>
  )
}
