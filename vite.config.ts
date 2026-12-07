import { defineConfig, loadEnv } from 'vite'
import glsl from 'vite-plugin-glsl'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'FAIRTICKET_')
  const apiTarget = env.FAIRTICKET_API_TARGET || 'http://127.0.0.1:8082'

  return {
    base: mode === 'render-demo' ? '/stagey/' : './',
    plugins: [react(), glsl()],
    server: {
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          timeout: 10_000,
          proxyTimeout: 10_000,
        },
      },
    },
    build: {
      rollupOptions: {
        input: { stagey: 'index.html', pool: 'pool.html' },
      },
    },
  }
})
