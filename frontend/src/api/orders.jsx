import api from './axios'
import { extractData } from './utils'

export async function createOrder(payload) {
  return extractData(api.post('/food/order', payload), 'Не удалось оформить заказ')
}

export async function fetchAdminOrders() {
  return extractData(api.get('/admin/orders'), 'Не удалось загрузить заказы')
}

export async function fetchUserOrders(params = {}) {
  // Извлекаем signal из params и передаем в config axios
  const { signal, ...queryParams } = params
  const config = signal ? { signal } : {}
  return extractData(api.get('/my-orders', { params: queryParams, ...config }), 'Не удалось загрузить заказы')
}

export async function cancelOrder(orderId) {
  return extractData(api.post(`/orders/${orderId}/cancel`), 'Не удалось отменить заказ')
}

export async function processPayment(paymentData) {
  return extractData(api.post('/payment/process', paymentData), 'Не удалось обработать платеж')
}


