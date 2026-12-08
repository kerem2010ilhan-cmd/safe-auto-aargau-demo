import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import { InquiryProvider } from './lib/inquiry'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { VehicleDetail } from './pages/VehicleDetail'
import { Datenschutz, Impressum } from './pages/Legal'
import { NotFound } from './pages/NotFound'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <InquiryProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="fahrzeuge/:id" element={<VehicleDetail />} />
            <Route path="impressum" element={<Impressum />} />
            <Route path="datenschutz" element={<Datenschutz />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </InquiryProvider>
    </BrowserRouter>
  </StrictMode>,
)
