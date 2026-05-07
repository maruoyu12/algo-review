import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

function showFatal(err) {
  const el = document.querySelector('#app')
  if (!el) return
  const msg = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack ?? ''}` : String(err)
  el.innerHTML = `<pre style="white-space:pre-wrap;padding:16px;border:1px solid #ef4444;border-radius:12px;background:#111827;color:#f9fafb;font-family:ui-monospace,Consolas,monospace;">启动失败：\n${escapeHtml(
    msg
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

try {
  createApp(App).mount('#app')
} catch (e) {
  showFatal(e)
}

window.addEventListener('error', (ev) => {
  // 只要出现全局错误，就在页面上显示出来，避免“白屏无信息”
  showFatal(ev.error ?? ev.message)
})

window.addEventListener('unhandledrejection', (ev) => {
  showFatal(ev.reason)
})
