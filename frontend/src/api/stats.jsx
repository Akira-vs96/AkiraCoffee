import api from './axios'
import { extractData } from './utils'

export async function fetchAdminStats() {
  return extractData(api.get('/admin/stats'), 'Не удалось загрузить статистику')
}

export async function fetchAdminAnalytics() {
  return extractData(api.get('/admin/analytics'), 'Не удалось загрузить аналитику')
}


