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
  Chair as ChairIcon,
} from '@mui/icons-material'
import { createBooking, fetchTableAvailability, fetchTableLayout } from '../api/bookings'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'

const initialForm = {
  name: '',
  phone: '',
  date: '',
  time: '',
  guests: 2,
  notes: '',
}

const FLOOR_TABLES = [
  { id: 'table-1', label: '1', seats: 2, x: 12, y: 18 },
  { id: 'table-2', label: '2', seats: 2, x: 36, y: 18 },
  { id: 'table-3', label: '3', seats: 4, x: 64, y: 18 },
  { id: 'table-4', label: '4', seats: 4, x: 86, y: 18 },
  { id: 'table-5', label: '5', seats: 6, x: 18, y: 55 },
  { id: 'table-6', label: '6', seats: 4, x: 47, y: 55 },
  { id: 'table-7', label: '7', seats: 6, x: 77, y: 55 },
  { id: 'table-8', label: '8', seats: 2, x: 18, y: 84 },
  { id: 'table-9', label: '9', seats: 2, x: 47, y: 84 },
  { id: 'table-10', label: '10', seats: 4, x: 77, y: 84 },
]

export default function BookingPage() {
  const { isLoggedIn, user, openAuthModal } = useAuth()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [form, setForm] = useState(initialForm)
  const [isLoading, setIsLoading] = useState(false)
  const [occupiedTables, setOccupiedTables] = useState([])
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false)
  const [selectedTable, setSelectedTable] = useState('')
  const [floorTables, setFloorTables] = useState(FLOOR_TABLES)

  useEffect(() => {
    fetchTableLayout()
      .then((data) => {
        if (Array.isArray(data?.tables) && data.tables.length > 0) {
          setFloorTables(data.tables.map((table) => ({
            ...table,
            id: table.code,
            label: table.code.replace('table-', ''),
            x: Number(table.position_x),
            y: Number(table.position_y),
          })))
        }
      })
      .catch(() => {})
  }, [])

  const availableTables = useMemo(() => floorTables.filter((table) => (
    table.seats >= Number(form.guests || 1) && !occupiedTables.includes(table.id)
  )), [floorTables, form.guests, occupiedTables])

  useEffect(() => {
    if (selectedTable && !availableTables.some((table) => table.id === selectedTable)) {
      setSelectedTable('')
    }
  }, [availableTables, selectedTable])

  useEffect(() => {
    if (!form.date || !form.time) {
      setOccupiedTables([])
      return undefined
    }
    let cancelled = false
    setIsLoadingAvailability(true)
    fetchTableAvailability(form.date, form.time)
      .then((data) => {
        if (!cancelled) setOccupiedTables(data?.occupied_table_types || [])
      })
      .catch(() => {
        if (!cancelled) setOccupiedTables([])
      })
      .finally(() => {
        if (!cancelled) setIsLoadingAvailability(false)
      })
    return () => { cancelled = true }
  }, [form.date, form.time])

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
      showToast(t.guestsError, 'error')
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
        showToast(t.pastDateError, 'error')
        return
      }
      
      if (bookingDate > maxDate) {
        showToast(t.futureDateError, 'error')
        return
      }
    }
    
    // Валидация времени
    if (form.time) {
      const [hours] = form.time.split(':').map(Number)
      if (hours < 8 || hours > 22) {
        showToast(t.timeError, 'error')
        return
      }
    }

    if (!selectedTable) {
      showToast(t.selectTableError, 'error')
      return
    }
    
    try {
      setIsLoading(true)
      const bookingData = {
        ...form,
        guests: guestsNum,
        table_type: selectedTable,
      }
      await createBooking(bookingData)
      showToast(t.bookingSuccess, 'success')
      setForm({
        ...initialForm,
        name: user?.name ?? user?.username ?? '',
      })
      setSelectedTable('')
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
              background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.08), rgba(212, 165, 116, 0.12))',
            }}
          >
            <RestaurantIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
            <Typography variant="h4" component="h1" sx={{ mb: 2, fontWeight: 700 }}>
              {t.bookingTable}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          {t.bookingTableDescription2}
            </Typography>
            <Button variant="contained" color="primary" size="large" onClick={() => openAuthModal('login')}>
          {t.loginToContinue}
            </Button>
          </Paper>
        </Fade>
      </Container>
    )
  }

  const maxDate = new Date()
  maxDate.setDate(maxDate.getDate() + 8)

  return (
    <Container maxWidth={false} sx={{ pt: { xs: 10, sm: 12 }, pb: 4, px: { xs: 3, sm: 4, md: 6 } }}>
      <Grid container spacing={{ xs: 3, sm: 4 }}>
        <Grid item xs={12} lg={7}>
          <Fade in={true} timeout={600}>
            <Box sx={{ mb: { xs: 3, sm: 4 } }}>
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
                Akira Coffee
              </Typography>
              <Typography variant="h3" component="h1" sx={{ mb: { xs: 1, sm: 2 }, fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2.25rem', md: '3rem' } }}>
                {t.bookTableTitle}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            {t.bookTableDescription}
              </Typography>
            </Box>
          </Fade>

          <Grow in={true} timeout={800}>
            <Paper
              elevation={2}
              sx={{
                p: { xs: 2, sm: 3, md: 4 },
                borderRadius: { xs: 2, sm: 3 },
                background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.05), rgba(212, 165, 116, 0.08))',
              }}
            >
              <form onSubmit={handleSubmit}>
                <Grid container spacing={{ xs: 2, sm: 3 }}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label={t.name}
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
                      label={t.phone}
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
                      label={t.guests}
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
                      label={t.date}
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
                      label={t.time}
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
                    <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, bgcolor: 'rgba(255,255,255,.72)', border: '1px solid rgba(164,90,50,.16)' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>{t.chooseTable}</Typography>
                          <Typography variant="body2" color="text.secondary">{t.chooseTableDescription}</Typography>
                        </Box>
                        <Chip icon={<ChairIcon />} label={isLoadingAvailability ? t.updatingAvailability : `${availableTables.length} ${t.availableTables}`} size="small" color={availableTables.length ? 'success' : 'error'} variant="outlined" />
                      </Box>
                      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: .75 }}><Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#55a66d' }} /><Typography variant="caption">{t.tableFree}</Typography></Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: .75 }}><Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#d45c5c' }} /><Typography variant="caption">{t.tableBusy}</Typography></Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: .75 }}><Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#a45a32' }} /><Typography variant="caption">{t.tableSelected}</Typography></Box>
                      </Box>
                      <Box sx={{ position: 'relative', height: { xs: 300, sm: 360 }, borderRadius: 2, overflow: 'hidden', bgcolor: '#eadfce', backgroundImage: 'linear-gradient(rgba(255,255,255,.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.28) 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
                        <Typography variant="caption" sx={{ position: 'absolute', top: 12, left: 14, color: 'text.secondary', fontWeight: 600 }}>{t.window}</Typography>
                        <Box sx={{ position: 'absolute', right: 12, top: 12, px: 1.5, py: .75, borderRadius: 1, bgcolor: 'rgba(103,73,47,.14)', color: 'text.secondary', fontSize: 12 }}>{t.counter}</Box>
                        {floorTables.map((table) => {
                          const isBusy = occupiedTables.includes(table.id)
                          const tooSmall = table.seats < Number(form.guests || 1)
                          const isSelected = selectedTable === table.id
                          return <Button key={table.id} type="button" disabled={isBusy || tooSmall} onClick={() => setSelectedTable(table.id)} aria-label={`${t.table} ${table.label}`} sx={{ position: 'absolute', left: `${table.x}%`, top: `${table.y}%`, transform: 'translate(-50%, -50%)', minWidth: { xs: 52, sm: 64 }, width: { xs: 52, sm: 64 }, height: { xs: 52, sm: 64 }, borderRadius: table.seats >= 6 ? 2 : '50%', p: 0, color: '#fff', bgcolor: isBusy ? '#d45c5c' : isSelected ? '#a45a32' : tooSmall ? '#b9afa1' : '#55a66d', boxShadow: isSelected ? '0 0 0 4px rgba(164,90,50,.25)' : '0 3px 8px rgba(63,44,29,.16)', '&:hover': { bgcolor: isBusy || tooSmall ? undefined : '#8b4725' }, '&.Mui-disabled': { color: '#fff', bgcolor: isBusy ? '#d45c5c' : '#b9afa1' } }}><Box><Typography sx={{ fontWeight: 800, lineHeight: 1 }}>{table.label}</Typography><Typography variant="caption" sx={{ fontSize: 10 }}>{table.seats} {t.seats}</Typography></Box></Button>
                        })}
                      </Box>
                      <Typography variant="body2" sx={{ mt: 1.5, color: selectedTable ? 'primary.main' : 'text.secondary', fontWeight: selectedTable ? 600 : 400 }}>{selectedTable ? `${t.selectedTable}: ${selectedTable.replace('table-', '')}` : t.selectTableHint}</Typography>
                    </Paper>
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label={t.notes}
              name="notes"
                      multiline
              rows={4}
              value={form.notes}
              onChange={handleChange}
                      placeholder={t.notesPlaceholder}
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
            {isLoading ? t.submittingBooking : t.submitBooking}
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
                  background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.12) 0%, rgba(212, 165, 116, 0.12) 100%)',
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
                        {t.privateTastings}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t.privateTastingsDesc}
                      </Typography>
                    </Paper>
                  </Zoom>

                  <Typography variant="h6" component="h4" sx={{ mb: 3, fontWeight: 600 }}>
                    {t.contacts}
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
                            {t.address}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                  {t.addressValue}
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
                            {t.phone}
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
                            {t.workingHours}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                  {t.workingHoursValue}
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
