import { defineConfig } from 'vite'
import glsl from 'vite-plugin-glsl'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react(), glsl()],
  build: {
    rollupOptions: {
      input: { stagey: 'index.html', pool: 'pool.html' },
    },
  },
})
