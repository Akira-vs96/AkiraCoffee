import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { showToast } from '../utils/toast'
import { loginUser as loginRequest, registerUser as registerRequest, fetchProfile } from '../api/auth'
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../constants/storageKeys'

const AuthContext = createContext(undefined)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const [isAuthenticating, setIsAuthenticating] = useState(true)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [authView, setAuthView] = useState('login')

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
    const storedUser = localStorage.getItem(USER_STORAGE_KEY)

    async function hydrateSession() {
      if (storedToken) {
        try {
          // Сразу устанавливаем сохраненные данные для быстрого отображения UI
          if (storedUser) {
            try {
              const parsedUser = JSON.parse(storedUser)
              setUser(parsedUser)
              setToken(storedToken)
            } catch (parseError) {
              console.error('Failed to parse stored user', parseError)
              // Удаляем поврежденные данные
              localStorage.removeItem(USER_STORAGE_KEY)
            }
          }
          
          // Проверяем актуальность сессии на сервере
          const profile = await fetchProfile()
          if (profile && profile.id) {
            setUser(profile)
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile))
            setToken(storedToken)
          } else {
            // Если профиль не получен, очищаем данные
            throw new Error('Invalid profile response')
          }
        } catch (error) {
          console.error('Session hydration failed', error)
          // Очищаем невалидные данные
          localStorage.removeItem(TOKEN_STORAGE_KEY)
          localStorage.removeItem(USER_STORAGE_KEY)
          setUser(null)
          setToken(null)
        }
      }
      setIsAuthenticating(false)
    }

    void hydrateSession()
  }, [])

  const openAuthModal = useCallback((view = 'login') => {
    setAuthView(view)
    setIsAuthModalOpen(true)
  }, [])

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false)
  }, [])

  const login = useCallback(async (credentials) => {
    const { email, password } = credentials
    if (!email || !password) {
      showToast('Введите email и пароль', 'error')
      return
    }
    const { token: receivedToken, user: receivedUser } = await loginRequest(credentials)
    setToken(receivedToken)
    setUser(receivedUser)
    localStorage.setItem(TOKEN_STORAGE_KEY, receivedToken)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(receivedUser))
    const greeting = receivedUser?.role === 'ADMIN' 
      ? 'админ' 
      : receivedUser?.name ?? receivedUser?.username ?? 'гость'
    showToast(`Добро пожаловать, ${greeting}!`, 'success')
    closeAuthModal()
  }, [closeAuthModal])

  const register = useCallback(async ({ email, password, name, confirmPassword }) => {
    await registerRequest({ email, password, name, confirmPassword })
    showToast('Аккаунт успешно создан! Теперь войдите в систему.', 'success')
    setAuthView('login')
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
    showToast('Вы вышли из аккаунта', 'success')
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticating,
      isLoggedIn: Boolean(token),
      login,
      register,
      logout,
      isAuthModalOpen,
      authView,
      openAuthModal,
      closeAuthModal,
      setAuthView
    }),
    [token, user, isAuthenticating, login, register, logout, isAuthModalOpen, authView, openAuthModal, closeAuthModal]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth должен использоваться внутри AuthProvider')
  }
  return context
}

