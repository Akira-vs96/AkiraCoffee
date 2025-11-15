import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'

const NotificationContext = createContext(undefined)

const NOTIFICATION_SETTINGS_KEY = 'akira_notification_settings'

const defaultSettings = {
  enabled: true,
  autoClose: true,
  duration: 4000,
  position: 'top-right',
}

// Функция для загрузки настроек из localStorage
function loadSettings() {
  try {
    const stored = localStorage.getItem(NOTIFICATION_SETTINGS_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      return { ...defaultSettings, ...parsed }
    }
  } catch (error) {
    console.error('Failed to parse notification settings', error)
  }
  return defaultSettings
}

export function NotificationProvider({ children }) {
  // Инициализируем состояние сразу из localStorage
  const [settings, setSettings] = useState(() => loadSettings())
  const settingsRef = useRef(settings)

  // Обновляем ref при изменении настроек
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  // Слушаем изменения в localStorage (для синхронизации между вкладками)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === NOTIFICATION_SETTINGS_KEY || e.key === null) {
        // Загружаем настройки из localStorage
        const newSettings = loadSettings()
        const newStored = JSON.stringify(newSettings)
        const currentStored = JSON.stringify(settingsRef.current)
        
        // Обновляем только если настройки действительно изменились
        if (newStored !== currentStored) {
          setSettings(newSettings)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  // Проверяем настройки при монтировании и при изменении ключевых событий
  // Это гарантирует, что настройки сохраняются даже после перемонтирования
  useEffect(() => {
    // Проверяем настройки из localStorage и обновляем состояние, если они отличаются
    const checkAndSyncSettings = () => {
      const currentSettings = loadSettings()
      const currentStored = JSON.stringify(currentSettings)
      const stateStored = JSON.stringify(settingsRef.current)
      
      if (currentStored !== stateStored) {
        setSettings(currentSettings)
      }
    }

    // Проверяем сразу
    checkAndSyncSettings()

    // Также проверяем при фокусе окна (на случай изменений в других вкладках или прямого доступа к localStorage)
    const handleFocus = () => {
      checkAndSyncSettings()
    }

    window.addEventListener('focus', handleFocus)

    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  const updateSettings = useCallback((newSettings) => {
    setSettings((prev) => {
      // Объединяем текущие настройки с новыми (не используем defaultSettings, чтобы не сбрасывать)
      const updated = { ...prev, ...newSettings }
      // Сохраняем в localStorage синхронно и с проверкой
      try {
        const settingsToSave = JSON.stringify(updated)
        localStorage.setItem(NOTIFICATION_SETTINGS_KEY, settingsToSave)
        // Проверяем, что настройки действительно сохранились
        const saved = localStorage.getItem(NOTIFICATION_SETTINGS_KEY)
        if (saved !== settingsToSave) {
          console.warn('Notification settings may not have been saved correctly')
          console.warn('Expected:', settingsToSave)
          console.warn('Got:', saved)
        } else {
          // Логируем успешное сохранение для отладки
          console.log('Notification settings saved successfully:', updated)
        }
      } catch (error) {
        console.error('Failed to save notification settings', error)
      }
      return updated
    })
  }, [])

  const toggleNotifications = useCallback(() => {
    updateSettings({ enabled: !settings.enabled })
  }, [settings.enabled, updateSettings])

  const value = {
    settings,
    updateSettings,
    toggleNotifications,
    isEnabled: settings.enabled,
  }

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider')
  }
  return context
}


