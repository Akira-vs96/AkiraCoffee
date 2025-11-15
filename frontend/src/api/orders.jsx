import api from './axios'
import { extractData } from './utils'

export async function createOrder(payload) {
  return extractData(api.post('/food/order', payload), 'Не удалось оформить заказ')
}

export async function fetchAdminOrders() {
  return extractData(api.get('/admin/orders'), 'Не удалось загрузить заказы')
}

export async function fetchUserOrders() {
  return extractData(api.get('/my-orders'), 'Не удалось загрузить заказы')
}

export async function cancelOrder(orderId) {
  return extractData(api.post(`/orders/${orderId}/cancel`), 'Не удалось отменить заказ')
}


