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
import coffeeShopImage from '../image/coffee-shop-interior.jpg'
import { getItemImage } from '../utils/imageMapper'

export default function HomePage() {
  const [allMenuItems, setAllMenuItems] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [rotationIndexes, setRotationIndexes] = useState({})
  const [isTransitioning, setIsTransitioning] = useState({})
  const [isInitialLoad, setIsInitialLoad] = useState(true)
  const [isPaused, setIsPaused] = useState(false) // Пауза при наведении
  const { isLoggedIn, openAuthModal } = useAuth()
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

  // Получаем текущие элементы для отображения (по одному из каждой категории)
  const featuredItems = useMemo(() => {
    return categories.map((category) => {
      const items = menuByCategory[category] || []
      const index = rotationIndexes[category] || 0
      return items[index % items.length] || null
    }).filter(Boolean)
  }, [categories, menuByCategory, rotationIndexes])

  // Загрузка меню
  useEffect(() => {
    async function loadMenu() {
      try {
        setIsLoading(true)
        const data = await fetchMenu()
        const menuItems = data?.items ?? data ?? []
        setAllMenuItems(menuItems)
      } finally {
        setIsLoading(false)
      }
    }

    void loadMenu()
  }, [])

  // Инициализация индексов ротации при загрузке категорий
  useEffect(() => {
    if (categories.length > 0 && Object.keys(rotationIndexes).length === 0) {
      const initialIndexes = {}
      categories.forEach((category) => {
        initialIndexes[category] = 0
      })
      setRotationIndexes(initialIndexes)
    }
  }, [categories, rotationIndexes])

  // Автоматическая ротация элементов каждые 3 секунды с плавной анимацией
  // Ротация приостанавливается при наведении на карточки
  useEffect(() => {
    if (categories.length === 0 || isLoading || isPaused || Object.keys(rotationIndexes).length === 0) return

    const interval = setInterval(() => {
      // Сначала запускаем анимацию выхода
      setIsTransitioning((prev) => {
        const newState = {}
        categories.forEach((category) => {
          newState[category] = 'exiting'
        })
        return newState
      })

      // После анимации выхода меняем элементы
      setTimeout(() => {
        // Меняем индексы одновременно с очисткой состояния
        // Новые карточки с новыми key появятся с isExiting = undefined (false)
        setRotationIndexes((prev) => {
          const newIndexes = { ...prev }
          categories.forEach((category) => {
            const itemsCount = menuByCategory[category]?.length || 0
            if (itemsCount > 0) {
              newIndexes[category] = ((prev[category] || 0) + 1) % itemsCount
            }
          })
          return newIndexes
        })
        
        // Очищаем состояние exiting - новые карточки сразу видны
        setIsTransitioning({})
      }, 400) // Время для анимации выхода (старая карточка исчезнет)
    }, 3000) // Меняем каждые 3 секунды

    return () => clearInterval(interval)
  }, [categories, menuByCategory, isLoading, isPaused, rotationIndexes])

  return (
    <Box sx={{ pt: 10, pb: 4 }}>
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 4,
          height: { xs: 450, md: 550, lg: 600 },
          mb: 10,
          mx: { xs: 2, sm: 3, md: 4 },
          backgroundImage: `url(${coffeeShopImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          transition: 'transform 0.3s ease',
          '&:hover': {
            transform: 'scale(1.005)',
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', alignItems: 'center', py: { xs: 6, md: 8 }, px: { xs: 3, sm: 4 } }}>
          <Fade in={true} timeout={600}>
            <Box sx={{ maxWidth: { xs: '100%', md: 600 } }}>
              <Chip
                label="Akira Coffee"
                sx={{
                  mb: 3,
                  textTransform: 'uppercase',
                  letterSpacing: 4,
                  fontSize: '0.75rem',
                  height: 32,
                  bgcolor: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  fontWeight: 600,
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                }}
              />
              <Typography
                variant="h2"
                component="h1"
                sx={{
                  mb: 3,
                  fontSize: { xs: '2.5rem', sm: '3.5rem', lg: '4rem' },
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: 'white',
                  textShadow: '0 2px 20px rgba(0,0,0,0.5), 0 4px 40px rgba(0,0,0,0.3)',
                }}
              >
                Искусство кофе в каждой чашке
              </Typography>
              <Typography 
                variant="h6" 
                sx={{ 
                  mb: 4, 
                  fontSize: { xs: '1rem', sm: '1.25rem' },
                  color: 'white',
                  fontWeight: 500,
                  lineHeight: 1.6,
                  textShadow: '0 2px 15px rgba(0,0,0,0.5), 0 1px 30px rgba(0,0,0,0.3)',
                }}
              >
                Превратите каждый день в ритуал. Наш бариста подберёт идеальный напиток,
                а изысканные десерты подчеркнут аромат свежей обжарки.
              </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Zoom in={true} timeout={600}>
                <Button
                  component={Link}
                  to="/menu"
                  variant="contained"
                  color="primary"
                  size="large"
                  endIcon={<ArrowForwardIcon />}
                  sx={{
                    px: 3,
                    py: 1.5,
                    fontSize: '1rem',
                    borderRadius: 2,
                    textTransform: 'none',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                    '&:hover': {
                      transform: 'scale(1.05)',
                      boxShadow: '0 6px 25px rgba(0,0,0,0.4)',
                    },
                  }}
                >
                  Посмотреть меню
                </Button>
              </Zoom>
              <Zoom in={true} timeout={800}>
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<EventSeatIcon />}
                  onClick={() => (isLoggedIn ? navigate('/book-table') : openAuthModal('login'))}
                  sx={{
                    px: 3,
                    py: 1.5,
                    fontSize: '1rem',
                    borderRadius: 2,
                    textTransform: 'none',
                    borderWidth: 2,
                    borderColor: 'white',
                    color: 'white',
                    bgcolor: 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(10px)',
                    '&:hover': {
                      borderWidth: 2,
                      borderColor: 'white',
                      bgcolor: 'rgba(255, 255, 255, 0.2)',
                      transform: 'scale(1.05)',
                    },
                  }}
                >
                  Забронировать стол
                </Button>
              </Zoom>
            </Box>
            </Box>
          </Fade>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
        <Grid container spacing={3}>
            {[
              {
                icon: LocalCafeIcon,
                title: 'Авторская обжарка',
                description: 'Эксклюзивные зерна из семейных плантаций Японии и Колумбии.',
                color: '#f59e0b',
                delay: 0,
              },
              {
                icon: FavoriteIcon,
                title: 'Вдохновляющий интерьер',
                description: 'Тихие ниши, мягкий свет и эстетика ва-би-саби для уединения.',
                color: '#f43f5e',
                delay: 200,
              },
              {
                icon: EmojiEventsIcon,
                title: 'Команда бариста',
                description: 'Чемпионские рецепты и идеальные пропорции в каждом напитке.',
                color: '#c08a4c',
                delay: 400,
              }
            ].map((item, index) => {
              const Icon = item.icon
              return (
                <Grid item xs={12} sm={4} key={item.title}>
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
                      <CardContent sx={{ position: 'relative', zIndex: 2, p: 3 }}>
                        <Tooltip title={item.title} arrow>
                          <Box
                            className="icon-container"
                            sx={{
                              display: 'inline-flex',
                              borderRadius: '50%',
                              bgcolor: `${item.color}20`,
                              p: 2,
                              mb: 2,
                              transition: 'transform 0.3s ease',
                            }}
                          >
                            <Icon sx={{ fontSize: 32, color: item.color }} />
                          </Box>
                        </Tooltip>
                        <Typography variant="h5" component="h3" sx={{ mb: 1.5, fontWeight: 600 }}>
                          {item.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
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

      <Container maxWidth="lg" sx={{ py: 5 }}>
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Fade in={true} timeout={800}>
            <Typography variant="h3" component="h2" sx={{ mb: 2, fontWeight: 600 }}>
              Избранные позиции
            </Typography>
          </Fade>
          <Fade in={true} timeout={1000}>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 800, mx: 'auto' }}>
              Наша команда каждый день отбирает лучшие напитки и десерты сезона. Позвольте себе момент роскоши.
            </Typography>
          </Fade>
        </Box>
        <Box
          onMouseEnter={() => setIsPaused(true)} // Приостанавливаем ротацию при наведении на область карточек
          onMouseLeave={() => setIsPaused(false)} // Возобновляем ротацию при уходе мыши
        >
          <Grid container spacing={3} sx={{ minHeight: 450 }}>
            {isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <Grid item xs={12} sm={6} lg={4} key={index}>
                  <Card sx={{ minHeight: 480 }}>
                    <Skeleton variant="rectangular" height={260} />
                    <CardContent sx={{ minHeight: 220 }}>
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
                const categoryName = category === 'coffee' ? 'Кофе' 
                  : category === 'desserts' ? 'Десерты'
                  : category === 'food' ? 'Еда'
                  : category
                
                // Проверяем состояние перехода для этой категории
                // Если undefined или false - карточка видна
                // Если 'exiting' - карточка скрывается
                const isExiting = isTransitioning[category] === 'exiting'
                
                return (
                  <Grid item xs={12} sm={6} lg={4} key={`${category}-${rotationIndexes[category] || 0}`}>
                    <Box
                      sx={{
                        // Карточка всегда видна, кроме момента выхода
                        opacity: isExiting ? 0 : 1,
                        transform: isExiting ? 'scale(0.95)' : 'scale(1)',
                        transition: isExiting 
                          ? 'opacity 0.4s ease, transform 0.4s ease'
                          : 'opacity 0.6s ease, transform 0.6s ease',
                        height: '100%',
                        minHeight: 480,
                        // Гарантируем, что Box всегда занимает место в layout
                        display: 'block',
                      }}
                    >
                      <Card
                        sx={{
                          height: '100%',
                          minHeight: 480, // Увеличена минимальная высота для лучшей видимости изображений
                          display: 'flex',
                          flexDirection: 'column',
                          cursor: 'pointer',
                          position: 'relative',
                          overflow: 'hidden',
                          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                          '&:hover': {
                            transform: 'translateY(-8px)',
                            boxShadow: 8,
                            '& .card-image': {
                              transform: 'scale(1.05)',
                            },
                          },
                        }}
                        onClick={() => navigate('/menu')}
                      >
                      <Box sx={{ 
                        position: 'relative', 
                        height: 260, 
                        minHeight: 260, // Увеличена высота изображения для лучшей видимости
                        overflow: 'hidden',
                        flexShrink: 0, // Не сжимается
                      }}>
                        <CardMedia
                          component="img"
                          image={getItemImage(item.name, item.category)}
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
                          sx={{
                            position: 'absolute',
                            top: 16,
                            left: 16,
                            bgcolor: 'primary.main',
                            color: 'white',
                            fontWeight: 600,
                            boxShadow: 3,
                          }}
                        />
                        <Chip
                          label={`${item.price?.toFixed ? item.price.toFixed(2) : item.price} тг`}
                          sx={{
                            position: 'absolute',
                            top: 16,
                            right: 16,
                            bgcolor: 'background.paper',
                            color: 'primary.main',
                            fontWeight: 600,
                            boxShadow: 3,
                          }}
                        />
                      </Box>
                      <CardContent sx={{ 
                        flexGrow: 1, 
                        p: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        minHeight: 220, // Минимальная высота для контента
                      }}>
                        <Tooltip title={item.name} arrow>
                          <Typography 
                            variant="h5" 
                            component="h3" 
                            sx={{ 
                              mb: 1.5, 
                              fontWeight: 600,
                              minHeight: 32, // Фиксированная высота для заголовка
                              lineHeight: 1.3,
                            }}
                          >
                            {item.name}
                          </Typography>
                        </Tooltip>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mb: 2,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            minHeight: 60, // Фиксированная высота для описания
                            flexGrow: 1,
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
                            endIcon={<ArrowForwardIcon />}
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate('/menu')
                            }}
                            sx={{
                              textTransform: 'none',
                              borderWidth: 2,
                              height: 40, // Фиксированная высота кнопки
                              '&:hover': {
                                borderWidth: 2,
                                transform: 'scale(1.02)',
                              },
                            }}
                          >
                            Посмотреть в меню
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                    </Box>
                </Grid>
              )
            })
          ) : (
            <Grid item xs={12}>
              <Card sx={{ p: 5, textAlign: 'center' }}>
                <Typography variant="body1" color="text.secondary">
                  Здесь скоро появятся наши лучшие позиции. Добавьте их через панель администратора.
                </Typography>
              </Card>
            </Grid>
          )}
          </Grid>
        </Box>
      </Container>

      <Container maxWidth="lg">
        <Grid container spacing={4} sx={{ mt: 8, mb: 4 }}>
        <Grid item xs={12} lg={6}>
          <Fade in={true} timeout={1000}>
            <Card sx={{ p: 4, height: '100%' }}>
              <Typography variant="h3" component="h2" sx={{ mb: 3, fontWeight: 600 }}>
                О кофейне
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2, fontSize: '1.1rem' }}>
                Akira Coffee — это пространство, где современный минимализм встречается с японской философией
                созерцания. Мы тщательно контролируем каждую стадию пути зерна: от обжарки на собственной
                ростерной линии до точной настройки параметров заваривания.
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                В меню — авторские напитки, редкие способы альтернативного заваривания, десерты ручной работы
                и свежие завтраки. Отдельное внимание мы уделяем подбору локальных фермерских продуктов.
              </Typography>
              <Button
                component={Link}
                to="/book-table"
                variant="text"
                color="primary"
                endIcon={<ArrowForwardIcon />}
                sx={{
                  textTransform: 'none',
                  '&:hover': {
                    gap: 2,
                  },
                }}
              >
                Забронировать столик
              </Button>
            </Card>
          </Fade>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Fade in={true} timeout={1200}>
            <Box sx={{ position: 'relative', height: '100%', minHeight: 400 }}>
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
                      bottom: { xs: 16, md: -24 },
                      left: { xs: 16, md: -24 },
                      right: { xs: 16, md: 'auto' },
                      bgcolor: 'primary.main',
                      color: 'white',
                      p: { xs: 2.5, md: 3.5 },
                      maxWidth: { xs: 'calc(100% - 32px)', md: 340 },
                      borderRadius: 3,
                      transition: 'transform 0.3s ease',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 2,
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: 60,
                          height: 60,
                          borderRadius: 2,
                          bgcolor: 'rgba(255, 255, 255, 0.15)',
                          backdropFilter: 'blur(10px)',
                        }}
                      >
                        <LocalCafeIcon sx={{ fontSize: 28, mb: 0.5 }} />
                        <Typography
                          variant="caption"
                          sx={{
                            fontSize: '0.65rem',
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
                            letterSpacing: 3,
                            display: 'block',
                            mb: 1,
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            opacity: 0.95,
                            letterSpacing: 4,
                          }}
                        >
                          С 2018 года
                        </Typography>
                        <Typography
                          variant="h6"
                          sx={{
                            fontWeight: 600,
                            fontSize: { xs: '1.1rem', md: '1.3rem' },
                            lineHeight: 1.4,
                          }}
                        >
                          Бережно создаём кофейные истории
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
  const navigate = useNavigate()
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
        bottom: 32,
        right: 32,
        zIndex: 1300,
        width: 56, // Фиксированная ширина FAB
        height: 56, // Фиксированная высота FAB
        pointerEvents: 'none', // Не блокируем клики под контейнером
        // Убеждаемся, что контейнер не влияет на layout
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
          <Tooltip title="Открыть меню" arrow placement="left">
            <Fab
              color="primary"
              aria-label="меню"
              sx={{
                width: 56,
                height: 56,
                boxShadow: 4,
                '&:hover': {
                  boxShadow: 6,
                  transform: 'scale(1.1)',
                },
                transition: 'all 0.3s ease',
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

  // Рендерим FAB через портал в body, чтобы он абсолютно не влиял на layout страницы
  // Используем document.body вместо возможного modal-root
  return typeof document !== 'undefined' ? createPortal(fabContent, document.body) : null
}

