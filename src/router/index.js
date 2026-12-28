import { createRouter, createWebHashHistory } from 'vue-router'

// 用 hash 模式：GitHub Pages 对 history 模式的深层路径没有 SPA 回退，
// hash 路由刷新/分享都不会 404。
// 两个页面：
//   /builder        积木编程（独立布局）
//   /:id?           算法复习（App.vue 壳，路由只同步当前算法 id）
// 注意顺序：/builder 必须在 /:id? 之前，否则会被当作算法 id。
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { name: 'builder', path: '/builder' },
    { name: 'algo', path: '/:id?' },
  ],
})

export default router
