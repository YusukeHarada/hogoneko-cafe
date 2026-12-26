import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  // cafe.html は「カフェの一日」の試作。本編とは別の入口
  build: { rollupOptions: { input: ['index.html', 'cafe.html'] } },
  test: { include: ['tests/**/*.test.ts'] },
})
