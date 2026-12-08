import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Where the dev server forwards /api requests. Locally that's FastAPI on port 8000;
// in Docker, compose.yaml sets it to the backend container (http://backend:8000).
const apiProxyTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The browser only ever talks to localhost:5173. Requests to /api are passed on to
    // FastAPI behind the scenes, so the frontend and API count as the same site: the
    // login cookie just works and no CORS setup is needed.
    proxy: {
      '/api': apiProxyTarget,
    },
  },
})
