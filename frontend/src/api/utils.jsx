import { showToast } from '../utils/toast'

export function handleApiError(error, fallbackMessage = 'Произошла ошибка') {
  const message =
    error?.response?.data?.message || error?.message || fallbackMessage
  showToast(message, 'error')
  throw error
}

export async function extractData(promise, fallbackMessage) {
  try {
    const response = await promise
    return response.data
  } catch (error) {
    // Не обрабатываем ошибки отмены запросов
    if (error.name === 'AbortError' || error.name === 'CanceledError' || (error.code === 'ERR_CANCELED')) {
      throw error
    }
    handleApiError(error, fallbackMessage)
  }
}


