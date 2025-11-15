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
  Grow,
  Zoom,
  IconButton,
  Tooltip,
} from '@mui/material'
import {
  Search as SearchIcon,
  ShoppingCart as ShoppingCartIcon,
  Add as AddIcon,
} from '@mui/icons-material'
import { fetchMenu } from '../api/menu'
import { useCart } from '../context/CartContext'
import { showToast } from '../utils/toast'
import { getItemImage } from '../utils/imageMapper'

export default function MenuPage() {
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [isLoading, setIsLoading] = useState(false)
  const { addToCart } = useCart()

  useEffect(() => {
    async function loadMenu() {
      try {
        setIsLoading(true)
        const data = await fetchMenu()
        const menuItems = data?.items ?? data ?? []
        setItems(menuItems)
      } finally {
        setIsLoading(false)
      }
    }

    void loadMenu()
  }, [])

  const categories = useMemo(() => {
    const unique = new Set(items.map((item) => item.category).filter(Boolean))
    return ['all', ...unique]
  }, [items])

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
    all: 'Все',
    coffee: 'Кофе',
    desserts: 'Десерты',
    food: 'Еда',
  }

  return (
    <Container maxWidth="lg" sx={{ pt: 12, pb: 4 }}>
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
            Меню
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontFamily: '"Playfair Display", serif' }}>
            Сезонные напитки и гастрономия
          </Typography>
        </Fade>
        <Fade in={true} timeout={1000}>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 800, mx: 'auto' }}>
          Попробуйте авторскую коллекцию кофе, матча и десертов, созданных для истинных ценителей эстетики вкуса.
          </Typography>
        </Fade>
      </Box>

      <Paper
        elevation={2}
        sx={{
          p: 3,
          mb: 4,
          borderRadius: 3,
          background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
        }}
      >
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
            placeholder="Найдите напиток или блюдо"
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
              {categories.map((cat, index) => (
                <Zoom
                  in={true}
                  timeout={300}
                  style={{ transitionDelay: `${index * 50}ms` }}
                  key={cat}
                >
                  <Chip
                    label={categoryLabels[cat] || cat}
                    onClick={() => setCategory(cat)}
                    color={category === cat ? 'primary' : 'default'}
                    variant={category === cat ? 'filled' : 'outlined'}
                    sx={{
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      fontWeight: category === cat ? 600 : 400,
                      '&:hover': {
                        transform: 'scale(1.05)',
                        boxShadow: 2,
                      },
                    }}
                  />
                </Zoom>
          ))}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={3}>
        {isLoading
          ? Array.from({ length: 6 }).map((_, index) => (
              <Grid item xs={12} sm={6} lg={4} key={index}>
                <Card>
                  <Skeleton variant="rectangular" height={200} />
                  <CardContent>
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
                  <Grow in={true} timeout={500} style={{ transitionDelay: `${index * 100}ms` }}>
                    <Card
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        '&:hover': {
                          transform: 'translateY(-8px)',
                          boxShadow: 8,
                          '& .card-image': {
                            transform: 'scale(1.1)',
                          },
                        },
                      }}
                    >
                      <Box sx={{ position: 'relative', height: 260, overflow: 'hidden' }}>
                        <CardMedia
                          component="img"
                          image={getItemImage(item.name, item.category)}
                          alt={item.name}
                          className="card-image"
                          sx={{
                            width: '100%',
                            height: '100%',
                            transition: 'transform 0.7s ease',
                            objectFit: 'cover',
                            objectPosition: 'center',
                            display: 'block',
                          }}
                        />
                      {item.category && (
                          <Chip
                            label={categoryLabels[item.category] || item.category}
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
                        )}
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
                      <CardContent sx={{ flexGrow: 1, p: 3, display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="h5" component="h3" sx={{ mb: 1, fontWeight: 600 }}>
                          {item.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mb: 2,
                            flexGrow: 1,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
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
                          startIcon={<ShoppingCartIcon />}
                          onClick={() => handleAddToCart(item)}
                          sx={{
                            textTransform: 'none',
                            fontWeight: 600,
                            py: 1.5,
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              transform: 'scale(1.02)',
                              boxShadow: 4,
                            },
                          }}
                        >
                        Добавить в корзину
                        </Button>
                      </CardContent>
                    </Card>
                  </Grow>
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
                      background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
                    }}
                  >
                    <Typography variant="h5" component="h3" sx={{ mb: 2, fontWeight: 600 }}>
                      Меню пока пустое
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Добавьте позиции в панели администратора, чтобы они появились здесь. Фотографии добавляются с
                      помощью URL.
                    </Typography>
                  </Paper>
                </Fade>
              </Grid>
              )}
      </Grid>
    </Container>
  )
}
