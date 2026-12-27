import type { CsrfResponse } from './types'

export interface AdminRuntimeEnv {
  VITE_CONTACT_MODE?: string
  VITE_API_BASE_URL?: string
}

export const ADMIN_UNAUTHORIZED_EVENT = 'admin:unauthorized'

const DEFAULT_TIMEOUT_MS = 15_000
let csrfToken: string | null = null
let csrfRequest: Promise<string> | null = null

export class AdminApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly fields: Record<string, string> = {},
    public readonly retryAfter: number | null = null,
  ) {
    super(message)
    this.name = 'AdminApiError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function getAdminApiBaseUrl(env: AdminRuntimeEnv = import.meta.env): string {
  const value = env.VITE_API_BASE_URL?.trim() ?? ''
  return value.replace(/\/+$/, '')
}

export function isAdminApiConfigured(env: AdminRuntimeEnv = import.meta.env): boolean {
  return (
    getAdminApiBaseUrl(env) !== '' || (env.VITE_CONTACT_MODE?.trim().toLowerCase() ?? '') === 'api'
  )
}

export function getCachedCsrfToken(): string | null {
  return csrfToken
}

export function setCsrfToken(token: string): void {
  csrfToken = token
}

export function clearCsrfToken(): void {
  csrfToken = null
  csrfRequest = null
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  csrf?: boolean
  notifyUnauthorized?: boolean
  retryCsrf?: boolean
  timeoutMs?: number
}

function buildUrl(path: string): string {
  const baseUrl = getAdminApiBaseUrl()
  return baseUrl ? `${baseUrl}${path}` : path
}

function parseApiError(payload: unknown): {
  code: string
  message: string
  fields: Record<string, string>
} | null {
  if (!isRecord(payload) || payload.success !== false || !isRecord(payload.error)) {
    return null
  }
  const code = payload.error.code
  const message = payload.error.message
  if (typeof code !== 'string' || typeof message !== 'string') {
    return null
  }

  const fields: Record<string, string> = {}
  if (isRecord(payload.error.fields)) {
    for (const [key, value] of Object.entries(payload.error.fields)) {
      if (typeof value === 'string') {
        fields[key] = value
      }
    }
  }

  return { code, message, fields }
}

function notifyUnauthorized(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT))
  }
}

export async function adminApiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Locale':
      typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'fa' : 'en',
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (options.csrf) {
    const token = getCachedCsrfToken() ?? (await fetchCsrfToken())
    headers['X-CSRF-Token'] = token
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  let response: Response

  try {
    response = await fetch(buildUrl(path), {
      method,
      headers,
      credentials: 'include',
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    })
  } catch (error) {
    if (
      (error instanceof DOMException && error.name === 'AbortError') ||
      (error instanceof Error && error.name === 'AbortError')
    ) {
      throw new AdminApiError('timeout', 'The request timed out. Please try again.', 0)
    }
    throw new AdminApiError(
      'network_error',
      'We could not reach the administration service. Please check your connection and try again.',
      0,
    )
  } finally {
    clearTimeout(timeoutId)
  }

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const apiError = parseApiError(payload)

    if (
      response.status === 403 &&
      apiError?.code === 'csrf_invalid' &&
      options.csrf &&
      options.retryCsrf !== false
    ) {
      clearCsrfToken()
      return adminApiRequest<T>(path, { ...options, retryCsrf: false })
    }

    if (response.status === 401 && options.notifyUnauthorized !== false) {
      notifyUnauthorized()
    }

    const retryAfterHeader = response.headers.get('retry-after')
    const retryAfter =
      retryAfterHeader !== null && /^[0-9]+$/.test(retryAfterHeader)
        ? Number.parseInt(retryAfterHeader, 10)
        : null

    if (apiError) {
      throw new AdminApiError(
        apiError.code,
        apiError.message,
        response.status,
        apiError.fields,
        retryAfter,
      )
    }

    throw new AdminApiError(
      'http_error',
      'The administration service returned an unexpected response.',
      response.status,
      {},
      retryAfter,
    )
  }

  if (!isRecord(payload) || payload.success !== true || !('data' in payload)) {
    throw new AdminApiError(
      'invalid_response',
      'The server returned an unexpected response.',
      response.status,
    )
  }

  return payload.data as T
}

export interface AdminUploadOptions {
  csrf?: boolean
  notifyUnauthorized?: boolean
  retryCsrf?: boolean
  timeoutMs?: number
  onProgress?: (percent: number) => void
}

export async function adminApiUpload<T>(
  path: string,
  formData: FormData,
  options: AdminUploadOptions = {},
): Promise<T> {
  const needsCsrf = options.csrf ?? false
  const token = needsCsrf ? (getCachedCsrfToken() ?? (await fetchCsrfToken())) : null

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', buildUrl(path))
    xhr.withCredentials = true
    xhr.timeout = options.timeoutMs ?? 120_000
    xhr.setRequestHeader('Accept', 'application/json')
    if (needsCsrf && token) {
      xhr.setRequestHeader('X-CSRF-Token', token)
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        options.onProgress?.(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      }
    }

    xhr.onerror = () => {
      reject(
        new AdminApiError(
          'network_error',
          'We could not reach the administration service. Please check your connection and try again.',
          0,
        ),
      )
    }
    xhr.ontimeout = () => {
      reject(new AdminApiError('timeout', 'The upload timed out. Please try again.', 0))
    }
    xhr.onload = () => {
      let payload: unknown = null
      try {
        payload = JSON.parse(xhr.responseText || 'null')
      } catch {
        payload = null
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const apiError = parseApiError(payload)

        if (
          xhr.status === 403 &&
          apiError?.code === 'csrf_invalid' &&
          needsCsrf &&
          options.retryCsrf !== false
        ) {
          clearCsrfToken()
          adminApiUpload<T>(path, formData, { ...options, retryCsrf: false })
            .then(resolve)
            .catch(reject)
          return
        }
        if (xhr.status === 401 && options.notifyUnauthorized !== false) {
          notifyUnauthorized()
        }

        const retryAfterHeader = xhr.getResponseHeader('Retry-After')
        const retryAfter =
          retryAfterHeader !== null && /^[0-9]+$/.test(retryAfterHeader)
            ? Number.parseInt(retryAfterHeader, 10)
            : null

        if (apiError) {
          reject(
            new AdminApiError(
              apiError.code,
              apiError.message,
              xhr.status,
              apiError.fields,
              retryAfter,
            ),
          )
          return
        }
        reject(
          new AdminApiError(
            'http_error',
            'The administration service returned an unexpected response.',
            xhr.status,
            {},
            retryAfter,
          ),
        )
        return
      }

      if (!isRecord(payload) || payload.success !== true || !('data' in payload)) {
        reject(
          new AdminApiError(
            'invalid_response',
            'The server returned an unexpected response.',
            xhr.status,
          ),
        )
        return
      }
      resolve(payload.data as T)
    }

    xhr.send(formData)
  })
}

export async function fetchCsrfToken(): Promise<string> {
  if (csrfToken !== null) {
    return csrfToken
  }
  if (csrfRequest !== null) {
    return csrfRequest
  }

  csrfRequest = adminApiRequest<CsrfResponse>('/api/auth/csrf', {
    notifyUnauthorized: false,
    retryCsrf: false,
  })
    .then((data) => {
      csrfToken = data.csrfToken
      return data.csrfToken
    })
    .finally(() => {
      csrfRequest = null
    })

  return csrfRequest
}
