import api from './axios'
import { extractData } from './utils'

export async function fetchMenu(params = {}) {
  // Извлекаем signal из params и передаем в config axios
  const { signal, ...queryParams } = params
  const config = signal ? { signal } : {}
  return extractData(api.get('/menu', { params: queryParams, ...config }), 'Не удалось загрузить меню')
}

export async function fetchFeaturedMenu() {
  return extractData(api.get('/menu', { params: { featured: true, limit: 4 } }), 'Не удалось загрузить популярные позиции')
}

export async function createMenuItem(payload) {
  return extractData(api.post('/admin/menu', payload), 'Не удалось создать позицию меню')
}

export async function updateMenuItem(id, payload) {
  return extractData(api.put(`/admin/menu/${id}`, payload), 'Не удалось обновить позицию меню')
}

export async function deleteMenuItem(id) {
  return extractData(api.delete(`/admin/menu/${id}`), 'Не удалось удалить позицию меню')
}


