<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  buildTrace,
  defaultSpeedMsFor,
  normalizeSpeedMs,
  hasVisualizer,
  VISUALIZERS,
} from '../logic/visualizers'
import { friendlyJsonError } from '../logic/input-guard'
import { buildPredictions } from './predictions'

const props = defineProps({
  algoId: { type: String, required: true },
  inputText: { type: String, required: true },
})

const errorText = ref('')
const parseHint = ref('')
const trace = ref({ view: 'none', title: '', steps: [] })

const idx = ref(0)
const playing = ref(false)
const speedMs = ref(600)
let timer = null
let debounceTimer = null

// 「先猜一猜」：到达预测点时暂停播放，先让用户猜下一步，再继续
const resolvedQuizzes = ref(new Set())
const dismissedQuizzes = ref(new Set())
const wrongPicks = ref(new Set())
const wrongHint = ref('')
const quizSolved = ref(false)
const quizSuccess = ref('')
let resumeAfterQuiz = false

const canPlay = computed(() => (trace.value.steps?.length ?? 0) > 1)
const step = computed(() => trace.value.steps?.[idx.value] ?? null)
const total = computed(() => trace.value.steps?.length ?? 0)
const progressText = computed(() => (total.value ? `${idx.value + 1} / ${total.value}` : '0 / 0'))
const supportedCount = computed(() => Object.keys(VISUALIZERS).length)
const barsDense = computed(() => (step.value?.arr?.length ?? 0) > 40)
const checkpoints = computed(() => buildPredictions(props.algoId, trace.value))
const activeQuiz = computed(() => {
  if (!checkpoints.value.length) return null
  return (
    checkpoints.value.find(
      (cp) =>
        cp.at === idx.value && !resolvedQuizzes.value.has(cp.id) && !dismissedQuizzes.value.has(cp.id),
    ) ?? null
  )
})

const resetQuizState = () => {
  resolvedQuizzes.value = new Set()
  dismissedQuizzes.value = new Set()
  wrongPicks.value = new Set()
  wrongHint.value = ''
  quizSolved.value = false
  quizSuccess.value = ''
  resumeAfterQuiz = false
}

watch(
  () => activeQuiz.value?.id ?? '',
  (id) => {
    wrongPicks.value = new Set()
    wrongHint.value = ''
    quizSolved.value = false
    quizSuccess.value = ''
    if (id) {
      if (playing.value) resumeAfterQuiz = true
      playing.value = false
      stopTimer()
    }
  },
)

const answerQuiz = (cp, optionIndex) => {
  if (quizSolved.value) return
  const opt = cp.options[optionIndex]
  if (!opt) return
  if (opt.ok) {
    quizSolved.value = true
    quizSuccess.value = cp.success
    wrongHint.value = ''
  } else {
    wrongPicks.value = new Set([...wrongPicks.value, optionIndex])
    wrongHint.value = cp.hint
  }
}

const continueQuiz = (cp) => {
  if (!quizSolved.value) return
  const shouldResume = resumeAfterQuiz
  resumeAfterQuiz = false
  resolvedQuizzes.value = new Set([...resolvedQuizzes.value, cp.id])
  idx.value = Math.min(total.value - 1, cp.at + 1)
  if (shouldResume) playing.value = true
}

