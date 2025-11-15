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
} from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import CartModal from './CartModal'

const links = [
  { name: 'Главная', to: '/' },
  { name: 'Меню', to: '/menu' },
  { name: 'Забронировать стол', to: '/book-table' },
  { name: 'Отзывы', to: '/reviews' },
]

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
  const profileMenuOpen = Boolean(anchorEl)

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
    <Box sx={{ width: 280, pt: 2 }}>
      <Box sx={{ px: 2, pb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontFamily: '"Playfair Display", serif' }}>
          Akira Coffee
        </Typography>
        <IconButton onClick={handleDrawerToggle}>
          <CloseIcon />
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
                    <img src={user.avatarUrl} alt={user.name || 'Профиль'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <PersonIcon />
                  )}
                </Avatar>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {user?.name ?? user?.username ?? 'Гость'}
                  </Typography>
                    {user?.role === 'ADMIN' && (
                    <Chip label="Админ" size="small" color="primary" sx={{ mt: 0.5, height: 20 }} />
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
                Мои заказы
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
                  Админ-панель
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
                Выйти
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
            Войти
          </Button>
        </Box>
      )}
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
          <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, sm: 3, md: 4 } }}>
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
                  fontFamily: '"Playfair Display", serif',
                  color: 'text.primary',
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
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton
                onClick={() => setIsCartOpen(true)}
                sx={{
                  color: 'text.secondary',
                  '&:hover': {
                    color: 'primary.main',
                    backgroundColor: 'primary.light',
                  },
                }}
              >
                <Badge badgeContent={cartCount} color="primary">
                  <ShoppingBagIcon />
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
                          alt={user.name || 'Профиль'}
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
                        {user?.name ?? user?.username ?? 'Гость'}
                      </Typography>
                      {user?.role === 'ADMIN' && (
                        <Chip label="Админ" size="small" color="primary" sx={{ mt: 0.5 }} />
                      )}
                    </Box>
                    <Divider />
                    <MenuItem onClick={() => handleMenuClick('orders')}>
                      <EventSeatIcon sx={{ mr: 2, fontSize: 20 }} />
                      Мои заказы
                    </MenuItem>
                    {user?.role === 'ADMIN' && (
                      <MenuItem onClick={() => handleMenuClick('admin')}>
                        <AdminPanelSettingsIcon sx={{ mr: 2, fontSize: 20 }} />
                        Админ-панель
                      </MenuItem>
                    )}
                    <Divider />
                    <MenuItem onClick={() => handleMenuClick('logout')} sx={{ color: 'error.main' }}>
                      <LogoutIcon sx={{ mr: 2, fontSize: 20 }} />
                      Выйти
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
              Войти
                </Button>
          )}

              <IconButton
                onClick={handleDrawerToggle}
                sx={{
                  display: { lg: 'none' },
                  color: 'text.secondary',
                }}
              >
                <MenuIcon />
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
            width: 280,
          },
        }}
      >
        {drawer}
      </Drawer>

      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  )
}
