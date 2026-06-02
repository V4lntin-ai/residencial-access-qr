import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // envía la cookie refresh_token automáticamente
})

// Token de acceso en memoria (nunca en localStorage)
let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

// Adjunta el Bearer en cada request
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// Refresca el token automáticamente al recibir 401
let isRefreshing = false
let queue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = []

function processQueue(error: unknown, token: string | null) {
  queue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token!)
  })
  queue = []
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config

    const is401 = error.response?.status === 401
    const isRefreshEndpoint = original.url?.includes('/auth/refresh')
    const isLoginEndpoint = original.url?.includes('/auth/login')
    const alreadyRetried = original._retry

    if (!is401 || isRefreshEndpoint || isLoginEndpoint || alreadyRetried) {
      return Promise.reject(error)
    }

    original._retry = true

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        queue.push({
          resolve: (token) => {
            original.headers.Authorization = `Bearer ${token}`
            resolve(api(original))
          },
          reject,
        })
      })
    }

    isRefreshing = true

    try {
      const { data } = await api.post<{ access_token: string }>('/auth/refresh')
      setAccessToken(data.access_token)
      processQueue(null, data.access_token)
      original.headers.Authorization = `Bearer ${data.access_token}`
      return api(original)
    } catch (refreshError) {
      setAccessToken(null)
      processQueue(refreshError, null)
      // Forzar logout — el contexto escucha este evento
      window.dispatchEvent(new Event('auth:logout'))
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)
