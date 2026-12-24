import { Stack } from 'expo-router'
import { WorkspaceShell } from '../../src/components/WorkspaceShell.tsx'
import { useTheme } from '../../src/context/ThemeContext.tsx'

export default function WorkspaceLayout() {
  const { tokens } = useTheme()
  return (
    <WorkspaceShell>
      <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: tokens.canvas } }} />
    </WorkspaceShell>
  )
}
