import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  build: {
    target: 'es2015', // 兼容较旧的移动浏览器
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('vue') || id.includes('dexie') || id.includes('pinia')) {
              return 'vendor'
            }
          }
        }
      }
    }
  },
  server: {
    host: '0.0.0.0', // 允许局域网访问，便于手机测试
    port: 5173
  }
})
