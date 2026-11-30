import { defineConfig } from 'vite'

const chuckNorrisProxy = {
  target: 'https://api.chucknorris.io',
  changeOrigin: true,
  secure: true,
  rewrite: (path) => path.replace(/^\/api\/chucknorris/, ''),
}

export default defineConfig({
  server: {
    proxy: {
      '/api/chucknorris': chuckNorrisProxy,
    },
  },
  preview: {
    proxy: {
      '/api/chucknorris': chuckNorrisProxy,
    },
  },
})
