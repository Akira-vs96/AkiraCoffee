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
  useMediaQuery,
  useTheme,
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
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { getActiveBooking } from '../api/bookings'
import PaymentModal from './PaymentModal'
import { formatDate } from '../utils/dateFormatter'

export default function CartModal({ isOpen, onClose }) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { items, removeFromCart, updateQuantity, submitOrder, cartTotal } = useCart()
  const { isLoggedIn } = useAuth()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [activeBooking, setActiveBooking] = useState(null)
  const [selectedBookingId, setSelectedBookingId] = useState(null)
  const [isLoadingBooking, setIsLoadingBooking] = useState(false)
  const [bookingOption, setBookingOption] = useState('no-booking')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)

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

  const handleSubmit = () => {
    // Открываем модальное окно оплаты
    setIsPaymentModalOpen(true)
  }

  const handlePaymentSuccess = async () => {
    // После успешной оплаты создаем заказ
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

  // Используем утилиту для форматирования даты
  const formatDateLocalized = (dateString) => formatDate(dateString, language)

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
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: { xs: 0, sm: 3 },
          maxHeight: { xs: '100vh', sm: '90vh' },
          m: { xs: 0, sm: 3 },
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 2, px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 } }}>
          <ShoppingBagIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
          <Box>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 600, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
              {t.cart}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
            {items.length === 0 ? t.cartEmpty : items.length === 1 ? t.itemsCount.replace('{count}', items.length) : t.itemsCountPlural.replace('{count}', items.length)}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 3 } }}>
        {items.length === 0 ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: { xs: 6, sm: 8 } }}>
            <Zoom in={true} timeout={600}>
              <ShoppingBagIcon sx={{ fontSize: { xs: 60, sm: 80 }, color: 'text.secondary', opacity: 0.3, mb: 2 }} />
            </Zoom>
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
              {t.cartEmpty}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
              {t.addItemsFromMenu}
            </Typography>
          </Box>
        ) : (
          <Fragment>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2 }, mb: { xs: 2, sm: 3 } }}>
              {items.map((item, index) => (
                <Fade in={true} timeout={300} key={item.id} style={{ transitionDelay: `${index * 50}ms` }}>
                  <Card
                    sx={{
                      borderRadius: 2,
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        boxShadow: { xs: 2, sm: 4 },
                      },
                    }}
                  >
                    <CardContent sx={{ p: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 1.5, sm: 2 } } }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
                        <Avatar
                          src={item.imageUrl}
                          sx={{
                            width: { xs: 48, sm: 64 },
                            height: { xs: 48, sm: 64 },
                            borderRadius: 2,
                            flexShrink: 0,
                          }}
                          variant="rounded"
                        >
                          <ShoppingBagIcon />
                        </Avatar>
                        <Box sx={{ flexGrow: 1, minWidth: { xs: 'calc(100% - 120px)', sm: 'auto' } }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5, fontSize: { xs: '0.9375rem', sm: '1rem' } }}>
                            {item.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        {item.price?.toFixed(2) || item.price} {t.tenge} x {item.quantity}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 }, flexShrink: 0 }}>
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
                          <Typography variant="body1" sx={{ minWidth: { xs: 24, sm: 32 }, textAlign: 'center', fontWeight: 600, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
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
                              ml: { xs: 0, sm: 1 },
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
                  p: { xs: 2, sm: 3 },
                  mb: { xs: 2, sm: 2 },
                  borderRadius: 2,
                  bgcolor: 'background.default',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: { xs: 1.5, sm: 2 } }}>
                  <EventSeatIcon sx={{ color: 'primary.main', fontSize: { xs: 20, sm: 24 } }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, fontSize: { xs: '0.9375rem', sm: '1rem' } }}>
                    {t.bookingSelection}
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
                                {t.useBooking}
                              </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ ml: 3 }}>
                              {formatDateLocalized(activeBooking.date)} {language === 'kk' ? 'сағат' : 'в'} {formatTime(activeBooking.time)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 3 }}>
                              {t.guestsLabel}: {activeBooking.guests}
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
                              {t.withoutBooking}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {t.withoutBookingDesc}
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
                      {t.noActiveBookings}
                    </Typography>
                    <Typography variant="caption">
                      {t.withoutBookingDesc}
                    </Typography>
                  </Alert>
              )}
              </Paper>
            )}

            <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                {t.total}:
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main', fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
                {cartTotal.toFixed(2)} {t.tenge}
              </Typography>
            </Box>
          </Fragment>
        )}
      </DialogContent>
      {items.length > 0 && (
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 2 }, flexDirection: 'column', gap: 1 }}>
          {isLoggedIn ? (
            <Button
              variant="contained"
              color="primary"
              fullWidth
              size={isMobile ? 'medium' : 'large'}
              onClick={handleSubmit}
              disabled={isSubmitting || isLoadingBooking}
              startIcon={isSubmitting ? <CircularProgress size={20} /> : <CheckCircleIcon />}
              sx={{ textTransform: 'none', fontWeight: 600, py: { xs: 1.25, sm: 1.5 }, fontSize: { xs: '0.875rem', sm: '1rem' } }}
            >
              {isSubmitting ? t.ordering : t.order}
            </Button>
          ) : (
            <Alert severity="warning" sx={{ width: '100%', fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
              {t.loginToOrder}
            </Alert>
          )}
        </DialogActions>
      )}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onPaymentSuccess={handlePaymentSuccess}
        amount={cartTotal}
      />
    </Dialog>
  )

  return createPortal(<Fragment>{modalContent}</Fragment>, rootElement)
}
