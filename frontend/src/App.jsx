import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { CircularProgress, Box } from '@mui/material'
import MainLayout from './layouts/MainLayout'
import ProtectedRoute from './components/ProtectedRoute'

const HomePage = lazy(() => import('./pages/HomePage'))
const MenuPage = lazy(() => import('./pages/MenuPage'))
const BookingPage = lazy(() => import('./pages/BookingPage'))
const CommentsPage = lazy(() => import('./pages/CommentsPage'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const UserOrdersPage = lazy(() => import('./pages/UserOrdersPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

const PageLoader = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '55vh',
      pt: 10,
    }}
  >
    <CircularProgress color="primary" />
  </Box>
)

const withSuspense = (element) => <Suspense fallback={<PageLoader />}>{element}</Suspense>

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={withSuspense(<HomePage />)} />
        <Route path="/menu" element={withSuspense(<MenuPage />)} />
        <Route path="/book-table" element={withSuspense(<BookingPage />)} />
        <Route path="/reviews" element={withSuspense(<CommentsPage />)} />
        <Route
          path="/my-orders"
          element={
            <ProtectedRoute>
              {withSuspense(<UserOrdersPage />)}
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              {withSuspense(<AdminDashboard />)}
            </ProtectedRoute>
          }
        />
        <Route path="*" element={withSuspense(<NotFoundPage />)} />
      </Route>
    </Routes>
  )
}
