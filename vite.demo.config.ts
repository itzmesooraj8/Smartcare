import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist-demo',
    copyPublicDir: false,
    assetsInlineLimit: 1000000,
    rollupOptions: { input: 'demo.html' },
  },
})
