import { Redirect } from 'expo-router'
import { useAuth } from '../../src/context/AuthContext.tsx'

export default function AuthIndex() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Redirect href="/(workspace)" />
  return <Redirect href="/(auth)/create-account" />
}
