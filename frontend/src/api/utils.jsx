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
    handleApiError(error, fallbackMessage)
  }
}


