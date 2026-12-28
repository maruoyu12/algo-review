<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as Blockly from 'blockly/core'
import { javascriptGenerator } from 'blockly/javascript'
import * as zhHans from 'blockly/msg/zh-hans'
import { EXAMPLES, builderTheme, buildToolbox, initBlocks } from './blocks'
import { runGenerated } from './runner'
import { useTheme } from '../composables/useTheme'
import CodeBlock from '../components/CodeBlock.vue'

Blockly.setLocale(zhHans)
initBlocks()

const router = useRouter()
const { theme } = useTheme()

const wsDiv = ref(null)
const jsCode = ref('')
const runResult = ref(null) // { ok, logs, error }
const hasBlocks = ref(false)
let ws = null
let resizeObserver = null
let regenTimer = null
let mediaQuery = null

const effectiveMode = computed(() => {
  if (theme.value === 'auto') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return theme.value
})

const regen = () => {
  if (!ws) return
  jsCode.value = javascriptGenerator.workspaceToCode(ws).trim()
  hasBlocks.value = ws.getAllBlocks(false).length > 0
}

const onRegenSoon = () => {
  clearTimeout(regenTimer)
  regenTimer = setTimeout(regen, 250)
}

const applyTheme = () => {
  ws?.setTheme(builderTheme(effectiveMode.value))
}

onMounted(() => {
  ws = Blockly.inject(wsDiv.value, {
    toolbox: buildToolbox(),
    theme: builderTheme(effectiveMode.value),
    renderer: 'zelos', // 圆润厚实的 Scratch 风格积木
    zoom: { controls: true, wheel: true, startScale: 0.9, minScale: 0.5, maxScale: 1.6 },
    move: { scrollbars: true, drag: true, wheel: true },
    trashcan: true,
    grid: { spacing: 25, length: 3, snapping: true },
  })
  ws.addChangeListener(onRegenSoon)
  resizeObserver = new ResizeObserver(() => Blockly.svgResize(ws))
  resizeObserver.observe(wsDiv.value)
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', applyTheme)
  applyTheme()
  regen()
})

onBeforeUnmount(() => {
  clearTimeout(regenTimer)
  mediaQuery?.removeEventListener('change', applyTheme)
  resizeObserver?.disconnect()
  ws?.dispose()
  ws = null
})

watch(effectiveMode, applyTheme)

const loadExample = (idx) => {
  const ex = EXAMPLES[idx]
  if (!ex || !ws) return
  try {
    ws.clear()
    ex.build(ws)
    regen()
    runResult.value = null
  } catch (e) {
    runResult.value = { ok: false, logs: [], error: `示例加载失败：${e?.message ?? e}` }
  }
}

const clearCanvas = () => {
  ws?.clear()
  regen()
  runResult.value = null
}

const run = () => {
  if (!jsCode.value) {
    runResult.value = { ok: false, logs: [], error: '画布是空的：从左侧积木盒拖几块积木，或先加载一个示例。' }
    return
  }
  runResult.value = runGenerated(jsCode.value)
}
</script>

<template>
  <div class="builder">
    <header class="builder__bar">
      <button
        class="iconbtn iconbtn--back"
        type="button"
        aria-label="返回复习"
        @click="router.push('/algo-review/')"
      >
        ←
      </button>
      <div class="builder__title">🧩 积木编程</div>
      <div class="builder__spacer"></div>
      <div class="builder__examples">
        <button v-for="(ex, i) in EXAMPLES" :key="ex.name" class="btn2" type="button" @click="loadExample(i)">
          {{ ex.name }}
        </button>
      </div>
      <button class="btn2" type="button" @click="clearCanvas">清空</button>
      <button class="builder__run" type="button" @click="run">▶ 运行</button>
    </header>

    <div class="builder__main">
      <div class="builder__wscol">
        <div ref="wsDiv" class="builder__ws"></div>
      </div>

      <aside class="builder__panel">
        <section class="panelcard">
          <div class="panelcard__title">生成的 JavaScript</div>
          <CodeBlock :code="jsCode || '// 从左侧拖积木到这里，代码会实时生成'" />
        </section>

        <section class="panelcard">
          <div class="panelcard__title">运行结果</div>
          <div v-if="!runResult" class="panelhint">点右上角「▶ 运行」看输出。</div>
          <div v-else-if="runResult.error" class="panelerror">{{ runResult.error }}</div>
          <pre
            v-else
            class="panelout"
          ><code>{{ runResult.logs.length ? runResult.logs.join('\n') : '（运行成功，没有打印内容）' }}</code></pre>
        </section>

        <section class="panelcard panelcard--muted">
          <div class="panelcard__title">怎么玩</div>
          <ul class="paneltips">
            <li>这里没有现成的算法块——用「控制 + 数组 + 数学逻辑」的原语自己把算法搭出来</li>
            <li>先载入一个示例（如冒泡排序：双重循环 + 比较 + 交换），看懂每块的作用再改它</li>
            <li>搭完套上「打印」积木，点「▶ 运行」验证你搭的算法对不对</li>
            <li>手机上建议横屏或回桌面体验拖拽</li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.builder {
  height: 100vh;
  height: 100svh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--text);
}
.builder__bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 92%, transparent);
  backdrop-filter: blur(10px);
  flex-wrap: wrap;
}
.builder__title {
  color: var(--text-h);
  font-weight: 750;
  white-space: nowrap;
}
.builder__spacer {
  flex: 1;
}
.builder__examples {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.btn2 {
  border-radius: 12px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 75%, var(--code-bg));
  color: var(--text-h);
  padding: 8px 12px;
  cursor: pointer;
  font-size: 13px;
}
.btn2:hover {
  border-color: var(--accent-border);
}
.builder__run {
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
  border-radius: 12px;
  padding: 8px 18px;
  cursor: pointer;
  font-weight: 700;
}
.builder__run:hover {
  border-color: var(--accent);
}

.builder__main {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 12px;
  padding: 12px;
}
.builder__wscol {
  min-width: 0;
  min-height: 0;
  display: flex;
}
.builder__ws {
  flex: 1;
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  background: var(--code-bg);
}

.builder__panel {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.panelcard {
  border: 1px solid var(--border);
  background: var(--panel);
  border-radius: 14px;
  padding: 11px;
}
.panelcard__title {
  font-size: 12px;
  letter-spacing: 0.2px;
  color: var(--muted);
  margin-bottom: 8px;
}
.panelcard--muted {
  background: color-mix(in srgb, var(--panel) 70%, var(--code-bg));
}
.panelhint {
  color: var(--muted);
  font-size: 13px;
}
.panelout {
  margin: 0;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--code-bg);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.6;
  min-height: 60px;
  max-height: 260px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: anywhere;
}
.panelerror {
  border: 1px solid color-mix(in srgb, #ef4444 50%, var(--border));
  background: color-mix(in srgb, #ef4444 10%, var(--panel));
  color: var(--text-h);
  border-radius: 12px;
  padding: 10px;
  font-size: 13px;
}
.paneltips {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

/* 移动端：单栏降级，画布给固定高度，面板在下 */
@media (max-width: 980px) {
  .builder {
    height: auto;
    min-height: 100vh;
    min-height: 100svh;
  }
  .builder__main {
    grid-template-columns: 1fr;
  }
  .builder__wscol {
    height: 340px;
  }
  .builder__panel {
    overflow-y: visible;
  }
}
</style>
