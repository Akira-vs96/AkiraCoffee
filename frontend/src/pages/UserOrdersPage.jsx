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
import { fetchUserOrders, cancelOrder } from '../api/orders'
import { fetchUserBookings, cancelBooking } from '../api/bookings'

function TabPanel({ children, value, index, ...other }) {
  return (
    <div role="tabpanel" hidden={value !== index} id={`tabpanel-${index}`} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  )
}

export default function UserOrdersPage() {
  const { isLoggedIn, user, openAuthModal } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [bookings, setBookings] = useState([])
  const [activeTab, setActiveTab] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [cancelDialog, setCancelDialog] = useState({ open: false, type: null, id: null })

  useEffect(() => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    async function loadData() {
      try {
        setIsLoading(true)
        const [ordersData, bookingsData] = await Promise.all([fetchUserOrders(), fetchUserBookings()])
        setOrders(ordersData?.food_orders ?? ordersData?.orders ?? [])
        setBookings(bookingsData?.table_bookings ?? bookingsData?.bookings ?? [])
      } catch (error) {
        // ошибка уже обработана
      } finally {
        setIsLoading(false)
      }
    }

    void loadData()
  }, [isLoggedIn, openAuthModal])

  const handleCancelOrder = async () => {
    if (!cancelDialog.id) return
    try {
      await cancelOrder(cancelDialog.id)
      setOrders((prev) => prev.filter((order) => order.id !== cancelDialog.id))
      showToast('Заказ отменен', 'success')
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
      showToast('Бронирование отменено', 'success')
      setCancelDialog({ open: false, type: null, id: null })
    } catch (error) {
      // ошибка уже обработана
    }
  }

  const handleOrderFood = (bookingId) => {
    localStorage.setItem('active_booking_id', bookingId)
    navigate('/menu')
    showToast('Выберите блюда из меню. Заказ будет привязан к вашему бронированию.', 'success')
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

  if (!isLoggedIn) {
    return null
  }

  return (
    <Container maxWidth="lg" sx={{ pt: 12, pb: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Fade in={true} timeout={600}>
          <Typography
            variant="overline"
            sx={{
              letterSpacing: '0.4em',
              color: 'primary.main',
              fontSize: '0.75rem',
              display: 'block',
              mb: 1,
            }}
          >
            Личный кабинет
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontFamily: '"Playfair Display", serif' }}>
            Мои заказы и бронирования
          </Typography>
        </Fade>
      </Box>

      <Paper elevation={2} sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '1rem',
            },
          }}
        >
          <Tab
            icon={<ShoppingBagIcon />}
            iconPosition="start"
            label={`Заказы (${orders.length})`}
            sx={{ minHeight: 72 }}
          />
          <Tab
            icon={<EventSeatIcon />}
            iconPosition="start"
            label={`Бронирования (${bookings.length})`}
            sx={{ minHeight: 72 }}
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
                        background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
                      }}
                    >
                      <ShoppingBagIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
                      <Typography variant="body1" color="text.secondary">
                        У вас пока нет заказов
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
                          <CardContent sx={{ p: 3 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                              <Box>
                                <Typography variant="h5" component="h3" sx={{ mb: 1, fontWeight: 600 }}>
                                  Заказ #{order.id}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {new Date(order.created_at).toLocaleString('ru-RU')}
                                </Typography>
                                <Chip
                                  icon={getStatusIcon(order.status || 'pending')}
                                  label={order.status || 'pending'}
                                  color={getStatusColor(order.status || 'pending')}
                                  sx={{ mt: 1 }}
                                />
                              </Box>
                              <Box sx={{ textAlign: 'right' }}>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mb: 1 }}>
                        {order.total_price?.toFixed(2) || '0.00'} тг
                                </Typography>
                      {order.status !== 'cancelled' && order.status !== 'served' && (
                                  <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    startIcon={<CancelIcon />}
                                    onClick={() => setCancelDialog({ open: true, type: 'order', id: order.id })}
                                    sx={{ textTransform: 'none' }}
                        >
                                    Отменить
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
                                        secondary={`${(item.price * item.quantity).toFixed(2)} тг`}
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
                        background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
                      }}
                    >
                      <EventSeatIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
                      <Typography variant="body1" color="text.secondary">
                        У вас пока нет бронирований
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
                          <CardContent sx={{ p: 3 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                              <Box>
                                <Typography variant="h5" component="h3" sx={{ mb: 1, fontWeight: 600 }}>
                                  Бронирование #{booking.id}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                      Дата: {booking.booking_date || booking.date} в {booking.booking_time || booking.time}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Гостей: {booking.guests} | Тип столика: {booking.table_type || 'standard'}
                                </Typography>
                                <Chip
                                  icon={getStatusIcon(booking.status || 'confirmed')}
                                  label={booking.status || 'confirmed'}
                                  color={getStatusColor(booking.status || 'confirmed')}
                                />
                              </Box>
                              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'flex-end' }}>
                    {isBookingActive(booking) && (
                                  <Button
                                    variant="contained"
                                    color="primary"
                                    size="small"
                                    startIcon={<RestaurantIcon />}
                        onClick={() => handleOrderFood(booking.id)}
                                    sx={{ textTransform: 'none' }}
                      >
                        Заказать еду
                                  </Button>
                    )}
                    {booking.status !== 'cancelled' && (
                                  <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    startIcon={<CancelIcon />}
                                    onClick={() => setCancelDialog({ open: true, type: 'booking', id: booking.id })}
                                    sx={{ textTransform: 'none' }}
                      >
                        Отменить бронь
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

      <Dialog open={cancelDialog.open} onClose={() => setCancelDialog({ open: false, type: null, id: null })}>
        <DialogTitle>Подтверждение отмены</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Вы уверены, что хотите отменить {cancelDialog.type === 'order' ? 'заказ' : 'бронирование'}?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialog({ open: false, type: null, id: null })} color="inherit">
            Отмена
          </Button>
          <Button
            onClick={cancelDialog.type === 'order' ? handleCancelOrder : handleCancelBooking}
            color="error"
            variant="contained"
          >
            Отменить
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
