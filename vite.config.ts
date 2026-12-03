import { defineConfig } from 'vite'
import glsl from 'vite-plugin-glsl'

export default defineConfig({
  base: './',
  plugins: [glsl()],
  build: {
    rollupOptions: {
      input: { stagey: 'index.html', pool: 'pool.html' },
    },
  },
})