const skipQuiz = (cp) => {
  const shouldResume = resumeAfterQuiz
  resumeAfterQuiz = false
  dismissedQuizzes.value = new Set([...dismissedQuizzes.value, cp.id])
  idx.value = Math.min(total.value - 1, cp.at + 1)
  if (shouldResume) playing.value = true
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

const buildFromText = (text) => {
  errorText.value = ''
  parseHint.value = ''
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (e) {
    // 输入打到一半是常态：保留上一次成功的演示，只给一条轻提示
    if (hasVisualizer(props.algoId)) {
      parseHint.value = `输入还不是合法 JSON，先保留上一次演示。${friendlyJsonError(e, text)}`
    }
    return
  }
  try {
    const t = buildTrace(props.algoId, parsed)
    trace.value = t
    speedMs.value = defaultSpeedMsFor(props.algoId)
    resetQuizState()
  } catch (e) {
    trace.value = { view: 'none', title: '无法生成演示', steps: [] }
    errorText.value = e instanceof Error ? e.message : String(e)
    resetQuizState()
  }
}

const rebuild = () => {
  playing.value = false
  stopTimer()
  idx.value = 0
  buildFromText(props.inputText)
}

// 切换算法：立即重建；输入文本变化：300ms 防抖后重建
watch(() => props.algoId, rebuild)
watch(
  () => props.inputText,
  () => {
    playing.value = false
    stopTimer()
    idx.value = 0
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => buildFromText(props.inputText), 300)
  },
  { immediate: true },
)

const toggle = () => {
  if (!canPlay.value) return
  // 停在预测点时先答题，不直接继续播放
  if (activeQuiz.value) return
  playing.value = !playing.value
}

const prev = () => {
  playing.value = false
  stopTimer()
  resumeAfterQuiz = false
  idx.value = Math.max(0, idx.value - 1)
}

const next = () => {
  playing.value = false
  stopTimer()
  resumeAfterQuiz = false
  const q = activeQuiz.value
  if (q) dismissedQuizzes.value = new Set([...dismissedQuizzes.value, q.id])
  idx.value = Math.min(total.value - 1, idx.value + 1)
}

const reset = () => {
  playing.value = false
  stopTimer()
  resumeAfterQuiz = false
  idx.value = 0
}

// 进度拖动条：拖动即暂停并跳步
const onScrub = (e) => {
  playing.value = false
  stopTimer()
  resumeAfterQuiz = false
  idx.value = Number(e.target.value)
}

// 键盘快捷键：← → 单步，空格播放/暂停（输入框聚焦时不抢按键）
const onKey = (e) => {
  const tag = e.target?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return
  if (e.key === 'ArrowLeft') {
    prev()
    e.preventDefault()
  } else if (e.key === 'ArrowRight') {
    next()
    e.preventDefault()
  } else if (e.key === ' ') {
    toggle()
    e.preventDefault()
  }
}
onMounted(() => window.addEventListener('keydown', onKey))

watch(
  () => playing.value,
  (p) => {
    stopTimer()
    if (!p || !canPlay.value) return
    timer = setInterval(() => {
      if (idx.value >= total.value - 1) {
        playing.value = false
        stopTimer()
        return
      }
      idx.value++
    }, normalizeSpeedMs(speedMs.value))
  },
)

onBeforeUnmount(() => {
  stopTimer()
  clearTimeout(debounceTimer)
  window.removeEventListener('keydown', onKey)
})

// ---- 变化高亮：与上一步逐格对比，值变了的格子闪一下，让“这一步发生了什么”一眼可见 ----
const changedSet = computed(() => {
  const i = idx.value
  if (i <= 0) return null
  const prev = trace.value.steps[i - 1]
  const cur = trace.value.steps[i]
  if (!prev || !cur) return null
  const s = new Set()
  if (Array.isArray(cur.arr) && Array.isArray(prev.arr)) {
    cur.arr.forEach((v, k) => {
      if (String(v) !== String(prev.arr[k])) s.add(`a${k}`)
    })
  }
  if (Array.isArray(cur.row) && Array.isArray(prev.row)) {
    cur.row.forEach((v, k) => {
      if (String(v) !== String(prev.row[k])) s.add(`r${k}`)
    })
  }
  if (Array.isArray(cur.rows) && Array.isArray(prev.rows)) {
    cur.rows.forEach((row, ri) =>
      (row ?? []).forEach((c, k) => {
        if (c?.t !== prev.rows[ri]?.[k]?.t) s.add(`${ri}:${k}`)
      }),
    )
  }
  return s
})
const isChanged = (key) => changedSet.value?.has(key) ?? false

