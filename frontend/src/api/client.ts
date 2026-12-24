import type { Api } from '@apapo/shared/api/client'
import { realApi } from './real'

export type { Api, ApiClientConfig, TokenStorage } from '@apapo/shared/api/client'

export const api: Api = realApi
