import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LoopApp } from './LoopApp.tsx'
import '../ui/style.css'
import './loop.css'

createRoot(document.getElementById('root')!).render(<StrictMode><LoopApp /></StrictMode>)
