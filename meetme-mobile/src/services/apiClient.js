import axios from 'axios'
import { API_BASE_URL, API_TIMEOUT_MS, ENDPOINTS } from '../constants/api'
import { getToken } from './tokenStorage'

let inMemoryToken = null
let unauthorizedHandler = null

export const setAuthToken = (token) => {
  inMemoryToken = token || null
}

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

apiClient.interceptors.request.use(
  async (config) => {
    let token = inMemoryToken
    if (!token) {
      try {
        token = await getToken()
      } catch {
        token = null
      }
    }
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

const AUTH_CREDENTIAL_ROUTES = [
  ENDPOINTS.AUTH.LOGIN,
  ENDPOINTS.AUTH.REGISTER,
]

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const requestUrl = error?.config?.url || ''
    const hadAuthHeader = Boolean(error?.config?.headers?.Authorization)
    const skipUnauthorizedHandler = Boolean(error?.config?.skipUnauthorizedHandler)
    const isAuthCredentialEndpoint = AUTH_CREDENTIAL_ROUTES.some((route) =>
      requestUrl.includes(route)
    )

    if (
      status === 401 &&
      hadAuthHeader &&
      !skipUnauthorizedHandler &&
      !isAuthCredentialEndpoint &&
      unauthorizedHandler
    ) {
      unauthorizedHandler()
    }

    return Promise.reject(error)
  }
)

export default apiClient
