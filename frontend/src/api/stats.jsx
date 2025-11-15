import api from './axios'
import { extractData } from './utils'

export async function fetchAdminStats() {
  return extractData(api.get('/admin/stats'), 'Не удалось загрузить статистику')
}


