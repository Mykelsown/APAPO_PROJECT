import { createRealApi } from '@apapo/shared/api/real'
import { session } from './session'

export const realApi = createRealApi({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  storage: session,
  onUnauthorized: () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apapo:unauthorized'))
    }
  },
})
