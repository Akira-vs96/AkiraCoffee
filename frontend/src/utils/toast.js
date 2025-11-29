import toast from 'react-hot-toast'

// Функция для показа toast с фиксированной длительностью 1.5 секунды
export function showToast(message, type = 'success', options = {}) {
  // Фиксированная длительность 1.5 секунды (1500 мс) - ВСЕГДА
  const FIXED_DURATION = 1500

  // Убираем duration из options, если она там есть, чтобы использовать фиксированную
  const { duration: _, ...restOptions } = options

  const toastOptions = {
    duration: FIXED_DURATION, // ВСЕГДА 1.5 секунды
    style: {
      borderRadius: '12px',
      padding: '16px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
      maxWidth: '400px',
    },
    ...restOptions, // Остальные опции без duration
  }

  switch (type) {
    case 'success':
      return toast.success(message, {
        ...toastOptions,
        duration: FIXED_DURATION, // Явно указываем duration
        iconTheme: {
          primary: '#a45a32',
          secondary: '#fff',
        },
      })
    case 'error':
      return toast.error(message, {
        ...toastOptions,
        duration: FIXED_DURATION, // Явно указываем duration
        iconTheme: {
          primary: '#d32f2f',
          secondary: '#fff',
        },
      })
    case 'loading':
      return toast.loading(message, {
        ...toastOptions,
        duration: FIXED_DURATION, // Явно указываем duration
      })
    default:
      return toast(message, {
        ...toastOptions,
        duration: FIXED_DURATION, // Явно указываем duration
      })
  }
}

// Переопределяем стандартные методы toast для использования нашей функции
export const toastSuccess = (message, options) => showToast(message, 'success', options)
export const toastError = (message, options) => showToast(message, 'error', options)
export const toastLoading = (message, options) => showToast(message, 'loading', options)

export default showToast
