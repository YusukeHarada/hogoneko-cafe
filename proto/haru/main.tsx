import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import '../../src/ui/style.css'
import '../../src/loop/loop.css'
import './haru.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
