import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  plugins: [svelte()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'three-core', test: /three\.core\.js$/ }] }
      }
    }
  },
  server: { proxy: { '/api': { target: 'http://127.0.0.1:47361', changeOrigin: true } } }
})
