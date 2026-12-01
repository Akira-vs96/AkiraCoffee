import {
  Card,
  CardContent,
  CardMedia,
  Button,
  Chip,
  Box,
  Typography,
  IconButton,
  Tooltip,
  Stack,
} from '@mui/material'
import {
  ShoppingCart as ShoppingCartIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material'
import { getItemImage } from '../utils/imageMapper'
import { formatPrice } from '../utils/formatters'

export default function MenuItemCard({
  item,
  categoryLabel,
  currencyLabel,
  addToCartLabel,
  inCartUnitLabel,
  isMobile = false,
  quantityInCart = 0,
  onAddToCart,
  onUpdateQuantity,
  isFavorite = false,
  onToggleFavorite,
  favoriteLabels,
  onSecondaryAction,
  secondaryActionLabel,
}) {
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
        {categoryLabel && (
          <Chip
            label={categoryLabel}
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
        )}
        <Chip
          label={`${formatPrice(item.price)} ${currencyLabel}`}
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
        {onToggleFavorite && (
          <Tooltip title={isFavorite ? favoriteLabels?.remove : favoriteLabels?.add}>
            <IconButton
              aria-label={isFavorite ? favoriteLabels?.remove : favoriteLabels?.add}
              onClick={() => onToggleFavorite(item.id)}
              size="small"
              sx={{
                position: 'absolute',
                right: 12,
                bottom: 12,
                bgcolor: 'rgba(255, 253, 249, 0.92)',
                backdropFilter: 'blur(8px)',
                color: isFavorite ? 'error.main' : 'text.secondary',
                boxShadow: '0 4px 12px rgba(31, 22, 17, 0.12)',
                '&:hover': {
                  bgcolor: '#FFFFFF',
                  color: 'error.main',
                },
              }}
            >
              {isFavorite ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        )}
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

        <Box sx={{ mt: 'auto' }}>
          {quantityInCart > 0 && onUpdateQuantity ? (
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
                onClick={() => onUpdateQuantity(item.id, quantityInCart - 1)}
                aria-label="Уменьшить количество"
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main', px: 1 }}>
                {quantityInCart} {inCartUnitLabel}
              </Typography>
              <IconButton
                size="small"
                color="primary"
                onClick={() => onUpdateQuantity(item.id, quantityInCart + 1)}
                aria-label="Увеличить количество"
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Box>
          ) : (
            <Stack direction="row" spacing={1.25}>
              <Button
                fullWidth
                variant="contained"
                color="primary"
                size={isMobile ? 'small' : 'medium'}
                startIcon={<ShoppingCartIcon fontSize="small" />}
                onClick={() => onAddToCart(item)}
              >
                {addToCartLabel}
              </Button>
              {onSecondaryAction && (
                <Button
                  variant="outlined"
                  color="primary"
                  size={isMobile ? 'small' : 'medium'}
                  onClick={onSecondaryAction}
                  sx={{ minWidth: 48, px: 1.5 }}
                  aria-label={secondaryActionLabel || 'Подробнее'}
                >
                  <ArrowForwardIcon fontSize="small" />
                </Button>
              )}
            </Stack>
          )}
        </Box>
      </CardContent>
    </Card>
  )
}
