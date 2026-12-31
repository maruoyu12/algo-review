<script setup>
import { computed, ref, watch } from 'vue'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import python from 'highlight.js/lib/languages/python'
import cLang from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import java from 'highlight.js/lib/languages/java'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('python', python)
hljs.registerLanguage('c', cLang)
hljs.registerLanguage('cpp', cpp)
hljs.registerLanguage('java', java)

const props = defineProps({
  // 兼容旧格式：string（默认 JS）
  // 新格式：{ js, python, c, cpp, java }
  code: { type: [String, Object], required: true },
})

const LANGS = [
  { id: 'js', label: 'JS', hl: 'javascript' },
  { id: 'python', label: 'Python', hl: 'python' },
  { id: 'c', label: 'C', hl: 'c' },
  { id: 'cpp', label: 'C++', hl: 'cpp' },
  { id: 'java', label: 'Java', hl: 'java' },
]

const codeMap = computed(() => {
  if (typeof props.code === 'string') return { js: props.code }
  if (props.code && typeof props.code === 'object') return props.code
  return { js: '' }
})

const available = computed(() =>
  LANGS.filter((l) => typeof codeMap.value?.[l.id] === 'string' && codeMap.value[l.id].trim()),
)
const missing = computed(() => LANGS.filter((l) => !available.value.some((a) => a.id === l.id)))
const metaText = computed(() => {
  const a = available.value.map((x) => x.label).join(' / ')
  const m = missing.value.map((x) => x.label).join(' / ')
  if (!a) return ''
  if (!m) return `已提供：${a}`
  return `已提供：${a}（其余语言暂无实现）`
})

const lang = ref('js')
watch(
  () => props.code,
  () => {
    const ids = available.value.map((x) => x.id)
    lang.value = ids.includes('js') ? 'js' : (ids[0] ?? 'js')
  },
  { immediate: true },
)

const currentCode = computed(() => codeMap.value?.[lang.value] ?? '')

const escapeHtml = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const highlighted = computed(() => {
  const l = LANGS.find((x) => x.id === lang.value)
  if (!l) return escapeHtml(currentCode.value)
  try {
    return hljs.highlight(currentCode.value, { language: l.hl }).value
  } catch {
    return escapeHtml(currentCode.value)
  }
})

// 复制反馈：ok / fail 状态短暂显示在按钮上
const copyState = ref('')
let copyTimer = null
const copy = async () => {
  const text = currentCode.value
  let ok = false
  try {
    await navigator.clipboard.writeText(text)
    ok = true
  } catch {
    // 非 https / 权限拒绝时回退到隐藏 textarea 方案
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      ok = document.execCommand('copy')
      ta.remove()
    } catch {
      ok = false
    }
  }
  copyState.value = ok ? 'ok' : 'fail'
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => (copyState.value = ''), 1500)
}
</script>

<template>
  <div class="code">
    <div class="code__top">
      <div class="code__label">代码</div>
      <div v-if="available.length" class="code__tabs" role="tablist" aria-label="选择语言">
        <button
          v-for="l in available"
          :key="l.id"
          class="tab"
          type="button"
          :class="{ 'tab--active': l.id === lang }"
          @click="lang = l.id"
        >
          {{ l.label }}
        </button>
      </div>
      <div v-if="metaText" class="code__meta">{{ metaText }}</div>
      <button
        class="code__btn"
        :class="{ 'code__btn--ok': copyState === 'ok' }"
        type="button"
        :disabled="!String(currentCode).trim()"
        @click="copy"
      >
        {{ copyState === 'ok' ? '已复制 ✓' : copyState === 'fail' ? '复制失败' : '复制' }}
      </button>
    </div>
    <div v-if="!available.length" class="code__empty">
      这条算法目前只收录了 JS 运行版本或暂未补全多语言代码。
    </div>
    <pre v-else class="code__pre"><code class="hljs" v-html="highlighted"></code></pre>
  </div>
</template>

<style scoped>
.code {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--code-bg);
}
.code__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--code-bg) 80%, var(--panel));
}
.code__label {
  color: var(--muted);
  font-size: 12px;
  letter-spacing: 0.2px;
}
.code__meta {
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.code__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
}
.tab {
  font-size: 12px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  border-radius: 999px;
  padding: 5px 9px;
  cursor: pointer;
}
.tab:hover {
  border-color: var(--accent-border);
}
.tab--active {
  border-color: var(--accent);
  background: var(--accent-bg);
}
.code__btn {
  font-size: 12px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  border-radius: 10px;
  padding: 6px 10px;
  cursor: pointer;
}
.code__btn:hover {
  border-color: var(--accent-border);
}
.code__btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.code__empty {
  padding: 12px;
  color: var(--muted);
  font-size: 13px;
}
.code__pre {
  margin: 0;
  padding: 12px;
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.5;
  overflow-y: auto;
  /* 长行自动换行，不做横向滚动（横向滚动看起来像被截断） */
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: anywhere;
}
</style>

<style scoped>
@media (max-width: 980px) {
  .tab {
    padding: 7px 12px;
  }
  .code__btn {
    padding: 8px 12px;
  }
}
</style>
