import { describe, expect, it, vi } from 'vitest'
import {
  ContactApiError,
  getContactApiBaseUrl,
  getContactMode,
  getContactTimeoutMs,
  submitContactInquiry,
  type ContactInquiryPayload,
} from '@/lib/contactApi'

function mockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}

const payload: ContactInquiryPayload = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'New website',
  service: 'website-development',
  budget: 'Flexible',
  message: 'I would like to discuss a new website project.',
  website: '',
}

describe('contact environment configuration', () => {
  it('defaults to mailto mode', () => {
    expect(getContactMode({})).toBe('mailto')
    expect(getContactMode({ VITE_CONTACT_MODE: 'unexpected' })).toBe('mailto')
    expect(getContactMode({ VITE_CONTACT_MODE: 'api' })).toBe('api')
  })

  it('normalizes the API base URL and timeout', () => {
    expect(getContactApiBaseUrl({ VITE_API_BASE_URL: ' http://localhost:8080/ ' })).toBe(
      'http://localhost:8080',
    )
    expect(getContactTimeoutMs({})).toBe(10_000)
    expect(getContactTimeoutMs({ VITE_API_TIMEOUT_MS: 'not-a-number' })).toBe(10_000)
    expect(getContactTimeoutMs({ VITE_API_TIMEOUT_MS: '100' })).toBe(1_000)
    expect(getContactTimeoutMs({ VITE_API_TIMEOUT_MS: '15000' })).toBe(15_000)
  })
})

describe('submitContactInquiry', () => {
  it('sends the expected JSON request and returns successful data', async () => {
    const fetchImpl = vi.fn(async () =>
      mockResponse(201, {
        success: true,
        data: {
          status: 'received',
          message: 'Thanks — your inquiry has been received.',
          inquiry: { id: 7, status: 'new' },
        },
        meta: { requestId: 'abc' },
      }),
    ) as unknown as typeof fetch

    const result = await submitContactInquiry(payload, {
      baseUrl: 'http://localhost:8080/',
      fetchImpl,
    })

    expect(result).toEqual({
      status: 'received',
      message: 'Thanks — your inquiry has been received.',
      inquiry: { id: 7, status: 'new' },
    })
    const calls = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(calls).toHaveLength(1)
    expect(calls[0]?.[0]).toBe('http://localhost:8080/api/contact')
    const init = calls[0]?.[1] as RequestInit
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'application/json',
    })
    expect(JSON.parse(String(init.body))).toEqual(payload)
  })

  it('uses a relative endpoint when no API base URL is configured', async () => {
    const fetchImpl = vi.fn(async () =>
      mockResponse(201, {
        success: true,
        data: { status: 'received' },
      }),
    ) as unknown as typeof fetch

    await submitContactInquiry(payload, { baseUrl: '', fetchImpl })
    expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]).toBe(
      '/api/contact',
    )
  })

  it('surfaces server validation fields and status', async () => {
    const fetchImpl = vi.fn(async () =>
      mockResponse(422, {
        success: false,
        error: {
          code: 'validation_failed',
          message: 'Please correct the highlighted fields.',
          fields: { email: 'Please enter a valid email address.' },
        },
      }),
    ) as unknown as typeof fetch

    await expect(submitContactInquiry(payload, { fetchImpl })).rejects.toMatchObject({
      name: 'ContactApiError',
      code: 'validation_failed',
      status: 422,
      fields: { email: 'Please enter a valid email address.' },
    })
  })

  it('converts non-JSON HTTP failures into safe errors', async () => {
    const fetchImpl = vi.fn(async () => mockResponse(500, null)) as unknown as typeof fetch

    await expect(submitContactInquiry(payload, { fetchImpl })).rejects.toMatchObject({
      code: 'http_error',
      status: 500,
    })
  })

  it('rejects malformed success payloads', async () => {
    const fetchImpl = vi.fn(async () =>
      mockResponse(200, { success: true, data: {} }),
    ) as unknown as typeof fetch

    await expect(submitContactInquiry(payload, { fetchImpl })).rejects.toMatchObject({
      code: 'invalid_response',
    })
  })

  it('converts network exceptions into a contact error', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch

    await expect(submitContactInquiry(payload, { fetchImpl })).rejects.toMatchObject({
      code: 'network_error',
      status: 0,
    })
  })

  it('aborts timed-out requests', async () => {
    const fetchImpl = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'))
          })
        }),
    ) as unknown as typeof fetch

    try {
      await submitContactInquiry(payload, { fetchImpl, timeoutMs: 5 })
      throw new Error('Expected timeout')
    } catch (error) {
      expect(error).toBeInstanceOf(ContactApiError)
      expect((error as ContactApiError).code).toBe('timeout')
    }
  })
})
