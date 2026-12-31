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
  // 逐行互动模式（积木编程页用）：显示行号，高亮对应行，点击/悬停向父组件抛出事件
  interactive: { type: Boolean, default: false },
  highlightLines: { type: Array, default: () => [] },
  // 可选受控语言（v-model:lang）；不传时组件内部自己切换
  lang: { type: String, default: undefined },
})
const emit = defineEmits(['line-click', 'line-hover', 'update:lang'])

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

const innerLang = ref('js')
const activeLang = computed(() => {
  const ids = available.value.map((x) => x.id)
  if (props.lang && ids.includes(props.lang)) return props.lang
  return ids.includes(innerLang.value) ? innerLang.value : (ids[0] ?? 'js')
})
const setLang = (id) => {
  innerLang.value = id
  emit('update:lang', id)
}
watch(
  () => props.code,
  () => {
    const ids = available.value.map((x) => x.id)
    if (!ids.length) return
    const next = ids.includes(innerLang.value) ? innerLang.value : ids.includes('js') ? 'js' : ids[0]
    innerLang.value = next
    if (props.lang !== undefined && props.lang !== next) emit('update:lang', next)
  },
  { immediate: true },
)

const currentCode = computed(() => codeMap.value?.[activeLang.value] ?? '')

const escapeHtml = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const highlighted = computed(() => {
  const l = LANGS.find((x) => x.id === activeLang.value)
  if (!l) return escapeHtml(currentCode.value)
  try {
    return hljs.highlight(currentCode.value, { language: l.hl }).value
  } catch {
    return escapeHtml(currentCode.value)
  }
})

// 互动模式：逐行单独高亮，避免跨行 span 把行结构打散；只有当前是 JS 时允许点击/悬停联动
const canInteract = computed(() => props.interactive && activeLang.value === 'js')
const lineHtmls = computed(() => {
  if (!props.interactive) return []
  const l = LANGS.find((x) => x.id === activeLang.value)
  return currentCode.value.split('\n').map((line) => {
    if (!line) return ''
    try {
      return hljs.highlight(line, { language: l?.hl || 'javascript' }).value
    } catch {
      return escapeHtml(line)
    }
  })
})
const activeLineSet = computed(() => new Set(canInteract.value ? props.highlightLines || [] : []))

// 代码字号可调：本地记住选择，适合小朋友 / 投屏 / 视力不好的场景
const FONT_KEY = 'algo-review-codefont-v1'
const DEFAULT_FONT_SIZE = 13
const FONT_MIN = 11
const FONT_MAX = 20
const loadFontSize = () => {
  try {
    const n = Number(localStorage.getItem(FONT_KEY))
    if (Number.isFinite(n) && n >= FONT_MIN && n <= FONT_MAX) return Math.round(n)
  } catch {
    /* ignore */
  }
  return DEFAULT_FONT_SIZE
}
const codeFontSize = ref(loadFontSize())
const setFontSize = (n) => {
  const next = Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(n)))
  codeFontSize.value = next
  try {
    localStorage.setItem(FONT_KEY, String(next))
  } catch {
    /* ignore */
  }
}
const changeFont = (delta) => setFontSize(codeFontSize.value + delta)
const resetFont = () => setFontSize(DEFAULT_FONT_SIZE)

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
          :class="{ 'tab--active': l.id === activeLang }"
          @click="setLang(l.id)"
        >
          {{ l.label }}
        </button>
      </div>
      <div v-if="metaText && !interactive" class="code__meta">{{ metaText }}</div>
      <div class="code__font" role="group" aria-label="代码字号">
        <button
          class="code__fontbtn"
          type="button"
          aria-label="缩小代码字号"
          :disabled="codeFontSize <= FONT_MIN"
          @click="changeFont(-1)"
        >
          A-
        </button>
        <button
          class="code__fontbtn code__fontval"
          type="button"
          :aria-label="`当前代码字号 ${codeFontSize} 像素，点击恢复默认`"
          title="点击恢复默认 13px"
          @click="resetFont"
        >
          {{ codeFontSize }}
        </button>
        <button
          class="code__fontbtn"
          type="button"
          aria-label="放大代码字号"
          :disabled="codeFontSize >= FONT_MAX"
          @click="changeFont(1)"
        >
          A+
        </button>
      </div>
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
    <pre
      v-else
      class="code__pre"
      :class="{ 'code__pre--lines': interactive, 'code__pre--readonly': interactive && !canInteract }"
      :style="{ fontSize: codeFontSize + 'px' }"
    ><code
        v-if="interactive"
        class="hljs code__code--lines"
      ><span
          v-for="(html, i) in lineHtmls"
          :key="i"
          class="codeline"
          :class="{ 'codeline--active': activeLineSet.has(i), 'codeline--static': !canInteract }"
          :data-line="i"
          @click="canInteract && emit('line-click', i)"
          @mouseenter="canInteract && emit('line-hover', i)"
          @mouseleave="canInteract && emit('line-hover', -1)"
        ><span class="codeline__no" aria-hidden="true">{{ i + 1 }}</span><span class="codeline__text" v-html="html || ' '"></span
        ></span></code><code v-else class="hljs" v-html="highlighted"></code></pre>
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
.code__font {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 2px;
}
.code__fontbtn {
  min-width: 24px;
  height: 24px;
  padding: 0 5px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
}
.code__fontbtn:hover:not(:disabled) {
  border-color: var(--accent-border);
  background: var(--accent-bg);
}
.code__fontbtn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.code__fontval {
  min-width: 28px;
  border-style: dashed;
  color: var(--muted);
  font-family: inherit;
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
.code__pre--lines {
  padding: 8px 0;
}
.code__code--lines {
  display: block;
}
.codeline {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 1px 12px 1px 6px;
  border-left: 3px solid transparent;
  cursor: pointer;
  transition:
    background 0.12s ease,
    border-color 0.12s ease;
}
.codeline:hover {
  background: color-mix(in srgb, var(--accent-bg) 55%, transparent);
}
.codeline--active {
  background: color-mix(in srgb, var(--accent-bg) 88%, #ffd7a8 12%);
  border-left-color: var(--accent);
}
.codeline--static {
  cursor: default;
}
.codeline--static:hover {
  background: transparent;
}
.codeline__no {
  flex: 0 0 18px;
  text-align: right;
  color: var(--muted);
  font-size: 0.8em;
  line-height: 1.5;
  opacity: 0.85;
  user-select: none;
}
.codeline__text {
  flex: 1 1 auto;
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.5;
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
