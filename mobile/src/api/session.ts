import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import type { TokenStorage } from '@apapo/shared'

const ACCESS_KEY = 'apapo.token'
const REFRESH_KEY = 'apapo.refresh'
const THEME_KEY = 'apapo.theme'
const HIDE_BALANCE_KEY = 'apapo.hideBalance'
const EXT_ACCOUNTS_KEY = 'apapo.extAccounts'

interface CachedExternalAccount {
  bank_code: string
  account_name: string
  account_number: string
}

const cache = new Map<string, string>()

async function canUseSecureStore(): Promise<boolean> {
  if (Platform.OS === 'web') return false
  try {
    return await SecureStore.isAvailableAsync()
  } catch {
    return false
  }
}

function getWebStorage(): Storage | null {
  try {
    return typeof globalThis !== 'undefined' && 'sessionStorage' in globalThis ? globalThis.sessionStorage : null
  } catch {
    return null
  }
}

async function persistValue(key: string, value: string): Promise<void> {
  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(key, value).catch(() => undefined)
    return
  }
  try {
    getWebStorage()?.setItem(key, value)
  } catch {
    // Restricted or full web storage (e.g. Safari private mode)
  }
}

async function deleteValue(key: string): Promise<void> {
  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(key).catch(() => undefined)
    return
  }
  try {
    getWebStorage()?.removeItem(key)
  } catch {
    // Ignore restricted web storage during cleanup
  }
}

export async function hydrateSession(): Promise<void> {
  if (await canUseSecureStore()) {
    const [token, refresh, theme, hideBalance, extAccounts] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_KEY).catch(() => null),
      SecureStore.getItemAsync(REFRESH_KEY).catch(() => null),
      SecureStore.getItemAsync(THEME_KEY).catch(() => null),
      SecureStore.getItemAsync(HIDE_BALANCE_KEY).catch(() => null),
      SecureStore.getItemAsync(EXT_ACCOUNTS_KEY).catch(() => null),
    ])
    if (token) cache.set(ACCESS_KEY, token)
    if (refresh) cache.set(REFRESH_KEY, refresh)
    if (theme) cache.set(THEME_KEY, theme)
    if (hideBalance !== null) cache.set(HIDE_BALANCE_KEY, hideBalance)
    if (extAccounts) cache.set(EXT_ACCOUNTS_KEY, extAccounts)
    return
  }
  const webStorage = getWebStorage()
  if (!webStorage) return
  try {
    const token = webStorage.getItem(ACCESS_KEY)
    const refresh = webStorage.getItem(REFRESH_KEY)
    const theme = webStorage.getItem(THEME_KEY)
    const hideBalance = webStorage.getItem(HIDE_BALANCE_KEY)
    const extAccounts = webStorage.getItem(EXT_ACCOUNTS_KEY)
    if (token) cache.set(ACCESS_KEY, token)
    if (refresh) cache.set(REFRESH_KEY, refresh)
    if (theme) cache.set(THEME_KEY, theme)
    if (hideBalance !== null) cache.set(HIDE_BALANCE_KEY, hideBalance)
    if (extAccounts) cache.set(EXT_ACCOUNTS_KEY, extAccounts)
  } catch {
    // Ignore restricted web storage during hydration
  }
}

export async function clearSessionAsync(): Promise<void> {
  cache.delete(ACCESS_KEY)
  cache.delete(REFRESH_KEY)
  cache.delete(EXT_ACCOUNTS_KEY)
  await Promise.all([deleteValue(ACCESS_KEY), deleteValue(REFRESH_KEY), deleteValue(EXT_ACCOUNTS_KEY)])
}

export function getStoredTheme(): 'light' | 'dark' | null {
  const v = cache.get(THEME_KEY)
  return v === 'dark' || v === 'light' ? v : null
}

export function setStoredTheme(mode: 'light' | 'dark'): void {
  cache.set(THEME_KEY, mode)
  void persistValue(THEME_KEY, mode)
}

export function getStoredHideBalance(): boolean {
  const v = cache.get(HIDE_BALANCE_KEY)
  return v === '1' || v === 'true'
}

export function setStoredHideBalance(hide: boolean): void {
  const v = hide ? '1' : '0'
  cache.set(HIDE_BALANCE_KEY, v)
  void persistValue(HIDE_BALANCE_KEY, v)
}

function readExternalAccounts(): CachedExternalAccount[] {
  const raw = cache.get(EXT_ACCOUNTS_KEY)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (x): x is CachedExternalAccount =>
        Boolean(x) &&
        typeof x === 'object' &&
        typeof (x as CachedExternalAccount).bank_code === 'string' &&
        typeof (x as CachedExternalAccount).account_name === 'string' &&
        typeof (x as CachedExternalAccount).account_number === 'string',
    )
  } catch {
    return []
  }
}

export function rememberExternalBeneficiaries(
  dests: { bank_code: string; account_number: string; account_name: string }[],
): void {
  const valid = dests.filter((d) => d.bank_code && /^\d{10}$/.test(d.account_number))
  if (valid.length === 0) return
  const existing = readExternalAccounts()
  const freshKeys = new Set(valid.map((d) => `${d.bank_code}/${d.account_number}`))
  const merged = [
    ...valid.map((d) => ({
      bank_code: d.bank_code,
      account_name: d.account_name,
      account_number: d.account_number,
    })),
    ...existing.filter((e) => !freshKeys.has(`${e.bank_code}/${e.account_number}`)),
  ].slice(0, 20)
  const json = JSON.stringify(merged)
  cache.set(EXT_ACCOUNTS_KEY, json)
  void persistValue(EXT_ACCOUNTS_KEY, json)
}

export function resolveExternalAccountNumber(
  bankCode: string,
  maskedOrFull: string,
  accountName?: string,
): string {
  if (/^\d{10}$/.test(maskedOrFull)) return maskedOrFull
  const last4 = maskedOrFull.slice(-4)
  if (!/^\d{4}$/.test(last4)) return maskedOrFull
  const candidates = readExternalAccounts().filter(
    (e) => e.bank_code === bankCode && e.account_number.endsWith(last4),
  )
  if (candidates.length === 0) return maskedOrFull
  const trimmedName = accountName?.trim().toLowerCase()
  const exact = trimmedName
    ? candidates.filter((e) => e.account_name.trim().toLowerCase() === trimmedName)
    : []
  if (exact.length === 1) return exact[0].account_number
  if (candidates.length === 1 && !trimmedName) return candidates[0].account_number
  return maskedOrFull
}

export const mobileSession: TokenStorage = {
  get: () => cache.get(ACCESS_KEY) ?? null,
  set: (token: string) => {
    cache.set(ACCESS_KEY, token)
    void persistValue(ACCESS_KEY, token)
  },
  getRefresh: () => cache.get(REFRESH_KEY) ?? null,
  setRefresh: (token: string) => {
    cache.set(REFRESH_KEY, token)
    void persistValue(REFRESH_KEY, token)
  },
  clear: () => {
    cache.delete(ACCESS_KEY)
    cache.delete(REFRESH_KEY)
    cache.delete(EXT_ACCOUNTS_KEY)
    void deleteValue(ACCESS_KEY)
    void deleteValue(REFRESH_KEY)
    void deleteValue(EXT_ACCOUNTS_KEY)
  },
}
