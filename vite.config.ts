import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin' // Chrome 扩展 Vite 插件，提供 HMR 和自动处理 manifest
import { resolve } from 'path'
import manifest from './manifest.json' // 直接导入 manifest，插件会自动处理

export default defineConfig({
  plugins: [
    react(), // React 支持（JSX 转换、Fast Refresh）
    crx({ manifest }), // Chrome 扩展插件：自动处理 manifest、支持 HMR、处理 service worker
  ],

  // 开发服务器配置
  server: {
    port: 5173, // 固定端口，方便扩展连接
    strictPort: true, // 端口被占用时直接报错，而非自动切换
    host: 'localhost',
    hmr: {
      host: 'localhost', // HMR WebSocket 连接地址
    },
    watch: {
      usePolling: true, // 使用轮询监听文件变化（兼容某些文件系统）
    },
  },

  // 路径别名配置
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'), // @ 指向 src 目录，如 @/components
    },
  },

  // 构建配置
  build: {
    rollupOptions: {
      // 多入口配置：Chrome 扩展有多个独立的 HTML 页面
      input: {
        popup: resolve(__dirname, 'src/popup/index.html'), // 点击扩展图标的弹出窗口
        options: resolve(__dirname, 'src/options/index.html'), // 扩展设置页面
        offscreen: resolve(__dirname, 'src/offscreen/index.html'), // 离屏文档（用于音频播放和精确计时）
      },
    },
  },
})
