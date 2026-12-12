import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // espera o arquivo terminar de ser gravado antes de recarregar (evita ler arquivo pela metade)
    watch: { awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 } },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
