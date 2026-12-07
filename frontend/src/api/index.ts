import { httpApi } from './http'
import { mockApi } from './mock/mockApi'
import type { ApiService } from './service'

export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'

/** Point d'entrée unique : mocks si VITE_USE_MOCKS=true, sinon API Laravel. */
export const apiService: ApiService = USE_MOCKS ? mockApi : httpApi

export type { ApiService } from './service'
export * from './types'
export { ApiError, tokenStore } from './client'
