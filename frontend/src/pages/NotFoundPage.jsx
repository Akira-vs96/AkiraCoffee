import { Link } from 'react-router-dom'
import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material'
import { LocalCafe as LocalCafeIcon, Home as HomeIcon, MenuBook as MenuBookIcon } from '@mui/icons-material'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'

export default function NotFoundPage() {
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const isKk = language === 'kk'

  return (
    <Container maxWidth="sm" sx={{ pt: { xs: 14, sm: 16 }, pb: 10 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 4, sm: 6 },
          textAlign: 'center',
          borderRadius: 5,
          bgcolor: '#FFFFFF',
          border: '1px solid rgba(140, 74, 39, 0.14)',
          boxShadow: '0 16px 44px rgba(31, 22, 17, 0.08)',
        }}
      >
        <Box
          sx={{
            width: 68,
            height: 68,
            mx: 'auto',
            mb: 2.5,
            borderRadius: '20px',
            background: 'linear-gradient(135deg, rgba(140, 74, 39, 0.14), rgba(212, 154, 106, 0.22))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'primary.main',
          }}
        >
          <LocalCafeIcon sx={{ fontSize: 34 }} />
        </Box>
        <Typography variant="overline" sx={{ color: 'primary.main', display: 'block', mb: 1 }}>
          404
        </Typography>
        <Typography variant="h3" component="h1" sx={{ mb: 1.5 }}>
          {isKk ? 'Бет табылмады' : 'Страница не найдена'}
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          {isKk
            ? 'Бұл сілтеме ескірген немесе мекенжай қате енгізілген болуы мүмкін.'
            : 'Возможно, ссылка устарела или адрес был введён с ошибкой.'}
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center">
          <Button component={Link} to="/" variant="contained" color="primary" startIcon={<HomeIcon />}>
            {t.home}
          </Button>
          <Button component={Link} to="/menu" variant="outlined" color="primary" startIcon={<MenuBookIcon />}>
            {t.menu}
          </Button>
        </Stack>
      </Paper>
    </Container>
  )
}
