const KEY = 'apapo.token'
const REFRESH_KEY = 'apapo.refresh'
const EXT_ACCOUNTS_KEY = 'apapo.webExtAccounts'

export interface CachedExtBeneficiary {
  bank_code: string
  account_number: string
  account_name: string
}

// Falls back to memory when sessionStorage is missing or blocked (private mode, tests, SSR).
// The session then lasts until the page reloads instead of failing silently.
const memory = new Map<string, string>()

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}

function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    memory.set(key, value)
  }
}

function remove(key: string) {
  memory.delete(key)
  try {
    sessionStorage.removeItem(key)
  } catch {
    // nothing stored there
  }
}

export const session = {
  get: (): string | null => read(KEY),
  set: (token: string) => write(KEY, token),
  getRefresh: (): string | null => read(REFRESH_KEY),
  setRefresh: (token: string) => write(REFRESH_KEY, token),
  getExtAccounts: (): CachedExtBeneficiary[] => {
    const raw = read(EXT_ACCOUNTS_KEY)
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  },
  saveExtAccounts: (items: CachedExtBeneficiary[]) => {
    if (items.length === 0) return
    const existing = session.getExtAccounts()
    const merged = new Map<string, CachedExtBeneficiary>()
    for (const item of [...existing, ...items]) {
      if (item.bank_code && /^\d{10}$/.test(item.account_number)) {
        merged.set(`${item.bank_code.toLowerCase()}/${item.account_number}`, {
          bank_code: item.bank_code,
          account_number: item.account_number,
          account_name: item.account_name,
        })
      }
    }
    write(EXT_ACCOUNTS_KEY, JSON.stringify([...merged.values()]))
  },
  clear: () => {
    remove(KEY)
    remove(REFRESH_KEY)
    remove(EXT_ACCOUNTS_KEY)
  },
}
