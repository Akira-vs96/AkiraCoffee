import { useEffect, lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { CircularProgress, Box } from '@mui/material'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import AuthModal from './components/AuthModal'
import ProtectedRoute from './components/ProtectedRoute'

// Lazy loading для страниц - оптимизация загрузки
const HomePage = lazy(() => import('./pages/HomePage'))
const MenuPage = lazy(() => import('./pages/MenuPage'))
const BookingPage = lazy(() => import('./pages/BookingPage'))
const CommentsPage = lazy(() => import('./pages/CommentsPage'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const UserOrdersPage = lazy(() => import('./pages/UserOrdersPage'))

// Компонент загрузки для страниц
const PageLoader = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '50vh',
      pt: 10,
    }}
  >
    <CircularProgress />
  </Box>
)

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [pathname])

  return null
}

export default function App() {
  const { isAuthModalOpen } = useAuth()

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#FAF6F0', color: '#1F1611' }}
    >
      <ScrollToTop />
      <Navbar />
      <AuthModal isOpen={isAuthModalOpen} />
      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <Suspense fallback={<PageLoader />}>
                <HomePage />
              </Suspense>
            }
          />
          <Route
            path="/menu"
            element={
              <Suspense fallback={<PageLoader />}>
                <MenuPage />
              </Suspense>
            }
          />
          <Route
            path="/book-table"
            element={
              <Suspense fallback={<PageLoader />}>
                <BookingPage />
              </Suspense>
            }
          />
          <Route
            path="/reviews"
            element={
              <Suspense fallback={<PageLoader />}>
                <CommentsPage />
              </Suspense>
            }
          />
          <Route
            path="/my-orders"
            element={
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}>
                  <UserOrdersPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <Suspense fallback={<PageLoader />}>
                  <AdminDashboard />
                </Suspense>
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}


