import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base: works at https://ieegsuite.github.io/ and under any sub-path.
export default defineConfig({
  plugins: [react()],
  base: './',
})
