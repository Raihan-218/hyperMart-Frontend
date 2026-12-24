import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// After a new release, a tab that is still open asks for page files that no longer exist. Reload to get the new ones.
window.addEventListener('vite:preloadError', () => {
  const lastReload = Number(sessionStorage.getItem('hypermart.reloaded'))
  if (Date.now() - lastReload < 10000) return
  sessionStorage.setItem('hypermart.reloaded', String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
