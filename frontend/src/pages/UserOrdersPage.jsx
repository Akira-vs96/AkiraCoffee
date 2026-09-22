import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { showToast } from '../utils/toast'
import {
  Card,
  CardContent,
  Button,
  Box,
  Typography,
  Container,
  Paper,
  Tabs,
  Tab,
  Chip,
  Fade,
  Grow,
  Zoom,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Alert,
  CircularProgress,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  ShoppingBag as ShoppingBagIcon,
  EventSeat as EventSeatIcon,
  Cancel as CancelIcon,
  Restaurant as RestaurantIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { formatDate } from '../utils/dateFormatter'
import { fetchUserOrders, cancelOrder } from '../api/orders'
import { cancelBooking } from '../api/bookings'

function TabPanel({ children, value, index, ...other }) {
  return (
    <div role="tabpanel" hidden={value !== index} id={`tabpanel-${index}`} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  )
}

export default function UserOrdersPage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { isLoggedIn, user, openAuthModal } = useAuth()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [bookings, setBookings] = useState([])
  const [activeTab, setActiveTab] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [cancelDialog, setCancelDialog] = useState({ open: false, type: null, id: null })

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()
    
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    async function loadData() {
      try {
        setIsLoading(true)
        // Один запрос к /my-orders возвращает и заказы, и бронирования
        const data = await fetchUserOrders({ signal: abortController.signal })
        if (isMounted && !abortController.signal.aborted) {
          setOrders(data?.food_orders ?? data?.orders ?? [])
          setBookings(data?.table_bookings ?? data?.bookings ?? [])
        }
      } catch (error) {
        // Игнорируем ошибки отмены запросов
        if (error.name === 'AbortError' || error.name === 'CanceledError' || (error.response?.status === 0)) {
          return
        }
        // ошибка уже обработана в api utils
      } finally {
        if (isMounted && !abortController.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadData()
    
    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [isLoggedIn, openAuthModal])

  const handleCancelOrder = async () => {
    if (!cancelDialog.id) return
    try {
      await cancelOrder(cancelDialog.id)
      setOrders((prev) => prev.filter((order) => order.id !== cancelDialog.id))
      showToast(t.orderCancelled, 'success')
      setCancelDialog({ open: false, type: null, id: null })
    } catch (error) {
      // ошибка уже обработана
    }
  }

  const handleCancelBooking = async () => {
    if (!cancelDialog.id) return
    try {
      await cancelBooking(cancelDialog.id)
      setBookings((prev) => prev.filter((booking) => booking.id !== cancelDialog.id))
      showToast(t.bookingCancelled, 'success')
      setCancelDialog({ open: false, type: null, id: null })
    } catch (error) {
      // ошибка уже обработана
    }
  }

  const handleOrderFood = (bookingId) => {
    localStorage.setItem('active_booking_id', bookingId)
    navigate('/menu')
    showToast(t.selectDishesMessage, 'success')
  }

  const isBookingActive = (booking) => {
    if (booking.status === 'cancelled') return false
    const bookingDate = new Date(booking.booking_date || booking.date)
    const bookingTime = booking.booking_time || booking.time
    if (bookingTime) {
      const [hours, minutes] = bookingTime.split(':').map(Number)
      bookingDate.setHours(hours, minutes, 0, 0)
    }
    return bookingDate >= new Date()
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'served':
      case 'confirmed':
        return 'success'
      case 'cancelled':
        return 'error'
      case 'in_progress':
        return 'warning'
      default:
        return 'default'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'served':
      case 'confirmed':
        return <CheckCircleIcon />
      case 'cancelled':
        return <CancelIcon />
      case 'in_progress':
        return <ScheduleIcon />
      default:
        return <ScheduleIcon />
    }
  }

  const getStatusLabel = (status) => {
    const statusMap = {
      'pending': t.statusPending,
      'in_progress': t.statusInProgress,
      'served': t.statusServed,
      'cancelled': t.statusCancelled,
      'confirmed': t.statusConfirmed,
      'completed': t.statusCompleted,
      'approved': t.statusApproved,
      'rejected': t.statusRejected,
    }
    return statusMap[status] || status || t.statusPending
  }

  // Используем утилиту для форматирования даты
  const formatDateOnly = (dateString) => formatDate(dateString, language)

  if (!isLoggedIn) {
    return null
  }

  return (
    <Container maxWidth={false} sx={{ pt: { xs: 10, sm: 12 }, pb: 4, px: { xs: 3, sm: 4, md: 6 } }}>
      <Box sx={{ mb: { xs: 3, sm: 4 } }}>
        <Fade in={true} timeout={600}>
          <Typography
            variant="overline"
            sx={{
              letterSpacing: { xs: '0.2em', sm: '0.4em' },
              color: 'primary.main',
              fontSize: { xs: '0.65rem', sm: '0.75rem' },
              display: 'block',
              mb: 1,
            }}
            >
            {t.personalCabinet}
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2.25rem', md: '3rem' } }}>
            {t.myOrdersAndBookings}
          </Typography>
        </Fade>
      </Box>

      <Paper elevation={2} sx={{ borderRadius: { xs: 2, sm: 3 }, overflow: 'hidden' }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant={isMobile ? 'fullWidth' : 'standard'}
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: { xs: '0.875rem', sm: '1rem' },
              minHeight: { xs: 64, sm: 72 },
            },
          }}
        >
          <Tab
            icon={<ShoppingBagIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
            iconPosition="start"
            label={`${t.ordersTab} (${orders.length})`}
          />
          <Tab
            icon={<EventSeatIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
            iconPosition="start"
            label={`${t.bookingsTab} (${bookings.length})`}
          />
        </Tabs>

      {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TabPanel value={activeTab} index={0}>
              <Box sx={{ p: 3 }}>
          {orders.length === 0 ? (
                  <Fade in={true} timeout={600}>
                    <Paper
                      sx={{
                        p: 6,
                        textAlign: 'center',
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.08), rgba(212, 165, 116, 0.12))',
                      }}
                    >
                      <ShoppingBagIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
                      <Typography variant="body1" color="text.secondary">
                        {t.noOrders}
                      </Typography>
                    </Paper>
                  </Fade>
          ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {orders.map((order, index) => (
                      <Grow
                        in={true}
                        timeout={500}
                        style={{ transitionDelay: `${index * 100}ms` }}
                        key={order.id}
                      >
                        <Card
                          sx={{
                            borderRadius: 2,
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              boxShadow: 6,
                              transform: 'translateY(-4px)',
                            },
                          }}
                        >
                          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 2, sm: 0 } }}>
                              <Box sx={{ flex: 1 }}>
                                <Typography variant="h5" component="h3" sx={{ mb: 1, fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
                                  {t.orderNumber.replace('{id}', order.id)}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
                        {formatDateOnly(order.created_at)}
                                </Typography>
                                <Chip
                                  icon={getStatusIcon(order.status || 'pending')}
                                  label={getStatusLabel(order.status || 'pending')}
                                  color={getStatusColor(order.status || 'pending')}
                                  sx={{ mt: 1 }}
                                  size={isMobile ? 'small' : 'medium'}
                                />
                              </Box>
                              <Box sx={{ textAlign: { xs: 'left', sm: 'right' }, width: { xs: '100%', sm: 'auto' } }}>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mb: 1, fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                        {order.total_price?.toFixed(2) || '0.00'} {t.tenge}
                                </Typography>
                      {order.status !== 'cancelled' && order.status !== 'served' && (
                                  <Button
                                    variant="outlined"
                                    color="error"
                                    size={isMobile ? 'small' : 'medium'}
                                    startIcon={<CancelIcon />}
                                    onClick={() => setCancelDialog({ open: true, type: 'order', id: order.id })}
                                    sx={{ textTransform: 'none', fontSize: { xs: '0.875rem', sm: '1rem' }, width: { xs: '100%', sm: 'auto' } }}
                        >
                                    {t.cancelOrder}
                                  </Button>
                      )}
                              </Box>
                            </Box>
                  {order.items && order.items.length > 0 && (
                              <>
                                <Divider sx={{ my: 2 }} />
                                <List dense>
                      {order.items.map((item, idx) => (
                                    <ListItem key={idx} sx={{ px: 0 }}>
                                      <ListItemText
                                        primary={`${item.quantity} × ${item.name}`}
                                        secondary={`${(item.price * item.quantity).toFixed(2)} ${t.tenge}`}
                                      />
                                    </ListItem>
                      ))}
                                </List>
                              </>
                  )}
                          </CardContent>
                        </Card>
                      </Grow>
                    ))}
                  </Box>
          )}
              </Box>
            </TabPanel>

            <TabPanel value={activeTab} index={1}>
              <Box sx={{ p: 3 }}>
          {bookings.length === 0 ? (
                  <Fade in={true} timeout={600}>
                    <Paper
                      sx={{
                        p: 6,
                        textAlign: 'center',
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.08), rgba(212, 165, 116, 0.12))',
                      }}
                    >
                      <EventSeatIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
                      <Typography variant="body1" color="text.secondary">
                        {t.noBookings}
                      </Typography>
                    </Paper>
                  </Fade>
          ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {bookings.map((booking, index) => (
                      <Grow
                        in={true}
                        timeout={500}
                        style={{ transitionDelay: `${index * 100}ms` }}
                        key={booking.id}
                      >
                        <Card
                          sx={{
                            borderRadius: 2,
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              boxShadow: 6,
                              transform: 'translateY(-4px)',
                            },
                          }}
                        >
                          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 2, sm: 0 } }}>
                              <Box sx={{ flex: 1 }}>
                                <Typography variant="h5" component="h3" sx={{ mb: 1, fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
                                  {t.bookingNumber.replace('{id}', booking.id)}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5, fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
                      {t.dateLabel}: {formatDateOnly(booking.booking_date || booking.date)} {language === 'kk' ? 'сағат' : 'в'} {booking.booking_time || booking.time}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
                      {t.guestsLabel}: {booking.guests}
                                </Typography>
                                <Chip
                                  icon={getStatusIcon(booking.status || 'confirmed')}
                                  label={getStatusLabel(booking.status || 'confirmed')}
                                  color={getStatusColor(booking.status || 'confirmed')}
                                  size={isMobile ? 'small' : 'medium'}
                                />
                              </Box>
                              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'column' }, gap: 1, alignItems: { xs: 'stretch', sm: 'flex-end' }, width: { xs: '100%', sm: 'auto' } }}>
                    {isBookingActive(booking) && (
                                  <Button
                                    variant="contained"
                                    color="primary"
                                    size={isMobile ? 'small' : 'medium'}
                                    startIcon={<RestaurantIcon />}
                        onClick={() => handleOrderFood(booking.id)}
                                    sx={{ textTransform: 'none', fontSize: { xs: '0.875rem', sm: '1rem' }, width: { xs: '100%', sm: 'auto' } }}
                      >
                        {t.orderFood}
                                  </Button>
                    )}
                    {booking.status !== 'cancelled' && (
                                  <Button
                                    variant="outlined"
                                    color="error"
                                    size={isMobile ? 'small' : 'medium'}
                                    startIcon={<CancelIcon />}
                                    onClick={() => setCancelDialog({ open: true, type: 'booking', id: booking.id })}
                                    sx={{ textTransform: 'none', fontSize: { xs: '0.875rem', sm: '1rem' }, width: { xs: '100%', sm: 'auto' } }}
                      >
                        {t.cancelBooking}
                                  </Button>
                    )}
                              </Box>
                            </Box>
                          </CardContent>
                        </Card>
                      </Grow>
                    ))}
                  </Box>
          )}
              </Box>
            </TabPanel>
          </>
        )}
      </Paper>

      <Dialog 
        open={cancelDialog.open} 
        onClose={() => setCancelDialog({ open: false, type: null, id: null })}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            m: { xs: 2, sm: 3 },
            borderRadius: { xs: 2, sm: 3 },
          },
        }}
      >
        <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>{t.cancelConfirm}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            {t.cancelConfirmText.replace('{type}', cancelDialog.type === 'order' ? t.orderType : t.bookingType)}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 2, sm: 3 }, flexDirection: { xs: 'column', sm: 'row' }, gap: 1 }}>
          <Button 
            onClick={() => setCancelDialog({ open: false, type: null, id: null })} 
            color="inherit"
            fullWidth={isMobile}
            sx={{ order: { xs: 2, sm: 1 } }}
          >
            {t.cancel}
          </Button>
          <Button
            onClick={cancelDialog.type === 'order' ? handleCancelOrder : handleCancelBooking}
            color="error"
            variant="contained"
            fullWidth={isMobile}
            sx={{ order: { xs: 1, sm: 2 } }}
          >
            {cancelDialog.type === 'order' ? t.cancelOrder : t.cancelBooking}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
