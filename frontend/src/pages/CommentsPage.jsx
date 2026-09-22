import { useEffect, useState } from 'react'
import {
  Card,
  CardContent,
  TextField,
  Button,
  Box,
  Typography,
  Container,
  Paper,
  Rating,
  Fade,
  Grow,
  Zoom,
  Chip,
  Avatar,
  Divider,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  Star as StarIcon,
  RateReview as RateReviewIcon,
  Person as PersonIcon,
} from '@mui/icons-material'
import { fetchComments, submitComment } from '../api/comments'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { showToast } from '../utils/toast'
import { formatDateTime } from '../utils/dateFormatter'

const initialForm = { message: '', rating: 5 }

export default function CommentsPage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { isLoggedIn, openAuthModal, user } = useAuth()
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [comments, setComments] = useState([])
  const [form, setForm] = useState(initialForm)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    
    async function loadComments() {
      try {
        setIsLoading(true)
        const data = await fetchComments()
        if (isMounted) {
          setComments(data?.items ?? data ?? [])
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void loadComments()
    
    return () => {
      isMounted = false
    }
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleRatingChange = (event, newValue) => {
    setForm((prev) => ({ ...prev, rating: newValue }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    try {
      setIsSubmitting(true)
      const payload = { ...form, rating: Number(form.rating) }
      const newComment = await submitComment(payload)
      if (newComment?.id) {
        setComments((prev) => [newComment, ...prev])
        showToast(t.reviewSuccess, 'success')
      } else {
        const data = await fetchComments()
        setComments(data?.items ?? data ?? [])
      }
      setForm(initialForm)
    } catch (error) {
      // Ошибка уже обработана
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Container maxWidth={false} sx={{ pt: { xs: 10, sm: 12 }, pb: 4, px: { xs: 3, sm: 4, md: 6 } }}>
      <Box sx={{ textAlign: 'center', mb: { xs: 4, sm: 6 } }}>
        <Fade in={true} timeout={600}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2.25rem', md: '3rem' } }}>
            {t.guestReviews}
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 800, mx: 'auto', px: { xs: 2, sm: 0 }, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
          {t.guestReviewsDesc}
          </Typography>
        </Fade>
      </Box>

      {isLoggedIn ? (
        <Fade in={true} timeout={1000}>
          <Paper
            elevation={2}
            sx={{
              p: { xs: 2, sm: 4 },
              mb: { xs: 4, sm: 6 },
              borderRadius: { xs: 2, sm: 3 },
              background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.05), rgba(212, 165, 116, 0.1))',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, mb: { xs: 2, sm: 3 } }}>
              <RateReviewIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 600, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
                {t.leaveReview}
              </Typography>
            </Box>
            <form onSubmit={handleSubmit}>
              <TextField
                fullWidth
                label={t.yourReview}
              name="message"
                multiline
              rows={isMobile ? 3 : 4}
              required
              value={form.message}
              onChange={handleChange}
                placeholder={t.reviewPlaceholder}
                sx={{ mb: { xs: 2, sm: 3 } }}
                size={isMobile ? 'small' : 'medium'}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, mb: { xs: 2, sm: 3 }, flexWrap: 'wrap' }}>
                <Typography variant="body1" sx={{ fontWeight: 500, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                  {t.rating}:
                </Typography>
                <Rating
                  name="rating"
                  value={form.rating}
                  onChange={handleRatingChange}
                  icon={<StarIcon sx={{ fontSize: { xs: 24, sm: 32 } }} />}
                  emptyIcon={<StarIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'action.disabled' }} />}
                  size={isMobile ? 'medium' : 'large'}
                />
                <Chip label={`${form.rating} ${t.of5}`} color="primary" variant="outlined" size={isMobile ? 'small' : 'medium'} />
              </Box>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                size={isMobile ? 'medium' : 'large'}
                disabled={isSubmitting}
                fullWidth={isMobile}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  px: { xs: 3, sm: 4 },
                  py: { xs: 1.25, sm: 1.5 },
                  fontSize: { xs: '0.875rem', sm: '1rem' },
                }}
              >
            {isSubmitting ? t.submittingReview : t.submitReview}
              </Button>
        </form>
          </Paper>
        </Fade>
      ) : (
        <Fade in={true} timeout={1000}>
          <Paper
            sx={{
              p: { xs: 4, sm: 6 },
              mb: { xs: 4, sm: 6 },
              textAlign: 'center',
              borderRadius: { xs: 2, sm: 3 },
              background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.08), rgba(212, 165, 116, 0.12))',
            }}
          >
            <PersonIcon sx={{ fontSize: { xs: 48, sm: 64 }, color: 'primary.main', mb: 2 }} />
            <Typography variant="body1" color="text.secondary" sx={{ mb: { xs: 2, sm: 3 }, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            {t.loginToLeaveReview}
            </Typography>
            <Button variant="contained" color="primary" size={isMobile ? 'medium' : 'large'} onClick={() => openAuthModal('login')} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            {t.loginToComment}
            </Button>
          </Paper>
        </Fade>
      )}

      <Box sx={{ mt: 6 }}>
        {isLoading ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="body1" color="text.secondary">
              {t.loadingReviews}
            </Typography>
          </Box>
        ) : comments.length === 0 ? (
          <Fade in={true} timeout={600}>
            <Paper
              sx={{
                p: 6,
                textAlign: 'center',
                borderRadius: 3,
                background: 'linear-gradient(135deg, rgba(164, 90, 50, 0.08), rgba(212, 165, 116, 0.12))',
              }}
            >
              <Typography variant="body1" color="text.secondary">
                {t.noReviews}
              </Typography>
            </Paper>
          </Fade>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {comments.map((comment, index) => (
              <Grow
                in={true}
                timeout={500}
                style={{ transitionDelay: `${index * 100}ms` }}
                key={comment.id}
              >
                <Card
                  sx={{
                    borderRadius: 3,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      boxShadow: 6,
                      transform: 'translateY(-4px)',
                    },
                  }}
                >
                  <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: { xs: 1.5, sm: 2 }, mb: { xs: 1.5, sm: 2 } }}>
                      <Avatar
                        sx={{
                          bgcolor: 'primary.main',
                          width: { xs: 40, sm: 56 },
                          height: { xs: 40, sm: 56 },
                          fontSize: { xs: '1.25rem', sm: '1.5rem' },
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        {(comment.username ?? comment.user?.username ?? comment.user?.name ?? t.guest[0])[0].toUpperCase()}
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, mb: 1, flexWrap: 'wrap' }}>
                          <Typography variant="h6" component="h3" sx={{ fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                            {comment.username ?? comment.user?.username ?? comment.user?.name ?? t.guest}
                          </Typography>
                          <Rating
                            value={comment.rating ?? 5}
                            readOnly
                            size={isMobile ? 'small' : 'small'}
                            icon={<StarIcon sx={{ fontSize: { xs: 16, sm: 20 } }} />}
                            emptyIcon={<StarIcon sx={{ fontSize: { xs: 16, sm: 20 }, color: 'action.disabled' }} />}
                          />
                          <Chip
                            label={`${comment.rating ?? 5}/5`}
                            color="primary"
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' } }}
                          />
                        </Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                          {formatDateTime(comment.created_at ?? comment.createdAt ?? Date.now(), language)}
                        </Typography>
                      </Box>
                    </Box>
                    <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />
                    <Typography variant="body1" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                      {comment.text ?? comment.message}
                    </Typography>
                  </CardContent>
                </Card>
              </Grow>
            ))}
          </Box>
        )}
      </Box>
    </Container>
  )
}