// ---- 渲染辅助 ----
const MARK_CLASS = {
  i: 'mk-green',
  j: 'mk-orange',
  a: 'mk-green',
  b: 'mk-orange',
  cmp: 'mk-orange',
  pivot: 'mk-purple',
  mid: 'mk-purple',
  key: 'mk-accent',
  min: 'mk-blue',
  write: 'mk-green',
  cur: 'mk-accent',
  relax: 'mk-orange',
  done: 'mk-done',
  heapEnd: 'mk-done',
  l: 'mk-green',
  r: 'mk-orange',
}
const markClassOf = (k) => {
  const marks = step.value?.marks ?? {}
  return Object.entries(marks)
    .filter(([, v]) => v === k)
    .map(([name]) => MARK_CLASS[name] ?? 'mk-accent')
    .slice(0, 2)
    .join(' ')
}
const isOutOfRange = (k) => {
  const range = step.value?.range
  if (!range) return false
  return k < range[0] || k > range[1]
}

const kvEntries = computed(() => Object.entries(step.value?.kv ?? {}))

const barHeight = (x) => {
  const arr = step.value?.arr ?? []
  const maxAbs = Math.max(1, ...arr.map((v) => Math.abs(Number(v)) || 0))
  return Math.max(12, Math.round((Math.abs(Number(x)) / maxAbs) * 110))
}

// chips 有 labels 时（如 Dijkstra 的节点名）：值为主文本，节点名为角标
const cellSub = (k) => (trace.value.labels ? String(trace.value.labels[k]) : null)

// rows 视图：单元格种类 → 样式类
const ROW_KIND = {
  acc: 'mcell--ti',
  g: 'mk-green',
  o: 'mk-orange',
  p: 'mk-purple',
  mut: 'mcell--lps',
  done: 'mk-done',
}
const rowCellClass = (c, r, k) => [ROW_KIND[c?.k] ?? '', isChanged(`${r}:${k}`) ? 'chg' : '']
</script>

