import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Switch,
  FormControlLabel,
  Box,
  Typography,
  IconButton,
  Slider,
  Divider,
  Paper,
  Chip,
  Fade,
  Zoom,
  Alert,
} from '@mui/material'
import {
  Close as CloseIcon,
  Notifications as NotificationsIcon,
  NotificationsOff as NotificationsOffIcon,
  Settings as SettingsIcon,
  CheckCircle as CheckCircleIcon,
  Info as InfoIcon,
} from '@mui/icons-material'
import { useNotifications } from '../context/NotificationContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { showToast } from '../utils/toast'

export default function NotificationSettings({ open, onClose }) {
  const { settings, updateSettings, toggleNotifications } = useNotifications()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']

  const handleToggle = () => {
    toggleNotifications()
  }

  const handleAutoCloseChange = (event) => {
    const newAutoClose = event.target.checked
    updateSettings({ autoClose: newAutoClose })
  }

  const handleDurationChange = (event, newValue) => {
    console.log('Duration changed to:', newValue, 'ms')
    updateSettings({ duration: newValue })
    // Небольшая задержка для проверки сохранения
    setTimeout(() => {
      const saved = localStorage.getItem('akira_notification_settings')
      console.log('Settings after update:', saved ? JSON.parse(saved) : 'null')
    }, 100)
  }

  const handleReset = () => {
    const defaultSettings = {
      enabled: true,
      autoClose: true,
      duration: 4000,
      position: 'top-right',
    }
    updateSettings(defaultSettings)
    // Не показываем toast здесь, так как настройки могут быть отключены
    if (defaultSettings.enabled) {
      showToast(t.settingsReset, 'success', { duration: 2000 })
    }
  }

  const handleTestNotification = () => {
    showToast(t.testNotification, 'success')
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: 'primary.main',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SettingsIcon />
          </Box>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
            {t.notificationSettings}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Включить/Выключить уведомления */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 2,
              bgcolor: settings.enabled ? 'success.light' : 'error.light',
              border: '2px solid',
              borderColor: settings.enabled ? 'success.main' : 'error.main',
              transition: 'all 0.3s ease',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                <Zoom in={true} timeout={300}>
                  {settings.enabled ? (
                    <NotificationsIcon sx={{ fontSize: 32, color: 'success.main' }} />
                  ) : (
                    <NotificationsOffIcon sx={{ fontSize: 32, color: 'error.main' }} />
                  )}
                </Zoom>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                    {settings.enabled ? t.notificationsEnabled : t.notificationsDisabled}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {settings.enabled
                      ? t.notificationsEnabledDesc
                      : t.notificationsDisabledDesc}
                  </Typography>
                </Box>
              </Box>
              <Switch
                checked={settings.enabled}
                onChange={handleToggle}
                color="primary"
                size="large"
                sx={{
                  '& .MuiSwitch-switchBase.Mui-checked': {
                    color: 'success.main',
                  },
                  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                    backgroundColor: 'success.main',
                  },
                }}
              />
            </Box>
          </Paper>

          {settings.enabled && (
            <Fade in={settings.enabled} timeout={500}>
              <Box>
                <Divider sx={{ my: 2 }} />
                
                {/* Автоматическое закрытие */}
                <Box sx={{ mb: 3 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.autoClose !== false}
                        onChange={handleAutoCloseChange}
                        color="primary"
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body1" sx={{ fontWeight: 600, mb: 0.5 }}>
                          {t.autoClose}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {t.autoCloseDesc}
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start' }}
                  />
                </Box>

                {/* Длительность показа */}
                {settings.autoClose !== false && (
                  <Fade in={settings.autoClose !== false} timeout={300}>
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="body2" sx={{ mb: 2, fontWeight: 600 }}>
                        {t.duration}: {settings.duration / 1000} {language === 'kk' ? 'сек' : 'сек'}
                      </Typography>
                      <Slider
                        value={settings.duration}
                        onChange={handleDurationChange}
                        min={1000}
                        max={10000}
                        step={500}
                        marks={[
                          { value: 1000, label: '1с' },
                          { value: 3000, label: '3с' },
                          { value: 5000, label: '5с' },
                          { value: 10000, label: '10с' },
                        ]}
                        valueLabelDisplay="auto"
                        valueLabelFormat={(value) => `${value / 1000}с`}
                        sx={{
                          '& .MuiSlider-thumb': {
                            '&:hover': {
                              boxShadow: '0 0 0 8px rgba(164, 90, 50, 0.2)',
                            },
                          },
                          '& .MuiSlider-track': {
                            backgroundColor: 'primary.main',
                          },
                          '& .MuiSlider-rail': {
                            backgroundColor: 'grey.300',
                          },
                        }}
                      />
                    </Box>
                  </Fade>
                )}

                {/* Тестовое уведомление */}
                <Box sx={{ mb: 2 }}>
                  <Button
                    variant="outlined"
                    color="primary"
                    fullWidth
                    onClick={handleTestNotification}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    {t.sendTestNotification}
                  </Button>
                </Box>
              </Box>
            </Fade>
          )}

          <Divider sx={{ my: 2 }} />

          {/* Информация */}
          <Alert severity="info" icon={<InfoIcon />} sx={{ borderRadius: 2 }}>
            <Typography variant="body2">
              {t.settingsInfo}
            </Typography>
          </Alert>

          {/* Сброс настроек */}
          <Button
            variant="outlined"
            color="secondary"
            fullWidth
            onClick={handleReset}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            {t.resetSettings}
          </Button>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          variant="contained"
          color="primary"
          fullWidth
          startIcon={<CheckCircleIcon />}
          sx={{ textTransform: 'none', fontWeight: 600, py: 1.5 }}
        >
          {t.done}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
