<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { buildTrace, defaultSpeedMsForKind, normalizeSpeedMs } from '../logic/visualizers'

const props = defineProps({
  algoId: { type: String, required: true },
  inputText: { type: String, required: true },
})

const errorText = ref('')
const trace = ref({ kind: 'unsupported', steps: [], title: '' })

const idx = ref(0)
const playing = ref(false)
const speedMs = ref(600)
let timer = null

const canPlay = computed(() => (trace.value.steps?.length ?? 0) > 1)
const step = computed(() => trace.value.steps?.[idx.value] ?? null)
const total = computed(() => trace.value.steps?.length ?? 0)
const progressText = computed(() => (total.value ? `${idx.value + 1} / ${total.value}` : '0 / 0'))

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

const parseAndBuild = () => {
  playing.value = false
  stopTimer()
  idx.value = 0
  errorText.value = ''

  try {
    const parsed = JSON.parse(props.inputText)
    const t = buildTrace(props.algoId, parsed)
    trace.value = t
    speedMs.value = defaultSpeedMsForKind(t.kind)
  } catch (e) {
    trace.value = { kind: 'unsupported', steps: [], title: '无法生成演示' }
    errorText.value = e instanceof Error ? e.message : String(e)
  }
}

watch(
  () => [props.algoId, props.inputText],
  () => parseAndBuild(),
  { immediate: true }
)

const toggle = () => {
  if (!canPlay.value) return
  playing.value = !playing.value
}

const prev = () => {
  playing.value = false
  stopTimer()
  idx.value = Math.max(0, idx.value - 1)
}

const next = () => {
  playing.value = false
  stopTimer()
  idx.value = Math.min(total.value - 1, idx.value + 1)
}

const reset = () => {
  playing.value = false
  stopTimer()
  idx.value = 0
}

watch(
  () => playing.value,
  (p) => {
    stopTimer()
    if (!p) return
    if (!canPlay.value) return
    timer = setInterval(() => {
      if (idx.value >= total.value - 1) {
        playing.value = false
        stopTimer()
        return
      }
      idx.value++
    }, normalizeSpeedMs(speedMs.value))
  }
)

onBeforeUnmount(() => stopTimer())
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

    <div v-if="trace.kind === 'unsupported'" class="viz__empty">
      <div>这个算法暂时没有动态演示。</div>
      <div class="viz__emptySub">已支持：二分查找 / 双指针两数之和 / 冒泡排序</div>
    </div>

    <div v-else class="viz__stage">
      <div class="note">{{ step?.note }}</div>

      <div v-if="trace.kind === 'binary-search'" class="row">
        <div class="chips">
          <div
            v-for="(x, k) in step.arr"
            :key="k"
            class="chip"
            :class="{
              'chip--l': k === step.l,
              'chip--r': k === step.r,
              'chip--mid': k === step.mid,
              'chip--out': k < step.l || k > step.r,
            }"
          >
            {{ x }}
          </div>
        </div>
        <div class="kv">
          <div class="kv__line"><span class="kv__k">target</span><span class="kv__v">{{ step.target }}</span></div>
          <div class="kv__line"><span class="kv__k">l</span><span class="kv__v">{{ step.l }}</span></div>
          <div class="kv__line"><span class="kv__k">r</span><span class="kv__v">{{ step.r }}</span></div>
          <div class="kv__line"><span class="kv__k">mid</span><span class="kv__v">{{ step.mid }}</span></div>
        </div>
      </div>

      <div v-else-if="trace.kind === 'two-sum-sorted'" class="row">
        <div class="chips">
          <div
            v-for="(x, k) in step.arr"
            :key="k"
            class="chip"
            :class="{
              'chip--i': k === step.i,
              'chip--j': k === step.j,
            }"
          >
            {{ x }}
          </div>
        </div>
        <div class="kv">
          <div class="kv__line"><span class="kv__k">target</span><span class="kv__v">{{ step.target }}</span></div>
          <div class="kv__line"><span class="kv__k">i</span><span class="kv__v">{{ step.i }}</span></div>
          <div class="kv__line"><span class="kv__k">j</span><span class="kv__v">{{ step.j }}</span></div>
          <div class="kv__line"><span class="kv__k">sum</span><span class="kv__v">{{ step.sum }}</span></div>
        </div>
      </div>

      <div v-else-if="trace.kind === 'bubble-sort'" class="row">
        <div class="bars">
          <div
            v-for="(x, k) in step.arr"
            :key="k"
            class="bar"
            :class="{
              'bar--a': step.comparing && k === step.comparing[0],
              'bar--b': step.comparing && k === step.comparing[1],
            }"
            :style="{ height: `${Math.max(8, Math.abs(Number(x)) * 7 + 10)}px` }"
          >
            <span class="bar__v">{{ x }}</span>
          </div>
        </div>
        <div class="kv">
          <div class="kv__line"><span class="kv__k">i</span><span class="kv__v">{{ step.i }}</span></div>
          <div class="kv__line"><span class="kv__k">j</span><span class="kv__v">{{ step.j }}</span></div>
          <div class="kv__line"><span class="kv__k">交换</span><span class="kv__v">{{ step.swapped ? '是' : '否' }}</span></div>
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
  min-height: 240px;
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
  min-height: 150px;
}
.note {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 10px;
}
.row {
  display: grid;
  grid-template-columns: 1fr 160px;
  gap: 12px;
  align-items: start;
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
}
.chip--out {
  opacity: 0.45;
}
.chip--mid {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}
.chip--l {
  border-color: color-mix(in srgb, #22c55e 55%, var(--border));
}
.chip--r {
  border-color: color-mix(in srgb, #f97316 55%, var(--border));
}
.chip--i {
  border-color: color-mix(in srgb, #22c55e 55%, var(--border));
  box-shadow: 0 0 0 3px color-mix(in srgb, #22c55e 12%, transparent);
}
.chip--j {
  border-color: color-mix(in srgb, #f97316 55%, var(--border));
  box-shadow: 0 0 0 3px color-mix(in srgb, #f97316 12%, transparent);
}

.kv {
  border: 1px solid var(--border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--panel) 75%, var(--code-bg));
  padding: 10px;
  color: var(--text-h);
  font-size: 12px;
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
}

.bars {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  min-height: 140px;
  padding: 4px 2px;
}
.bar {
  width: 42px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 70%, var(--accent-bg));
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 6px 0;
  position: relative;
  transition: transform 0.12s ease, border-color 0.12s ease;
}
.bar--a {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, #22c55e 55%, var(--border));
}
.bar--b {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, #f97316 55%, var(--border));
}
.bar__v {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--text-h);
}
</style>

