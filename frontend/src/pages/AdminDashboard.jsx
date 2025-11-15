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
import { fetchAdminComments, updateCommentStatus, deleteComment } from '../api/comments'
import { createMenuItem, deleteMenuItem, fetchMenu, updateMenuItem } from '../api/menu'

const tabs = [
  { id: 'bookings', label: 'Бронирования', icon: EventSeatIcon },
  { id: 'orders', label: 'Заказы', icon: ShoppingBagIcon },
  { id: 'comments', label: 'Отзывы', icon: RateReviewIcon },
  { id: 'menu', label: 'Меню', icon: RestaurantMenuIcon },
]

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

  useEffect(() => {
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
        setStats(statsData)
        setBookings(bookingsData?.items ?? bookingsData ?? [])
        setOrders(ordersData?.items ?? ordersData ?? [])
        setComments(commentsData?.items ?? commentsData ?? [])
        setMenu(menuData?.items ?? menuData ?? [])
      } finally {
        setIsLoading(false)
      }
    }

    void loadData()
  }, [])

  const statItems = useMemo(
    () => [
      { label: 'Бронирования', value: stats?.bookings ?? bookings.length, icon: EventSeatIcon, color: 'primary' },
      { label: 'Заказы', value: stats?.orders ?? orders.length, icon: ShoppingBagIcon, color: 'success' },
      { label: 'Отзывы', value: stats?.comments ?? comments.length, icon: RateReviewIcon, color: 'warning' },
      { label: 'Позиции меню', value: stats?.menu ?? menu.length, icon: RestaurantMenuIcon, color: 'info' },
    ],
    [stats, bookings.length, orders.length, comments.length, menu.length]
  )

  const handleCommentStatus = async (id, status) => {
    try {
      await updateCommentStatus(id, status)
      setComments((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)))
      showToast(status === 'approved' ? 'Отзыв опубликован' : 'Отзыв отклонён', 'success')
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
        showToast('Позиция обновлена', 'success')
      } else {
        const created = await createMenuItem(payload)
        setMenu((prev) => [created, ...prev])
        showToast('Позиция добавлена', 'success')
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
      showToast('Позиция удалена', 'success')
      setDeleteDialog({ open: false, id: null, type: null })
    } catch (error) {
      // ошибка обработана в utils
    }
  }

  const handleDeleteComment = async () => {
    if (!deleteDialog.id) return
    try {
      await deleteComment(deleteDialog.id)
      setComments((prev) => prev.filter((item) => item.id !== deleteDialog.id))
      showToast('Отзыв удален', 'success')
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

  return (
    <Container maxWidth="xl" sx={{ pt: 12, pb: 4 }}>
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
            Администрирование
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontFamily: '"Playfair Display", serif' }}>
            Панель Akira Coffee
          </Typography>
        </Fade>
        <Fade in={true} timeout={1000}>
          <Typography variant="body1" color="text.secondary">
            Управляйте бронированиями, заказами, отзывами и меню. Добавляйте фотографии напитков и интерьера, чтобы
            гости видели актуальное меню.
          </Typography>
        </Fade>
      </Box>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {statItems.map((stat, index) => {
          const IconComponent = stat.icon
          return (
            <Grid item xs={12} sm={6} md={3} key={stat.label}>
              <Zoom in={true} timeout={300} style={{ transitionDelay: `${index * 100}ms` }}>
                <Card
                  sx={{
                    borderRadius: 3,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: 6,
                    },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor: `${stat.color}.main`,
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <IconComponent />
                      </Box>
                      <Typography variant="overline" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                        {stat.label}
                      </Typography>
                    </Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      {stat.value}
                    </Typography>
                  </CardContent>
                </Card>
              </Zoom>
            </Grid>
          )
        })}
      </Grid>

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
          {tabs.map((tab) => {
            const IconComponent = tab.icon
            return (
              <Tab
              key={tab.id}
                icon={<IconComponent />}
                iconPosition="start"
                label={tab.label}
                sx={{ minHeight: 72 }}
              />
            )
          })}
        </Tabs>

        <Box sx={{ p: 3 }}>
          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <TabPanel value={activeTab} index={0}>
                  {bookings.length === 0 ? (
                  <Alert severity="info">Пока нет бронирований.</Alert>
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
                              Бронирование #{booking.id}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                              Пользователь: {booking.username ?? 'Неизвестно'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                              Дата: {booking.booking_date ?? booking.date ?? '—'} в {booking.booking_time ?? booking.time ?? '—'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              Гостей: {booking.guests} | Тип столика: {booking.table_type ?? 'standard'}
                            </Typography>
                            <Chip
                              label={booking.status ?? 'confirmed'}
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
                  <Alert severity="info">Заказы отсутствуют.</Alert>
                  ) : (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 600 }}>ID</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Пользователь</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Товары</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Сумма</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Статус</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Дата</TableCell>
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
                              {order.username ?? order.user?.username ?? order.user?.email ?? 'Неизвестно'}
                              </TableCell>
                              <TableCell>
                                {order.items?.length > 0 ? (
                                  <Box>
                                    {order.items.map((item, idx) => (
                                      <Typography key={idx} variant="body2">
                                        {item.quantity} × {item.name} ({item.price} тг)
                                      </Typography>
                                    ))}
                                  </Box>
                                ) : (
                                  <Typography variant="body2" color="text.secondary">
                                    Нет товаров
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell sx={{ fontWeight: 600, color: 'primary.main' }}>
                              {order.total_price ?? order.total ?? 0} тг
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={order.status ?? 'pending'}
                                  color={getStatusColor(order.status ?? 'pending')}
                                  size="small"
                                />
                              </TableCell>
                              <TableCell>
                                {order.created_at ? new Date(order.created_at).toLocaleString('ru-RU') : '—'}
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
                  <Alert severity="info">Отзывы отсутствуют.</Alert>
                ) : (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 600 }}>Пользователь</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Отзыв</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Статус</TableCell>
                          <TableCell sx={{ fontWeight: 600 }} align="right">
                            Действия
                          </TableCell>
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
                            {comment.username ?? comment.user?.username ?? comment.user?.name ?? 'Гость'}
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.5 }}>
                                  {comment.text ?? comment.message}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Оценка: {comment.rating}/5 |{' '}
                                  {new Date(comment.created_at ?? comment.createdAt ?? Date.now()).toLocaleString('ru-RU')}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={comment.status ?? 'approved'}
                                  color={getStatusColor(comment.status ?? 'approved')}
                                  size="small"
                                />
                              </TableCell>
                              <TableCell align="right">
                                <IconButton
                                  color="error"
                                  size="small"
                                  onClick={() => setDeleteDialog({ open: true, id: comment.id, type: 'comment' })}
                                >
                                  <DeleteIcon />
                                </IconButton>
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
                    p: 3,
                    mb: 4,
                    borderRadius: 2,
                    bgcolor: 'background.default',
                  }}
                >
                  <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
                      {editingId ? 'Редактировать позицию' : 'Добавить новую позицию'}
                  </Typography>
                  <form onSubmit={handleMenuSubmit}>
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Название"
                          name="name"
                          required
                          value={menuForm.name}
                          onChange={handleMenuChange}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Цена (тг)"
                          name="price"
                          type="number"
                          required
                          min="0"
                          step="0.5"
                          value={menuForm.price}
                          onChange={handleMenuChange}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Категория"
                        name="category"
                        value={menuForm.category}
                        onChange={handleMenuChange}
                      />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Описание"
                        name="description"
                          multiline
                        rows={3}
                        required
                        value={menuForm.description}
                        onChange={handleMenuChange}
                      />
                      </Grid>
                      <Grid item xs={12}>
                        <Box sx={{ display: 'flex', gap: 2 }}>
                          <Button type="submit" variant="contained" color="primary" startIcon={editingId ? <EditIcon /> : <AddIcon />}>
                        {editingId ? 'Сохранить изменения' : 'Добавить позицию'}
                          </Button>
                      {editingId && (
                            <Button
                              variant="outlined"
                          onClick={() => {
                            setEditingId(null)
                            setMenuForm(initialMenuForm)
                          }}
                        >
                          Отменить
                            </Button>
                      )}
                        </Box>
                      </Grid>
                    </Grid>
                  </form>
                </Paper>

                    {menu.length === 0 ? (
                  <Alert severity="info">Меню пока пустое.</Alert>
                    ) : (
                  <Grid container spacing={3}>
                    {menu.map((item, index) => (
                      <Grid item xs={12} md={6} key={item.id}>
                        <Grow in={true} timeout={500} style={{ transitionDelay: `${index * 50}ms` }}>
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
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                                <Box>
                                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    {item.name}
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
                                    {item.category}
                                  </Typography>
                                </Box>
                                <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                                  {item.price} тг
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
                                }}
                              >
                                {item.description?.length > 120 ? `${item.description.slice(0, 120)}...` : item.description}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 1 }}>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<EditIcon />}
                                  onClick={() => startEditMenu(item)}
                                >
                                  Редактировать
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<DeleteIcon />}
                                  onClick={() => setDeleteDialog({ open: true, id: item.id, type: 'menu' })}
                                >
                                  Удалить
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

      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null, type: null })}>
        <DialogTitle>Подтверждение удаления</DialogTitle>
        <DialogContent>
          <Typography>
            Вы уверены, что хотите удалить {deleteDialog.type === 'menu' ? 'позицию меню' : 'отзыв'}?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, id: null, type: null })} color="inherit">
            Отмена
          </Button>
          <Button
            onClick={deleteDialog.type === 'menu' ? handleDeleteMenu : handleDeleteComment}
            color="error"
            variant="contained"
          >
            Удалить
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
