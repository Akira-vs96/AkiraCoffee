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
} from '@mui/material'
import {
  Star as StarIcon,
  RateReview as RateReviewIcon,
  Person as PersonIcon,
} from '@mui/icons-material'
import { fetchComments, submitComment } from '../api/comments'
import { useAuth } from '../context/AuthContext'
import { showToast } from '../utils/toast'

const initialForm = { message: '', rating: 5 }

export default function CommentsPage() {
  const { isLoggedIn, openAuthModal, user } = useAuth()
  const [comments, setComments] = useState([])
  const [form, setForm] = useState(initialForm)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadComments() {
      try {
        setIsLoading(true)
      const data = await fetchComments()
      setComments(data?.items ?? data ?? [])
      } finally {
        setIsLoading(false)
      }
    }

    void loadComments()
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
        showToast('Отзыв успешно добавлен!', 'success')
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
    <Container maxWidth="lg" sx={{ pt: 12, pb: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Fade in={true} timeout={600}>
          <Typography variant="h3" component="h1" sx={{ mb: 2, fontWeight: 700, fontFamily: '"Playfair Display", serif' }}>
            Отзывы гостей
          </Typography>
        </Fade>
        <Fade in={true} timeout={800}>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 800, mx: 'auto' }}>
          Делитесь впечатлениями от напитков, завтраков и атмосферы Akira Coffee. Нам важно слышать ваш голос.
          </Typography>
        </Fade>
      </Box>

      {isLoggedIn ? (
        <Fade in={true} timeout={1000}>
          <Paper
            elevation={2}
            sx={{
              p: 4,
              mb: 6,
              borderRadius: 3,
              background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <RateReviewIcon sx={{ fontSize: 32, color: 'primary.main' }} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
                Оставить отзыв
              </Typography>
            </Box>
            <form onSubmit={handleSubmit}>
              <TextField
                fullWidth
                label="Ваш отзыв"
              name="message"
                multiline
              rows={4}
              required
              value={form.message}
              onChange={handleChange}
                placeholder="Расскажите о вашем любимом напитке или моменте"
                sx={{ mb: 3 }}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  Оценка:
                </Typography>
                <Rating
                  name="rating"
                  value={form.rating}
                  onChange={handleRatingChange}
                  icon={<StarIcon sx={{ fontSize: 32 }} />}
                  emptyIcon={<StarIcon sx={{ fontSize: 32, color: 'action.disabled' }} />}
                  size="large"
                />
                <Chip label={`${form.rating} из 5`} color="primary" variant="outlined" />
              </Box>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                disabled={isSubmitting}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  px: 4,
                  py: 1.5,
                }}
              >
            {isSubmitting ? 'Отправляем...' : 'Оставить отзыв'}
              </Button>
        </form>
          </Paper>
        </Fade>
      ) : (
        <Fade in={true} timeout={1000}>
          <Paper
            sx={{
              p: 6,
              mb: 6,
              textAlign: 'center',
              borderRadius: 3,
              background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
            }}
          >
            <PersonIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Чтобы оставить отзыв, войдите в аккаунт.
            </Typography>
            <Button variant="contained" color="primary" size="large" onClick={() => openAuthModal('login')}>
            Войти
            </Button>
          </Paper>
        </Fade>
      )}

      <Box sx={{ mt: 6 }}>
        {isLoading ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="body1" color="text.secondary">
              Загрузка отзывов...
            </Typography>
          </Box>
        ) : comments.length === 0 ? (
          <Fade in={true} timeout={600}>
            <Paper
              sx={{
                p: 6,
                textAlign: 'center',
                borderRadius: 3,
                background: 'linear-gradient(to bottom right, rgba(192, 138, 76, 0.05), rgba(192, 138, 76, 0.02))',
              }}
            >
              <Typography variant="body1" color="text.secondary">
                Пока нет отзывов. Будьте первым, кто расскажет о своём опыте.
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
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                      <Avatar
                        sx={{
                          bgcolor: 'primary.main',
                          width: 56,
                          height: 56,
                          fontSize: '1.5rem',
                          fontWeight: 600,
                        }}
                      >
                        {(comment.username ?? comment.user?.username ?? comment.user?.name ?? 'Г')[0].toUpperCase()}
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1, flexWrap: 'wrap' }}>
                          <Typography variant="h6" component="h3" sx={{ fontWeight: 600 }}>
                            {comment.username ?? comment.user?.username ?? comment.user?.name ?? 'Гость'}
                          </Typography>
                          <Rating
                            value={comment.rating ?? 5}
                            readOnly
                            size="small"
                            icon={<StarIcon sx={{ fontSize: 20 }} />}
                            emptyIcon={<StarIcon sx={{ fontSize: 20, color: 'action.disabled' }} />}
                          />
                          <Chip
                            label={`${comment.rating ?? 5}/5`}
                            color="primary"
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(comment.created_at ?? comment.createdAt ?? Date.now()).toLocaleDateString('ru-RU', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Typography>
                      </Box>
                    </Box>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="body1" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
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
