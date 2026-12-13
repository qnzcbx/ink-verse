import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  appType: 'mpa',
  plugins: [vue()],
  build: {
    target: 'es2022',
    outDir: 'dist-demo',
    rollupOptions: {
      input: [
        'index.html',
        'examples/vanilla/index.html',
        'examples/vue-consumer/index.html',
      ],
    },
  },
})
