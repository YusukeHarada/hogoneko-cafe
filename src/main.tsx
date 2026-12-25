import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App.tsx'
import { Recover } from './ui/Recover.tsx'
import './ui/style.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><Recover><App /></Recover></StrictMode>,
)
