import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 試作だけを dist-haru に作る。本編の dist には入らない
export default defineConfig({
  root: import.meta.dirname, base: './', publicDir: '../../public', plugins: [react()],
  build: { outDir: '../../dist-haru', emptyOutDir: true },
})
