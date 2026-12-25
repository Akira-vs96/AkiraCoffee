import api from './axios'
import { extractData } from './utils'

export async function loginUser(credentials) {
  return extractData(api.post('/auth/login', credentials), 'Не удалось войти')
}

export async function registerUser(payload) {
  // Преобразуем confirmPassword в confirm_password для бекенда
  const backendPayload = {
    ...payload,
    confirm_password: payload.confirmPassword || payload.confirm_password
  }
  return extractData(api.post('/auth/register', backendPayload), 'Не удалось зарегистрироваться')
}

export async function logoutUser() {
  return api.post('/auth/logout')
}

export async function fetchProfile(signal) {
  const config = signal ? { signal } : {}
  const data = await extractData(api.get('/auth/user', config), 'Не удалось получить профиль')
  // Возвращаем user из ответа, если он есть
  return data?.user || data
}


