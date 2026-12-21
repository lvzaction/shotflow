import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Caminhos relativos: funciona em qualquer subpasta (ex.: GitHub Pages /shotflow/).
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: { input: { main: 'index.html', galeria: 'galeria.html' } },
  },
})
