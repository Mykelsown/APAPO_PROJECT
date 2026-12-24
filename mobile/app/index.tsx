import { Redirect } from 'expo-router'
import { useAuth } from '../src/context/AuthContext.tsx'

export default function AppEntry() {
  const { isAuthenticated } = useAuth()
  return <Redirect href={isAuthenticated ? '/(workspace)' : '/(auth)/create-account'} />
}
