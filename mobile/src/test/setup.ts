jest.setTimeout(15000)

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>()
  return {
    __store: store,
    isAvailableAsync: jest.fn(async () => true),
    getItemAsync: jest.fn(async (k: string) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => {
      store.set(k, v)
    }),
    deleteItemAsync: jest.fn(async (k: string) => {
      store.delete(k)
    }),
  }
})

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => '11111111-2222-4333-8444-555555555555'),
}))

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(async () => true),
  hideAsync: jest.fn(async () => true),
}))

jest.mock('react-native-safe-area-context', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    SafeAreaProvider: ({ children }: { children?: React.ReactNode }) => React.createElement(View, { style: { flex: 1 } }, children),
    SafeAreaView: ({ children, style }: { children?: React.ReactNode; style?: unknown }) =>
      React.createElement(View, { style }, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  }
})

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  dismiss: jest.fn(),
  dismissAll: jest.fn(),
  dismissTo: jest.fn(),
  canDismiss: jest.fn(() => false),
}

jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => mockRouter),
  useFocusEffect: jest.fn((cb: () => void | (() => void)) => {
    const React = require('react')
    React.useEffect(() => cb(), [cb])
  }),
  usePathname: jest.fn(() => '/'),
  useSegments: jest.fn(() => ['(workspace)']),
  Redirect: () => null,
  Stack: Object.assign(({ children }: { children?: unknown }) => children ?? null, {
    Screen: () => null,
    Protected: ({ children, guard }: { children?: unknown; guard?: boolean }) =>
      guard ? (children ?? null) : null,
  }),
}))
