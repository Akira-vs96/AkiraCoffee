import { Fragment, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  IconButton,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Fade,
  useMediaQuery,
  useTheme,
  InputAdornment,
} from '@mui/material'
import {
  Close as CloseIcon,
  CreditCard as CreditCardIcon,
  Payment as PaymentIcon,
  Lock as LockIcon,
} from '@mui/icons-material'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../constants/translations'
import { showToast } from '../utils/toast'
import { processPayment } from '../api/orders'

export default function PaymentModal({ isOpen, onClose, onPaymentSuccess, amount }) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { language } = useLanguage()
  const t = translations[language] || translations['kk']
  const [form, setForm] = useState({
    cardNumber: '',
    cardName: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
  })
  const [errors, setErrors] = useState({})
  const [isProcessing, setIsProcessing] = useState(false)
  const rootElement = useMemo(() => document.getElementById('modal-root') || document.body, [])

  useEffect(() => {
    if (!isOpen) {
      // Сброс формы при закрытии
      setForm({
        cardNumber: '',
        cardName: '',
        expiryMonth: '',
        expiryYear: '',
        cvv: '',
      })
      setErrors({})
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isProcessing) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, isProcessing])

  const formatCardNumber = (value) => {
    const cleaned = value.replace(/\s/g, '')
    const match = cleaned.match(/.{1,4}/g)
    return match ? match.join(' ') : cleaned
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    let processedValue = value

    if (name === 'cardNumber') {
      const cleaned = value.replace(/\D/g, '')
      if (cleaned.length <= 16) {
        processedValue = formatCardNumber(cleaned)
      } else {
        return
      }
    } else if (name === 'expiryMonth' || name === 'expiryYear') {
      const cleaned = value.replace(/\D/g, '')
      if (name === 'expiryMonth' && cleaned.length <= 2) {
        const month = parseInt(cleaned)
        if (month > 12) {
          return
        }
        processedValue = cleaned
      } else if (name === 'expiryYear' && cleaned.length <= 2) {
        processedValue = cleaned
      } else {
        return
      }
    } else if (name === 'cvv') {
      const cleaned = value.replace(/\D/g, '')
      if (cleaned.length <= 3) {
        processedValue = cleaned
      } else {
        return
      }
    }

    setForm((prev) => ({ ...prev, [name]: processedValue }))
    // Очищаем ошибку для этого поля
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = () => {
    const newErrors = {}
    const cardNumberClean = form.cardNumber.replace(/\s/g, '')

    if (!cardNumberClean || cardNumberClean.length !== 16) {
      newErrors.cardNumber = t.paymentCardNumberError
    }

    if (!form.cardName || form.cardName.trim().length < 3) {
      newErrors.cardName = t.paymentCardNameError
    }

    if (!form.expiryMonth || form.expiryMonth.length !== 2) {
      newErrors.expiryMonth = t.paymentExpiryMonthError
    }

    const month = parseInt(form.expiryMonth)
    if (month < 1 || month > 12) {
      newErrors.expiryMonth = t.paymentExpiryMonthInvalid
    }

    if (!form.expiryYear || form.expiryYear.length !== 2) {
      newErrors.expiryYear = t.paymentExpiryYearError
    }

    const currentYear = new Date().getFullYear() % 100
    const currentMonth = new Date().getMonth() + 1
    const expiryYearNum = parseInt(form.expiryYear)
    const expiryMonthNum = parseInt(form.expiryMonth)

    if (
      expiryYearNum < currentYear ||
      (expiryYearNum === currentYear && expiryMonthNum < currentMonth)
    ) {
      newErrors.expiryYear = t.paymentExpiryDateError
    }

    if (!form.cvv || form.cvv.length !== 3) {
      newErrors.cvv = t.paymentCvvError
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) {
      return
    }

    setIsProcessing(true)

    try {
      const cardNumberClean = form.cardNumber.replace(/\s/g, '')
      
      const paymentData = {
        cardNumber: cardNumberClean,
        cardName: form.cardName,
        expiryMonth: form.expiryMonth,
        expiryYear: form.expiryYear,
        cvv: form.cvv,
        amount: amount,
      }

      const response = await processPayment(paymentData)
      
      if (response?.success) {
        showToast(response.message || t.paymentSuccess, 'success')
        onPaymentSuccess()
        onClose()
      } else {
        // Если ответ не успешный, но не ошибка (редкий случай)
        showToast(response?.message || t.paymentError, 'error')
      }
    } catch (error) {
      // extractData уже показывает toast с ошибкой через handleApiError
      // Но мы можем показать дополнительную информацию, если нужно
      // Ошибка уже обработана в api utils
    } finally {
      setIsProcessing(false)
    }
  }

  const modalContent = (
    <Dialog
      open={isOpen}
      onClose={isProcessing ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: { xs: 0, sm: 3 },
          maxHeight: { xs: '100vh', sm: '90vh' },
          m: { xs: 0, sm: 3 },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 2,
          px: { xs: 2, sm: 3 },
          pt: { xs: 2, sm: 3 },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 } }}>
          <CreditCardIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
          <Box>
            <Typography
              variant="h5"
              component="h2"
              sx={{ fontWeight: 600, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}
            >
              {t.paymentTitle}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            >
              {t.paymentSubtitle}
            </Typography>
          </Box>
        </Box>
        {!isProcessing && (
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        )}
      </DialogTitle>
      <DialogContent dividers sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 3 } }}>
        <Box sx={{ mb: 3 }}>
          <Alert severity="info" icon={<LockIcon />} sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
              {t.paymentSecurityNote}
            </Typography>
          </Alert>
          <Card
            variant="outlined"
            sx={{
              mb: 3,
              bgcolor: 'primary.main',
              color: 'white',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <CreditCardIcon sx={{ fontSize: { xs: 32, sm: 40 } }} />
                <LockIcon sx={{ fontSize: { xs: 24, sm: 32 } }} />
              </Box>
              <Typography
                variant="h6"
                sx={{
                  mb: 2,
                  fontFamily: 'monospace',
                  letterSpacing: { xs: 1, sm: 2 },
                  fontSize: { xs: '1rem', sm: '1.25rem' },
                }}
              >
                {form.cardNumber || '•••• •••• •••• ••••'}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" sx={{ opacity: 0.7, fontSize: { xs: '0.625rem', sm: '0.75rem' } }}>
                    {t.paymentCardHolder}
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{
                      textTransform: 'uppercase',
                      fontSize: { xs: '0.875rem', sm: '1rem' },
                      letterSpacing: 0.5,
                    }}
                  >
                    {form.cardName || t.paymentCardNamePlaceholder}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" sx={{ opacity: 0.7, fontSize: { xs: '0.625rem', sm: '0.75rem' } }}>
                    {t.paymentExpiry}
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{
                      fontFamily: 'monospace',
                      fontSize: { xs: '0.875rem', sm: '1rem' },
                    }}
                  >
                    {form.expiryMonth && form.expiryYear
                      ? `${form.expiryMonth}/${form.expiryYear}`
                      : '••/••'}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>

        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            fullWidth
            label={t.paymentCardNumber}
            name="cardNumber"
            value={form.cardNumber}
            onChange={handleChange}
            error={!!errors.cardNumber}
            helperText={errors.cardNumber}
            placeholder="1234 5678 9012 3456"
            disabled={isProcessing}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CreditCardIcon color="action" />
                </InputAdornment>
              ),
            }}
            sx={{ mb: 1 }}
          />

          <TextField
            fullWidth
            label={t.paymentCardName}
            name="cardName"
            value={form.cardName}
            onChange={handleChange}
            error={!!errors.cardName}
            helperText={errors.cardName}
            placeholder={t.paymentCardNamePlaceholder}
            disabled={isProcessing}
            sx={{ mb: 1 }}
            inputProps={{
              style: { textTransform: 'uppercase' },
            }}
          />

          <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
            <Box sx={{ flex: 1 }}>
              <TextField
                fullWidth
                label={t.paymentExpiryMonth}
                name="expiryMonth"
                value={form.expiryMonth}
                onChange={handleChange}
                error={!!errors.expiryMonth}
                helperText={errors.expiryMonth}
                placeholder="MM"
                disabled={isProcessing}
                inputProps={{
                  maxLength: 2,
                  style: { textAlign: 'center' },
                }}
              />
            </Box>
            <Box sx={{ flex: 1 }}>
              <TextField
                fullWidth
                label={t.paymentExpiryYear}
                name="expiryYear"
                value={form.expiryYear}
                onChange={handleChange}
                error={!!errors.expiryYear}
                helperText={errors.expiryYear}
                placeholder="YY"
                disabled={isProcessing}
                inputProps={{
                  maxLength: 2,
                  style: { textAlign: 'center' },
                }}
              />
            </Box>
            <Box sx={{ flex: 1 }}>
              <TextField
                fullWidth
                label={t.paymentCvv}
                name="cvv"
                value={form.cvv}
                onChange={handleChange}
                error={!!errors.cvv}
                helperText={errors.cvv}
                placeholder="123"
                disabled={isProcessing}
                type="password"
                inputProps={{
                  maxLength: 3,
                  style: { textAlign: 'center' },
                }}
              />
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mt: 2,
              p: 2,
              bgcolor: 'background.default',
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
              {t.paymentTotal}:
            </Typography>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 700,
                color: 'primary.main',
                fontSize: { xs: '1.25rem', sm: '1.5rem' },
              }}
            >
              {amount?.toFixed(2) || '0.00'} {t.tenge}
            </Typography>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 2 } }}>
        <Button
          variant="outlined"
          onClick={onClose}
          disabled={isProcessing}
          sx={{ textTransform: 'none', mr: 1 }}
        >
          {t.cancel}
        </Button>
        <Button
          variant="contained"
          color="primary"
          fullWidth
          onClick={handleSubmit}
          disabled={isProcessing}
          startIcon={isProcessing ? <CircularProgress size={20} color="inherit" /> : <PaymentIcon />}
          sx={{ textTransform: 'none', fontWeight: 600, py: { xs: 1.25, sm: 1.5 } }}
        >
          {isProcessing ? t.paymentProcessing : t.paymentPay}
        </Button>
      </DialogActions>
    </Dialog>
  )

  return createPortal(<Fragment>{modalContent}</Fragment>, rootElement)
}

