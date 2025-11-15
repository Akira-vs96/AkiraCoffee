import { useEffect, useState } from 'react'
import { showToast } from '../utils/toast'
import {
  Card,
  CardContent,
  TextField,
  Button,
  Box,
  Typography,
  Container,
  Grid,
  Paper,
  InputAdornment,
  Fade,
  Grow,
  Zoom,
  Chip,
  Alert,
} from '@mui/material'
import {
  LocationOn as LocationOnIcon,
  Phone as PhoneIcon,
  AccessTime as AccessTimeIcon,
  Event as EventIcon,
  Person as PersonIcon,
  Restaurant as RestaurantIcon,
  Notes as NotesIcon,
} from '@mui/icons-material'
import { createBooking } from '../api/bookings'
import { useAuth } from '../context/AuthContext'

const initialForm = {
  name: '',
  phone: '',
  date: '',
  time: '',
  guests: 2,
  notes: '',
}

export default function BookingPage() {
  const { isLoggedIn, user, openAuthModal } = useAuth()
  const [form, setForm] = useState(initialForm)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: user.name ?? prev.name,
      }))
    }
  }, [user])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    
    // Валидация количества гостей на клиенте
    const guestsNum = Number(form.guests) || 0
    if (guestsNum < 1 || guestsNum > 12) {
      showToast('Количество гостей должно быть от 1 до 12', 'error')
      return
    }
    
    // Валидация даты
    if (form.date) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const bookingDate = new Date(form.date)
      const maxDate = new Date(today)
      maxDate.setDate(maxDate.getDate() + 8)
      
      if (bookingDate < today) {
        showToast('Нельзя забронировать столик на прошедшую дату', 'error')
        return
      }
      
      if (bookingDate > maxDate) {
        showToast('Можно забронировать столик максимум на 8 дней вперед', 'error')
        return
      }
    }
    
    // Валидация времени
    if (form.time) {
      const [hours] = form.time.split(':').map(Number)
      if (hours < 8 || hours > 22) {
        showToast('Время бронирования должно быть с 08:00 до 22:00', 'error')
        return
      }
    }
    
    try {
      setIsLoading(true)
      const bookingData = {
        ...form,
        guests: guestsNum,
      }
      await createBooking(bookingData)
      showToast('Бронирование отправлено. Мы свяжемся с вами в ближайшее время.', 'success')
      setForm({
        ...initialForm,
        name: user?.name ?? user?.username ?? '',
      })
    } catch (error) {
      // Ошибка уже обработана в API
    } finally {
      setIsLoading(false)
    }
  }

  if (!isLoggedIn) {
    return (
      <Container maxWidth="md" sx={{ pt: 12, pb: 4 }}>
        <Fade in={true} timeout={600}>
          <Paper
            sx={{
              p: 6,
              textAlign: 'center',
              borderRadius: 3,
              background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
            }}
          >
            <RestaurantIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
            <Typography variant="h4" component="h1" sx={{ mb: 2, fontWeight: 700 }}>
              Бронирование столика
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          Войдите в личный кабинет, чтобы оформить бронь и отслеживать статус в реальном времени.
            </Typography>
            <Button variant="contained" color="primary" size="large" onClick={() => openAuthModal('login')}>
          Войти и продолжить
            </Button>
          </Paper>
        </Fade>
      </Container>
    )
  }

  const maxDate = new Date()
  maxDate.setDate(maxDate.getDate() + 8)

  return (
    <Container maxWidth="lg" sx={{ pt: 12, pb: 4 }}>
      <Grid container spacing={4}>
        <Grid item xs={12} lg={7}>
          <Fade in={true} timeout={600}>
            <Box sx={{ mb: 4 }}>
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
                Akira Coffee
              </Typography>
              <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontFamily: '"Playfair Display", serif' }}>
                Забронировать стол
              </Typography>
              <Typography variant="body1" color="text.secondary">
            Мы подготовим идеальное место к вашему приезду. Укажите желаемую дату, время и количество гостей.
              </Typography>
            </Box>
          </Fade>

          <Grow in={true} timeout={800}>
            <Paper
              elevation={2}
              sx={{
                p: 4,
                borderRadius: 3,
                background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
              }}
            >
              <form onSubmit={handleSubmit}>
                <Grid container spacing={3}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Имя"
              name="name"
              required
              value={form.name}
              onChange={handleChange}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Телефон"
                      name="phone"
                type="tel"
                required
                value={form.phone}
                onChange={handleChange}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PhoneIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Количество гостей"
                      name="guests"
                type="number"
                      required
                min={1}
                max={12}
                value={form.guests}
                onChange={handleChange}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Дата"
                      name="date"
                type="date"
                required
                value={form.date}
                onChange={handleChange}
                      InputLabelProps={{
                        shrink: true,
                      }}
                      inputProps={{
                        min: new Date().toISOString().split('T')[0],
                        max: maxDate.toISOString().split('T')[0],
                      }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <EventIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Время"
                      name="time"
                type="time"
                required
                value={form.time}
                onChange={handleChange}
                      InputLabelProps={{
                        shrink: true,
                      }}
                      inputProps={{
                        min: '08:00',
                        max: '22:00',
                      }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <AccessTimeIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Пожелания"
              name="notes"
                      multiline
              rows={4}
              value={form.notes}
              onChange={handleChange}
                      placeholder="Расскажите о предпочтениях или особых событиях"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                            <NotesIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      size="large"
                      fullWidth
                      disabled={isLoading}
                      sx={{
                        py: 1.5,
                        textTransform: 'none',
                        fontWeight: 600,
                        fontSize: '1rem',
                      }}
                    >
            {isLoading ? 'Отправляем...' : 'Подтвердить бронь'}
                    </Button>
                  </Grid>
                </Grid>
        </form>
            </Paper>
          </Grow>
        </Grid>

        <Grid item xs={12} lg={5}>
          <Box sx={{ position: 'sticky', top: 100 }}>
            <Fade in={true} timeout={1000}>
              <Card
                sx={{
                  borderRadius: 3,
                  background: 'linear-gradient(135deg, rgba(192, 138, 76, 0.1) 0%, rgba(192, 138, 76, 0.05) 100%)',
                  border: '1px solid',
                  borderColor: 'primary.light',
                }}
              >
                <CardContent sx={{ p: 4 }}>
                  <Zoom in={true} timeout={600}>
                    <Paper
                      sx={{
                        p: 3,
                        mb: 4,
                        borderRadius: 2,
                        background: 'rgba(255, 255, 255, 0.9)',
                        backdropFilter: 'blur(10px)',
                      }}
                    >
                      <Typography variant="h5" component="h3" sx={{ mb: 2, fontWeight: 600 }}>
                        Приватные дегустации
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Организуем персональные кофейные сетты, корпоративные мероприятия и праздники. Укажите в
                        комментарии, если вам нужен персональный менеджер.
                      </Typography>
                    </Paper>
                  </Zoom>

                  <Typography variant="h6" component="h4" sx={{ mb: 3, fontWeight: 600 }}>
                    Контакты
                  </Typography>
          
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <Zoom in={true} timeout={800} style={{ transitionDelay: '100ms' }}>
                      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                        <Box
                          sx={{
                            p: 1.5,
                            borderRadius: '50%',
                            bgcolor: 'primary.main',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <LocationOnIcon />
                        </Box>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                            Адрес
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                  ул. Пушкина 11, Астана
                          </Typography>
                        </Box>
                      </Box>
                    </Zoom>

                    <Zoom in={true} timeout={800} style={{ transitionDelay: '200ms' }}>
                      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                        <Box
                          sx={{
                            p: 1.5,
                            borderRadius: '50%',
                            bgcolor: 'primary.main',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <PhoneIcon />
                        </Box>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                            Телефон
                          </Typography>
                          <Button
                  href="tel:+77020823696" 
                            sx={{
                              p: 0,
                              textTransform: 'none',
                              color: 'primary.main',
                              fontWeight: 600,
                              '&:hover': {
                                textDecoration: 'underline',
                              },
                            }}
                >
                  +7 (702) 082 36 96
                          </Button>
                        </Box>
                      </Box>
                    </Zoom>

                    <Zoom in={true} timeout={800} style={{ transitionDelay: '300ms' }}>
                      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                        <Box
                          sx={{
                            p: 1.5,
                            borderRadius: '50%',
                            bgcolor: 'primary.main',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <AccessTimeIcon />
                        </Box>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                            Режим работы
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                  Ежедневно с 08:00 до 23:00
                          </Typography>
                        </Box>
                      </Box>
                    </Zoom>
                  </Box>
                </CardContent>
              </Card>
            </Fade>
          </Box>
        </Grid>
      </Grid>
    </Container>
  )
}
