import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  root: path.resolve(__dirname),
  publicDir: 'public',
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: "http://localhost:4000", changeOrigin: true },
      "/uploads": { target: "http://localhost:4000", changeOrigin: true },
    },
  },
  resolve: {
    alias: {
      "@yourorg/protected-content": path.resolve(
        __dirname,
        "../packages/protected-content/src/index.ts"
      ),
    },
  },
  plugins: [react()],
})

