import { useEffect, useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import {
  Card,
  CardContent,
  CardMedia,
  Button,
  Chip,
  Skeleton,
  Tooltip,
  Fab,
  Fade,
  Grow,
  Box,
  Typography,
  Container,
  Grid,
  Stack,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  ArrowForward as ArrowForwardIcon,
  MenuBook as MenuBookIcon,
  EventSeat as EventSeatIcon,
  LocalCafe as LocalCafeIcon,
  Favorite as FavoriteIcon,
  EmojiEvents as EmojiEventsIcon,
  ShoppingCart as ShoppingCartIcon,
  Schedule as ScheduleIcon,
  Star as StarIcon,
} from '@mui/icons-material'
import { fetchMenu } from '../api/menu'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import coffeeShopImage from '../image/coffee-shop-interior.jpg'
import { getItemImage } from '../utils/imageMapper'

const formatPrice = (price) => {
  const numeric = Number(price)
  if (!Number.isFinite(numeric)) return price
  return Number.isInteger(numeric)
    ? numeric.toLocaleString('ru-RU')
    : numeric.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export default function HomePage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [allMenuItems, setAllMenuItems] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const { isLoggedIn, openAuthModal } = useAuth()
  const { addToCart } = useCart()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const isKk = language === 'kk'
  const navigate = useNavigate()

  const menuByCategory = useMemo(() => {
    const grouped = {}
    allMenuItems.forEach((item) => {
      const category = item.category || 'other'
      if (!grouped[category]) grouped[category] = []
      grouped[category].push(item)
    })
    return grouped
  }, [allMenuItems])

  const categories = useMemo(() => Object.keys(menuByCategory).slice(0, 3), [menuByCategory])

  const featuredItems = useMemo(
    () => categories.map((category) => (menuByCategory[category] || [])[0] || null).filter(Boolean),
    [categories, menuByCategory]
  )

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()

    async function loadMenu() {
      try {
        setIsLoading(true)
        const data = await fetchMenu({ lang: language, signal: abortController.signal })
        if (isMounted && !abortController.signal.aborted) {
          const menuItems = data?.items ?? data ?? []
          setAllMenuItems(Array.isArray(menuItems) ? menuItems : [])
        }
      } catch (error) {
        if (error.name === 'AbortError' || error.name === 'CanceledError' || error.response?.status === 0) {
          return
        }
        console.error('Error loading menu:', error)
      } finally {
        if (isMounted && !abortController.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadMenu()
    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [language])

  const highlights = [
    { label: isKk ? '100% Арабика' : '100% Арабика', sub: isKk ? 'Таңдаулы дәндер' : 'Свежая обжарка' },
    { label: '08:00 – 22:00', sub: isKk ? 'Күн сайын ашық' : 'Открыто ежедневно' },
    { label: '4.9 ★', sub: isKk ? 'Қонақтар бағасы' : 'Рейтинг гостей' },
  ]

  return (
    <Box sx={{ pt: { xs: 9.5, sm: 11 }, pb: { xs: 6, md: 10 } }}>
      {/* Editorial Hero */}
      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, md: 4 }, mb: { xs: 6, md: 9 } }}>
        <Box
          sx={{
            position: 'relative',
            overflow: 'hidden',
            borderRadius: { xs: 4, md: 6 },
            minHeight: { xs: 470, sm: 520, md: 580 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundImage: `url(${coffeeShopImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            boxShadow: '0 24px 64px rgba(31, 22, 17, 0.22)',
            '&::before': {
              content: '""',
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(115deg, rgba(20, 12, 8, 0.92) 0%, rgba(38, 22, 14, 0.78) 52%, rgba(140, 74, 39, 0.36) 100%)',
            },
          }}
        >
          <Container
            maxWidth="lg"
            sx={{
              position: 'relative',
              zIndex: 2,
              pt: { xs: 5, sm: 7, md: 8 },
              pb: { xs: 3, sm: 4 },
              px: { xs: 2.5, sm: 4, md: 5 },
            }}
          >
            <Fade in={true} timeout={600}>
              <Box sx={{ maxWidth: 660 }}>
                <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
                  <Chip
                    icon={<LocalCafeIcon sx={{ color: '#F2D3B3 !important', fontSize: 16 }} />}
                    label="SPECIALTY COFFEE HOUSE"
                    sx={{
                      letterSpacing: '0.16em',
                      fontSize: '0.7rem',
                      height: 32,
                      bgcolor: 'rgba(255, 250, 244, 0.14)',
                      color: '#FFF6EC',
                      backdropFilter: 'blur(12px)',
                      border: '1px solid rgba(242, 211, 179, 0.32)',
                    }}
                  />
                  <Chip
                    icon={<ScheduleIcon sx={{ color: '#86EFAC !important', fontSize: 15 }} />}
                    label={isKk ? 'Ашық · 08:00–22:00' : 'Открыто · 08:00–22:00'}
                    sx={{
                      fontSize: '0.75rem',
                      height: 32,
                      bgcolor: 'rgba(20, 12, 8, 0.45)',
                      color: '#F5ECE2',
                      backdropFilter: 'blur(12px)',
                      border: '1px solid rgba(255, 255, 255, 0.16)',
                    }}
                  />
                </Stack>

                <Typography
                  variant="h1"
                  component="h1"
                  sx={{
                    mb: 2.5,
                    fontSize: { xs: '2.15rem', sm: '3.1rem', md: '3.85rem' },
                    color: '#FFFBF6',
                    textShadow: '0 10px 40px rgba(0, 0, 0, 0.45)',
                  }}
                >
                  {t.heroTitle}
                </Typography>

                <Typography
                  variant="body1"
                  sx={{
                    mb: 4,
                    maxWidth: 540,
                    fontSize: { xs: '0.95rem', sm: '1.1rem' },
                    color: 'rgba(255, 243, 230, 0.88)',
                    lineHeight: 1.75,
                  }}
                >
                  {t.heroSubtitle}
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Button
                    component={Link}
                    to="/menu"
                    variant="contained"
                    color="primary"
                    size="large"
                    endIcon={<ArrowForwardIcon />}
                    sx={{
                      px: 4,
                      py: 1.5,
                      fontSize: '1rem',
                      background: 'linear-gradient(135deg, #A45A32 0%, #D49A6A 100%)',
                      boxShadow: '0 14px 34px rgba(140, 74, 39, 0.42)',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        background: 'linear-gradient(135deg, #8C4A27 0%, #C68B59 100%)',
                      },
                    }}
                  >
                    {t.viewMenu}
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<EventSeatIcon />}
                    onClick={() => (isLoggedIn ? navigate('/book-table') : openAuthModal('login'))}
                    sx={{
                      px: 3.5,
                      py: 1.5,
                      fontSize: '1rem',
                      borderColor: 'rgba(255, 246, 236, 0.65)',
                      color: '#FFFBF6',
                      bgcolor: 'rgba(255, 255, 255, 0.08)',
                      backdropFilter: 'blur(12px)',
                      '&:hover': {
                        borderColor: '#FFFBF6',
                        bgcolor: 'rgba(255, 255, 255, 0.18)',
                        transform: 'translateY(-2px)',
                      },
                    }}
                  >
                    {t.bookTableButton}
                  </Button>
                </Stack>
              </Box>
            </Fade>
          </Container>

          {/* Bottom Highlights Bar */}
          <Box
            sx={{
              position: 'relative',
              zIndex: 2,
              borderTop: '1px solid rgba(255, 246, 236, 0.14)',
              bgcolor: 'rgba(20, 12, 8, 0.48)',
              backdropFilter: 'blur(14px)',
              px: { xs: 2.5, sm: 4, md: 5 },
              py: 2.25,
            }}
          >
            <Container maxWidth="lg" disableGutters>
              <Grid container spacing={2} alignItems="center">
                {highlights.map((item) => (
                  <Grid item xs={4} key={item.label}>
                    <Typography
                      variant="h6"
                      sx={{
                        color: '#F2D3B3',
                        fontWeight: 700,
                        fontSize: { xs: '0.9rem', sm: '1.1rem' },
                      }}
                    >
                      {item.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'rgba(255, 243, 230, 0.72)',
                        display: 'block',
                        fontSize: { xs: '0.7rem', sm: '0.8rem' },
                      }}
                    >
                      {item.sub}
                    </Typography>
                  </Grid>
                ))}
              </Grid>
            </Container>
          </Box>
        </Box>
      </Container>

      {/* Feature Pillars */}
      <Container maxWidth="lg" sx={{ mb: { xs: 7, md: 10 } }}>
        <Grid container spacing={3}>
          {[
            {
              icon: LocalCafeIcon,
              title: t.authorRoasting,
              description: t.authorRoastingDesc,
              accent: '#8C4A27',
              delay: 0,
            },
            {
              icon: FavoriteIcon,
              title: t.inspiringInterior,
              description: t.inspiringInteriorDesc,
              accent: '#C68B59',
              delay: 150,
            },
            {
              icon: EmojiEventsIcon,
              title: t.baristaTeam,
              description: t.baristaTeamDesc,
              accent: '#A45A32',
              delay: 300,
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <Grid item xs={12} md={4} key={item.title}>
                <Grow in={true} timeout={600 + item.delay}>
                  <Card
                    sx={{
                      height: '100%',
                      bgcolor: '#FFFFFF',
                      p: { xs: 1, sm: 1.5 },
                      '&:hover': {
                        transform: 'translateY(-6px)',
                      },
                    }}
                  >
                    <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 56,
                          height: 56,
                          borderRadius: '16px',
                          bgcolor: `${item.accent}18`,
                          color: item.accent,
                          mb: 2.5,
                        }}
                      >
                        <Icon sx={{ fontSize: 28 }} />
                      </Box>
                      <Typography variant="h5" component="h3" sx={{ mb: 1.25 }}>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                        {item.description}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grow>
              </Grid>
            )
          })}
        </Grid>
      </Container>

      {/* Bestsellers */}
      <Container maxWidth="lg" sx={{ mb: { xs: 7, md: 10 } }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', md: 'flex-end' },
            gap: 2,
            mb: 4.5,
          }}
        >
          <Box>
            <Typography variant="overline" sx={{ color: 'primary.main', display: 'block', mb: 1 }}>
              {isKk ? 'ҚОНАҚТАР ТАҢДАУЫ' : 'ВЫБОР ГОСТЕЙ'}
            </Typography>
            <Typography variant="h2" component="h2" sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, mb: 1 }}>
              {t.bestsellers}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 560 }}>
              {t.bestsellersSubtitle}
            </Typography>
          </Box>
          <Button
            component={Link}
            to="/menu"
            variant="outlined"
            color="primary"
            endIcon={<ArrowForwardIcon />}
            sx={{ flexShrink: 0 }}
          >
            {t.viewMenu}
          </Button>
        </Box>

        <Grid container spacing={3}>
          {isLoading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <Grid item xs={12} sm={6} lg={4} key={index}>
                <Card>
                  <Skeleton variant="rectangular" height={240} />
                  <CardContent sx={{ p: 3 }}>
                    <Skeleton variant="text" width="60%" height={30} />
                    <Skeleton variant="text" height={20} sx={{ mt: 1 }} />
                    <Skeleton variant="text" width="80%" height={20} />
                    <Skeleton variant="rounded" height={42} sx={{ mt: 2.5, borderRadius: 99 }} />
                  </CardContent>
                </Card>
              </Grid>
            ))
          ) : featuredItems.length > 0 ? (
            featuredItems.map((item, index) => {
              const category = item.category || 'other'
              const categoryName =
                category === 'coffee'
                  ? t.coffee
                  : category === 'desserts'
                    ? t.desserts
                    : category === 'food'
                      ? t.food
                      : t.other

              return (
                <Grid item xs={12} sm={6} lg={4} key={`${category}-${item.id || index}`}>
                  <Fade in={true} timeout={500 + index * 120}>
                    <Card
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                        '&:hover': {
                          transform: { xs: 'none', sm: 'translateY(-6px)' },
                          '& .card-image': {
                            transform: 'scale(1.05)',
                          },
                        },
                      }}
                    >
                      <Box sx={{ position: 'relative', height: 250, overflow: 'hidden', bgcolor: '#F2EAE0' }}>
                        <CardMedia
                          component="img"
                          image={getItemImage(item.originalName || item.name, item.category)}
                          alt={item.name}
                          className="card-image"
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        />
                        <Chip
                          label={categoryName}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: 14,
                            left: 14,
                            bgcolor: 'rgba(31, 22, 17, 0.78)',
                            color: '#FFFDF9',
                            backdropFilter: 'blur(8px)',
                            fontSize: '0.72rem',
                          }}
                        />
                        <Chip
                          label={`${formatPrice(item.price)} ${t.tenge}`}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: 14,
                            right: 14,
                            bgcolor: 'rgba(255, 253, 249, 0.94)',
                            color: 'primary.main',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            boxShadow: '0 4px 12px rgba(31, 22, 17, 0.14)',
                          }}
                        />
                      </Box>

                      <CardContent sx={{ flexGrow: 1, p: 3, display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="h5" component="h3" sx={{ mb: 1 }}>
                          {item.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mb: 2.5,
                            flexGrow: 1,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {item.description}
                        </Typography>
                        <Stack direction="row" spacing={1.25}>
                          <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            size="medium"
                            startIcon={<ShoppingCartIcon fontSize="small" />}
                            onClick={() => addToCart(item)}
                          >
                            {t.addToCart}
                          </Button>
                          <Button
                            variant="outlined"
                            color="primary"
                            size="medium"
                            onClick={() => navigate('/menu')}
                            sx={{ minWidth: 48, px: 1.5 }}
                            aria-label={t.viewInMenu}
                          >
                            <ArrowForwardIcon fontSize="small" />
                          </Button>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Fade>
                </Grid>
              )
            })
          ) : (
            <Grid item xs={12}>
              <Card sx={{ p: 5, textAlign: 'center' }}>
                <Typography variant="body1" color="text.secondary">
                  {t.emptyMenu}
                </Typography>
              </Card>
            </Grid>
          )}
        </Grid>
      </Container>

      {/* Story / Atmosphere */}
      <Container maxWidth="lg">
        <Grid container spacing={4} alignItems="stretch">
          <Grid item xs={12} lg={6}>
            <Card
              sx={{
                p: { xs: 3, sm: 4.5 },
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                bgcolor: '#FFFFFF',
              }}
            >
              <Typography variant="overline" sx={{ color: 'primary.main', mb: 1.5 }}>
                {t.since2018}
              </Typography>
              <Typography variant="h2" component="h2" sx={{ mb: 2.5, fontSize: { xs: '1.9rem', md: '2.4rem' } }}>
                {t.aboutCoffee}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2, lineHeight: 1.8 }}>
                {t.aboutCoffeeText1}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3.5, lineHeight: 1.8 }}>
                {t.aboutCoffeeText2}
              </Typography>
              <Box>
                <Button
                  component={Link}
                  to="/book-table"
                  variant="contained"
                  color="primary"
                  endIcon={<ArrowForwardIcon />}
                >
                  {t.bookTableLink}
                </Button>
              </Box>
            </Card>
          </Grid>

          <Grid item xs={12} lg={6}>
            <Card
              sx={{
                height: '100%',
                minHeight: { xs: 340, sm: 420 },
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <CardMedia
                component="img"
                image={coffeeShopImage}
                alt="Интерьер Akira Coffee"
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 45%, rgba(20, 12, 8, 0.85) 100%)',
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 24,
                  left: 24,
                  right: 24,
                  p: 2.5,
                  borderRadius: 3.5,
                  bgcolor: 'rgba(31, 22, 17, 0.78)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(242, 211, 179, 0.22)',
                  color: '#FFFBF6',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    width: 54,
                    height: 54,
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, #8C4A27 0%, #D49A6A 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <LocalCafeIcon sx={{ fontSize: 22 }} />
                  <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 700, lineHeight: 1 }}>
                    2018
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="overline" sx={{ color: '#F2D3B3', display: 'block', lineHeight: 1.2, mb: 0.5 }}>
                    {t.since2018}
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '0.95rem', sm: '1.1rem' } }}>
                    {t.creatingCoffeeStories}
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>
        </Grid>
      </Container>

      <FloatingMenuButton />
    </Box>
  )
}

function FloatingMenuButton() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const navigate = useNavigate()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 450)
    return () => {
      clearTimeout(timer)
      setMounted(false)
    }
  }, [])

  const fabContent = (
    <Box
      sx={{
        position: 'fixed',
        bottom: { xs: 18, sm: 28 },
        right: { xs: 18, sm: 28 },
        zIndex: 1300,
        pointerEvents: 'none',
      }}
    >
      <Fade in={mounted} timeout={600}>
        <Box sx={{ pointerEvents: 'auto' }}>
          <Tooltip title={t.openMenu} arrow placement="left">
            <Fab
              color="primary"
              aria-label="меню"
              size={isMobile ? 'medium' : 'large'}
              sx={{
                background: 'linear-gradient(135deg, #8C4A27 0%, #A96037 100%)',
                boxShadow: '0 10px 28px rgba(140, 74, 39, 0.36)',
                '&:hover': {
                  transform: 'scale(1.06)',
                },
              }}
              onClick={() => navigate('/menu')}
            >
              <MenuBookIcon />
            </Fab>
          </Tooltip>
        </Box>
      </Fade>
    </Box>
  )

  return typeof document !== 'undefined' ? createPortal(fabContent, document.body) : null
}
