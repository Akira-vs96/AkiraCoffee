import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'

const LanguageContext = createContext()

const LANGUAGE_STORAGE_KEY = 'akira_coffee_language'
const DEFAULT_LANGUAGE = 'kk' // Казахский по умолчанию

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    // Проверяем сохраненный язык в localStorage, иначе используем казахский
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY)
        // Проверяем, что сохраненный язык валидный
        if (savedLanguage === 'kk' || savedLanguage === 'ru') {
          return savedLanguage
        }
      }
      return DEFAULT_LANGUAGE
    } catch {
      return DEFAULT_LANGUAGE
    }
  })

  useEffect(() => {
    // Сохраняем выбранный язык в localStorage
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
      }
    } catch (error) {
      console.error('Failed to save language preference', error)
    }
  }, [language])

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'kk' ? 'ru' : 'kk'))
  }, [])

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
    }),
    [language, toggleLanguage]
  )

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}

