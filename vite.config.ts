import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  // 公開の前に動かす機械は、手元の五倍ほど遅い日がある
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
})
