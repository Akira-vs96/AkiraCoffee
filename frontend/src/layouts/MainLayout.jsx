import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import AuthModal from '../components/AuthModal'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [pathname])

  return null
}

export default function MainLayout() {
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
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
