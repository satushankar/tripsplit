import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import './index.css'
import Home from './pages/Home'
import Join from './pages/Join'
import TripPage from './pages/TripPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/join/:code" element={<Join />} />
        <Route path="/t/:id/*" element={<TripPage />} />
      </Routes>
      <Toaster position="top-center" richColors />
    </BrowserRouter>
  </StrictMode>,
)
