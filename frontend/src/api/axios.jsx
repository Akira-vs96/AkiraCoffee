import axios from 'axios'
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../constants/storageKeys'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true
})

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

  // Добавляем токен для не-auth запросов
  if (token && !isAuthRequest) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Скрываем пароли и email в payload для auth запросов
  // Сохраняем оригинальные данные для реальной отправки
  if (config.data && isAuthRequest && typeof config.data === 'object') {
    // Сохраняем оригинальные данные для отправки
    config._originalData = JSON.parse(JSON.stringify(config.data))
    
    // В development логируем санитизированные данные
    if (process.env.NODE_ENV === 'development') {
      const sanitized = sanitizePayload(config.data, true)
      console.log(`🔐 Auth request to ${config.url}:`, sanitized)
    }
    
    // ВАЖНО: Внимание - полностью скрыть данные из Network tab браузера невозможно,
    // так как браузер показывает реальные HTTP запросы, отправленные на сервер.
    // Однако, мы предотвращаем их логирование в консоли.
    // Для полной защиты данных от просмотра в Network tab требуется использование
    // HTTPS и шифрование данных на уровне приложения.
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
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


