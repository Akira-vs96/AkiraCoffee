import axios from 'axios'
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../constants/storageKeys'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15000,
})

// Функция для получения текущего языка
function getCurrentLanguage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const savedLanguage = localStorage.getItem('akira_coffee_language')
      if (savedLanguage === 'kk' || savedLanguage === 'ru') {
        return savedLanguage
      }
    }
  } catch (error) {
    console.error('Failed to get language from localStorage', error)
  }
  return 'kk' // По умолчанию казахский
}

// Функция для скрытия чувствительных данных из payload
function sanitizePayload(data, isAuthRequest) {
  if (!data || typeof data !== 'object') return data
  
  const sanitized = { ...data }
  
  // Скрываем пароли и email для auth запросов
  if (isAuthRequest) {
    if ('password' in sanitized) {
      sanitized.password = '***HIDDEN***'
    }
    if ('confirm_password' in sanitized) {
      sanitized.confirm_password = '***HIDDEN***'
    }
    if ('confirmPassword' in sanitized) {
      sanitized.confirmPassword = '***HIDDEN***'
    }
    if ('email' in sanitized) {
      sanitized.email = sanitized.email ? sanitized.email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : sanitized.email
    }
  }
  
  return sanitized
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  const isAuthRequest = config.url?.includes('/auth/')
  const lang = getCurrentLanguage()

  // Добавляем язык в заголовок Accept-Language
  config.headers['Accept-Language'] = lang

  // Добавляем токен для не-auth запросов
  if (token && !isAuthRequest) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Скрываем пароли и email в payload при логировании auth-запросов
  if (config.data && isAuthRequest && typeof config.data === 'object' && import.meta.env.DEV) {
    const sanitized = sanitizePayload(config.data, true)
    console.log(`🔐 Auth request to ${config.url}:`, sanitized)
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Игнорируем ошибки отмены запросов
    if (error.name === 'AbortError' || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
      return Promise.reject(error)
    }

    const config = error.config
    const status = error.response?.status
    const isIdempotentGet = config && (!config.method || config.method.toLowerCase() === 'get')
    if (isIdempotentGet && !config._retried && [502, 503, 504].includes(status)) {
      config._retried = true
      await new Promise((resolve) => setTimeout(resolve, 1500))
      return api.request(config)
    }
    
    if (status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      localStorage.removeItem(USER_STORAGE_KEY)
      // Перенаправляем на главную страницу при 401
      if (window.location.pathname !== '/') {
        window.location.href = '/'
      }
    }
    return Promise.reject(error)
  }
)

export default api


