import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  plugins: [vue()],
  server: { host: '127.0.0.1', open: false },
  build: {
    target: 'es2022',
    lib: { entry: {index:'src/main.ts', adapter:'src/adapter.ts', vue:'src/vue/index.ts'}, formats:['es'], fileName: (_,name)=>name+'.js' },
    rollupOptions: {external:['vue']}
  }
})
