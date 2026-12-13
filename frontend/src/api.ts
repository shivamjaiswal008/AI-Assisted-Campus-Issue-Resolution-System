/** One small wrapper around fetch for every backend call. */
const TOKEN_KEY = 'campus_token'

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value: string) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (body) headers['Content-Type'] = 'application/json'
  const saved = token.get()
  if (saved) headers.Authorization = `Bearer ${saved}`

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)
  const detail = data?.detail

  if (
    saved &&
    path !== '/auth/login' &&
    (
      response.status === 401 ||
      (response.status === 403 && detail === 'Your account has been deactivated')
    )
  ) {
    token.clear()
    window.location.assign('/')
  }

  if (!response.ok) {
    throw new Error(
      Array.isArray(detail)
        ? detail.map((d) => `${d.loc.at(-1)}: ${d.msg}`).join('. ')
        : (detail ?? 'Server error. Is the backend running?'),
    )
  }

  return data as T
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
