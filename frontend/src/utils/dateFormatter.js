/**
 * Утилита для форматирования дат с поддержкой локализации
 */

const monthNames = {
  kk: {
    1: 'қаңтар',
    2: 'ақпан',
    3: 'наурыз',
    4: 'сәуір',
    5: 'мамыр',
    6: 'маусым',
    7: 'шілде',
    8: 'тамыз',
    9: 'қыркүйек',
    10: 'қазан',
    11: 'қараша',
    12: 'желтоқсан',
  },
  ru: {
    1: 'января',
    2: 'февраля',
    3: 'марта',
    4: 'апреля',
    5: 'мая',
    6: 'июня',
    7: 'июля',
    8: 'августа',
    9: 'сентября',
    10: 'октября',
    11: 'ноября',
    12: 'декабря',
  },
}

/**
 * Проверяет, содержит ли строка казахские символы
 */
function hasKazakhChars(str) {
  // Казахские специфические символы: қ, ғ, ң, ұ, ө, ү, һ, і
  return /[қғңұөүһіӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(str)
}

/**
 * Проверяет, содержит ли строка русские символы
 */
function hasRussianChars(str) {
  // Русские буквы
  return /[а-яёА-ЯЁ]/.test(str)
}

/**
 * Форматирует дату с учетом языка интерфейса
 * @param {string} dateString - Дата в формате YYYY-MM-DD или ISO строке
 * @param {string} language - Язык ('kk' или 'ru')
 * @returns {string} Отформатированная дата
 */
export function formatDate(dateString, language = 'kk') {
  if (!dateString) return ''
  
  try {
    let date
    
    // Парсим дату в формате YYYY-MM-DD
    const dateParts = dateString.split('-')
    if (dateParts.length === 3) {
      date = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]))
    } else {
      date = new Date(dateString)
    }
    
    // Проверяем, что дата валидна
    if (isNaN(date.getTime())) {
      return dateString
    }
    
    // Для казахского языка всегда используем ручное форматирование,
    // так как поддержка kk-KZ в браузерах может быть неполной
    if (language === 'kk') {
      const day = date.getDate()
      const month = date.getMonth() + 1
      const year = date.getFullYear()
      const monthName = monthNames.kk[month] || month
      return `${day} ${monthName} ${year}`
    }
    
    // Для русского языка пробуем использовать встроенную локализацию
    try {
      const formatted = date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
      
      // Проверяем, что результат на русском (содержит русские буквы)
      if (formatted && hasRussianChars(formatted)) {
        return formatted
      }
    } catch (e) {
      // Если встроенная локализация не работает, используем ручное форматирование
    }
    
    // Ручное форматирование для русского языка
    const day = date.getDate()
    const month = date.getMonth() + 1
    const year = date.getFullYear()
    const monthName = monthNames.ru[month] || month
    
    return `${day} ${monthName} ${year}`
  } catch (error) {
    return dateString
  }
}

/**
 * Форматирует дату и время с учетом языка интерфейса
 * @param {string} dateString - Дата в формате ISO строке
 * @param {string} language - Язык ('kk' или 'ru')
 * @returns {string} Отформатированная дата и время
 */
export function formatDateTime(dateString, language = 'kk') {
  if (!dateString) return ''
  
  try {
    const date = new Date(dateString)
    
    if (isNaN(date.getTime())) {
      return dateString
    }
    
    // Для казахского языка всегда используем ручное форматирование
    if (language === 'kk') {
      const day = date.getDate()
      const month = date.getMonth() + 1
      const year = date.getFullYear()
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const monthName = monthNames.kk[month] || month
      return `${day} ${monthName} ${year} сағат ${hours}:${minutes}`
    }
    
    // Для русского языка пробуем использовать встроенную локализацию
    try {
      const formatted = date.toLocaleString('ru-RU', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
      
      // Проверяем, что результат на русском
      if (formatted && hasRussianChars(formatted)) {
        return formatted
      }
    } catch (e) {
      // Если встроенная локализация не работает, используем ручное форматирование
    }
    
    // Ручное форматирование для русского языка
    const day = date.getDate()
    const month = date.getMonth() + 1
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const monthName = monthNames.ru[month] || month
    
    return `${day} ${monthName} ${year} в ${hours}:${minutes}`
  } catch (error) {
    return dateString
  }
}



