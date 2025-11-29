import { Toaster } from 'react-hot-toast'

export default function CustomToaster() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 1500, // Фиксированная длительность 1.5 секунды для всех toast
        style: {
          borderRadius: '12px',
          padding: '16px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          maxWidth: '400px',
          fontSize: '14px',
        },
        success: {
          duration: 1500, // Явно указываем для success
          iconTheme: {
            primary: '#a45a32',
            secondary: '#fff',
          },
          style: {
            borderRadius: '12px',
            padding: '16px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          },
        },
        error: {
          duration: 1500, // Явно указываем для error
          iconTheme: {
            primary: '#d32f2f',
            secondary: '#fff',
          },
          style: {
            borderRadius: '12px',
            padding: '16px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          },
        },
        loading: {
          duration: 1500, // Явно указываем для loading
        },
        className: 'custom-toast',
      }}
    />
  )
}
