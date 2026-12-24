import { Platform, Text } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { act, render, waitFor } from '@testing-library/react-native'
import { resolveApiBaseUrl } from '../api/config.ts'
import { clearSessionAsync, hydrateSession, mobileSession, rememberExternalBeneficiaries, resolveExternalAccountNumber } from '../api/session.ts'
import { api } from '../api/client.ts'
import { AuthProvider, useAuth } from '../context/AuthContext.tsx'
import { PrivacyProvider, usePrivacy } from '../context/PrivacyContext.tsx'
import { ThemeProvider } from '../context/ThemeContext.tsx'
import { newIdempotencyKey } from '../lib/uuid.ts'

describe('mobileSession & SecureStore hydration', () => {
  const mockedSecureStore = SecureStore as unknown as {
    __store: Map<string, string>
    isAvailableAsync: jest.Mock
    getItemAsync: jest.Mock
    setItemAsync: jest.Mock
    deleteItemAsync: jest.Mock
  }

  beforeEach(async () => {
    mockedSecureStore.__store.clear()
    jest.clearAllMocks()
    await clearSessionAsync()
  })

  it('hydrates synchronous cache from SecureStore on native', async () => {
    mockedSecureStore.__store.set('apapo.token', 'access-123')
    mockedSecureStore.__store.set('apapo.refresh', 'refresh-456')

    await hydrateSession()

    expect(mobileSession.get()).toBe('access-123')
    expect(mobileSession.getRefresh()).toBe('refresh-456')
  })

  it('writes synchronously to Map cache and asynchronously to SecureStore', async () => {
    mobileSession.set('tok-abc')
    mobileSession.setRefresh('ref-xyz')

    expect(mobileSession.get()).toBe('tok-abc')
    expect(mobileSession.getRefresh()).toBe('ref-xyz')

    await waitFor(() => {
      expect(mockedSecureStore.setItemAsync).toHaveBeenCalledWith('apapo.token', 'tok-abc')
      expect(mockedSecureStore.setItemAsync).toHaveBeenCalledWith('apapo.refresh', 'ref-xyz')
    })

    await clearSessionAsync()
    expect(mobileSession.get()).toBeNull()
    expect(mockedSecureStore.deleteItemAsync).toHaveBeenCalledWith('apapo.token')
  })

  it('falls back to sessionStorage on Web when SecureStore is unavailable', async () => {
    const origOs = Platform.OS
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true })
    const webStore = new Map<string, string>()
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: {
        getItem: (k: string) => webStore.get(k) ?? null,
        setItem: (k: string, v: string) => webStore.set(k, v),
        removeItem: (k: string) => webStore.delete(k),
      },
      configurable: true,
    })

    webStore.set('apapo.token', 'web-tok-1')
    await hydrateSession()
    expect(mobileSession.get()).toBe('web-tok-1')

    mobileSession.set('web-tok-2')
    await waitFor(() => {
      expect(webStore.get('apapo.token')).toBe('web-tok-2')
    })

    Object.defineProperty(Platform, 'OS', { value: origOs, configurable: true })
  })

  it('handles QuotaExceededError / restricted sessionStorage safely on Web', async () => {
    const origOs = Platform.OS
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true })
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: {
        getItem: () => {
          throw new Error('SecurityError')
        },
        setItem: () => {
          throw new Error('QuotaExceededError')
        },
        removeItem: () => {
          throw new Error('SecurityError')
        },
      },
      configurable: true,
    })

    await expect(hydrateSession()).resolves.toBeUndefined()
    expect(() => mobileSession.set('tok-restricted')).not.toThrow()
    expect(mobileSession.get()).toBe('tok-restricted')
    await expect(clearSessionAsync()).resolves.toBeUndefined()
    expect(mobileSession.get()).toBeNull()

    Object.defineProperty(Platform, 'OS', { value: origOs, configurable: true })
  })

  it('generates UUID idempotency keys via expo-crypto', () => {
    expect(newIdempotencyKey()).toBe('11111111-2222-4333-8444-555555555555')
  })

  it('resolves API base URL from EXPO_PUBLIC_API_BASE_URL or platform defaults', () => {
    const prev = process.env.EXPO_PUBLIC_API_BASE_URL
    delete process.env.EXPO_PUBLIC_API_BASE_URL
    expect(['http://127.0.0.1:8080', 'http://10.0.2.2:8080']).toContain(resolveApiBaseUrl())

    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.apapo.ng///'
    expect(resolveApiBaseUrl()).toBe('https://api.apapo.ng')

    if (prev === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL
    else process.env.EXPO_PUBLIC_API_BASE_URL = prev
  })

  it('AuthProvider clears memory & SecureStore in finally block even if logout API fails', async () => {
    mobileSession.set('tok-live')
    mobileSession.setRefresh('ref-live')
    const spyLogout = jest.spyOn(api.auth, 'logout').mockRejectedValueOnce(new Error('network down'))

    let doLogout: (() => Promise<void>) | undefined
    function Probe() {
      const { token, isHydrating, logout } = useAuth()
      doLogout = logout
      return <Text testID="probe">{isHydrating ? 'hydrating' : token ?? 'none'}</Text>
    }

    const screen = await render(
      <ThemeProvider>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </ThemeProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('probe').props.children).toBe('tok-live')
    })

    await act(async () => {
      await doLogout?.()
    })

    expect(spyLogout).toHaveBeenCalled()
    expect(mobileSession.get()).toBeNull()
    expect(screen.getByTestId('probe').props.children).toBe('none')
    spyLogout.mockRestore()
  })

  it('persists and hydrates apapo.hideBalance via SecureStore and Web sessionStorage', async () => {
    mockedSecureStore.__store.set('apapo.hideBalance', '1')

    function PrivacyProbe() {
      const { hideBalance, setHideBalance } = usePrivacy()
      const { isHydrating } = useAuth()
      return (
        <Text
          testID="privacy-probe"
          onPress={() => setHideBalance(false)}
        >{`${isHydrating}:${hideBalance}`}</Text>
      )
    }

    const screen = await render(
      <ThemeProvider>
        <PrivacyProvider>
          <AuthProvider>
            <PrivacyProbe />
          </AuthProvider>
        </PrivacyProvider>
      </ThemeProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('privacy-probe').props.children).toBe('false:true')
    })

    // Web sessionStorage persistence check
    const origOs = Platform.OS
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true })
    const webStore = new Map<string, string>()
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: {
        getItem: (k: string) => webStore.get(k) ?? null,
        setItem: (k: string, v: string) => webStore.set(k, v),
        removeItem: (k: string) => webStore.delete(k),
      },
      configurable: true,
    })

    webStore.set('apapo.hideBalance', '1')
    await hydrateSession()
    expect(webStore.get('apapo.hideBalance')).toBe('1')

    Object.defineProperty(Platform, 'OS', { value: origOs, configurable: true })
  })

  it('remembers and resolves masked external beneficiaries and clears them on logout', async () => {
    rememberExternalBeneficiaries([
      { bank_code: 'harbor', account_number: '2000000011', account_name: 'Reserve Alpha' },
      { bank_code: 'savanna', account_number: '******0022', account_name: 'Masked Skip' },
    ])

    expect(resolveExternalAccountNumber('harbor', '******0011', 'Reserve Alpha')).toBe('2000000011')
    expect(resolveExternalAccountNumber('savanna', '******0022', 'Masked Skip')).toBe('******0022')

    await waitFor(() => {
      expect(mockedSecureStore.setItemAsync).toHaveBeenCalledWith(
        'apapo.extAccounts',
        expect.stringContaining('2000000011'),
      )
    })

    await clearSessionAsync()
    expect(resolveExternalAccountNumber('harbor', '******0011', 'Reserve Alpha')).toBe('******0011')
    expect(mockedSecureStore.deleteItemAsync).toHaveBeenCalledWith('apapo.extAccounts')
  })

  it('returns masked target when same-bank last4 candidates are ambiguous without a unique name match', () => {
    rememberExternalBeneficiaries([
      { bank_code: 'harbor', account_number: '2000000011', account_name: 'Ada Obi' },
      { bank_code: 'harbor', account_number: '3000000011', account_name: 'Ada Obi' },
      { bank_code: 'zenith', account_number: '2000000033', account_name: 'Chidi Eze' },
      { bank_code: 'zenith', account_number: '3000000033', account_name: 'Bola Ade' },
    ])

    expect(resolveExternalAccountNumber('harbor', '******0011', 'Ada Obi')).toBe('******0011')
    expect(resolveExternalAccountNumber('harbor', '******0011')).toBe('******0011')
    expect(resolveExternalAccountNumber('zenith', '******0033', 'Bola Ade')).toBe('3000000033')
    expect(resolveExternalAccountNumber('zenith', '******0033', 'Unknown Name')).toBe('******0033')
  })
})