<template>
  <div class="viz">
    <div class="viz__top">
      <div class="viz__title">{{ trace.title || '动态演示' }}</div>
      <div class="viz__meta">{{ progressText }}</div>
    </div>

    <div class="viz__controls">
      <button class="btn2" type="button" :disabled="!canPlay" @click="toggle">
        {{ playing ? '暂停' : '播放' }}
      </button>
      <button class="btn2" type="button" :disabled="total === 0 || idx === 0" @click="prev">上一步</button>
      <button class="btn2" type="button" :disabled="total === 0 || idx >= total - 1" @click="next">
        下一步
      </button>
      <button class="btn2" type="button" :disabled="total === 0" @click="reset">重置</button>

      <label class="speed">
        <span class="speed__k">速度</span>
        <input v-model.number="speedMs" class="speed__range" type="range" min="60" max="2000" step="20" />
        <span class="speed__v">{{ normalizeSpeedMs(speedMs) }}ms</span>
      </label>
    </div>

    <div v-if="errorText" class="viz__error">{{ errorText }}</div>
    <div v-else-if="parseHint" class="viz__hint">{{ parseHint }}</div>

    <input
      v-if="total > 1"
      class="scrub"
      type="range"
      min="0"
      :max="total - 1"
      step="1"
      :value="idx"
      aria-label="演示进度"
      @input="onScrub"
    />

    <!-- 先猜一猜：关键步骤先停下来让用户预测，答对/跳过后再继续 -->
    <div v-if="activeQuiz" class="guess" role="group" aria-label="先猜一猜">
      <div class="guess__top">
        <span class="guess__tag">🤔 先猜一猜</span>
        <span class="guess__topic">{{ activeQuiz.tag }}</span>
      </div>
      <div class="guess__q">{{ activeQuiz.prompt }}</div>
      <div class="guess__opts">
        <button
          v-for="(opt, oi) in activeQuiz.options"
          :key="oi"
          class="guess__opt"
          :class="{
            'guess__opt--wrong': wrongPicks.has(oi),
            'guess__opt--right': quizSolved && opt.ok,
          }"
          type="button"
          :disabled="quizSolved || wrongPicks.has(oi)"
          @click="answerQuiz(activeQuiz, oi)"
        >
          <span class="guess__mark" aria-hidden="true">
            {{ quizSolved && opt.ok ? '✅' : wrongPicks.has(oi) ? '❌' : '○' }}
          </span>
          {{ opt.text }}
        </button>
      </div>
      <div v-if="wrongHint && !quizSolved" class="guess__hint" role="status">
        💡 {{ wrongHint }}（再想一想，或点下面「跳过」直接看下一步）
      </div>
      <div v-if="quizSolved" class="guess__ok" role="status">
        <span>✅ {{ quizSuccess }}</span>
        <button class="btn2 guess__next" type="button" @click="continueQuiz(activeQuiz)">
          继续 →
        </button>
      </div>
      <div class="guess__foot">
        <button class="guess__skip" type="button" @click="skipQuiz(activeQuiz)">
          跳过，直接看下一步
        </button>
      </div>
    </div>

    <div v-if="trace.view === 'none'" class="viz__empty">
      <div>这个算法暂时没有动态演示。</div>
      <div class="viz__emptySub">
        已支持 {{ supportedCount }} 种（全部条目）：六种排序 / 查找 / 双指针 / 栈队列 / 哈希 / 数学 / DP / 图
        / 并查集
      </div>
    </div>

    <div v-else class="viz__stage">
      <div class="note">{{ step?.note }}</div>

      <!-- 数组型：柱条 / 色块 -->
      <div v-if="trace.view === 'array'" class="row">
        <div v-if="trace.variant === 'bars'" class="bars" :class="{ 'bars--dense': barsDense }">
          <div
            v-for="(x, k) in step.arr"
            :key="k"
            class="bar"
            :class="[markClassOf(k), { 'cell--out': isOutOfRange(k), chg: isChanged(`a${k}`) }]"
            :style="{ height: `${barHeight(x)}px` }"
          >
            <span class="bar__v">{{ x }}</span>
          </div>
        </div>
        <div v-else class="chips">
          <div
            v-for="(x, k) in step.arr"
            :key="k"
            class="chip"
            :class="[markClassOf(k), { 'cell--out': isOutOfRange(k), chg: isChanged(`a${k}`) }]"
          >
            <span v-if="cellSub(k)" class="chip__sub">{{ cellSub(k) }}</span>
            <span>{{ x }}</span>
          </div>
        </div>

        <div v-if="kvEntries.length" class="kv">
          <div v-for="[k, v] in kvEntries" :key="k" class="kv__line">
            <span class="kv__k">{{ k }}</span><span class="kv__v">{{ v }}</span>
          </div>
        </div>
      </div>

      <!-- dp 表型 -->
      <div v-else-if="trace.view === 'dp'" class="row">
        <div class="dp">
          <div class="dp__row dp__row--head">
            <div class="dp__corner">{{ trace.static?.rowLabel }}</div>
            <div
              v-for="(c, k) in trace.static?.cols ?? []"
              :key="k"
              class="dp__cell dp__cell--col"
              :class="{ 'dp__cell--active': k === step.active }"
            >
              {{ c }}
            </div>
          </div>
          <div class="dp__row">
            <div class="dp__corner">{{ trace.static?.rowLabel }}</div>
            <div
              v-for="(v, k) in step.row"
              :key="k"
              class="dp__cell"
              :class="{ 'dp__cell--active': k === step.active, chg: isChanged(`r${k}`) }"
            >
              {{ v }}
            </div>
          </div>
        </div>

        <div v-if="kvEntries.length" class="kv">
          <div v-for="[k, v] in kvEntries" :key="k" class="kv__line">
            <span class="kv__k">{{ k }}</span><span class="kv__v">{{ v }}</span>
          </div>
        </div>
      </div>

      <!-- 字符串匹配型 -->
      <div v-else-if="trace.view === 'match'" class="matchwrap">
        <div class="mline">
          <span class="mline__k">text</span>
          <span
            v-for="(c, k) in trace.static?.text ?? []"
            :key="`t${k}`"
            class="mcell"
            :class="{ 'mcell--ti': k === step.ti }"
            >{{ c }}</span
          >
        </div>
        <div class="mline">
          <span class="mline__k">pattern</span>
          <span
            v-for="(c, k) in trace.static?.pattern ?? []"
            :key="`p${k}`"
            class="mcell"
            :class="{ 'mcell--pj': k === step.pj }"
            >{{ c }}</span
          >
        </div>
        <div class="mline">
          <span class="mline__k">lps</span>
          <span
            v-for="(v, k) in trace.static?.lps ?? []"
            :key="`l${k}`"
            class="mcell mcell--lps"
            :class="{ 'mcell--on': k < step.lpsK }"
            >{{ v }}</span
          >
        </div>

        <div v-if="kvEntries.length" class="kv kv--wide">
          <div v-for="[k, v] in kvEntries" :key="k" class="kv__line">
            <span class="kv__k">{{ k }}</span><span class="kv__v">{{ v }}</span>
          </div>
        </div>
      </div>

      <!-- 多行单元格型（栈/队列/图遍历/哈希表/拓扑等） -->
      <div v-else-if="trace.view === 'rows'" class="matchwrap">
        <div v-for="(row, r) in step.rows ?? []" :key="r" class="mline">
          <span class="mline__k">{{ trace.static?.rows?.[r] ?? r }}</span>
          <span v-if="!row.length" class="mcell mcell--empty">空</span>
          <span v-for="(c, k) in row" :key="k" class="mcell" :class="rowCellClass(c, r, k)">{{ c?.t }}</span>
        </div>

        <div v-if="kvEntries.length" class="kv kv--wide">
          <div v-for="[k, v] in kvEntries" :key="k" class="kv__line">
            <span class="kv__k">{{ k }}</span><span class="kv__v">{{ v }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.viz {
  border: 1px solid var(--border);
  background: var(--panel);
  border-radius: 14px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1 1 auto;
  min-height: 300px;
  /* 容器查询基准：按演示卡片自身宽度切换布局 */
  container-type: inline-size;
}
.viz__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.viz__title {
  font-size: 12px;
  letter-spacing: 0.2px;
  color: var(--muted);
}
.viz__meta {
  font-size: 12px;
  color: var(--muted);
}
.viz__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.btn2 {
  border-radius: 12px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 75%, var(--code-bg));
  color: var(--text-h);
  padding: 7px 10px;
  cursor: pointer;
  font-size: 12px;
}
.btn2:hover {
  border-color: var(--accent-border);
}
.btn2:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.scrub {
  width: 100%;
  accent-color: var(--accent);
  cursor: pointer;
}
.chg {
  animation: chg-pulse 0.6s ease;
}
@keyframes chg-pulse {
  0% {
    box-shadow: 0 0 0 6px color-mix(in srgb, var(--accent) 35%, transparent);
    background: color-mix(in srgb, var(--accent) 30%, var(--panel));
  }
}
.speed {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 6px 10px;
  background: color-mix(in srgb, var(--panel) 70%, var(--code-bg));
}
.speed__k {
  color: var(--muted);
  font-size: 12px;
}
.speed__range {
  width: 140px;
}
.speed__v {
  font-size: 12px;
  color: var(--text-h);
  min-width: 56px;
  text-align: right;
}

