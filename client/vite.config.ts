import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        // 127.0.0.1 avoids some Windows localhost / IPv6 resolution issues
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
})
