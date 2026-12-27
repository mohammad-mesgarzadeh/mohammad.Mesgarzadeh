import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ADMIN_UNAUTHORIZED_EVENT,
  AdminApiError,
  adminApiRequest,
  clearCsrfToken,
  getCachedCsrfToken,
} from '@/features/admin/api/client'
import { authService } from '@/features/admin/auth/services/authService'

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  const normalizedHeaders = new Map(
    Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]),
  )
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: {
      get: (name: string) => normalizedHeaders.get(name.toLowerCase()) ?? null,
    },
  } as unknown as Response
}

const admin = {
  id: 1,
  name: 'Site Admin',
  email: 'admin@example.test',
  role: 'admin',
  lastLoginAt: null,
  createdAt: '2026-01-01 00:00:00',
}

describe('admin API client', () => {
  beforeEach(() => {
    clearCsrfToken()
    vi.stubEnv('VITE_CONTACT_MODE', 'api')
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.test')
  })

  afterEach(() => {
    clearCsrfToken()
  })

  it('fetches a CSRF token and sends credentialed login requests with the header', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { csrfToken: 'csrf-1' } }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          success: true,
          data: { admin, csrfToken: 'csrf-2' },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    const result = await authService.login('admin@example.test', 'CorrectHorseBatteryStaple!')

    expect(result.admin.email).toBe('admin@example.test')
    expect(getCachedCsrfToken()).toBe('csrf-2')
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const firstCall = fetchMock.mock.calls[0]
    expect(firstCall?.[0]).toBe('http://api.test/api/auth/csrf')
    expect((firstCall?.[1] as RequestInit).credentials).toBe('include')

    const secondCall = fetchMock.mock.calls[1]
    expect(secondCall?.[0]).toBe('http://api.test/api/auth/login')
    const init = secondCall?.[1] as RequestInit
    expect(init.credentials).toBe('include')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>)['X-CSRF-Token']).toBe('csrf-1')
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'admin@example.test',
      password: 'CorrectHorseBatteryStaple!',
    })
  })

  it('refreshes the CSRF token and retries once when the token is rejected', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { csrfToken: 'old-token' } }))
      .mockResolvedValueOnce(
        jsonResponse(403, {
          success: false,
          error: { code: 'csrf_invalid', message: 'Invalid or missing CSRF token.' },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { csrfToken: 'new-token' } }))
      .mockResolvedValueOnce(
        jsonResponse(200, { success: true, data: { admin, csrfToken: 'csrf-3' } }),
      )
    vi.stubGlobal('fetch', fetchMock)

    await authService.login('admin@example.test', 'CorrectHorseBatteryStaple!')

    expect(fetchMock).toHaveBeenCalledTimes(4)
    const retryInit = fetchMock.mock.calls[3]?.[1] as RequestInit
    expect((retryInit.headers as Record<string, string>)['X-CSRF-Token']).toBe('new-token')
  })

  it('maps API errors including validation fields and Retry-After', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse(
        429,
        {
          success: false,
          error: { code: 'rate_limited', message: 'Too many requests. Please try again later.' },
        },
        { 'Retry-After': '120' },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      adminApiRequest('/api/auth/login', { method: 'POST', body: {}, notifyUnauthorized: false }),
    ).rejects.toMatchObject({
      code: 'rate_limited',
      status: 429,
      retryAfter: 120,
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse(422, {
        success: false,
        error: {
          code: 'validation_failed',
          message: 'Please correct the highlighted fields.',
          fields: { email: 'Please enter a valid email address.' },
        },
      }),
    )
    try {
      await adminApiRequest('/api/auth/login', { method: 'POST', body: {} })
      throw new Error('expected rejection')
    } catch (error) {
      expect(error).toBeInstanceOf(AdminApiError)
      expect((error as AdminApiError).fields.email).toBe('Please enter a valid email address.')
    }
  })

  it('emits an unauthorized event when an authenticated request returns 401', async () => {
    const listener = vi.fn()
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, listener)
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse(401, {
        success: false,
        error: { code: 'unauthenticated', message: 'Authentication is required.' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(adminApiRequest('/api/admin/dashboard')).rejects.toMatchObject({ status: 401 })
    expect(listener).toHaveBeenCalledTimes(1)
    window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, listener)
  })

  it('does not emit the unauthorized event for a failed login attempt', async () => {
    const listener = vi.fn()
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, listener)
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { csrfToken: 'csrf-1' } }))
      .mockResolvedValueOnce(
        jsonResponse(401, {
          success: false,
          error: {
            code: 'invalid_credentials',
            message: 'The email address or password is incorrect.',
          },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    await expect(authService.login('admin@example.test', 'wrong')).rejects.toMatchObject({
      status: 401,
      code: 'invalid_credentials',
    })
    expect(listener).not.toHaveBeenCalled()
    window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, listener)
  })
})
