import api from './axios'
import { extractData } from './utils'

export async function fetchComments() {
  return extractData(api.get('/comments'), 'Не удалось загрузить отзывы')
}

export async function submitComment(payload) {
  // Преобразуем message в text для бекенда
  const backendPayload = {
    text: payload.message || payload.text,
    rating: payload.rating || 5
  }
  return extractData(api.post('/comments', backendPayload), 'Не удалось отправить отзыв')
}

export async function fetchAdminComments() {
  return extractData(api.get('/admin/comments'), 'Не удалось загрузить отзывы (админ)')
}

export async function updateCommentStatus(id, status) {
  const endpoint = status === 'approved' ? `/admin/comments/${id}/approve` : `/admin/comments/${id}/reject`
  return extractData(
    api.post(endpoint),
    'Не удалось обновить статус отзыва'
  )
}

export async function deleteComment(id) {
  return extractData(api.delete(`/admin/comments/${id}`), 'Не удалось удалить отзыв')
}


