import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: false, // 端口被占用时自动尝试下一个
    open: true, // 自动打开浏览器
    host: true // 允许局域网访问
  }
})

