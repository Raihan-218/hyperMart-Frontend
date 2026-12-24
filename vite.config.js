import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The backend lists every product in its sitemap, and robots.txt tells search engines where that is.
const robotsTxt = () => {
  let backendUrl
  return {
    name: 'robots-txt',
    apply: 'build',
    configResolved(config) {
      backendUrl = config.env.VITE_BACKEND_URL
    },
    generateBundle() {
      const sitemap = URL.canParse(backendUrl) ? `\nSitemap: ${new URL('/sitemap.xml', backendUrl)}\n` : ''
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n${sitemap}` })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), robotsTxt()],
})
