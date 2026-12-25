import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { showToast } from '../utils/toast'
import { loginUser as loginRequest, registerUser as registerRequest, fetchProfile, logoutUser as logoutRequest } from '../api/auth'
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../constants/storageKeys'
import { useLanguage } from './LanguageContext'
import { translations } from '../constants/translations'

const AuthContext = createContext(undefined)

export function AuthProvider({ children }) {
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const [isAuthenticating, setIsAuthenticating] = useState(true)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [authView, setAuthView] = useState('login')

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
    const storedUser = localStorage.getItem(USER_STORAGE_KEY)

    async function hydrateSession() {
      if (storedToken) {
        try {
          // Сразу устанавливаем сохраненные данные для быстрого отображения UI
          if (storedUser && isMounted) {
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
          const profile = await fetchProfile(abortController.signal)
          if (isMounted && !abortController.signal.aborted) {
            if (profile && profile.id) {
              setUser(profile)
              localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile))
              setToken(storedToken)
            } else {
              // Если профиль не получен, очищаем данные
              throw new Error('Invalid profile response')
            }
          }
        } catch (error) {
          // Игнорируем ошибки отмены запросов
          if (error.name === 'AbortError' || error.name === 'CanceledError' || (error.code === 'ERR_CANCELED')) {
            return
          }
          if (isMounted && !abortController.signal.aborted) {
            console.error('Session hydration failed', error)
            // Очищаем невалидные данные
            localStorage.removeItem(TOKEN_STORAGE_KEY)
            localStorage.removeItem(USER_STORAGE_KEY)
            setUser(null)
            setToken(null)
          }
        }
      }
      if (isMounted && !abortController.signal.aborted) {
        setIsAuthenticating(false)
      }
    }

    void hydrateSession()
    
    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [])

  const openAuthModal = useCallback((view = 'login') => {
    setAuthView(view)
    setIsAuthModalOpen(true)
  }, [])

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false)
  }, [])

  const login = useCallback(async (credentials) => {
    const identifier = credentials.email?.trim()
    const password = credentials.password
    if (!identifier || !password) {
      showToast(t.enterEmailPassword, 'error')
      return
    }
    const { token: receivedToken, user: receivedUser } = await loginRequest({
      email: identifier,
      password,
    })
    setToken(receivedToken)
    setUser(receivedUser)
    localStorage.setItem(TOKEN_STORAGE_KEY, receivedToken)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(receivedUser))
    const greeting = receivedUser?.role === 'ADMIN' 
      ? (language === 'kk' ? 'админ' : 'админ')
      : receivedUser?.name ?? receivedUser?.username ?? (language === 'kk' ? 'қонақ' : 'гость')
    showToast(`${t.welcome}, ${greeting}!`, 'success')
    closeAuthModal()
  }, [closeAuthModal, t, language])

  const register = useCallback(async ({ email, password, name, confirmPassword }) => {
    await registerRequest({ email, password, name, confirmPassword })
    showToast(t.accountCreated, 'success')
    setAuthView('login')
  }, [t])

  const logout = useCallback(() => {
    logoutRequest().catch(() => {})
    setToken(null)
    setUser(null)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
    showToast(t.loggedOut, 'success')
  }, [t])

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

