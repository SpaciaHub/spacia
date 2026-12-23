export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://spacia-api-1.onrender.com/api'

export interface AiProofResult {
  score: number
  status: 'not_run' | 'pass' | 'review' | 'fail'
  provider: 'openai' | 'heuristic'
  evidence?: { photo: number; detected: string[] }[]
  detected: string[]
  missing: string[]
  matched_amenities: string[]
  unverified_amenities: string[]
  warnings: string[]
  summary: string
  analyzed_at: string
}

export const SESSION_EXPIRED = 'spacia:session-expired'

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export function retryRead(error: unknown) {
  return error instanceof ApiError && (error.status === 0 || error.status === 408 || error.status >= 500)
}

async function apiResponse(path: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new ApiError('Could not reach Spacia. Please try again.', 0)
  }

  if (!res.ok) {
    // A delayed rejection from an old session must not log out a new one.
    if (res.status === 401 && token && token === localStorage.getItem('token')) {
      window.dispatchEvent(new Event(SESSION_EXPIRED))
    }
    const data = await res.json().catch(() => null)
    throw new ApiError(data?.message || 'Request failed', res.status)
  }
  return res
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await apiResponse(path, options)
  if (res.status === 204) return undefined as T
  return res.json().catch(() => {
    throw new ApiError('Spacia returned an incomplete response. Please try again.', 502)
  })
}

export const api = {
  auth: {
    resendVerification: () => request<{ message: string }>('/auth/resend-verification', { method: 'POST' }),
    signup: (body: object) => request('/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
    login: (body: object) => request<{ token: string; user: object }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    me: () => request('/auth/me'),
    forgotPassword: (email: string) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPassword: (token: string, password: string) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
  },
  listings: {
    getAll: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : ''
      return request(`/listings${qs}`)
    },
    getOne: (id: string) => request(`/listings/${id}`),
    getOwned: (id: string) => request(`/listings/mine/${id}`),
    getMine: () => request('/listings/mine'),
    create: (body: object) => request('/listings', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: object) => request(`/listings/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    confirmAvailability: (id: string) => request(`/listings/${id}/confirm-availability`, { method: 'PATCH' }),
    delete: (id: string) => request(`/listings/${id}`, { method: 'DELETE' }),
  },
  saved: {
    getAll: () => request('/saved'),
    getIds: () => request<{ ids: string[] }>('/saved/ids'),
    toggle: (listingId: string) => request<{ saved: boolean }>(`/saved/${listingId}/toggle`, { method: 'POST' }),
  },
  payments: {
    initialize: (listing_id: string) => request<{ authorization_url: string; reference: string }>('/payments/initialize', { method: 'POST', body: JSON.stringify({ listing_id }) }),
    verify: (reference: string) => request(`/payments/verify/${encodeURIComponent(reference)}`),
  },
  verification: {
    getStatus: () => request('/verification/status'),
    requestInPerson: () => request('/verification/in-person', { method: 'POST', body: JSON.stringify({ consent: true }) }),
    submit: async (body: FormData) => {
      const res = await fetch(`${API_BASE_URL}/verification/submit`, {
        method: 'POST', headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }, body,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Could not submit documents.')
      return data
    },
  },
  reviews: {
    getForListing: (listingId: string) => request(`/listings/${listingId}/reviews`),
    create: (listingId: string, body: object) =>
      request(`/listings/${listingId}/reviews`, { method: 'POST', body: JSON.stringify(body) }),
  },
  messages: {
    markRead: (id: string, last_message_at: string) => request<Record<string, string>>(`/conversations/${id}/read`, { method: 'PATCH', body: JSON.stringify({ last_message_at }) }),
    getAll: () => request('/conversations'),
    getOne: (id: string) => request(`/conversations/${id}`),
    start: (body: object) => request('/conversations', { method: 'POST', body: JSON.stringify(body) }),
    send: (id: string, body: object) => request(`/conversations/${id}/messages`, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
    photo: async (id: string, photo: string, preview: boolean, signal: AbortSignal) =>
      (await apiResponse(`/conversations/${id}/photos/${photo}${preview ? '?preview=1' : ''}`, { signal, cache: 'no-store' })).blob(),
    reportPhoto: (id: string, photo: string, reason: string, details: string) =>
      request(`/conversations/${id}/photos/${photo}/report`, { method: 'POST', body: JSON.stringify({ reason, details }) }),
  },
  viewings: {
    request: (body: object) => request('/viewings', { method: 'POST', body: JSON.stringify(body) }),
    getAll: () => request('/viewings'),
    updateStatus: (id: string, status: string) => request(`/viewings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  },
  reports: {
    create: (body: object) => request('/reports', { method: 'POST', body: JSON.stringify(body) }),
  },
  listers: {
    getOne: (id: string) => request(`/listers/${id}`),
  },
  payout: {
    getAccount: () => request<{ configured: boolean; bank_name: string | null; account_number: string | null; account_name: string | null }>('/payout/account'),
    banks: () => request<{ banks: { name: string; code: string }[] }>('/payout/banks'),
    resolve: (bank_code: string, account_number: string) =>
      request<{ account_number: string; account_name: string }>('/payout/resolve', { method: 'POST', body: JSON.stringify({ bank_code, account_number }) }),
    saveAccount: (body: { bank_code: string; bank_name: string; account_number: string }) =>
      request<{ bank_name: string; account_number: string; account_name: string; configured: boolean }>('/payout/account', { method: 'POST', body: JSON.stringify(body) }),
  },
  reservations: {
    verify: (reference: string) =>
      request<{ secured: boolean; listing_id: string; state: 'secured' | 'processing' | 'refunding' | 'refunded' | 'refund_failed' }>(`/reservations/verify/${encodeURIComponent(reference)}`),
    confirm: (id: string) => request(`/reservations/${id}/confirm`, { method: 'POST' }),
    refund: (id: string) => request(`/reservations/${id}/refund`, { method: 'POST' }),
    mine: () => request('/reservations/mine'),
    received: () => request('/reservations/received'),
    retryRefund: (id: string) => request(`/reservations/${id}/retry-refund`, { method: 'POST' }),
    retryPayout: (id: string) => request(`/reservations/${id}/retry-payout`, { method: 'POST' }),
  },
  copilot: {
    recommend: (prompt: string) =>
      request('/copilot/recommend', { method: 'POST', body: JSON.stringify({ prompt }) }),
  },
  upload: {
    photos: async (files: File[], tour = false): Promise<{ urls: string[]; ai_proof?: AiProofResult }> => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const form = new FormData()
      if (tour) form.append('media', 'tour')
      files.forEach((f) => form.append('photos', f))
      const res = await fetch(`${API_BASE_URL}/upload/photos`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      return data as { urls: string[]; ai_proof?: AiProofResult }
    },
  },
}
