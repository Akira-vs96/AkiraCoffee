import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  AppBar,
  Toolbar,
  Button,
  IconButton,
  Badge,
  Avatar,
  Menu,
  MenuItem,
  Box,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Divider,
  Chip,
  Fade,
  Slide,
  useScrollTrigger,
  Tooltip,
} from '@mui/material'
import {
  Menu as MenuIcon,
  Close as CloseIcon,
  ShoppingBag as ShoppingBagIcon,
  Logout as LogoutIcon,
  Person as PersonIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
  EventSeat as EventSeatIcon,
  ShoppingCart as ShoppingCartIcon,
  Language as LanguageIcon,
  Notifications as NotificationsIcon,
  LocalCafe as LocalCafeIcon,
} from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import CartModal from './CartModal'
import { fetchNotifications } from '../api/notifications'

function HideOnScroll({ children }) {
  const trigger = useScrollTrigger()
  return <Slide appear={false} direction="down" in={!trigger}>{children}</Slide>
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [anchorEl, setAnchorEl] = useState(null)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const navigate = useNavigate()
  const location = useLocation()
  const { isLoggedIn, user, logout, openAuthModal } = useAuth()
  const { cartCount, clearCart } = useCart()
  const { language, toggleLanguage } = useLanguage()
  const t = translations[language] || translations['kk'] // Fallback на казахский
  const profileMenuOpen = Boolean(anchorEl)

  useEffect(() => {
    if (!isLoggedIn) {
      setUnreadNotifications(0)
      return undefined
    }
    let active = true
    const loadNotifications = async () => {
      try {
        const data = await fetchNotifications()
        if (active) setUnreadNotifications(data?.unread || 0)
      } catch {
        // Ошибка уже обработана API-слоем.
      }
    }
    void loadNotifications()
    const timer = window.setInterval(loadNotifications, 60000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [isLoggedIn])

  const links = [
    { name: t.home, to: '/' },
    { name: t.menu, to: '/menu' },
    { name: t.bookTable, to: '/book-table' },
    { name: t.reviews, to: '/reviews' },
  ]

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen)
  }

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget)
  }

  const handleProfileMenuClose = () => {
    setAnchorEl(null)
  }

  // Закрываем меню профиля при изменении состояния логина
  useEffect(() => {
    if (isLoggedIn) {
      // Закрываем меню профиля после логина, чтобы оно не открывалось автоматически
      setAnchorEl(null)
    }
  }, [isLoggedIn])

  const handleNavigate = (to) => {
    navigate(to)
    setMobileOpen(false)
    handleProfileMenuClose()
  }
  
  const handleLogout = () => {
    clearCart()
    logout()
    handleProfileMenuClose()
    navigate('/')
  }

  const handleMenuClick = (action) => {
    if (action === 'logout') {
      handleLogout()
    } else if (action === 'admin') {
      handleNavigate('/admin')
    } else if (action === 'orders') {
      handleNavigate('/my-orders')
    }
  }

  const drawer = (
    <Box sx={{ width: { xs: '85vw', sm: 280 }, maxWidth: 320, pt: 2 }}>
      <Box sx={{ px: 2, pb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          Akira Coffee
        </Typography>
        <IconButton onClick={handleDrawerToggle} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      <Divider />
      <List sx={{ pt: 2 }}>
          {links.map((link) => (
          <ListItem key={link.to} disablePadding>
            <ListItemButton
              selected={location.pathname === link.to}
              onClick={() => handleNavigate(link.to)}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: 'primary.main',
                  color: 'white',
                  '&:hover': {
                    backgroundColor: 'primary.dark',
                  },
                },
              }}
            >
              <ListItemText primary={link.name} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      <Divider sx={{ my: 2 }} />
          {isLoggedIn ? (
            <Box sx={{ px: 2, pb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: 'primary.main',
                    width: 40,
                    height: 40,
                  }}
                >
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name || t.profile} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <PersonIcon />
                  )}
                </Avatar>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {user?.name ?? user?.username ?? t.guest}
                  </Typography>
                    {user?.role === 'ADMIN' && (
                    <Chip label={t.admin} size="small" color="primary" sx={{ mt: 0.5, height: 20 }} />
              )}
                </Box>
              </Box>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<EventSeatIcon />}
                onClick={() => handleNavigate('/my-orders')}
                sx={{ mb: 1, textTransform: 'none' }}
              >
                {t.myOrders}
              </Button>
              {user?.role === 'ADMIN' && (
                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  startIcon={<AdminPanelSettingsIcon />}
                  onClick={() => handleNavigate('/admin')}
                  sx={{ mb: 1, textTransform: 'none' }}
                >
                  {t.adminPanel}
                </Button>
              )}
              <Button
                fullWidth
                variant="outlined"
                color="error"
                startIcon={<LogoutIcon />}
                onClick={handleLogout}
                sx={{ textTransform: 'none' }}
              >
                {t.logout}
              </Button>
            </Box>
          ) : (
        <Box sx={{ px: 2, pb: 2 }}>
          <Button
            fullWidth
            variant="contained"
            color="primary"
              onClick={() => {
                openAuthModal('login')
              setMobileOpen(false)
            }}
            sx={{ textTransform: 'none' }}
          >
            {t.login}
          </Button>
        </Box>
      )}
      <Divider sx={{ my: 2 }} />
      <Box sx={{ px: 2, pb: 2 }}>
        <Button
          fullWidth
          variant="outlined"
          startIcon={<LanguageIcon />}
          onClick={toggleLanguage}
          sx={{ textTransform: 'none' }}
        >
          {language === 'kk' ? 'Русский' : 'Қазақша'}
        </Button>
      </Box>
    </Box>
  )

  return (
    <>
      <HideOnScroll>
        <AppBar
          position="fixed"
          elevation={0}
          sx={{
            backgroundColor: 'rgba(250, 246, 240, 0.88)',
            backdropFilter: 'blur(16px)',
            borderBottom: '1px solid rgba(140, 74, 39, 0.12)',
            boxShadow: '0 4px 24px rgba(31, 22, 17, 0.05)',
            color: 'text.primary',
          }}
        >
          <Toolbar
            sx={{
              justifyContent: 'space-between',
              px: { xs: 1.5, sm: 3, md: 4, lg: 5 },
              minHeight: { xs: 62, sm: 72 },
              maxWidth: 1440,
              width: '100%',
              mx: 'auto',
            }}
          >
            <Box
              component="button"
              onClick={() => navigate('/')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                p: 0,
                transition: 'opacity 0.2s ease',
                '&:hover': {
                  opacity: 0.88,
                },
              }}
            >
              <Box
                sx={{
                  width: { xs: 34, sm: 38 },
                  height: { xs: 34, sm: 38 },
                  borderRadius: '11px',
                  background: 'linear-gradient(135deg, #8C4A27 0%, #D49A6A 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFDF9',
                  boxShadow: '0 4px 12px rgba(140, 74, 39, 0.28)',
                }}
              >
                <LocalCafeIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
              </Box>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  fontFamily: '"Playfair Display", Georgia, serif',
                  color: 'text.primary',
                  fontSize: { xs: '1.15rem', sm: '1.35rem', md: '1.45rem' },
                  letterSpacing: '-0.01em',
                }}
              >
                Akira Coffee
              </Typography>
            </Box>

            {/* Desktop Navigation */}
            <Box
              sx={{
                display: { xs: 'none', lg: 'flex' },
                gap: 0.75,
                p: 0.5,
                borderRadius: 999,
                bgcolor: 'rgba(140, 74, 39, 0.05)',
                border: '1px solid rgba(140, 74, 39, 0.08)',
              }}
            >
              {links.map((link) => {
                const isActive = location.pathname === link.to
                return (
                  <Button
                    key={link.to}
                    onClick={() => navigate(link.to)}
                    sx={{
                      color: isActive ? 'primary.main' : 'text.secondary',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.9rem',
                      px: 2.25,
                      py: 0.85,
                      borderRadius: 999,
                      bgcolor: isActive ? '#FFFFFF' : 'transparent',
                      boxShadow: isActive ? '0 2px 10px rgba(31, 22, 17, 0.08)' : 'none',
                      '&:hover': {
                        color: 'primary.main',
                        bgcolor: isActive ? '#FFFFFF' : 'rgba(140, 74, 39, 0.08)',
                        boxShadow: isActive ? '0 2px 10px rgba(31, 22, 17, 0.08)' : 'none',
                      },
                    }}
                  >
                    {link.name}
                  </Button>
                )
              })}
            </Box>

            {/* Actions */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.75, sm: 1.25 } }}>
              <Tooltip title={language === 'kk' ? 'Орыс тіліне ауысу' : 'Қазақ тіліне ауысу'} arrow>
                <Button
                  onClick={toggleLanguage}
                  size="small"
                  variant="outlined"
                  startIcon={<LanguageIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    display: { xs: 'none', sm: 'inline-flex' },
                    minWidth: 'auto',
                    px: 1.5,
                    py: 0.5,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'text.primary',
                    borderColor: 'rgba(140, 74, 39, 0.22)',
                    bgcolor: 'rgba(255, 255, 255, 0.7)',
                    '&:hover': {
                      borderColor: 'primary.main',
                      bgcolor: 'rgba(140, 74, 39, 0.06)',
                      boxShadow: 'none',
                    },
                  }}
                >
                  {language === 'kk' ? 'KZ' : 'RU'}
                </Button>
              </Tooltip>
              <Tooltip title={t.cart || 'Корзина'} arrow>
                <IconButton
                  onClick={() => setIsCartOpen(true)}
                  size="medium"
                  sx={{
                    color: 'text.primary',
                    bgcolor: 'rgba(255, 255, 255, 0.75)',
                    border: '1px solid rgba(140, 74, 39, 0.16)',
                    '&:hover': {
                      color: 'primary.main',
                      bgcolor: '#FFFFFF',
                      borderColor: 'primary.main',
                    },
                  }}
                >
                  <Badge badgeContent={cartCount} color="primary">
                    <ShoppingBagIcon fontSize="small" />
                  </Badge>
                </IconButton>
              </Tooltip>
              {isLoggedIn && (
                <Tooltip title={t.notifications || 'Уведомления'}>
                  <IconButton onClick={() => navigate('/my-orders')} size="small" sx={{ color: 'text.secondary' }}>
                    <Badge badgeContent={unreadNotifications} color="error">
                      <NotificationsIcon fontSize="small" />
                    </Badge>
                  </IconButton>
                </Tooltip>
              )}

              {isLoggedIn ? (
                <>
                  <IconButton
                    onClick={handleProfileMenuOpen}
                    sx={{
                      display: { xs: 'none', lg: 'flex' },
                      color: 'text.secondary',
                      '&:hover': {
                        backgroundColor: 'primary.light',
                      },
                    }}
                  >
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: 'primary.main',
                      }}
                    >
                      {user?.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.name || t.profile}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <PersonIcon sx={{ fontSize: 20 }} />
                      )}
                    </Avatar>
                  </IconButton>
                  <Menu
                    anchorEl={anchorEl}
                    open={profileMenuOpen}
                    onClose={handleProfileMenuClose}
                    anchorOrigin={{
                      vertical: 'bottom',
                      horizontal: 'right',
                    }}
                    transformOrigin={{
                      vertical: 'top',
                      horizontal: 'right',
                    }}
                    PaperProps={{
                      sx: {
                        mt: 1.5,
                        minWidth: 200,
                        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                        borderRadius: 2,
                      },
                    }}
                  >
                    <Box sx={{ px: 2, py: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {user?.name ?? user?.username ?? t.guest}
                      </Typography>
                      {user?.role === 'ADMIN' && (
                        <Chip label={t.admin} size="small" color="primary" sx={{ mt: 0.5 }} />
                      )}
                    </Box>
                    <Divider />
                    <MenuItem onClick={() => handleMenuClick('orders')}>
                      <EventSeatIcon sx={{ mr: 2, fontSize: 20 }} />
                      {t.myOrders}
                    </MenuItem>
                    {user?.role === 'ADMIN' && (
                      <MenuItem onClick={() => handleMenuClick('admin')}>
                        <AdminPanelSettingsIcon sx={{ mr: 2, fontSize: 20 }} />
                        {t.adminPanel}
                      </MenuItem>
                    )}
                    <Divider />
                    <MenuItem onClick={() => handleMenuClick('logout')} sx={{ color: 'error.main' }}>
                      <LogoutIcon sx={{ mr: 2, fontSize: 20 }} />
                      {t.logout}
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => openAuthModal('login')}
                  sx={{
                    display: { xs: 'none', lg: 'flex' },
                    textTransform: 'none',
              }}
            >
              {t.login}
                </Button>
          )}

              <IconButton
                onClick={handleDrawerToggle}
                size="small"
                aria-label={language === 'kk' ? 'Мәзірді ашу' : 'Открыть меню'}
                aria-expanded={mobileOpen}
                sx={{
                  display: { lg: 'none' },
                  color: 'text.secondary',
                  ml: { xs: 0.5, sm: 1 },
                }}
              >
                <MenuIcon fontSize="small" />
              </IconButton>
            </Box>
          </Toolbar>
        </AppBar>
      </HideOnScroll>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true, // Better open performance on mobile.
        }}
        sx={{
          display: { xs: 'block', lg: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: { xs: '85vw', sm: 280 },
            maxWidth: 320,
          },
        }}
      >
        {drawer}
      </Drawer>

      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  )
}
