import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const serverIP = process.env.VITE_SERVER_IP || 'localhost';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3002,
    proxy: {
      '/api': {
        target: `http://${serverIP}:3003`,
        changeOrigin: true,
        secure: false,
      },
      '/upload_image': {
        target: `http://${serverIP}:3003`,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
