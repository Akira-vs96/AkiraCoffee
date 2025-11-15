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

export async function fetchProfile() {
  return extractData(api.get('/auth/user'), 'Не удалось получить профиль')
}


