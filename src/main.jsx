import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import './styles.css'
import { ToastHost, Spinner } from './components/ui'
import Entrada from './pages/Entrada'
import Formacao from './pages/Formacao'
import Dia from './pages/Dia'
import Repositorio from './pages/Repositorio'

const AdminApp = lazy(() => import('./admin/AdminApp'))
const Ecra = lazy(() => import('./admin/Ecra'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route path="/" element={<Entrada />} />
            <Route path="/f/:courseId" element={<Formacao />} />
            <Route path="/f/:courseId/dia/:dayId" element={<Dia />} />
            <Route path="/f/:courseId/repositorio" element={<Repositorio />} />
            <Route path="/admin" element={<AdminApp />} />
            <Route path="/ecra/:id" element={<Ecra />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </HashRouter>
      <ToastHost />
    </MotionConfig>
  </StrictMode>,
)
