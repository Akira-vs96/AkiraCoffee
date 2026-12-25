import React from 'react'

function isKazakh() {
  try {
    return localStorage.getItem('akira_coffee_language') !== 'ru'
  } catch {
    return true
  }
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const kk = isKazakh()
    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: '#FAF6F1',
          color: '#2B1B12',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            width: '100%',
            padding: '40px 32px',
            borderRadius: '20px',
            background: '#FFFFFF',
            border: '1px solid rgba(140, 74, 39, 0.14)',
            boxShadow: '0 16px 44px rgba(31, 22, 17, 0.08)',
            textAlign: 'center',
          }}
        >
          <h1 style={{ margin: '0 0 12px', fontSize: '26px', color: '#2B1B12' }}>
            {kk ? 'Бірдеңе дұрыс болмады' : 'Что-то пошло не так'}
          </h1>
          <p style={{ margin: '0 0 24px', fontSize: '15px', lineHeight: 1.6, color: '#6E5A4F' }}>
            {kk
              ? 'Бетті көрсету кезінде күтпеген қате орын алды. Бетті жаңартыңыз немесе басты бетке оралыңыз.'
              : 'Во время отображения страницы произошла непредвиденная ошибка. Обновите страницу или вернитесь на главную.'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 22px',
                borderRadius: '999px',
                border: 'none',
                background: '#8C4A27',
                color: '#FFFFFF',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {kk ? 'Бетті жаңарту' : 'Обновить страницу'}
            </button>
            <a
              href="/"
              style={{
                padding: '10px 22px',
                borderRadius: '999px',
                border: '1px solid rgba(140, 74, 39, 0.35)',
                color: '#8C4A27',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              {kk ? 'Басты бетке' : 'На главную'}
            </a>
          </div>
          {import.meta.env.DEV && this.state.error?.stack && (
            <pre
              style={{
                marginTop: '20px',
                textAlign: 'left',
                background: '#FAF6F1',
                padding: '12px',
                borderRadius: '10px',
                fontSize: '12px',
                overflowX: 'auto',
              }}
            >
              {this.state.error.stack}
            </pre>
          )}
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
