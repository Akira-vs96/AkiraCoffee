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
} from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import CartModal from './CartModal'

function HideOnScroll({ children }) {
  const trigger = useScrollTrigger()
  return <Slide appear={false} direction="down" in={!trigger}>{children}</Slide>
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [anchorEl, setAnchorEl] = useState(null)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { isLoggedIn, user, logout, openAuthModal } = useAuth()
  const { cartCount, clearCart } = useCart()
  const { language, toggleLanguage } = useLanguage()
  const t = translations[language] || translations['kk'] // Fallback на казахский
  const profileMenuOpen = Boolean(anchorEl)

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
          sx={{
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            color: 'text.primary',
          }}
        >
          <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 1, sm: 2, md: 3, lg: 4 }, minHeight: { xs: 56, sm: 64 } }}>
            <Box
              component="button"
              onClick={() => navigate('/')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                '&:hover': {
                  opacity: 0.8,
                },
              }}
            >
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  fontFamily: 'inherit',
                  color: 'text.primary',
                  fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' },
                }}
              >
                Akira Coffee
              </Typography>
            </Box>

            {/* Desktop Navigation */}
            <Box sx={{ display: { xs: 'none', lg: 'flex' }, gap: 1 }}>
              {links.map((link) => (
                <Button
                  key={link.to}
                  onClick={() => navigate(link.to)}
                  sx={{
                    color: location.pathname === link.to ? 'primary.main' : 'text.secondary',
                    fontWeight: location.pathname === link.to ? 600 : 400,
                    textTransform: 'none',
                    position: 'relative',
                    '&::after': {
                      content: '""',
                      position: 'absolute',
                      bottom: 0,
                      left: '50%',
                      transform: location.pathname === link.to ? 'translateX(-50%)' : 'translateX(-50%) scaleX(0)',
                      width: '80%',
                      height: 2,
                      backgroundColor: 'primary.main',
                      transition: 'transform 0.3s ease',
                    },
                    '&:hover': {
                      color: 'primary.main',
                      '&::after': {
                        transform: 'translateX(-50%) scaleX(1)',
                      },
                    },
                  }}
                >
                  {link.name}
                </Button>
              ))}
            </Box>

            {/* Actions */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
              <Tooltip title={language === 'kk' ? 'Орыс тіліне ауысу' : 'Қазақ тіліне ауысу'} arrow>
                <IconButton
                  onClick={toggleLanguage}
                  size="small"
                  sx={{
                    color: 'text.secondary',
                    display: { xs: 'none', sm: 'flex' },
                    '&:hover': {
                      color: 'primary.main',
                      backgroundColor: 'primary.light',
                    },
                  }}
                >
                  <LanguageIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <IconButton
                onClick={() => setIsCartOpen(true)}
                size="small"
                sx={{
                  color: 'text.secondary',
                  '&:hover': {
                    color: 'primary.main',
                    backgroundColor: 'primary.light',
                  },
                }}
              >
                <Badge badgeContent={cartCount} color="primary">
                  <ShoppingBagIcon fontSize="small" />
                </Badge>
              </IconButton>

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
