import { createTheme } from '@mui/material/styles'

const DISPLAY_FONT = [
  '"Playfair Display"',
  'Georgia',
  'serif',
].join(',')

const BODY_FONT = [
  '"Plus Jakarta Sans"',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  'Roboto',
  'sans-serif',
].join(',')

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#8C4A27',
      light: '#C68B59',
      dark: '#693418',
      contrastText: '#FFFDF9',
    },
    secondary: {
      main: '#D49A6A',
      light: '#F2D3B3',
      dark: '#9E683B',
      contrastText: '#1F1611',
    },
    background: {
      default: '#FAF6F0',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#1F1611',
      secondary: '#645144',
    },
    divider: 'rgba(140, 74, 39, 0.12)',
    error: {
      main: '#C62828',
    },
    warning: {
      main: '#D97706',
    },
    info: {
      main: '#0284C7',
    },
    success: {
      main: '#2E7D32',
    },
  },
  typography: {
    fontFamily: BODY_FONT,
    h1: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 700,
      fontSize: '3.5rem',
      lineHeight: 1.12,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 700,
      fontSize: '2.75rem',
      lineHeight: 1.18,
      letterSpacing: '-0.015em',
    },
    h3: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 600,
      fontSize: '2.1rem',
      lineHeight: 1.25,
      letterSpacing: '-0.01em',
    },
    h4: {
      fontFamily: DISPLAY_FONT,
      fontWeight: 600,
      fontSize: '1.6rem',
      lineHeight: 1.3,
    },
    h5: {
      fontFamily: BODY_FONT,
      fontWeight: 700,
      fontSize: '1.2rem',
      lineHeight: 1.35,
    },
    h6: {
      fontFamily: BODY_FONT,
      fontWeight: 600,
      fontSize: '1rem',
      lineHeight: 1.4,
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.7,
    },
    body2: {
      fontSize: '0.925rem',
      lineHeight: 1.6,
    },
    overline: {
      fontWeight: 700,
      letterSpacing: '0.2em',
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
  },
  shape: {
    borderRadius: 14,
  },
  shadows: [
    'none',
    '0 2px 10px rgba(31, 22, 17, 0.05)',
    '0 4px 18px rgba(31, 22, 17, 0.07)',
    '0 8px 26px rgba(31, 22, 17, 0.09)',
    '0 12px 34px rgba(31, 22, 17, 0.11)',
    '0 16px 42px rgba(31, 22, 17, 0.13)',
    '0 20px 50px rgba(31, 22, 17, 0.15)',
    '0 24px 56px rgba(31, 22, 17, 0.17)',
    '0 28px 64px rgba(31, 22, 17, 0.19)',
    '0 32px 72px rgba(31, 22, 17, 0.21)',
    '0 36px 80px rgba(31, 22, 17, 0.23)',
    '0 40px 88px rgba(31, 22, 17, 0.25)',
    '0 44px 96px rgba(31, 22, 17, 0.27)',
    '0 48px 104px rgba(31, 22, 17, 0.29)',
    '0 52px 112px rgba(31, 22, 17, 0.31)',
    '0 56px 120px rgba(31, 22, 17, 0.33)',
    '0 60px 128px rgba(31, 22, 17, 0.35)',
    '0 64px 136px rgba(31, 22, 17, 0.37)',
    '0 68px 144px rgba(31, 22, 17, 0.39)',
    '0 72px 152px rgba(31, 22, 17, 0.41)',
    '0 76px 160px rgba(31, 22, 17, 0.43)',
    '0 80px 168px rgba(31, 22, 17, 0.45)',
    '0 84px 176px rgba(31, 22, 17, 0.47)',
    '0 88px 184px rgba(31, 22, 17, 0.49)',
    '0 92px 192px rgba(31, 22, 17, 0.51)',
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          padding: '10px 24px',
          fontWeight: 600,
          boxShadow: 'none',
          transition: 'all 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
          '&:hover': {
            boxShadow: '0 8px 22px rgba(140, 74, 39, 0.24)',
          },
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #8C4A27 0%, #A96037 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #743B1D 0%, #8C4A27 100%)',
            boxShadow: '0 10px 26px rgba(140, 74, 39, 0.34)',
          },
        },
        outlined: {
          borderWidth: 1.5,
          '&:hover': {
            borderWidth: 1.5,
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          border: '1px solid rgba(140, 74, 39, 0.1)',
          boxShadow: '0 10px 32px rgba(31, 22, 17, 0.06)',
          transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease, border-color 0.3s ease',
          '&:hover': {
            boxShadow: '0 18px 44px rgba(140, 74, 39, 0.14)',
            borderColor: 'rgba(140, 74, 39, 0.22)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 600,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          '& fieldset': {
            borderColor: 'rgba(140, 74, 39, 0.2)',
          },
          '&:hover fieldset': {
            borderColor: 'rgba(140, 74, 39, 0.45)',
          },
        },
      },
    },
  },
})

export default theme
