import { Platform } from 'react-native'

export function resolveApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim()
  if (envUrl) return envUrl.replace(/\/+$/, '')
  if (Platform.OS === 'android') return 'http://10.0.2.2:8080'
  return 'http://127.0.0.1:8080'
}
