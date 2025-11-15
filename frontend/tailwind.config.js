import defaultTheme from 'tailwindcss/defaultTheme'
import forms from '@tailwindcss/forms'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#f9f6f2',
        surface: '#ffffff',
        'text-primary': '#3a2e2c',
        'text-secondary': '#6b5e5a',
        'primary-accent': '#c08a4c',
        'primary-accent-hover': '#a6743e'
      },
      fontFamily: {
        heading: ['"Playfair Display"', ...defaultTheme.fontFamily.serif],
        body: ['Inter', ...defaultTheme.fontFamily.sans]
      },
      boxShadow: {
        gentle: '0 10px 40px rgba(58, 46, 44, 0.08)'
      },
      backgroundImage: {
        'hero-pattern': "url('/image/hero-coffee.jpg')",
        'texture-paper': "url('/image/paper-texture.png')"
      }
    }
  },
  plugins: [forms]
}

