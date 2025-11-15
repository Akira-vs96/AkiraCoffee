import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import AuthModal from './components/AuthModal'
import ProtectedRoute from './components/ProtectedRoute'
import HomePage from './pages/HomePage'
import MenuPage from './pages/MenuPage'
import BookingPage from './pages/BookingPage'
import CommentsPage from './pages/CommentsPage'
import AdminDashboard from './pages/AdminDashboard'
import UserOrdersPage from './pages/UserOrdersPage'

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
    <div className="min-h-screen bg-background text-text-primary">
      <ScrollToTop />
      <Navbar />
      <AuthModal isOpen={isAuthModalOpen} />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/book-table" element={<BookingPage />} />
        <Route path="/reviews" element={<CommentsPage />} />
        <Route
          path="/my-orders"
          element={
            <ProtectedRoute>
              <UserOrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  )
}


