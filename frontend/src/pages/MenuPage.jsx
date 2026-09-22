import { useEffect, useMemo, useState } from 'react'
import {
  Card,
  CardContent,
  CardMedia,
  Button,
  Chip,
  TextField,
  InputAdornment,
  Box,
  Typography,
  Container,
  Grid,
  Paper,
  Skeleton,
  Fade,
  IconButton,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  Search as SearchIcon,
  ShoppingCart as ShoppingCartIcon,
  Add as AddIcon,
} from '@mui/icons-material'
import { fetchMenu } from '../api/menu'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { showToast } from '../utils/toast'
import { getItemImage } from '../utils/imageMapper'

export default function MenuPage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [isLoading, setIsLoading] = useState(false)
  const { addToCart } = useCart()

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()
    
    async function loadMenu() {
      try {
        setIsLoading(true)
        const data = await fetchMenu({ lang: language, signal: abortController.signal })
        console.log('Menu data received:', data)
        if (isMounted && !abortController.signal.aborted) {
          // Обрабатываем разные форматы ответа
          const menuItems = data?.items ?? data?.menu ?? data ?? []
          console.log('Menu items extracted:', menuItems, 'Count:', menuItems.length)
          setItems(Array.isArray(menuItems) ? menuItems : [])
        }
      } catch (error) {
        // Игнорируем ошибки отмены запросов
        if (error.name === 'AbortError' || error.name === 'CanceledError' || (error.response?.status === 0)) {
          return
        }
        console.error('Error loading menu:', error)
        if (isMounted && !abortController.signal.aborted) {
          setItems([])
        }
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

  const categories = useMemo(() => {
    const unique = new Set(items.map((item) => item.category).filter(Boolean))
    return ['all', ...unique]
  }, [items])

  // Группируем меню по категориям для "хит продаж"
  const menuByCategory = useMemo(() => {
    const grouped = {}
    items.forEach((item) => {
      const category = item.category || 'other'
      if (!grouped[category]) {
        grouped[category] = []
      }
      grouped[category].push(item)
    })
    return grouped
  }, [items])

  // Получаем список категорий (первые 3)
  const bestsellerCategories = useMemo(() => {
    return Object.keys(menuByCategory).slice(0, 3)
  }, [menuByCategory])

  // Получаем "хит продаж" - по одному элементу из каждой категории
  const bestsellers = useMemo(() => {
    return bestsellerCategories.map((category) => {
      const categoryItems = menuByCategory[category] || []
      return categoryItems[0] || null
    }).filter(Boolean)
  }, [bestsellerCategories, menuByCategory])

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory = category === 'all' || item.category === category
      const matchesSearch = item.name?.toLowerCase().includes(search.toLowerCase())
      return matchesCategory && matchesSearch
    })
  }, [items, category, search])

  const handleAddToCart = (item) => {
    addToCart(item)
    // Уведомление уже показывается в CartContext
  }

  const categoryLabels = {
    all: t.all,
    coffee: t.coffee,
    desserts: t.desserts,
    food: t.food,
  }

  return (
    <Container maxWidth={false} sx={{ pt: 12, pb: 4, px: { xs: 3, sm: 4, md: 6 } }}>
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Fade in={true} timeout={600}>
          <Typography
            variant="overline"
            sx={{
              letterSpacing: '0.4em',
              color: 'primary.main',
              fontSize: '0.75rem',
              display: 'block',
              mb: 2,
            }}
            >
            {t.menuTitle}
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700 }}>
            {t.menuSubtitle}
          </Typography>
        </Fade>
        <Fade in={true} timeout={1000}>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 800, mx: 'auto' }}>
          {t.menuDescription}
          </Typography>
        </Fade>
      </Box>

      {/* Секция "Хит продаж" */}
      {bestsellers.length > 0 && (
        <Box sx={{ mb: 6 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Fade in={true} timeout={600}>
              <Typography variant="h4" component="h2" sx={{ mb: 1, fontWeight: 600, fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' } }}>
                {t.bestsellers}
              </Typography>
            </Fade>
            <Fade in={true} timeout={800}>
              <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto', fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                {t.bestsellersSubtitle}
              </Typography>
            </Fade>
          </Box>
          <Grid container spacing={{ xs: 2, sm: 3 }}>
            {bestsellers.map((item, index) => {
              const category = item.category || 'other'
              const categoryName = category === 'coffee' ? t.coffee 
                : category === 'desserts' ? t.desserts
                : category === 'food' ? t.food
                : t.other
              
              return (
                <Grid item xs={12} sm={6} lg={4} key={`bestseller-${item.id || index}`}>
                  <Fade in={true} timeout={500 + index * 100}>
                    <Card
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'all 0.25s ease',
                        '&:hover': {
                          transform: { xs: 'none', sm: 'translateY(-4px)' },
                          boxShadow: { xs: 2, sm: 6 },
                          '& .card-image': {
                            transform: { xs: 'none', sm: 'scale(1.03)' },
                          },
                        },
                      }}
                    >
                      <Box sx={{ position: 'relative', height: { xs: 200, sm: 260 }, overflow: 'hidden' }}>
                        <CardMedia
                          component="img"
                          image={getItemImage(item.originalName || item.name, item.category)}
                          alt={item.name}
                          className="card-image"
                          sx={{
                            width: '100%',
                            height: '100%',
                            transition: 'transform 0.4s ease',
                            objectFit: 'cover',
                            objectPosition: 'center',
                            display: 'block',
                          }}
                        />
                        {item.category && (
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
                        )}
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
                      <CardContent sx={{ flexGrow: 1, p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="h5" component="h3" sx={{ mb: 1, fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' } }}>
                          {item.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mb: { xs: 1.5, sm: 2 },
                            flexGrow: 1,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            fontSize: { xs: '0.875rem', sm: '0.9375rem' },
                          }}
                        >
                          {item.description?.length > 160
                            ? `${item.description.slice(0, 160)}...`
                            : item.description}
                        </Typography>
                        <Button
                          fullWidth
                          variant="contained"
                          color="primary"
                          size={isMobile ? 'small' : 'medium'}
                          startIcon={<ShoppingCartIcon />}
                          onClick={() => handleAddToCart(item)}
                          sx={{
                            textTransform: 'none',
                            fontWeight: 600,
                            py: { xs: 1, sm: 1.5 },
                            fontSize: { xs: '0.875rem', sm: '1rem' },
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              transform: { xs: 'none', sm: 'scale(1.02)' },
                              boxShadow: { xs: 2, sm: 4 },
                            },
                          }}
                        >
                          {t.addToCart}
                        </Button>
                      </CardContent>
                    </Card>
                  </Fade>
                </Grid>
              )
            })}
          </Grid>
        </Box>
      )}

      <Paper
        elevation={2}
        sx={{
          p: 3,
          mb: 4,
          borderRadius: 3,
          background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.08), rgba(212, 165, 116, 0.12))',
        }}
      >
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
            placeholder={t.searchPlaceholder}
            value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  backgroundColor: 'background.paper',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    boxShadow: 2,
                  },
                  '&.Mui-focused': {
                    boxShadow: 4,
                  },
                },
              }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              {categories.map((cat) => (
                <Fade in={true} timeout={350} key={cat}>
                  <Chip
                    label={categoryLabels[cat] || cat}
                    onClick={() => setCategory(cat)}
                    color={category === cat ? 'primary' : 'default'}
                    variant={category === cat ? 'filled' : 'outlined'}
                    sx={{
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      fontWeight: category === cat ? 600 : 400,
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: 2,
                      },
                    }}
                  />
                </Fade>
          ))}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={{ xs: 2, sm: 3 }}>
        {isLoading
          ? Array.from({ length: 6 }).map((_, index) => (
              <Grid item xs={12} sm={6} lg={4} key={index}>
                <Card>
                  <Skeleton variant="rectangular" height={{ xs: 180, sm: 200 }} />
                  <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Skeleton variant="text" width="60%" height={32} />
                    <Skeleton variant="text" width="40%" height={24} sx={{ mt: 1 }} />
                    <Skeleton variant="text" height={20} sx={{ mt: 2 }} />
                    <Skeleton variant="text" height={20} width="80%" />
                    <Skeleton variant="rectangular" height={40} sx={{ mt: 2, borderRadius: 1 }} />
                  </CardContent>
                </Card>
              </Grid>
            ))
          : filteredItems.length > 0
            ? filteredItems.map((item, index) => (
                <Grid item xs={12} sm={6} lg={4} key={item.id}>
                  <Fade in={true} timeout={500}>
                    <Card
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'all 0.25s ease',
                        '&:hover': {
                          transform: { xs: 'none', sm: 'translateY(-4px)' },
                          boxShadow: { xs: 2, sm: 6 },
                          '& .card-image': {
                            transform: { xs: 'none', sm: 'scale(1.03)' },
                          },
                        },
                      }}
                    >
                      <Box sx={{ position: 'relative', height: { xs: 200, sm: 260 }, overflow: 'hidden' }}>
                        <CardMedia
                          component="img"
                          image={getItemImage(item.originalName || item.name, item.category)}
                          alt={item.name}
                          className="card-image"
                          sx={{
                            width: '100%',
                            height: '100%',
                            transition: 'transform 0.4s ease',
                            objectFit: 'cover',
                            objectPosition: 'center',
                            display: 'block',
                          }}
                        />
                      {item.category && (
                          <Chip
                            label={categoryLabels[item.category] || item.category}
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
                        )}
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
                      <CardContent sx={{ flexGrow: 1, p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="h5" component="h3" sx={{ mb: 1, fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' } }}>
                          {item.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mb: { xs: 1.5, sm: 2 },
                            flexGrow: 1,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            fontSize: { xs: '0.875rem', sm: '0.9375rem' },
                          }}
                        >
                          {item.description?.length > 160
                            ? `${item.description.slice(0, 160)}...`
                            : item.description}
                        </Typography>
                        <Button
                          fullWidth
                          variant="contained"
                          color="primary"
                          size={isMobile ? 'small' : 'medium'}
                          startIcon={<ShoppingCartIcon />}
                          onClick={() => handleAddToCart(item)}
                          sx={{
                            textTransform: 'none',
                            fontWeight: 600,
                            py: { xs: 1, sm: 1.5 },
                            fontSize: { xs: '0.875rem', sm: '1rem' },
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              transform: { xs: 'none', sm: 'scale(1.02)' },
                              boxShadow: { xs: 2, sm: 4 },
                            },
                          }}
                        >
                        {t.addToCart}
                        </Button>
                      </CardContent>
                    </Card>
                  </Fade>
                </Grid>
              ))
            : (
              <Grid item xs={12}>
                <Fade in={true} timeout={600}>
                    <Paper
                      sx={{
                        p: 6,
                        textAlign: 'center',
                        borderRadius: 3,
                        background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.08), rgba(212, 165, 116, 0.12))',
                      }}
                    >
                    <Typography variant="h5" component="h3" sx={{ mb: 2, fontWeight: 600 }}>
                      {t.menuEmpty}
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      {t.menuEmptyDesc}
                    </Typography>
                  </Paper>
                </Fade>
              </Grid>
              )}
      </Grid>
    </Container>
  )
}
