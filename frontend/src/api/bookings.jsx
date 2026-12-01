import api from './axios'
import { extractData } from './utils'

export async function createBooking(payload) {
  return extractData(api.post('/table/book', payload), 'Не удалось создать бронь')
}

export async function fetchAdminBookings() {
  return extractData(api.get('/admin/bookings'), 'Не удалось загрузить бронирования')
}

export async function fetchUserBookings() {
  return extractData(api.get('/my-orders'), 'Не удалось загрузить бронирования')
}

export async function cancelBooking(bookingId) {
  return extractData(api.post(`/table/cancel/${bookingId}`), 'Не удалось отменить бронирование')
}

export async function getActiveBooking() {
  return extractData(api.get('/active-booking'), 'Не удалось загрузить активное бронирование')
}

export async function fetchTableAvailability(date, time) {
  return extractData(
    api.get('/table/availability', { params: { date, time } }),
    'Не удалось загрузить схему зала'
  )
}

export async function fetchTableLayout() {
  return extractData(api.get('/table/layout'), 'Не удалось загрузить схему зала')
}


