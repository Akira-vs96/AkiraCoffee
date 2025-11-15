import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ roles = [], children }) {
  const { isLoggedIn, user, openAuthModal } = useAuth()
  const location = useLocation()

  useEffect(() => {
    if (!isLoggedIn) {
      openAuthModal('login')
    }
  }, [isLoggedIn, openAuthModal])

  if (!isLoggedIn) {
    return <Navigate to="/" state={{ from: location }} replace />
  }

  if (roles.length > 0 && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />
  }

  return children
}


