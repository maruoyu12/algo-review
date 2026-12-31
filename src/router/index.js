import { createRouter, createWebHashHistory } from 'vue-router'

// 用 hash 模式：GitHub Pages 对 history 模式的深层路径没有 SPA 回退，
// hash 路由刷新/分享都不会 404。
// 页面：
//   /welcome       入口选择（复习 / 积木）
//   /builder       积木编程（独立布局）
//   /:id?          算法复习（App.vue 壳，路由只同步当前算法 id）
// 注意顺序：/builder 必须在 /:id? 之前，否则会被当作算法 id。
// 页面实际由 App.vue 按 route.name 渲染（不用 <router-view>），这里放个空组件
// 只为满足 vue-router 的记录校验，避免开发期刷 “missing a component(s)” 警告。
const EmptyView = { name: 'EmptyView', render: () => null }

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { name: 'welcome', path: '/welcome', component: EmptyView },
    { name: 'builder', path: '/builder', component: EmptyView },
    { name: 'algo', path: '/:id?', component: EmptyView },
  ],
})

export default router
