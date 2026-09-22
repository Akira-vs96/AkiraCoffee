import { useEffect, useMemo, useState } from 'react'
import { showToast } from '../utils/toast'
import {
  Card,
  CardContent,
  TextField,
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Skeleton,
  CircularProgress,
  Alert,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  Dashboard as DashboardIcon,
  EventSeat as EventSeatIcon,
  ShoppingBag as ShoppingBagIcon,
  RateReview as RateReviewIcon,
  RestaurantMenu as RestaurantMenuIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Add as AddIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material'
import { fetchAdminStats } from '../api/stats'
import { fetchAdminBookings } from '../api/bookings'
import { fetchAdminOrders } from '../api/orders'
import { fetchAdminComments, updateCommentStatus } from '../api/comments'
import { createMenuItem, deleteMenuItem, fetchMenu, updateMenuItem } from '../api/menu'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { formatDate } from '../utils/dateFormatter'

const initialMenuForm = {
  name: '',
  price: '',
  description: '',
  category: '',
}

function TabPanel({ children, value, index, ...other }) {
  return (
    <div role="tabpanel" hidden={value !== index} id={`tabpanel-${index}`} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  )
}

export default function AdminDashboard() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [activeTab, setActiveTab] = useState(0)
  const [stats, setStats] = useState(null)
  const [bookings, setBookings] = useState([])
  const [orders, setOrders] = useState([])
  const [comments, setComments] = useState([])
  const [menu, setMenu] = useState([])
  const [menuForm, setMenuForm] = useState(initialMenuForm)
  const [editingId, setEditingId] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, type: null })

  const tabs = [
    { id: 'bookings', label: t.bookings, icon: EventSeatIcon },
    { id: 'orders', label: t.orders, icon: ShoppingBagIcon },
    { id: 'comments', label: t.comments, icon: RateReviewIcon },
    { id: 'menu', label: t.menuItems, icon: RestaurantMenuIcon },
  ]

  useEffect(() => {
    let isMounted = true
    
    async function loadData() {
      try {
        setIsLoading(true)
        const [statsData, bookingsData, ordersData, commentsData, menuData] = await Promise.all([
          fetchAdminStats(),
          fetchAdminBookings(),
          fetchAdminOrders(),
          fetchAdminComments(),
          fetchMenu(),
        ])
        if (isMounted) {
          setStats(statsData)
          setBookings(bookingsData?.items ?? bookingsData ?? [])
          setOrders(ordersData?.items ?? ordersData ?? [])
          setComments(commentsData?.items ?? commentsData ?? [])
          setMenu(menuData?.items ?? menuData ?? [])
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void loadData()
    
    return () => {
      isMounted = false
    }
  }, [])

  const statItems = useMemo(
    () => [
      { label: t.bookings, value: stats?.bookings ?? bookings.length, icon: EventSeatIcon, color: 'primary' },
      { label: t.orders, value: stats?.orders ?? orders.length, icon: ShoppingBagIcon, color: 'success' },
      { label: t.comments, value: stats?.comments ?? comments.length, icon: RateReviewIcon, color: 'warning' },
      { label: t.menuItems, value: stats?.menu ?? menu.length, icon: RestaurantMenuIcon, color: 'info' },
    ],
    [stats, bookings.length, orders.length, comments.length, menu.length, t]
  )

  const handleCommentStatus = async (id, status) => {
    try {
      await updateCommentStatus(id, status)
      setComments((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)))
      showToast(status === 'approved' ? t.commentPublished : t.commentRejected, 'success')
    } catch (error) {
      // ошибка уже обработана
    }
  }

  const handleMenuChange = (event) => {
    const { name, value } = event.target
    setMenuForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleMenuSubmit = async (event) => {
    event.preventDefault()
    const payload = {
      ...menuForm,
      price: Number(menuForm.price),
    }
    try {
      if (editingId) {
        const updated = await updateMenuItem(editingId, payload)
        setMenu((prev) => prev.map((item) => (item.id === editingId ? updated : item)))
        showToast(t.itemUpdated, 'success')
      } else {
        const created = await createMenuItem(payload)
        setMenu((prev) => [created, ...prev])
        showToast(t.itemAdded, 'success')
      }
      setMenuForm(initialMenuForm)
      setEditingId(null)
    } catch (error) {
      // обработка уже выполнена в api utils
    }
  }

  const startEditMenu = (item) => {
    setEditingId(item.id)
    setMenuForm({
      name: item.name ?? '',
      price: item.price != null ? String(item.price) : '',
      description: item.description ?? '',
      category: item.category ?? '',
    })
  }

  const handleDeleteMenu = async () => {
    if (!deleteDialog.id) return
    try {
      await deleteMenuItem(deleteDialog.id)
      setMenu((prev) => prev.filter((item) => item.id !== deleteDialog.id))
      showToast(t.deleteMenuItem + ' ' + (language === 'kk' ? 'жойылды' : 'удалена'), 'success')
      setDeleteDialog({ open: false, id: null, type: null })
    } catch (error) {
      // ошибка обработана в utils
    }
  }


  const getStatusColor = (status) => {
    switch (status) {
      case 'served':
      case 'approved':
      case 'confirmed':
        return 'success'
      case 'cancelled':
      case 'rejected':
        return 'error'
      case 'in_progress':
      case 'pending':
        return 'warning'
      default:
        return 'default'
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
            {t.administration}
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2.25rem', md: '3rem' } }}>
            {language === 'kk' ? 'Akira Coffee панелі' : 'Панель Akira Coffee'}
          </Typography>
        </Fade>
        <Fade in={true} timeout={1000}>
          <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            {t.adminDescription}
          </Typography>
        </Fade>
      </Box>

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 3, sm: 4 } }}>
        {statItems.map((stat, index) => {
          const IconComponent = stat.icon
          return (
            <Grid item xs={12} sm={6} md={3} key={stat.label}>
              <Zoom in={true} timeout={300} style={{ transitionDelay: `${index * 100}ms` }}>
                <Card
                  sx={{
                    borderRadius: { xs: 2, sm: 3 },
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: { xs: 'none', sm: 'translateY(-8px)' },
                      boxShadow: { xs: 2, sm: 6 },
                    },
                  }}
                >
                  <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, mb: { xs: 1.5, sm: 2 } }}>
                      <Box
                        sx={{
                          p: { xs: 1, sm: 1.5 },
                          borderRadius: { xs: 1.5, sm: 2 },
                          bgcolor: `${stat.color}.main`,
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <IconComponent sx={{ fontSize: { xs: 20, sm: 24 } }} />
                      </Box>
                      <Typography variant="overline" color="text.secondary" sx={{ fontSize: { xs: '0.65rem', sm: '0.7rem' } }}>
                        {stat.label}
                      </Typography>
                    </Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, color: 'text.primary', fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3rem' } }}>
                      {stat.value}
                    </Typography>
                  </CardContent>
                </Card>
              </Zoom>
            </Grid>
          )
        })}
      </Grid>

      <Paper elevation={2} sx={{ borderRadius: { xs: 2, sm: 3 }, overflow: 'hidden' }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant={isMobile ? 'scrollable' : 'standard'}
          scrollButtons="auto"
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: { xs: '0.875rem', sm: '1rem' },
              minHeight: { xs: 64, sm: 72 },
              px: { xs: 1.5, sm: 3 },
            },
          }}
        >
          {tabs.map((tab) => {
            const IconComponent = tab.icon
            return (
              <Tab
              key={tab.id}
                icon={<IconComponent sx={{ fontSize: { xs: 18, sm: 20 } }} />}
                iconPosition="start"
                label={tab.label}
              />
            )
          })}
        </Tabs>

        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <TabPanel value={activeTab} index={0}>
                  {bookings.length === 0 ? (
                  <Alert severity="info">{language === 'kk' ? 'Әлі брондаулар жоқ.' : 'Пока нет бронирований.'}</Alert>
                  ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {bookings.map((booking, index) => (
                      <Grow
                        in={true}
                        timeout={500}
                        style={{ transitionDelay: `${index * 50}ms` }}
                        key={booking.id}
                      >
                        <Card
                          sx={{
                            borderRadius: 2,
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              boxShadow: 4,
                            },
                          }}
                        >
                          <CardContent>
                            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                              {t.bookingNumber.replace('{id}', booking.id)}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                              {language === 'kk' ? 'Пайдаланушы' : 'Пользователь'}: {booking.username ?? (language === 'kk' ? 'Белгісіз' : 'Неизвестно')}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                              {t.dateLabel}: {formatDateOnly(booking.booking_date ?? booking.date)} {language === 'kk' ? 'сағат' : 'в'} {booking.booking_time ?? booking.time ?? '—'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              {t.guestsLabel}: {booking.guests}
                            </Typography>
                            <Chip
                              label={getStatusLabel(booking.status ?? 'confirmed')}
                              color={getStatusColor(booking.status ?? 'confirmed')}
                              size="small"
                            />
                          </CardContent>
                        </Card>
                      </Grow>
                    ))}
                  </Box>
              )}
              </TabPanel>

              <TabPanel value={activeTab} index={1}>
                  {orders.length === 0 ? (
                  <Alert severity="info">{language === 'kk' ? 'Тапсырыстар жоқ.' : 'Заказы отсутствуют.'}</Alert>
                  ) : isMobile ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {orders.map((order, index) => (
                        <Grow in={true} timeout={300} style={{ transitionDelay: `${index * 50}ms` }} key={order.id}>
                          <Card
                            sx={{
                              borderRadius: 2,
                              transition: 'all 0.3s ease',
                              '&:hover': {
                                boxShadow: 4,
                              },
                            }}
                          >
                            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                  #{order.id}
                                </Typography>
                                <Chip
                                  label={getStatusLabel(order.status ?? 'pending')}
                                  color={getStatusColor(order.status ?? 'pending')}
                                  size="small"
                                />
                              </Box>
                              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                <strong>{language === 'kk' ? 'Пайдаланушы' : 'Пользователь'}:</strong> {order.username ?? order.user?.username ?? order.user?.email ?? (language === 'kk' ? 'Белгісіз' : 'Неизвестно')}
                              </Typography>
                              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                <strong>{language === 'kk' ? 'Тауарлар' : 'Товары'}:</strong>
                              </Typography>
                              {order.items?.length > 0 ? (
                                <Box sx={{ mb: 2, pl: 2 }}>
                                  {order.items.map((item, idx) => (
                                    <Typography key={idx} variant="body2" sx={{ mb: 0.5 }}>
                                      {item.quantity} × {item.name} ({item.price} {t.tenge})
                                    </Typography>
                                  ))}
                                </Box>
                              ) : (
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, pl: 2 }}>
                                  {language === 'kk' ? 'Тауарлар жоқ' : 'Нет товаров'}
                                </Typography>
                              )}
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                <Typography variant="body2" color="text.secondary">
                                  <strong>{t.dateLabel}:</strong> {formatDateOnly(order.created_at)}
                                </Typography>
                              </Box>
                              <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mt: 1 }}>
                                {order.total_price ?? order.total ?? 0} {t.tenge}
                              </Typography>
                            </CardContent>
                          </Card>
                        </Grow>
                      ))}
                    </Box>
                  ) : (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 600 }}>ID</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{language === 'kk' ? 'Пайдаланушы' : 'Пользователь'}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{language === 'kk' ? 'Тауарлар' : 'Товары'}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{language === 'kk' ? 'Сома' : 'Сумма'}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{t.status}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{t.dateLabel}</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {orders.map((order, index) => (
                          <Grow in={true} timeout={300} style={{ transitionDelay: `${index * 50}ms` }} key={order.id}>
                            <TableRow
                              sx={{
                                '&:hover': {
                                  backgroundColor: 'action.hover',
                                },
                              }}
                            >
                              <TableCell>#{order.id}</TableCell>
                              <TableCell>
                              {order.username ?? order.user?.username ?? order.user?.email ?? (language === 'kk' ? 'Белгісіз' : 'Неизвестно')}
                              </TableCell>
                              <TableCell>
                                {order.items?.length > 0 ? (
                                  <Box>
                                    {order.items.map((item, idx) => (
                                      <Typography key={idx} variant="body2">
                                        {item.quantity} × {item.name} ({item.price} {t.tenge})
                                      </Typography>
                                    ))}
                                  </Box>
                                ) : (
                                  <Typography variant="body2" color="text.secondary">
                                    {language === 'kk' ? 'Тауарлар жоқ' : 'Нет товаров'}
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell sx={{ fontWeight: 600, color: 'primary.main' }}>
                              {order.total_price ?? order.total ?? 0} {t.tenge}
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={getStatusLabel(order.status ?? 'pending')}
                                  color={getStatusColor(order.status ?? 'pending')}
                                  size="small"
                                />
                              </TableCell>
                              <TableCell>
                                {formatDateOnly(order.created_at)}
                              </TableCell>
                            </TableRow>
                          </Grow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
              )}
              </TabPanel>

              <TabPanel value={activeTab} index={2}>
                {comments.length === 0 ? (
                  <Alert severity="info">{t.noComments}</Alert>
                ) : isMobile ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {comments.map((comment, index) => (
                      <Grow in={true} timeout={300} style={{ transitionDelay: `${index * 50}ms` }} key={comment.id}>
                        <Card
                          sx={{
                            borderRadius: 2,
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              boxShadow: 4,
                            },
                          }}
                        >
                          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                              <Box sx={{ flexGrow: 1 }}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                                  {comment.username ?? comment.user?.username ?? comment.user?.name ?? t.guest}
                                </Typography>
                                <Chip
                                  label={getStatusLabel(comment.status ?? 'approved')}
                                  color={getStatusColor(comment.status ?? 'approved')}
                                  size="small"
                                  sx={{ mb: 1 }}
                                />
                              </Box>
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                              {comment.text ?? comment.message}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {t.rating}: {comment.rating}/5 |{' '}
                              {formatDateOnly(comment.created_at ?? comment.createdAt)}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grow>
                    ))}
                  </Box>
                ) : (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 600 }}>{language === 'kk' ? 'Пайдаланушы' : 'Пользователь'}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{t.comments}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{t.status}</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {comments.map((comment, index) => (
                          <Grow in={true} timeout={300} style={{ transitionDelay: `${index * 50}ms` }} key={comment.id}>
                            <TableRow
                              sx={{
                                '&:hover': {
                                  backgroundColor: 'action.hover',
                                },
                              }}
                            >
                              <TableCell>
                            {comment.username ?? comment.user?.username ?? comment.user?.name ?? t.guest}
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.5 }}>
                                  {comment.text ?? comment.message}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {t.rating}: {comment.rating}/5 |{' '}
                                  {formatDateOnly(comment.created_at ?? comment.createdAt)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={getStatusLabel(comment.status ?? 'approved')}
                                  color={getStatusColor(comment.status ?? 'approved')}
                                  size="small"
                                />
                              </TableCell>
                            </TableRow>
                          </Grow>
                      ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
              )}
              </TabPanel>

              <TabPanel value={activeTab} index={3}>
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2, sm: 3 },
                    mb: { xs: 3, sm: 4 },
                    borderRadius: 2,
                    bgcolor: 'background.default',
                  }}
                >
                  <Typography variant="h6" sx={{ mb: { xs: 2, sm: 3 }, fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
                      {editingId ? t.editItem : t.addItem}
                  </Typography>
                  <form onSubmit={handleMenuSubmit}>
                    <Grid container spacing={{ xs: 2, sm: 2 }}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label={t.itemName}
                          name="name"
                          required
                          value={menuForm.name}
                          onChange={handleMenuChange}
                          size={isMobile ? 'small' : 'medium'}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label={`${t.itemPrice} (${t.tenge})`}
                          name="price"
                          type="number"
                          required
                          min="0"
                          step="0.5"
                          value={menuForm.price}
                          onChange={handleMenuChange}
                          size={isMobile ? 'small' : 'medium'}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label={t.itemCategory}
                        name="category"
                        value={menuForm.category}
                        onChange={handleMenuChange}
                        placeholder={t.selectCategory}
                        size={isMobile ? 'small' : 'medium'}
                      />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label={t.itemDescription}
                        name="description"
                          multiline
                        rows={isMobile ? 2 : 3}
                        required
                        value={menuForm.description}
                        onChange={handleMenuChange}
                        size={isMobile ? 'small' : 'medium'}
                      />
                      </Grid>
                      <Grid item xs={12}>
                        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
                          <Button type="submit" variant="contained" color="primary" startIcon={editingId ? <EditIcon /> : <AddIcon />} fullWidth={isMobile}>
                        {editingId ? t.save : t.addItem}
                          </Button>
                      {editingId && (
                            <Button
                              variant="outlined"
                          onClick={() => {
                            setEditingId(null)
                            setMenuForm(initialMenuForm)
                          }}
                          fullWidth={isMobile}
                        >
                          {t.cancel}
                            </Button>
                      )}
                        </Box>
                      </Grid>
                    </Grid>
                  </form>
                </Paper>

                    {menu.length === 0 ? (
                  <Alert severity="info">{t.noMenuItems}</Alert>
                    ) : (
                  <Grid container spacing={{ xs: 2, sm: 3 }}>
                    {menu.map((item, index) => (
                      <Grid item xs={12} md={6} key={item.id}>
                        <Grow in={true} timeout={500} style={{ transitionDelay: `${index * 50}ms` }}>
                          <Card
                            sx={{
                              borderRadius: 2,
                              transition: 'all 0.3s ease',
                              '&:hover': {
                                boxShadow: { xs: 2, sm: 4 },
                              },
                            }}
                          >
                            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                                <Box sx={{ flex: 1, minWidth: { xs: '100%', sm: 'auto' } }}>
                                  <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
                                    {item.name}
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
                                    {item.category}
                                  </Typography>
                                </Box>
                                <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main', fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
                                  {item.price} {t.tenge}
                                </Typography>
                              </Box>
                              <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{
                                  mb: 2,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  fontSize: { xs: '0.875rem', sm: '0.9375rem' },
                                }}
                              >
                                {item.description?.length > 120 ? `${item.description.slice(0, 120)}...` : item.description}
                              </Typography>
                              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1 }}>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<EditIcon />}
                                  onClick={() => startEditMenu(item)}
                                  fullWidth={isMobile}
                                  sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
                                >
                                  {t.editItem}
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<DeleteIcon />}
                                  onClick={() => setDeleteDialog({ open: true, id: item.id, type: 'menu' })}
                                  fullWidth={isMobile}
                                  sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
                                >
                                  {language === 'kk' ? 'Жою' : 'Удалить'}
                                </Button>
                              </Box>
                            </CardContent>
                          </Card>
                        </Grow>
                      </Grid>
                        ))}
                  </Grid>
                    )}
              </TabPanel>
            </>
          )}
        </Box>
      </Paper>

      <Dialog 
        open={deleteDialog.open} 
        onClose={() => setDeleteDialog({ open: false, id: null, type: null })}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            m: { xs: 2, sm: 3 },
            borderRadius: { xs: 2, sm: 3 },
          },
        }}
      >
        <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>{language === 'kk' ? 'Жоюды растау' : 'Подтверждение удаления'}</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            {t.deleteConfirm.replace('{type}', t.deleteMenuItem)}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 2, sm: 3 }, flexDirection: { xs: 'column', sm: 'row' }, gap: 1 }}>
          <Button 
            onClick={() => setDeleteDialog({ open: false, id: null, type: null })} 
            color="inherit"
            fullWidth={isMobile}
            sx={{ order: { xs: 2, sm: 1 } }}
          >
            {t.cancel}
          </Button>
          <Button
            onClick={handleDeleteMenu}
            color="error"
            variant="contained"
            fullWidth={isMobile}
            sx={{ order: { xs: 1, sm: 2 } }}
          >
            {language === 'kk' ? 'Жою' : 'Удалить'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
