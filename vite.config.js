import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

// 部署在 GitHub Pages 子路径下：manifest 的 start_url / scope / 图标都跟着 base 走
const base = '/algo-review/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    vue(),
    VitePWA({
      // 用 prompt 模式配合自定义更新提示：新版本等用户点击后再接管，
      // 避免旧页面懒加载的 chunk 被新 Service Worker 清缓存后失效。
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: base,
        name: '算法复习 · algo-review',
        short_name: '算法复习',
        description:
          '离线可用的纯前端算法手册与积木编程练习：31 个算法、动态演示、五语言代码与 Blockly 积木编程。',
        lang: 'zh-CN',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#fff9f0',
        background_color: '#fff9f0',
        categories: ['education', 'productivity'],
        icons: [
          { src: `${base}pwa-192x192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${base}pwa-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: `${base}pwa-512x512-maskable.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // 把页面、Blockly 懒加载 chunk、Python 生成器、音效/精灵图全部预缓存
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,mp3,wav,woff2}'],
        // Blockly 产物较大，放宽 Workbox 默认 2MB 单文件上限
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // 首次安装激活后立刻接管当前页，离线状态提示和断网刷新都立即生效
        clientsClaim: true,
      },
    }),
  ],
})
