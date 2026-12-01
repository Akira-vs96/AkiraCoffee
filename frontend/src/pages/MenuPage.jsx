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
  FormControl,
  InputLabel,
  Select,
  MenuItem as MuiMenuItem,
  Stack,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  Search as SearchIcon,
  ShoppingCart as ShoppingCartIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Close as CloseIcon,
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  LocalFireDepartment as FireIcon,
} from '@mui/icons-material'
import { fetchMenu } from '../api/menu'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { getItemImage } from '../utils/imageMapper'

const formatPrice = (price) => {
  const numeric = Number(price)
  if (!Number.isFinite(numeric)) return price
  return Number.isInteger(numeric)
    ? numeric.toLocaleString('ru-RU')
    : numeric.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export default function MenuPage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const isKk = language === 'kk'
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('popular')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('akira_coffee_favorites') || '[]')
    } catch {
      return []
    }
  })
  const [isLoading, setIsLoading] = useState(false)
  const { items: cartItems, addToCart, updateQuantity } = useCart()

  const cartQtyMap = useMemo(() => {
    const map = {}
    cartItems.forEach((entry) => {
      map[entry.id] = entry.quantity
    })
    return map
  }, [cartItems])

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()

    async function loadMenu() {
      try {
        setIsLoading(true)
        const data = await fetchMenu({ lang: language, signal: abortController.signal })
        if (isMounted && !abortController.signal.aborted) {
          const menuItems = data?.items ?? data?.menu ?? data ?? []
          setItems(Array.isArray(menuItems) ? menuItems : [])
        }
      } catch (error) {
        if (error.name === 'AbortError' || error.name === 'CanceledError' || error.response?.status === 0) {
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

  const menuByCategory = useMemo(() => {
    const grouped = {}
    items.forEach((item) => {
      const cat = item.category || 'other'
      if (!grouped[cat]) grouped[cat] = []
      grouped[cat].push(item)
    })
    return grouped
  }, [items])

  const bestsellers = useMemo(
    () =>
      Object.keys(menuByCategory)
        .slice(0, 3)
        .map((cat) => (menuByCategory[cat] || [])[0] || null)
        .filter(Boolean),
    [menuByCategory]
  )

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = items.filter((item) => {
      const matchesCategory = category === 'all' || item.category === category
      const matchesSearch =
        !query ||
        item.name?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query)
      const matchesFavorites = !favoritesOnly || favorites.includes(item.id)
      return matchesCategory && matchesSearch && matchesFavorites
    })
    return [...filtered].sort((a, b) => {
      if (sort === 'price-asc') return Number(a.price) - Number(b.price)
      if (sort === 'price-desc') return Number(b.price) - Number(a.price)
      return 0
    })
  }, [items, category, search, favoritesOnly, favorites, sort])

  const toggleFavorite = (itemId) => {
    setFavorites((previous) => {
      const next = previous.includes(itemId)
        ? previous.filter((id) => id !== itemId)
        : [...previous, itemId]
      localStorage.setItem('akira_coffee_favorites', JSON.stringify(next))
      return next
    })
  }

  const resetFilters = () => {
    setSearch('')
    setCategory('all')
    setSort('popular')
    setFavoritesOnly(false)
  }

  const categoryLabels = {
    all: t.all,
    coffee: t.coffee,
    desserts: t.desserts,
    food: t.food,
  }

  const renderCartControl = (item) => {
    const qty = cartQtyMap[item.id] || 0
    if (qty > 0) {
      return (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderRadius: 999,
            border: '1.5px solid',
            borderColor: 'primary.main',
            bgcolor: 'rgba(140, 74, 39, 0.06)',
            px: 0.75,
            py: 0.35,
          }}
        >
          <IconButton
            size="small"
            color="primary"
            onClick={() => updateQuantity(item.id, qty - 1)}
            aria-label="Уменьшить количество"
          >
            <RemoveIcon fontSize="small" />
          </IconButton>
          <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main', px: 1 }}>
            {qty} {isKk ? 'дана' : 'в корзине'}
          </Typography>
          <IconButton
            size="small"
            color="primary"
            onClick={() => updateQuantity(item.id, qty + 1)}
            aria-label="Увеличить количество"
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Box>
      )
    }

    return (
      <Button
        fullWidth
        variant="contained"
        color="primary"
        size={isMobile ? 'small' : 'medium'}
        startIcon={<ShoppingCartIcon fontSize="small" />}
        onClick={() => addToCart(item)}
      >
        {t.addToCart}
      </Button>
    )
  }

  const renderMenuCard = (item, keyPrefix = 'item') => {
    const isFav = favorites.includes(item.id)
    const catLabel = categoryLabels[item.category] || item.category || t.other
    return (
      <Card
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          '&:hover': {
            transform: { xs: 'none', sm: 'translateY(-5px)' },
            '& .card-image': {
              transform: 'scale(1.05)',
            },
          },
        }}
      >
        <Box sx={{ position: 'relative', height: { xs: 210, sm: 245 }, overflow: 'hidden', bgcolor: '#F2EAE0' }}>
          <CardMedia
            component="img"
            image={getItemImage(item.originalName || item.name, item.category)}
            alt={item.name}
            className="card-image"
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
          <Chip
            label={catLabel}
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
              bgcolor: 'rgba(255, 253, 249, 0.95)',
              color: 'primary.main',
              fontWeight: 700,
              fontSize: '0.8rem',
              boxShadow: '0 4px 12px rgba(31, 22, 17, 0.14)',
            }}
          />
          <Tooltip title={isFav ? t.removeFavorite : t.addFavorite}>
            <IconButton
              aria-label={isFav ? t.removeFavorite : t.addFavorite}
              onClick={() => toggleFavorite(item.id)}
              size="small"
              sx={{
                position: 'absolute',
                right: 12,
                bottom: 12,
                bgcolor: 'rgba(255, 253, 249, 0.92)',
                backdropFilter: 'blur(8px)',
                color: isFav ? 'error.main' : 'text.secondary',
                boxShadow: '0 4px 12px rgba(31, 22, 17, 0.12)',
                '&:hover': {
                  bgcolor: '#FFFFFF',
                  color: 'error.main',
                },
              }}
            >
              {isFav ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>

        <CardContent sx={{ flexGrow: 1, p: { xs: 2.25, sm: 3 }, display: 'flex', flexDirection: 'column' }}>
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
          <Box sx={{ mt: 'auto' }}>{renderCartControl(item)}</Box>
        </CardContent>
      </Card>
    )
  }

  return (
    <Container maxWidth="lg" sx={{ pt: { xs: 11, sm: 13 }, pb: 8 }}>
      {/* Header */}
      <Box sx={{ textAlign: 'center', mb: 5 }}>
        <Fade in={true} timeout={500}>
          <Typography variant="overline" sx={{ color: 'primary.main', display: 'block', mb: 1.5 }}>
            {t.menuTitle}
          </Typography>
        </Fade>
        <Fade in={true} timeout={700}>
          <Typography variant="h2" component="h1" sx={{ mb: 1.5, fontSize: { xs: '2rem', sm: '2.75rem' } }}>
            {t.menuSubtitle}
          </Typography>
        </Fade>
        <Fade in={true} timeout={900}>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 680, mx: 'auto' }}>
            {t.menuDescription}
          </Typography>
        </Fade>
      </Box>

      {/* Bestsellers */}
      {bestsellers.length > 0 && !search && category === 'all' && !favoritesOnly && (
        <Box sx={{ mb: 6 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2.5 }}>
            <FireIcon sx={{ color: 'primary.main' }} />
            <Typography variant="h4" component="h2" sx={{ fontSize: { xs: '1.4rem', sm: '1.75rem' } }}>
              {t.bestsellers}
            </Typography>
          </Stack>
          <Grid container spacing={3}>
            {bestsellers.map((item, index) => (
              <Grid item xs={12} sm={6} lg={4} key={`bestseller-${item.id || index}`}>
                <Fade in={true} timeout={450 + index * 100}>
                  <Box sx={{ height: '100%' }}>{renderMenuCard(item, 'bestseller')}</Box>
                </Fade>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Search & Filters */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 4,
          borderRadius: 4,
          bgcolor: '#FFFFFF',
          border: '1px solid rgba(140, 74, 39, 0.14)',
          boxShadow: '0 8px 28px rgba(31, 22, 17, 0.05)',
        }}
      >
        <Grid container spacing={2.5} alignItems="center">
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              size="small"
              placeholder={t.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: 'text.secondary' }} fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearch('')} aria-label="Очистить поиск">
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {categories.map((cat) => (
                <Chip
                  key={cat}
                  label={categoryLabels[cat] || cat}
                  onClick={() => setCategory(cat)}
                  color={category === cat ? 'primary' : 'default'}
                  variant={category === cat ? 'filled' : 'outlined'}
                  sx={{
                    cursor: 'pointer',
                    borderColor: category === cat ? 'primary.main' : 'rgba(140, 74, 39, 0.22)',
                  }}
                />
              ))}
            </Box>
          </Grid>

          <Grid item xs={12} md={3}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <FormControl size="small" fullWidth>
                <InputLabel>{t.sortMenu}</InputLabel>
                <Select value={sort} label={t.sortMenu} onChange={(event) => setSort(event.target.value)}>
                  <MuiMenuItem value="popular">{t.sortPopular}</MuiMenuItem>
                  <MuiMenuItem value="price-asc">{t.sortPriceAsc}</MuiMenuItem>
                  <MuiMenuItem value="price-desc">{t.sortPriceDesc}</MuiMenuItem>
                </Select>
              </FormControl>
              <Tooltip title={t.favorites}>
                <IconButton
                  onClick={() => setFavoritesOnly((value) => !value)}
                  color={favoritesOnly ? 'error' : 'default'}
                  sx={{
                    border: '1px solid',
                    borderColor: favoritesOnly ? 'error.main' : 'rgba(140, 74, 39, 0.22)',
                    bgcolor: favoritesOnly ? 'rgba(198, 40, 40, 0.08)' : 'transparent',
                  }}
                >
                  {favoritesOnly ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Menu Grid */}
      <Grid container spacing={3}>
        {isLoading ? (
          Array.from({ length: 6 }).map((_, index) => (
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
        ) : filteredItems.length > 0 ? (
          filteredItems.map((item) => (
            <Grid item xs={12} sm={6} lg={4} key={item.id}>
              <Fade in={true} timeout={400}>
                <Box sx={{ height: '100%' }}>{renderMenuCard(item)}</Box>
              </Fade>
            </Grid>
          ))
        ) : (
          <Grid item xs={12}>
            <Paper
              elevation={0}
              sx={{
                p: 6,
                textAlign: 'center',
                borderRadius: 4,
                bgcolor: '#FFFFFF',
                border: '1px dashed rgba(140, 74, 39, 0.28)',
              }}
            >
              <Typography variant="h5" component="h3" sx={{ mb: 1.5 }}>
                {t.menuEmpty}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                {t.menuEmptyDesc}
              </Typography>
              {(search || category !== 'all' || favoritesOnly) && (
                <Button variant="outlined" color="primary" onClick={resetFilters}>
                  {isKk ? 'Сүзгілерді тазалау' : 'Сбросить фильтры'}
                </Button>
              )}
            </Paper>
          </Grid>
        )}
      </Grid>
    </Container>
  )
}
