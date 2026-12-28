import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'

function showFatal(err) {
  const el = document.querySelector('#app')
  if (!el) return
  const msg = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack ?? ''}` : String(err)
  el.innerHTML = `<pre style="white-space:pre-wrap;padding:16px;border:1px solid #ef4444;border-radius:12px;background:#111827;color:#f9fafb;font-family:ui-monospace,Consolas,monospace;">启动失败：\n${escapeHtml(
    msg,
  )}</pre>`
}

function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

// 启动阶段的错误才用“整页错误面板”：此时应用还没挂上，用户什么都看不到，
// 必须给出完整信息（含堆栈）避免无信息的白屏。
let mounted = false
try {
  const app = createApp(App)
  app.use(router)
  // 挂载成功后，运行期错误不再覆盖整个页面，只提示到控制台，
  // 让用户可以继续使用应用的其他部分。
  app.config.errorHandler = (err, _instance, info) => {
    console.error('[algo-review] 运行期错误：', err, `\n（触发于 ${info}）`)
  }
  app.mount('#app')
  mounted = true
} catch (e) {
  showFatal(e)
}

window.addEventListener('error', (ev) => {
  if (!mounted) showFatal(ev.error ?? ev.message)
  else console.error('[algo-review] 全局错误：', ev.error ?? ev.message)
})

window.addEventListener('unhandledrejection', (ev) => {
  if (!mounted) showFatal(ev.reason)
  else console.error('[algo-review] 未处理的 Promise 拒绝：', ev.reason)
})
