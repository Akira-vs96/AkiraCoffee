import defaultTheme from 'tailwindcss/defaultTheme'
import forms from '@tailwindcss/forms'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    screens: {
      'xs': '375px',
      ...defaultTheme.screens,
      '2xl': '1536px',
      '3xl': '1920px',
    },
    extend: {
      colors: {
        background: '#f7f2eb',
        surface: '#ffffff',
        'text-primary': '#2c1f16',
        'text-secondary': '#6b4f3f',
        'primary-accent': '#a45a32',
        'primary-accent-hover': '#8c4824',
        'accent-spice': '#d4a574'
      },
      fontFamily: {
        heading: ['Poppins', ...defaultTheme.fontFamily.sans],
        body: ['Poppins', ...defaultTheme.fontFamily.sans]
      },
      boxShadow: {
        gentle: '0 18px 50px rgba(16, 24, 40, 0.08)'
      },
      backgroundImage: {
        'hero-pattern': "url('/image/hero-coffee.jpg')",
        'texture-paper': "url('/image/paper-texture.png')"
      },
      spacing: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-left': 'env(safe-area-inset-left)',
        'safe-right': 'env(safe-area-inset-right)',
      }
    }
  },
  plugins: [forms]
}

