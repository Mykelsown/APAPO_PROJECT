import { Stack } from 'expo-router'
import { useTheme } from '../../../src/context/ThemeContext.tsx'

export default function BankLinkLayout() {
  const { tokens } = useTheme()
  return <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: tokens.canvas } }} />
}
