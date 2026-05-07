<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  // 兼容旧格式：string（默认 JS）
  // 新格式：{ js, python, c, cpp, java }
  code: { type: [String, Object], required: true },
})

const LANGS = [
  { id: 'js', label: 'JS' },
  { id: 'python', label: 'Python' },
  { id: 'c', label: 'C' },
  { id: 'cpp', label: 'C++' },
  { id: 'java', label: 'Java' },
]

const codeMap = computed(() => {
  if (typeof props.code === 'string') return { js: props.code }
  if (props.code && typeof props.code === 'object') return props.code
  return { js: '' }
})

const available = computed(() => LANGS.filter((l) => typeof codeMap.value?.[l.id] === 'string' && codeMap.value[l.id].trim()))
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
    lang.value = ids.includes('js') ? 'js' : ids[0] ?? 'js'
  },
  { immediate: true }
)

const currentCode = computed(() => codeMap.value?.[lang.value] ?? '')

const copy = async () => {
  await navigator.clipboard.writeText(currentCode.value)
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
      <button class="code__btn" type="button" :disabled="!String(currentCode).trim()" @click="copy">复制</button>
    </div>
    <div v-if="!available.length" class="code__empty">
      这条算法目前只收录了 JS 运行版本或暂未补全多语言代码。
    </div>
    <pre v-else class="code__pre"><code>{{ currentCode }}</code></pre>
  </div>
</template>

<style scoped>
.code {
  border: 1px solid var(--border);
  border-radius: 14px;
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
  overflow: auto;
}
</style>

