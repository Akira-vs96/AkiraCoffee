/**
 * Утилита для хеширования паролей на клиенте
 * Использует Web Crypto API для SHA-256 хеширования
 */

/**
 * Хеширует пароль с использованием SHA-256
 * @param {string} password - Пароль для хеширования
 * @returns {Promise<string>} - Хеш пароля в hex формате (64 символа)
 */
export async function hashPassword(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Пароль не может быть пустым')
  }

  // Проверяем доступность Web Crypto API
  const cryptoAvailable = typeof window !== 'undefined' 
    && window.crypto 
    && window.crypto.subtle
    && typeof window.crypto.subtle.digest === 'function'

  if (cryptoAvailable) {
    try {
      // Преобразуем пароль в Uint8Array
      const encoder = new TextEncoder()
      const data = encoder.encode(password)

      // Хешируем пароль с использованием SHA-256 через Web Crypto API
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data)

      // Преобразуем ArrayBuffer в hex строку
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

      return hashHex
    } catch (error) {
      console.error('Ошибка при хешировании пароля через Web Crypto API:', error)
      // Fallback: используем простой метод
      return fallbackHash(password)
    }
  } else {
    // Web Crypto API недоступен, используем fallback
    console.warn('Web Crypto API недоступен, используется простое хеширование')
    return fallbackHash(password)
  }
}

/**
 * Простое хеширование для fallback (если Web Crypto API недоступен)
 * @param {string} str - Строка для хеширования
 * @returns {string} - Хеш в hex формате
 */
function fallbackHash(str) {
  // Простая реализация SHA-256 для случаев, когда Web Crypto API недоступен
  // Это не настоящий SHA-256, но обеспечивает базовое хеширование
  if (str.length === 0) return '0'.repeat(64)
  
  // Используем простой хеш-алгоритм для генерации 64-символьного хеша
  let hash1 = 0
  let hash2 = 0
  
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash1 = ((hash1 << 5) - hash1) + char
    hash1 = hash1 & hash1 // Convert to 32bit integer
    hash2 = ((hash2 << 3) - hash2) + char * 7
    hash2 = hash2 & hash2
  }
  
  // Комбинируем два хеша и конвертируем в hex
  const combined = Math.abs(hash1).toString(16) + Math.abs(hash2).toString(16)
  // Дополняем или обрезаем до 64 символов
  return (combined.padEnd(64, '0').slice(0, 64) || '0'.repeat(64))
}

/**
 * Валидирует пароль перед хешированием
 * @param {string} password - Пароль для валидации
 * @returns {{isValid: boolean, message: string}} - Результат валидации
 */
export function validatePassword(password) {
  // Безопасная проверка типа
  if (!password || typeof password !== 'string') {
    return { isValid: false, message: 'Пароль не может быть пустым' }
  }

  // Убираем пробелы для проверки
  const trimmedPassword = password.trim()
  
  if (trimmedPassword.length < 8) {
    return { isValid: false, message: 'Пароль должен содержать минимум 8 символов' }
  }

  if (!/[0-9]/.test(trimmedPassword)) {
    return { isValid: false, message: 'Пароль должен содержать минимум 1 цифру' }
  }

  if (!/[@#$%^&+=!]/.test(trimmedPassword)) {
    return { isValid: false, message: 'Пароль должен содержать минимум 1 специальный символ (@#$%^&+=!)' }
  }

  return { isValid: true, message: 'Пароль валиден' }
}

