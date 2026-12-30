import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  if (process.env.VERCEL === '1') {
    const { VITE_API_URL } = loadEnv(mode, process.cwd(), 'VITE_')
    const url = URL.canParse(VITE_API_URL) ? new URL(VITE_API_URL) : null
    if (!url || url.protocol !== 'https:' || url.username || url.password ||
        url.hash || url.search || !/^\/concerts\/?$/.test(url.pathname)) {
      throw new Error('Atur VITE_API_URL ke URL HTTPS backend yang diakhiri /concerts.')
    }
  }
  return { plugins: [react()] }
})
