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
  Zoom,
  Fade,
  Grow,
  Box,
  Typography,
  Container,
  Grid,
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
} from '@mui/icons-material'
import { fetchMenu } from '../api/menu'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import coffeeShopImage from '../image/coffee-shop-interior.jpg'
import { getItemImage } from '../utils/imageMapper'

export default function HomePage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [allMenuItems, setAllMenuItems] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const { isLoggedIn, openAuthModal } = useAuth()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk'] // Fallback на казахский
  const navigate = useNavigate()

  // Группируем меню по категориям
  const menuByCategory = useMemo(() => {
    const grouped = {}
    allMenuItems.forEach((item) => {
      const category = item.category || 'other'
      if (!grouped[category]) {
        grouped[category] = []
      }
      grouped[category].push(item)
    })
    return grouped
  }, [allMenuItems])

  // Получаем список категорий (первые 3)
  const categories = useMemo(() => {
    return Object.keys(menuByCategory).slice(0, 3)
  }, [menuByCategory])

  // Получаем текущие элементы для отображения (по одному из каждой категории - первый элемент)
  const featuredItems = useMemo(() => {
    return categories.map((category) => {
      const items = menuByCategory[category] || []
      return items[0] || null
    }).filter(Boolean)
  }, [categories, menuByCategory])

  // Загрузка меню (с защитой от двойных вызовов в StrictMode)
  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()
    
    async function loadMenu() {
      try {
        setIsLoading(true)
        // Передаем signal в запрос через axios
        const data = await fetchMenu({ lang: language, signal: abortController.signal })
        if (isMounted && !abortController.signal.aborted) {
          const menuItems = data?.items ?? data ?? []
          setAllMenuItems(menuItems)
        }
      } catch (error) {
        // Игнорируем ошибки отмены запросов
        if (error.name === 'AbortError' || error.name === 'CanceledError' || (error.response?.status === 0)) {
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


  return (
    <Box sx={{ pt: { xs: 8, sm: 10 }, pb: 4 }}>
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: { xs: 2, sm: 3, md: 4 },
          height: { xs: 360, sm: 420, md: 480, lg: 520 },
          mb: { xs: 6, sm: 8, md: 10 },
          mx: 'auto',
          width: { xs: 'calc(100% - 48px)', sm: 'calc(100% - 64px)', md: 'calc(100% - 96px)' },
          backgroundImage: `url(${coffeeShopImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          transition: 'transform 0.3s ease',
          '&:hover': {
            transform: { xs: 'none', sm: 'scale(1.01)' },
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(120deg, rgba(20, 10, 4, 0.92) 0%, rgba(44, 21, 12, 0.75) 55%, rgba(164, 90, 50, 0.4) 100%)',
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2, height: '100%', display: 'flex', alignItems: 'center', py: { xs: 4, sm: 6, md: 8 }, px: { xs: 2, sm: 3, md: 4 } }}>
          <Fade in={true} timeout={600}>
            <Box sx={{ maxWidth: { xs: '100%', md: 600 } }}>
              <Chip
                label="Akira Coffee"
                sx={{
                  mb: { xs: 2, sm: 3 },
                  textTransform: 'uppercase',
                  letterSpacing: { xs: 2, sm: 4 },
                  fontSize: { xs: '0.65rem', sm: '0.75rem' },
                  height: { xs: 28, sm: 32 },
                  bgcolor: 'rgba(255, 255, 255, 0.18)',
                  color: '#fff2e3',
                  fontWeight: 600,
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                }}
              />
              <Typography
                variant="h2"
                component="h1"
                sx={{
                  mb: { xs: 2, sm: 3 },
                  fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3.5rem', lg: '4rem' },
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: '#fff9f3',
                  textShadow: '0 12px 50px rgba(0,0,0,0.65)',
                }}
              >
                {t.heroTitle}
              </Typography>
              <Typography 
                variant="h6" 
                sx={{ 
                  mb: { xs: 3, sm: 4 }, 
                  fontSize: { xs: '0.875rem', sm: '1rem', md: '1.25rem' },
                  color: '#ffefe0',
                  fontWeight: 500,
                  lineHeight: 1.6,
                  textShadow: '0 6px 35px rgba(0,0,0,0.55)',
                }}
              >
                {t.heroSubtitle}
              </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1.5, sm: 2 } }}>
              <Zoom in={true} timeout={600}>
                <Button
                  component={Link}
                  to="/menu"
                  variant="contained"
                  color="primary"
                  size={isMobile ? 'medium' : 'large'}
                  endIcon={<ArrowForwardIcon />}
                  sx={{
                    px: { xs: 2.5, sm: 3.5 },
                    py: { xs: 1, sm: 1.5 },
                    fontSize: { xs: '0.875rem', sm: '1rem' },
                    borderRadius: 999,
                    textTransform: 'none',
                    background: 'linear-gradient(120deg, #a45a32, #d4a574)',
                    boxShadow: '0 12px 35px rgba(164, 90, 50, 0.35)',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      background: 'linear-gradient(120deg, #8c4824, #f0b57b)',
                      boxShadow: '0 16px 40px rgba(164, 90, 50, 0.45)',
                    },
                  }}
                >
                  {t.viewMenu}
                </Button>
              </Zoom>
              <Zoom in={true} timeout={800}>
                <Button
                  variant="outlined"
                  size={isMobile ? 'medium' : 'large'}
                  startIcon={<EventSeatIcon />}
                  onClick={() => (isLoggedIn ? navigate('/book-table') : openAuthModal('login'))}
                  sx={{
                    px: { xs: 2, sm: 3 },
                    py: { xs: 1, sm: 1.5 },
                    fontSize: { xs: '0.875rem', sm: '1rem' },
                    borderRadius: 999,
                    textTransform: 'none',
                    borderWidth: 2,
                    borderColor: 'rgba(255,255,255,0.8)',
                    color: '#fef2f2',
                    bgcolor: 'rgba(255, 255, 255, 0.08)',
                    backdropFilter: 'blur(10px)',
                    '&:hover': {
                      borderWidth: 2,
                      borderColor: '#fff',
                      bgcolor: 'rgba(255, 255, 255, 0.18)',
                      transform: 'translateY(-2px)',
                    },
                  }}
                >
                  {t.bookTableButton}
                </Button>
              </Zoom>
            </Box>
            </Box>
          </Fade>
        </Container>
      </Box>

      <Container maxWidth={false} sx={{ mt: { xs: 2, sm: 4 }, mb: { xs: 4, sm: 6 }, px: { xs: 3, sm: 5, md: 8 } }}>
        <Grid container spacing={{ xs: 2, sm: 3 }}>
            {[
              {
                icon: LocalCafeIcon,
                title: t.authorRoasting,
                description: t.authorRoastingDesc,
                color: '#a45a32',
                delay: 0,
              },
              {
                icon: FavoriteIcon,
                title: t.inspiringInterior,
                description: t.inspiringInteriorDesc,
                color: '#d97706',
                delay: 200,
              },
              {
                icon: EmojiEventsIcon,
                title: t.baristaTeam,
                description: t.baristaTeamDesc,
                color: '#c2410c',
                delay: 400,
              }
            ].map((item, index) => {
              const Icon = item.icon
              return (
                <Grid item xs={12} sm={6} md={4} key={item.title}>
                  <Grow in={true} timeout={600 + item.delay}>
                    <Card
                      sx={{
                        height: '100%',
                        position: 'relative',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-8px)',
                          '& .icon-container': {
                            transform: 'scale(1.1) rotate(5deg)',
                          },
                          '& .gradient-overlay': {
                            opacity: 1,
                          },
                        },
                      }}
                    >
                      <Box
                        className="gradient-overlay"
                        sx={{
                          position: 'absolute',
                          inset: 0,
                          background: `linear-gradient(135deg, ${item.color}15 0%, transparent 100%)`,
                          opacity: 0,
                          transition: 'opacity 0.3s ease',
                          zIndex: 1,
                        }}
                      />
                      <CardContent sx={{ position: 'relative', zIndex: 2, p: { xs: 2, sm: 3 } }}>
                        <Tooltip title={item.title} arrow>
                          <Box
                            className="icon-container"
                            sx={{
                              display: 'inline-flex',
                              borderRadius: '50%',
                              bgcolor: `${item.color}20`,
                              p: { xs: 1.5, sm: 2 },
                              mb: { xs: 1.5, sm: 2 },
                              transition: 'transform 0.3s ease',
                            }}
                          >
                            <Icon sx={{ fontSize: { xs: 28, sm: 32 }, color: item.color }} />
                          </Box>
                        </Tooltip>
                        <Typography variant="h5" component="h3" sx={{ mb: { xs: 1, sm: 1.5 }, fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' } }}>
                          {item.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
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

      <Container maxWidth={false} sx={{ py: { xs: 3, sm: 5 }, px: { xs: 3, sm: 5, md: 8 } }}>
        <Box sx={{ textAlign: 'center', mb: { xs: 3, sm: 5 } }}>
          <Fade in={true} timeout={800}>
            <Typography variant="h3" component="h2" sx={{ mb: { xs: 1, sm: 2 }, fontWeight: 600, fontSize: { xs: '1.75rem', sm: '2.25rem', md: '3rem' } }}>
              {t.bestsellers}
            </Typography>
          </Fade>
          <Fade in={true} timeout={1000}>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 800, mx: 'auto', px: { xs: 2, sm: 0 }, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
              {t.bestsellersSubtitle}
            </Typography>
          </Fade>
        </Box>
        <Box>
          <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ minHeight: { xs: 400, sm: 450 } }}>
            {isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <Grid item xs={12} sm={6} lg={4} key={index}>
                  <Card sx={{ minHeight: { xs: 400, sm: 480 } }}>
                    <Skeleton variant="rectangular" height={{ xs: 200, sm: 260 }} />
                    <CardContent sx={{ minHeight: { xs: 200, sm: 220 }, p: { xs: 2, sm: 3 } }}>
                      <Skeleton variant="text" width="60%" height={32} />
                      <Skeleton variant="text" width="40%" height={24} sx={{ mt: 1 }} />
                      <Skeleton variant="text" height={20} sx={{ mt: 2 }} />
                      <Skeleton variant="text" height={20} width="80%" />
                      <Skeleton variant="rectangular" height={40} sx={{ mt: 2, borderRadius: 1 }} />
                    </CardContent>
                  </Card>
                </Grid>
              ))
            ) : featuredItems.length > 0 ? (
              featuredItems.map((item, index) => {
                const category = item.category || 'other'
                const categoryName = category === 'coffee' ? t.coffee 
                  : category === 'desserts' ? t.desserts
                  : category === 'food' ? t.food
                  : t.other
                
                return (
                  <Grid item xs={12} sm={6} lg={4} key={`${category}-${item.id || index}`}>
                    <Fade in={true} timeout={600 + index * 100}>
                      <Box
                        sx={{
                          height: '100%',
                          minHeight: { xs: 400, sm: 480 },
                          display: 'block',
                        }}
                      >
                      <Card
                        sx={{
                          height: '100%',
                          minHeight: { xs: 400, sm: 480 },
                          display: 'flex',
                          flexDirection: 'column',
                          cursor: 'pointer',
                          position: 'relative',
                          overflow: 'hidden',
                          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                          '&:hover': {
                            transform: { xs: 'none', sm: 'translateY(-8px)' },
                            boxShadow: { xs: 2, sm: 8 },
                            '& .card-image': {
                              transform: { xs: 'none', sm: 'scale(1.05)' },
                            },
                          },
                        }}
                        onClick={() => navigate('/menu')}
                      >
                      <Box sx={{ 
                        position: 'relative', 
                        height: { xs: 200, sm: 260 }, 
                        minHeight: { xs: 200, sm: 260 },
                        overflow: 'hidden',
                        flexShrink: 0,
                      }}>
                        <CardMedia
                          component="img"
                          image={getItemImage(item.originalName || item.name, item.category)}
                          alt={item.name}
                          className="card-image"
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            objectPosition: 'center',
                            transition: 'transform 0.7s ease',
                            display: 'block',
                          }}
                        />
                        <Chip
                          label={categoryName}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: { xs: 8, sm: 16 },
                            left: { xs: 8, sm: 16 },
                            bgcolor: 'primary.main',
                            color: 'white',
                            fontWeight: 600,
                            boxShadow: 3,
                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                          }}
                        />
                        <Chip
                          label={`${item.price?.toFixed ? item.price.toFixed(2) : item.price} ${t.tenge}`}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: { xs: 8, sm: 16 },
                            right: { xs: 8, sm: 16 },
                            bgcolor: 'background.paper',
                            color: 'primary.main',
                            fontWeight: 600,
                            boxShadow: 3,
                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                          }}
                        />
                      </Box>
                      <CardContent sx={{ 
                        flexGrow: 1, 
                        p: { xs: 2, sm: 3 },
                        display: 'flex',
                        flexDirection: 'column',
                        minHeight: { xs: 200, sm: 220 },
                      }}>
                        <Tooltip title={item.name} arrow>
                          <Typography 
                            variant="h5" 
                            component="h3" 
                            sx={{ 
                              mb: { xs: 1, sm: 1.5 }, 
                              fontWeight: 600,
                              minHeight: { xs: 28, sm: 32 },
                              lineHeight: 1.3,
                              fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' },
                            }}
                          >
                            {item.name}
                          </Typography>
                        </Tooltip>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mb: { xs: 1.5, sm: 2 },
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            minHeight: { xs: 50, sm: 60 },
                            flexGrow: 1,
                            fontSize: { xs: '0.875rem', sm: '0.9375rem' },
                          }}
                        >
                          {item.description?.length > 120
                            ? `${item.description.slice(0, 120)}...`
                            : item.description}
                        </Typography>
                        <Box sx={{ mt: 'auto', pt: 1 }}>
                          <Button
                            fullWidth
                            variant="outlined"
                            color="primary"
                            size={isMobile ? 'small' : 'medium'}
                            endIcon={<ArrowForwardIcon />}
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate('/menu')
                            }}
                            sx={{
                              textTransform: 'none',
                              borderWidth: 2,
                              height: { xs: 36, sm: 40 },
                              fontSize: { xs: '0.875rem', sm: '1rem' },
                              '&:hover': {
                                borderWidth: 2,
                                transform: { xs: 'none', sm: 'scale(1.02)' },
                              },
                            }}
                          >
                            {t.viewInMenu}
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                    </Box>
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
        </Box>
      </Container>

      <Container maxWidth={false} sx={{ px: { xs: 3, sm: 5, md: 8 } }}>
        <Grid container spacing={{ xs: 3, sm: 4 }} sx={{ mt: { xs: 4, sm: 6, md: 8 }, mb: { xs: 2, sm: 4 } }}>
        <Grid item xs={12} lg={6}>
          <Fade in={true} timeout={1000}>
            <Card sx={{ p: { xs: 2, sm: 3, md: 4 }, height: '100%' }}>
              <Typography variant="h3" component="h2" sx={{ mb: { xs: 2, sm: 3 }, fontWeight: 600, fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' } }}>
                {t.aboutCoffee}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: { xs: 1.5, sm: 2 }, fontSize: { xs: '0.9375rem', sm: '1rem', md: '1.1rem' }, fontFamily: 'inherit' }}>
                {t.aboutCoffeeText1}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: { xs: 2, sm: 3 }, fontSize: { xs: '0.9375rem', sm: '1rem', md: '1.1rem' }, fontFamily: 'inherit' }}>
                {t.aboutCoffeeText2}
              </Typography>
              <Button
                component={Link}
                to="/book-table"
                variant="text"
                color="primary"
                size={isMobile ? 'small' : 'medium'}
                endIcon={<ArrowForwardIcon />}
                sx={{
                  textTransform: 'none',
                  fontSize: { xs: '0.875rem', sm: '1rem' },
                  '&:hover': {
                    gap: 2,
                  },
                }}
              >
                {t.bookTableLink}
              </Button>
            </Card>
          </Fade>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Fade in={true} timeout={1200}>
            <Box sx={{ position: 'relative', height: '100%', minHeight: { xs: 300, sm: 400 } }}>
              <Card
                sx={{
                  height: '100%',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <CardMedia
                  component="img"
                  image={coffeeShopImage}
                  alt="Интерьер Akira Coffee"
                  sx={{
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
                <Zoom in={true} timeout={1500}>
                  <Card
                    sx={{
                      position: 'absolute',
                      bottom: { xs: 16, sm: 16, md: -24 },
                      left: { xs: 16, sm: 16, md: -24 },
                      right: { xs: 16, sm: 16, md: 'auto' },
                      bgcolor: 'primary.main',
                      color: 'white',
                      p: { xs: 2, sm: 2.5, md: 3.5 },
                      maxWidth: { xs: 'calc(100% - 32px)', sm: 'calc(100% - 32px)', md: 340 },
                      borderRadius: { xs: 2, sm: 3 },
                      transition: 'transform 0.3s ease',
                      '&:hover': {
                        transform: { xs: 'none', sm: 'translateY(-4px)' },
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: { xs: 1.5, sm: 2 },
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: { xs: 50, sm: 60 },
                          height: { xs: 50, sm: 60 },
                          borderRadius: 2,
                          bgcolor: 'rgba(255, 255, 255, 0.15)',
                          backdropFilter: 'blur(10px)',
                        }}
                      >
                        <LocalCafeIcon sx={{ fontSize: { xs: 24, sm: 28 }, mb: 0.5 }} />
                        <Typography
                          variant="caption"
                          sx={{
                            fontSize: { xs: '0.6rem', sm: '0.65rem' },
                            fontWeight: 700,
                            letterSpacing: 1,
                            opacity: 0.9,
                          }}
                        >
                          2018
                        </Typography>
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography
                          variant="overline"
                          sx={{
                            display: 'block',
                            mb: { xs: 0.5, sm: 1 },
                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            opacity: 0.95,
                            letterSpacing: { xs: 2, sm: 4 },
                          }}
                        >
                          {t.since2018}
                        </Typography>
                        <Typography
                          variant="h6"
                          sx={{
                            fontWeight: 600,
                            fontSize: { xs: '0.9375rem', sm: '1.1rem', md: '1.3rem' },
                            lineHeight: 1.4,
                          }}
                        >
                          {t.creatingCoffeeStories}
                        </Typography>
                      </Box>
                    </Box>
                  </Card>
                </Zoom>
              </Card>
            </Box>
          </Fade>
        </Grid>
      </Grid>
      </Container>

      {/* Floating Action Button - рендерится через портал вне основного потока */}
      <FloatingMenuButton />
    </Box>
  )
}

// Отдельный компонент для FAB, который рендерится через портал вне основного потока документа
function FloatingMenuButton() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const navigate = useNavigate()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk'] // Fallback на казахский
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Небольшая задержка для плавного появления после загрузки страницы
    const timer = setTimeout(() => {
      setMounted(true)
    }, 500)
    return () => {
      clearTimeout(timer)
      setMounted(false)
    }
  }, [])

  const fabContent = (
      <Box
        component="div"
        sx={{
          position: 'fixed',
          bottom: { xs: 16, sm: 24, md: 32 },
          right: { xs: 16, sm: 24, md: 32 },
          zIndex: 1300,
          width: { xs: 48, sm: 56 },
          height: { xs: 48, sm: 56 },
          pointerEvents: 'none',
          margin: 0,
          padding: 0,
          border: 'none',
          outline: 'none',
        }}
      >
        <Fade in={mounted} timeout={800}>
          <Box 
            sx={{ 
              pointerEvents: 'auto',
              width: '100%',
              height: '100%',
            }}
          >
            <Tooltip title={t.openMenu} arrow placement="left">
              <Fab
                color="primary"
                aria-label="меню"
                size={isMobile ? 'small' : 'large'}
                sx={{
                  width: { xs: 48, sm: 56 },
                  height: { xs: 48, sm: 56 },
                  boxShadow: 4,
                  '&:hover': {
                    boxShadow: 6,
                    transform: { xs: 'none', sm: 'scale(1.1)' },
                  },
                  transition: 'all 0.3s ease',
                }}
                onClick={() => navigate('/menu')}
              >
                <MenuBookIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
              </Fab>
            </Tooltip>
          </Box>
        </Fade>
      </Box>
  )

  // Рендерим FAB через портал в body, чтобы он абсолютно не влиял на layout страницы
  // Используем document.body вместо возможного modal-root
  return typeof document !== 'undefined' ? createPortal(fabContent, document.body) : null
}

