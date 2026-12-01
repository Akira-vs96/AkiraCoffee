import api from './axios'
import { extractData } from './utils'

export function fetchNotifications() {
  return extractData(api.get('/notifications'), 'Не удалось загрузить уведомления')
}

export function markNotificationRead(id) {
  return extractData(api.post(`/notifications/${id}/read`), 'Не удалось обновить уведомление')
}
