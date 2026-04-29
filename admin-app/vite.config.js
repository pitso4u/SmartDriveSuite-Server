import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    // Note: The app uses dynamic server discovery
    // Proxy is only used if server discovery fails and you set VITE_SERVER_IP
    // The frontend will automatically discover the server IP on the local network
    ...(process.env.VITE_SERVER_IP ? {
    proxy: {
      '/api': {
          target: `http://${process.env.VITE_SERVER_IP}:3003`,
        changeOrigin: true,
        secure: false,
      },
      '/upload_image': {
          target: `http://${process.env.VITE_SERVER_IP}:3003`,
        changeOrigin: true,
        secure: false,
      },
      '/api/uploads': {
          target: `http://${process.env.VITE_SERVER_IP}:3003`,
        changeOrigin: true,
        secure: false,
      }
    }
    } : {})
  }
})
