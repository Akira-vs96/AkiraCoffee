import { Fragment, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Button,
  Tabs,
  Tab,
  Box,
  Typography,
  IconButton,
  InputAdornment,
  Fade,
  Zoom,
  Divider,
  Alert,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  Close as CloseIcon,
  Email as EmailIcon,
  Lock as LockIcon,
  Person as PersonIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material'
import { showToast } from '../utils/toast'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'

function LoginForm({ onSubmit, isLoading }) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit(form)
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 3 } }}>
      <TextField
        fullWidth
        label="Username или email"
        name="email"
          type="text"
          required
          autoComplete="username"
          value={form.email}
          onChange={handleChange}
        placeholder="Akira или admin@akira.com"
        size={isMobile ? 'small' : 'medium'}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <EmailIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label={t.password}
          name="password"
        type={showPassword ? 'text' : 'password'}
          required
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
        placeholder="••••••••"
        size={isMobile ? 'small' : 'medium'}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LockIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle password visibility"
                onClick={() => setShowPassword(!showPassword)}
                edge="end"
                size="small"
              >
                {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <Button type="submit" variant="contained" color="primary" fullWidth size={isMobile ? 'medium' : 'large'} disabled={isLoading} sx={{ py: { xs: 1.25, sm: 1.5 }, textTransform: 'none', fontWeight: 600, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
        {isLoading ? t.loggingIn : t.loginButton}
      </Button>
    </Box>
  )
}

function RegisterForm({ onSubmit, isLoading }) {
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '', name: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (form.password !== form.confirmPassword) {
      onSubmit({ ...form, error: 'PASSWORD_MISMATCH' })
      return
    }
    onSubmit(form)
  }

  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  
  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 3 } }}>
      <TextField
        fullWidth
        label={t.name}
          name="name"
          required
          value={form.name}
          onChange={handleChange}
        placeholder="Akira"
        size={isMobile ? 'small' : 'medium'}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <PersonIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label={t.email}
        name="email"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
        placeholder="you@example.com"
        size={isMobile ? 'small' : 'medium'}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <EmailIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label={t.password}
          name="password"
        type={showPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
        placeholder={language === 'kk' ? 'Пароль құрыңыз' : 'Создайте пароль'}
        size={isMobile ? 'small' : 'medium'}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LockIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle password visibility"
                onClick={() => setShowPassword(!showPassword)}
                edge="end"
                size="small"
              >
                {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label={t.confirmPassword}
          name="confirmPassword"
        type={showConfirmPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
        placeholder={language === 'kk' ? 'Парольді қайталаңыз' : 'Повторите пароль'}
        size={isMobile ? 'small' : 'medium'}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LockIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle password visibility"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                edge="end"
                size="small"
              >
                {showConfirmPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <Button type="submit" variant="contained" color="primary" fullWidth size={isMobile ? 'medium' : 'large'} disabled={isLoading} sx={{ py: { xs: 1.25, sm: 1.5 }, textTransform: 'none', fontWeight: 600, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
        {isLoading ? t.registering : t.createAccount}
      </Button>
    </Box>
  )
}

export default function AuthModal({ isOpen }) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { closeAuthModal, authView, login, register } = useAuth()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [activeTab, setActiveTab] = useState(authView)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setActiveTab(authView)
  }, [authView])

  // Синхронизируем активную вкладку с authView из контекста
  useEffect(() => {
    if (isOpen && authView) {
      setActiveTab(authView)
    }
  }, [isOpen, authView])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeAuthModal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, closeAuthModal])

  const rootElement = useMemo(() => document.getElementById('modal-root') || document.body, [])

  const handleLogin = async (form) => {
    try {
      setIsLoading(true)
      await login(form)
    } catch (error) {
      // ошибка уже показана
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (form) => {
    if (form.error === 'PASSWORD_MISMATCH') {
      showToast(t.passwordMismatch, 'error')
      return
    }
    try {
      setIsLoading(true)
      await register(form)
      // setActiveTab уже вызывается в register функции в AuthContext
      // Уведомление также показывается там
    } catch (error) {
      // обработка выполнена в api utils
    } finally {
      setIsLoading(false)
    }
  }

  const modalContent = (
    <Dialog
      open={isOpen}
      onClose={closeAuthModal}
      maxWidth="sm"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: { xs: 0, sm: 3 },
          boxShadow: { xs: 'none', sm: '0 8px 32px rgba(0,0,0,0.12)' },
          m: { xs: 0, sm: 3 },
        },
      }}
    >
      <DialogTitle sx={{ pb: 1, position: 'relative', px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 3 } }}>
        <IconButton
          aria-label="close"
          onClick={closeAuthModal}
          sx={{
            position: 'absolute',
            right: { xs: 8, sm: 8 },
            top: { xs: 8, sm: 8 },
            color: 'text.secondary',
          }}
        >
          <CloseIcon />
        </IconButton>
        <Box sx={{ textAlign: 'center', pt: { xs: 1, sm: 2 } }}>
          <Typography
            variant="overline"
            sx={{
              letterSpacing: { xs: '0.2em', sm: '0.3em' },
              color: 'primary.main',
              fontSize: { xs: '0.65rem', sm: '0.75rem' },
              display: 'block',
              mb: 1,
            }}
          >
            Akira Coffee
          </Typography>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 700, fontSize: { xs: '1.5rem', sm: '2rem' } }}>
            {t.welcome}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 2, sm: 4 }, pb: { xs: 3, sm: 4 } }}>
        <Box sx={{ mb: { xs: 2, sm: 3 } }}>
          <Tabs
            value={activeTab}
            onChange={(e, newValue) => setActiveTab(newValue)}
            variant="fullWidth"
            sx={{
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 600,
                fontSize: { xs: '0.875rem', sm: '1rem' },
              },
            }}
            >
            <Tab label={t.loginTab} value="login" />
            <Tab label={t.registerTab} value="register" />
          </Tabs>
        </Box>
        <Fade in={activeTab === 'login'} timeout={300}>
          <Box sx={{ display: activeTab === 'login' ? 'block' : 'none' }}>
          <LoginForm onSubmit={handleLogin} isLoading={isLoading} />
          </Box>
        </Fade>
        <Fade in={activeTab === 'register'} timeout={300}>
          <Box sx={{ display: activeTab === 'register' ? 'block' : 'none' }}>
          <RegisterForm onSubmit={handleRegister} isLoading={isLoading} />
          </Box>
        </Fade>
      </DialogContent>
    </Dialog>
  )

  return createPortal(<Fragment>{modalContent}</Fragment>, rootElement)
}
