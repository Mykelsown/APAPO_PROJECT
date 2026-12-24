import { createRealApi, type Api } from '@apapo/shared'
import { resolveApiBaseUrl } from './config.ts'
import { mobileSession } from './session.ts'

let unauthorizedListener: (() => void) | null = null

export function setUnauthorizedHandler(fn: (() => void) | null): void {
  unauthorizedListener = fn
}

export const api: Api = createRealApi({
  baseUrl: resolveApiBaseUrl(),
  storage: mobileSession,
  onUnauthorized: () => unauthorizedListener?.(),
})
