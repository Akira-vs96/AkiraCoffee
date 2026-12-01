import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react'
import { showToast } from '../utils/toast'
import { useAuth } from './AuthContext'
import { useLanguage } from './LanguageContext'
import { translations } from '../constants/translations'
import { createOrder } from '../api/orders'

const CartContext = createContext(undefined)
const CART_STORAGE_KEY = 'akira_coffee_cart'

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const { isLoggedIn, openAuthModal } = useAuth()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const addToCart = useCallback(
    (menuItem, quantity = 1) => {
      if (!menuItem?.id) {
        showToast(t.failedToAdd, 'error')
        return
      }

      if (!isLoggedIn) {
        showToast(t.loginToAddToCart, 'error')
        openAuthModal('login')
        return
      }

      // Просто добавляем в корзину, не создаем заказ сразу
      setItems((prev) => {
        const existing = prev.find((item) => item.id === menuItem.id)
        if (existing) {
          return prev.map((item) =>
            item.id === menuItem.id ? { ...item, quantity: item.quantity + quantity } : item
          )
        }
        return [...prev, { ...menuItem, quantity }]
      })
      showToast(t.addedToCart.replace('{name}', menuItem.name), 'success')
    },
    [isLoggedIn, openAuthModal, t]
  )

  const removeFromCart = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const clearCart = useCallback(() => setItems([]), [])

  const updateQuantity = useCallback((id, quantity) => {
    if (quantity <= 0) {
      removeFromCart(id)
      return
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    )
  }, [removeFromCart])

  const submitOrder = useCallback(async (tableBookingId = null) => {
    if (!isLoggedIn) {
      showToast(t.loginToOrder, 'error')
      openAuthModal('login')
      return
    }

    if (items.length === 0) {
      showToast(t.cartEmpty, 'error')
      return
    }

    try {
      const totalPrice = items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0)
      const orderItems = items.map((item) => ({
        id: item.id,
        price: item.price,
        quantity: item.quantity
      }))

      const orderData = {
        items: orderItems,
        total_price: totalPrice
      }
      
      if (tableBookingId) {
        orderData.table_booking_id = tableBookingId
      }

      await createOrder(orderData)
      
      clearCart()
      showToast(t.orderSuccess, 'success')
    } catch (error) {
      // ошибка уже обработана в api utils
    }
  }, [items, isLoggedIn, openAuthModal, clearCart, t])

  const cartCount = useMemo(() => items.reduce((total, item) => total + item.quantity, 0), [items])
  const cartTotal = useMemo(() => items.reduce((total, item) => total + (item.price || 0) * item.quantity, 0), [items])

  const value = useMemo(
    () => ({ items, addToCart, removeFromCart, clearCart, cartCount, cartTotal, updateQuantity, submitOrder }),
    [items, addToCart, removeFromCart, clearCart, cartCount, cartTotal, updateQuantity, submitOrder]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart должен использоваться внутри CartProvider')
  }
  return context
}

