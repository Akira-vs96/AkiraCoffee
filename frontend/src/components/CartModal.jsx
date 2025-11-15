import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Box,
  Typography,
  Paper,
  Divider,
  Chip,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  CircularProgress,
  Card,
  CardContent,
  Avatar,
  Fade,
  Zoom,
  Alert,
} from '@mui/material'
import {
  Close as CloseIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Delete as DeleteIcon,
  ShoppingBag as ShoppingBagIcon,
  EventSeat as EventSeatIcon,
  CheckCircle as CheckCircleIcon,
  AccessTime as AccessTimeIcon,
} from '@mui/icons-material'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { getActiveBooking } from '../api/bookings'

export default function CartModal({ isOpen, onClose }) {
  const { items, removeFromCart, updateQuantity, submitOrder, cartTotal } = useCart()
  const { isLoggedIn } = useAuth()
  const [activeBooking, setActiveBooking] = useState(null)
  const [selectedBookingId, setSelectedBookingId] = useState(null)
  const [isLoadingBooking, setIsLoadingBooking] = useState(false)
  const [bookingOption, setBookingOption] = useState('no-booking')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const rootElement = useMemo(() => document.getElementById('modal-root') || document.body, [])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Загрузка активного бронирования
  useEffect(() => {
    if (isOpen && isLoggedIn) {
      async function loadActiveBooking() {
        try {
          setIsLoadingBooking(true)
          const response = await getActiveBooking()
          if (response?.success && response?.booking) {
            setActiveBooking(response.booking)
            setSelectedBookingId(response.booking.id)
            setBookingOption('booking')
          } else {
            setActiveBooking(null)
            setSelectedBookingId(null)
            setBookingOption('no-booking')
      }
        } catch (error) {
          setActiveBooking(null)
          setSelectedBookingId(null)
          setBookingOption('no-booking')
        } finally {
          setIsLoadingBooking(false)
    }
      }
      loadActiveBooking()
    } else {
      setActiveBooking(null)
      setSelectedBookingId(null)
      setBookingOption('no-booking')
    }
  }, [isOpen, isLoggedIn])

  const handleSubmit = async () => {
    const bookingId = bookingOption === 'booking' && selectedBookingId ? selectedBookingId : null
    try {
      setIsSubmitting(true)
    await submitOrder(bookingId)
      onClose()
    } catch (error) {
      // ошибка уже обработана
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    try {
      const dateParts = dateString.split('-')
      if (dateParts.length === 3) {
        const date = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]))
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
      }
      const date = new Date(dateString)
      return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    } catch (error) {
      return dateString
    }
  }

  const formatTime = (timeString) => {
    if (!timeString) return ''
    return timeString.toString().slice(0, 5)
  }

  const modalContent = (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          maxHeight: '90vh',
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ShoppingBagIcon sx={{ fontSize: 32, color: 'primary.main' }} />
          <Box>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
              Корзина
            </Typography>
            <Typography variant="body2" color="text.secondary">
            {items.length === 0 ? 'Корзина пуста' : `${items.length} ${items.length === 1 ? 'товар' : 'товаров'}`}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 3 }}>
        {items.length === 0 ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8 }}>
            <Zoom in={true} timeout={600}>
              <ShoppingBagIcon sx={{ fontSize: 80, color: 'text.secondary', opacity: 0.3, mb: 2 }} />
            </Zoom>
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
              Ваша корзина пуста
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Добавьте товары из меню
            </Typography>
          </Box>
        ) : (
          <Fragment>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
              {items.map((item, index) => (
                <Fade in={true} timeout={300} key={item.id} style={{ transitionDelay: `${index * 50}ms` }}>
                  <Card
                    sx={{
                      borderRadius: 2,
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        boxShadow: 4,
                      },
                    }}
                  >
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar
                          src={item.imageUrl}
                          sx={{
                            width: 64,
                            height: 64,
                            borderRadius: 2,
                          }}
                          variant="rounded"
                        >
                          <ShoppingBagIcon />
                        </Avatar>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                            {item.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                        {item.price?.toFixed(2) || item.price} тг x {item.quantity}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <IconButton
                            size="small"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            sx={{
                              border: '1px solid',
                              borderColor: 'divider',
                              '&:hover': {
                                backgroundColor: 'primary.light',
                                borderColor: 'primary.main',
                              },
                            }}
                      >
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Typography variant="body1" sx={{ minWidth: 32, textAlign: 'center', fontWeight: 600 }}>
                            {item.quantity}
                          </Typography>
                          <IconButton
                            size="small"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            sx={{
                              border: '1px solid',
                              borderColor: 'divider',
                              '&:hover': {
                                backgroundColor: 'primary.light',
                                borderColor: 'primary.main',
                              },
                            }}
                      >
                            <AddIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                        onClick={() => removeFromCart(item.id)}
                            color="error"
                            sx={{
                              ml: 1,
                              '&:hover': {
                                backgroundColor: 'error.light',
                              },
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Fade>
              ))}
            </Box>

            {/* Выбор бронирования */}
            {isLoggedIn && (
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  mb: 2,
                  borderRadius: 2,
                  bgcolor: 'background.default',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <EventSeatIcon sx={{ color: 'primary.main' }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Бронирование столика
                  </Typography>
                </Box>
                {isLoadingBooking ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                    <CircularProgress size={24} />
                  </Box>
                ) : activeBooking ? (
                  <FormControl component="fieldset" fullWidth>
                    <RadioGroup
                      value={bookingOption}
                      onChange={(e) => {
                        setBookingOption(e.target.value)
                        if (e.target.value === 'booking') {
                          setSelectedBookingId(activeBooking.id)
                        } else {
                          setSelectedBookingId(null)
                        }
                      }}
                    >
                      <FormControlLabel
                        value="booking"
                        control={<Radio />}
                        label={
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                              <CheckCircleIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Использовать бронирование
                              </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ ml: 3 }}>
                              {formatDate(activeBooking.date)} в {formatTime(activeBooking.time)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 3 }}>
                              Гостей: {activeBooking.guests} {activeBooking.table_type ? `• ${activeBooking.table_type}` : ''}
                            </Typography>
                          </Box>
                        }
                        sx={{
                          mb: 2,
                          p: 2,
                          borderRadius: 2,
                          border: '2px solid',
                          borderColor: bookingOption === 'booking' ? 'primary.main' : 'divider',
                          bgcolor: bookingOption === 'booking' ? 'primary.light' : 'transparent',
                          '&:hover': {
                            borderColor: 'primary.main',
                          },
                        }}
                      />
                      <FormControlLabel
                        value="no-booking"
                        control={<Radio />}
                        label={
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              Без бронирования
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Заказ будет оформлен без привязки к столику
                            </Typography>
                          </Box>
                        }
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          border: '2px solid',
                          borderColor: bookingOption === 'no-booking' ? 'primary.main' : 'divider',
                          bgcolor: bookingOption === 'no-booking' ? 'primary.light' : 'transparent',
                          '&:hover': {
                            borderColor: 'primary.main',
                          },
                        }}
                      />
                    </RadioGroup>
                  </FormControl>
                ) : (
                  <Alert severity="info" icon={<AccessTimeIcon />}>
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                      У вас нет активных бронирований
                    </Typography>
                    <Typography variant="caption">
                      Заказ будет оформлен без привязки к столику
                    </Typography>
                  </Alert>
              )}
              </Paper>
            )}

            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Итого:
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>
                {cartTotal.toFixed(2)} тг
              </Typography>
            </Box>
          </Fragment>
        )}
      </DialogContent>
      {items.length > 0 && (
        <DialogActions sx={{ px: 3, py: 2 }}>
          {isLoggedIn ? (
            <Button
              variant="contained"
              color="primary"
              fullWidth
              size="large"
              onClick={handleSubmit}
              disabled={isSubmitting || isLoadingBooking}
              startIcon={isSubmitting ? <CircularProgress size={20} /> : <CheckCircleIcon />}
              sx={{ textTransform: 'none', fontWeight: 600, py: 1.5 }}
            >
              {isSubmitting ? 'Оформляем заказ...' : 'Оформить заказ'}
            </Button>
          ) : (
            <Alert severity="warning" sx={{ width: '100%' }}>
              Войдите, чтобы оформить заказ
            </Alert>
          )}
        </DialogActions>
      )}
    </Dialog>
  )

  return createPortal(<Fragment>{modalContent}</Fragment>, rootElement)
}
