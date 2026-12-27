export type ContactMode = 'mailto' | 'api'

export interface ContactRuntimeEnv {
  VITE_CONTACT_MODE?: string
  VITE_API_BASE_URL?: string
  VITE_API_TIMEOUT_MS?: string
}

export interface ContactInquiryPayload {
  name: string
  email: string
  subject: string
  service: string
  budget?: string
  message: string
  website: string
}

export interface ContactInquiryResult {
  status: string
  message?: string
  inquiry?: {
    id: number
    status: string
  }
}

export interface ContactApiErrorPayload {
  code: string
  message: string
  fields?: Record<string, string>
}

export class ContactApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly fields: Record<string, string> = {},
  ) {
    super(message)
    this.name = 'ContactApiError'
  }
}

export interface SubmitContactOptions {
  baseUrl?: string
  timeoutMs?: number
  fetchImpl?: typeof fetch
}

const DEFAULT_TIMEOUT_MS = 10_000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function getContactMode(env: ContactRuntimeEnv = import.meta.env): ContactMode {
  return env.VITE_CONTACT_MODE?.trim().toLowerCase() === 'api' ? 'api' : 'mailto'
}

export function getContactApiBaseUrl(env: ContactRuntimeEnv = import.meta.env): string {
  const value = env.VITE_API_BASE_URL?.trim() ?? ''
  return value.replace(/\/+$/, '')
}

export function getContactTimeoutMs(env: ContactRuntimeEnv = import.meta.env): number {
  const value = env.VITE_API_TIMEOUT_MS?.trim()
  if (!value) {
    return DEFAULT_TIMEOUT_MS
  }

  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_TIMEOUT_MS
  }

  return Math.min(Math.max(parsed, 1_000), 60_000)
}

function parseApiError(payload: unknown): ContactApiErrorPayload | null {
  if (!isRecord(payload) || payload.success !== false || !isRecord(payload.error)) {
    return null
  }

  const { code, message, fields } = payload.error
  if (typeof code !== 'string' || typeof message !== 'string') {
    return null
  }

  let parsedFields: Record<string, string> | undefined
  if (isRecord(fields)) {
    parsedFields = {}
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value === 'string') {
        parsedFields[key] = value
      }
    }
  }

  return { code, message, fields: parsedFields }
}

function isSuccessResponse(payload: unknown): payload is {
  success: true
  data: ContactInquiryResult
} {
  return (
    isRecord(payload) &&
    payload.success === true &&
    isRecord(payload.data) &&
    typeof payload.data.status === 'string'
  )
}

export async function submitContactInquiry(
  payload: ContactInquiryPayload,
  options: SubmitContactOptions = {},
): Promise<ContactInquiryResult> {
  const baseUrl = (options.baseUrl ?? getContactApiBaseUrl()).replace(/\/+$/, '')
  const endpoint = baseUrl ? `${baseUrl}/api/contact` : '/api/contact'
  const timeoutMs = options.timeoutMs ?? getContactTimeoutMs()
  const fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    let response: Response
    try {
      response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Locale':
            typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'fa' : 'en',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === 'AbortError')
      ) {
        throw new ContactApiError(
          'timeout',
          'The request timed out. Please try again, or email directly.',
          0,
        )
      }
      throw new ContactApiError(
        'network_error',
        'We could not reach the inquiry service. Please check your connection and try again, or email directly.',
        0,
      )
    }

    let data: unknown = null
    try {
      data = await response.json()
    } catch {
      data = null
    }

    if (!response.ok) {
      const apiError = parseApiError(data)
      if (apiError) {
        throw new ContactApiError(apiError.code, apiError.message, response.status, apiError.fields)
      }
      throw new ContactApiError(
        'http_error',
        'We could not send your inquiry right now. Please try again, or email directly.',
        response.status,
      )
    }

    if (!isSuccessResponse(data)) {
      throw new ContactApiError(
        'invalid_response',
        'The inquiry service returned an unexpected response. Please try again, or email directly.',
        response.status,
      )
    }

    return data.data
  } finally {
    clearTimeout(timeoutId)
  }
}