.viz__error {
  border: 1px solid color-mix(in srgb, #ef4444 50%, var(--border));
  background: color-mix(in srgb, #ef4444 10%, var(--panel));
  color: var(--text-h);
  border-radius: 12px;
  padding: 10px;
  font-size: 13px;
}
.viz__hint {
  border: 1px dashed color-mix(in srgb, #f59e0b 45%, var(--border));
  background: color-mix(in srgb, #f59e0b 8%, var(--panel));
  color: var(--muted);
  border-radius: 12px;
  padding: 8px 10px;
  font-size: 12px;
}
.viz__empty {
  border: 1px dashed var(--border);
  border-radius: 12px;
  padding: 12px;
  color: var(--muted);
}
.viz__emptySub {
  margin-top: 6px;
  font-size: 12px;
  color: var(--muted);
}

.viz__stage {
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--code-bg);
  padding: 10px;
  /* 阶段区高度固定区间 + 内部滚动：播放时行数变化不再牵动卡片/整行高度（防抖动） */
  min-height: 260px;
  max-height: 380px;
  overflow-y: auto;
}

/* 「先猜一猜」小卡片 */
.guess {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border: 1.5px dashed var(--accent-border);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--accent-bg) 62%, var(--panel));
}
.guess__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.guess__tag {
  font-size: 12px;
  font-weight: 750;
  color: var(--text-h);
  letter-spacing: 0.2px;
}
.guess__topic {
  font-size: 11px;
  color: var(--muted);
}
.guess__q {
  font-size: 13.5px;
  line-height: 1.55;
  font-weight: 600;
  color: var(--text-h);
}
.guess__opts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.guess__opt {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: var(--control-h-sm);
  padding: 7px 11px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--panel);
  color: var(--text-h);
  font-size: var(--fs-sm);
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.guess__opt:hover:not(:disabled) {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent-bg) 50%, var(--panel));
}
.guess__opt:disabled {
  cursor: default;
}
.guess__mark {
  flex: 0 0 auto;
  font-size: 12px;
}
.guess__opt--wrong {
  opacity: 0.62;
  border-color: color-mix(in srgb, #ef4444 45%, var(--border));
  text-decoration: line-through;
}
.guess__opt--right {
  border-color: color-mix(in srgb, #22c55e 65%, var(--border));
  background: color-mix(in srgb, #22c55e 13%, var(--panel));
  font-weight: 650;
}
.guess__hint {
  padding: 7px 9px;
  border-radius: var(--radius-xs);
  background: color-mix(in srgb, #f59e0b 11%, var(--panel));
  color: var(--text-h);
  font-size: 12px;
  line-height: 1.55;
}
.guess__ok {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 7px 9px;
  border-radius: var(--radius-xs);
  background: color-mix(in srgb, #22c55e 12%, var(--panel));
  color: var(--text-h);
  font-size: 12px;
  line-height: 1.5;
}
.guess__next {
  padding: 5px 11px;
  font-size: 12px;
}
.guess__foot {
  display: flex;
  justify-content: flex-end;
}
.guess__skip {
  border: none;
  background: transparent;
  padding: 3px 2px;
  color: var(--muted);
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}
.guess__skip:hover {
  color: var(--text-h);
}
.note {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 10px;
  min-height: 2.4em;
}
.row {
  display: grid;
  grid-template-columns: 1fr 170px;
  gap: 12px;
  align-items: start;
}
/* 演示卡片宽度不足时，kv 面板换到下方 */
@container (max-width: 560px) {
  .row {
    grid-template-columns: 1fr;
  }
  .viz__stage {
    min-height: 220px;
    max-height: 300px;
  }
  /* 窄容器：dp 列头/数值缩字号，尽量不出现横向滚动 */
  .dp__cell {
    font-size: 10px;
    min-width: 18px;
    min-height: 26px;
  }
  .dp__cell--col {
    font-size: 10px;
  }
  .dp__corner {
    flex-basis: 22px;
    min-width: 22px;
    font-size: 10px;
  }
}
@media (max-width: 980px) {
  .row {
    grid-template-columns: 1fr;
  }
  .speed {
    margin-left: 0;
    width: 100%;
    justify-content: space-between;
  }
}

/* 元素标记色 */
.mk-green {
  border-color: color-mix(in srgb, #22c55e 60%, var(--border)) !important;
  box-shadow: 0 0 0 3px color-mix(in srgb, #22c55e 12%, transparent);
}
.mk-orange {
  border-color: color-mix(in srgb, #f97316 60%, var(--border)) !important;
  box-shadow: 0 0 0 3px color-mix(in srgb, #f97316 12%, transparent);
}
.mk-purple {
  border-color: color-mix(in srgb, var(--accent) 70%, var(--border)) !important;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}
.mk-blue {
  border-color: color-mix(in srgb, #3b82f6 60%, var(--border)) !important;
  box-shadow: 0 0 0 3px color-mix(in srgb, #3b82f6 12%, transparent);
}
.mk-accent {
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}
.mk-done {
  border-color: color-mix(in srgb, var(--muted) 55%, var(--border)) !important;
  background: color-mix(in srgb, var(--muted) 12%, transparent);
}
.cell--out {
  opacity: 0.35;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip {
  min-width: 42px;
  text-align: center;
  padding: 8px 10px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 65%, var(--code-bg));
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.chip__sub {
  font-size: 10px;
  color: var(--muted);
  margin-bottom: 2px;
}

.kv {
  border: 1px solid var(--border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--panel) 75%, var(--code-bg));
  padding: 10px;
  color: var(--text-h);
  font-size: 12px;
  align-self: start;
}
.kv--wide {
  margin-top: 12px;
}
.kv__line {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 3px 0;
}
.kv__k {
  color: var(--muted);
}
.kv__v {
  font-family: var(--mono);
  text-align: right;
  word-break: break-all;
}

.bars {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  min-height: 140px;
  padding: 4px 2px;
}
.bar {
  flex: 1 1 0;
  min-width: 5px;
  max-width: 46px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 70%, var(--accent-bg));
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 4px 0;
  transition:
    height 0.12s ease,
    border-color 0.12s ease;
}
.bars--dense .bar__v {
  display: none;
}
.bar__v {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--text-h);
}

/* dp 表：所有列等宽弹性收缩，窄容器也放得下（表头/数据同宽永远对齐），
   只有列数实在太多时才允许横向滚动兜底 */
.dp {
  overflow-x: auto;
}
.dp__row {
  display: flex;
  gap: 4px;
  margin-bottom: 4px;
}
.dp__corner {
  flex: 0 0 30px;
  min-width: 30px;
  font-size: 11px;
  color: var(--muted);
  display: flex;
  align-items: center;
  justify-content: center;
}
.dp__cell {
  flex: 1 1 0;
  min-width: 24px;
  min-height: 30px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel) 65%, var(--code-bg));
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.dp__cell--col {
  background: color-mix(in srgb, var(--panel) 40%, var(--code-bg));
  color: var(--muted);
  font-size: 11px;
  min-height: 26px;
}
.dp__cell--active {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}

/* 字符串 / 拓扑 行 */
.matchwrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.mline__k {
  min-width: 56px;
  font-size: 11px;
  color: var(--muted);
  font-family: var(--mono);
}
.mcell {
  min-width: 26px;
  padding: 5px 7px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel) 65%, var(--code-bg));
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 12px;
  text-align: center;
}
.mcell--ti {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}
.mcell--pj {
  border-color: color-mix(in srgb, #f97316 60%, var(--border));
  box-shadow: 0 0 0 3px color-mix(in srgb, #f97316 12%, transparent);
}
.mcell--queue {
  border-color: color-mix(in srgb, #22c55e 60%, var(--border));
}
.mcell--order {
  border-color: color-mix(in srgb, var(--accent) 60%, var(--border));
  background: color-mix(in srgb, var(--accent-bg) 60%, transparent);
}
.mcell--lps {
  color: var(--muted);
}
.mcell--on {
  color: var(--text-h);
}
.mcell--empty {
  color: var(--muted);
  border-style: dashed;
}
</style>

<style scoped>
/* 移动端：触控目标 ≥ 40px，速度滑杆占满剩余宽度 */
@media (max-width: 980px) {
  .btn2 {
    padding: 10px 14px;
    font-size: 13px;
  }
  .speed__range {
    flex: 1 1 auto;
    width: auto;
  }
  .speed {
    padding: 9px 12px;
  }
}
</style>
