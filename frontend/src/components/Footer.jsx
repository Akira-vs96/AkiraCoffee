import { Link } from 'react-router-dom'
import { Box, Container, Grid, Typography, Divider, Stack, IconButton } from '@mui/material'
import {
  LocalCafe as LocalCafeIcon,
  LocationOn as LocationOnIcon,
  AccessTime as AccessTimeIcon,
  Phone as PhoneIcon,
} from '@mui/icons-material'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'

export default function Footer() {
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const isKk = language === 'kk'

  const navLinks = [
    { label: t.home, to: '/' },
    { label: t.menu, to: '/menu' },
    { label: t.bookTable, to: '/book-table' },
    { label: t.reviews, to: '/reviews' },
  ]

  return (
    <Box
      component="footer"
      sx={{
        mt: 'auto',
        bgcolor: '#1F1611',
        color: '#F5ECE2',
        pt: { xs: 6, md: 8 },
        pb: { xs: 4, md: 5 },
        borderTop: '1px solid rgba(212, 154, 106, 0.18)',
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={{ xs: 4, md: 6 }}>
          <Grid item xs={12} md={5}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #8C4A27 0%, #D49A6A 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFDF9',
                  boxShadow: '0 6px 18px rgba(140, 74, 39, 0.35)',
                }}
              >
                <LocalCafeIcon fontSize="small" />
              </Box>
              <Typography
                variant="h5"
                sx={{
                  fontFamily: '"Playfair Display", Georgia, serif',
                  fontWeight: 700,
                  letterSpacing: '0.01em',
                  color: '#FFFDF9',
                }}
              >
                Akira Coffee
              </Typography>
            </Box>
            <Typography
              variant="body2"
              sx={{
                color: 'rgba(245, 236, 226, 0.72)',
                maxWidth: 360,
                lineHeight: 1.75,
              }}
            >
              {isKk
                ? 'Авторлық қуырылған specialty кофе, жаңа піскен десерттер және Алматының жүрегіндегі жайлы атмосфера.'
                : 'Авторский specialty-кофе свежей обжарки, ремесленные десерты и тёплая атмосфера для встреч и вдохновения.'}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Typography
              variant="overline"
              sx={{
                color: '#D49A6A',
                display: 'block',
                mb: 2,
                letterSpacing: '0.18em',
              }}
            >
              {isKk ? 'Навигация' : 'Навигация'}
            </Typography>
            <Stack spacing={1.25}>
              {navLinks.map((item) => (
                <Typography
                  key={item.to}
                  component={Link}
                  to={item.to}
                  variant="body2"
                  sx={{
                    color: 'rgba(245, 236, 226, 0.78)',
                    textDecoration: 'none',
                    width: 'fit-content',
                    transition: 'color 0.2s ease, transform 0.2s ease',
                    '&:hover': {
                      color: '#F2D3B3',
                      transform: 'translateX(4px)',
                    },
                  }}
                >
                  {item.label}
                </Typography>
              ))}
            </Stack>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Typography
              variant="overline"
              sx={{
                color: '#D49A6A',
                display: 'block',
                mb: 2,
                letterSpacing: '0.18em',
              }}
            >
              {isKk ? 'Байланыс' : 'Контакты'}
            </Typography>
            <Stack spacing={1.5}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <AccessTimeIcon sx={{ fontSize: 18, color: '#D49A6A' }} />
                <Typography variant="body2" sx={{ color: 'rgba(245, 236, 226, 0.8)' }}>
                  {isKk ? 'Күн сайын: 08:00 – 22:00' : 'Ежедневно: 08:00 – 22:00'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <LocationOnIcon sx={{ fontSize: 18, color: '#D49A6A' }} />
                <Typography variant="body2" sx={{ color: 'rgba(245, 236, 226, 0.8)' }}>
                  {isKk ? 'Алматы, Абай даңғылы, 42' : 'Алматы, пр. Абая, 42'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <PhoneIcon sx={{ fontSize: 18, color: '#D49A6A' }} />
                <Typography variant="body2" sx={{ color: 'rgba(245, 236, 226, 0.8)' }}>
                  +7 (727) 250-18-96
                </Typography>
              </Box>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 4, borderColor: 'rgba(245, 236, 226, 0.12)' }} />

        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 1,
          }}
        >
          <Typography variant="caption" sx={{ color: 'rgba(245, 236, 226, 0.52)' }}>
            © {new Date().getFullYear()} Akira Coffee. {isKk ? 'Барлық құқықтар қорғалған.' : 'Все права защищены.'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(212, 154, 106, 0.72)' }}>
            Roasted with care · Since 2018
          </Typography>
        </Box>
      </Container>
    </Box>
  )
}
