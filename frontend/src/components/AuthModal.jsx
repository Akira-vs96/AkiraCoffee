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

function LoginForm({ onSubmit, isLoading }) {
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
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <TextField
        fullWidth
        label="Email"
        name="email"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
        placeholder="you@example.com"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <EmailIcon color="action" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label="Пароль"
          name="password"
        type={showPassword ? 'text' : 'password'}
          required
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
        placeholder="••••••••"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LockIcon color="action" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle password visibility"
                onClick={() => setShowPassword(!showPassword)}
                edge="end"
              >
                {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <Button type="submit" variant="contained" color="primary" fullWidth size="large" disabled={isLoading} sx={{ py: 1.5, textTransform: 'none', fontWeight: 600 }}>
        {isLoading ? 'Входим...' : 'Войти'}
      </Button>
    </Box>
  )
}

function RegisterForm({ onSubmit, isLoading }) {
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

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <TextField
        fullWidth
        label="Имя"
          name="name"
          required
          value={form.name}
          onChange={handleChange}
        placeholder="Akira"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <PersonIcon color="action" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label="Email"
        name="email"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
        placeholder="you@example.com"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <EmailIcon color="action" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label="Пароль"
          name="password"
        type={showPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
        placeholder="Создайте пароль"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LockIcon color="action" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle password visibility"
                onClick={() => setShowPassword(!showPassword)}
                edge="end"
              >
                {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <TextField
        fullWidth
        label="Подтвердите пароль"
          name="confirmPassword"
        type={showConfirmPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
        placeholder="Повторите пароль"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LockIcon color="action" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle password visibility"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                edge="end"
              >
                {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <Button type="submit" variant="contained" color="primary" fullWidth size="large" disabled={isLoading} sx={{ py: 1.5, textTransform: 'none', fontWeight: 600 }}>
        {isLoading ? 'Регистрируем...' : 'Создать аккаунт'}
      </Button>
    </Box>
  )
}

export default function AuthModal({ isOpen }) {
  const { closeAuthModal, authView, login, register } = useAuth()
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
      showToast('Пароли не совпадают', 'error')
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
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        },
      }}
    >
      <DialogTitle sx={{ pb: 1, position: 'relative' }}>
        <IconButton
          aria-label="close"
          onClick={closeAuthModal}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'text.secondary',
          }}
        >
          <CloseIcon />
        </IconButton>
        <Box sx={{ textAlign: 'center', pt: 2 }}>
          <Typography
            variant="overline"
            sx={{
              letterSpacing: '0.3em',
              color: 'primary.main',
              fontSize: '0.75rem',
              display: 'block',
              mb: 1,
            }}
          >
            Akira Coffee
          </Typography>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 700, fontFamily: '"Playfair Display", serif' }}>
            Добро пожаловать
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ px: 4, pb: 4 }}>
        <Box sx={{ mb: 3 }}>
          <Tabs
            value={activeTab}
            onChange={(e, newValue) => setActiveTab(newValue)}
            variant="fullWidth"
            sx={{
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '1rem',
              },
            }}
            >
            <Tab label="Вход" value="login" />
            <Tab label="Регистрация" value="register" />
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
