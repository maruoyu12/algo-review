<script setup>
import { computed, ref, watch } from 'vue'
import CodeBlock from './CodeBlock.vue'
import AlgoVisualizer from './AlgoVisualizer.vue'
import { checkInputLimits, friendlyJsonError } from '../logic/input-guard'
import { useProgress, MASTERY_LEVELS } from '../composables/useProgress'

const props = defineProps({
  algo: { type: Object, required: true },
  // 自测模式：隐藏答案类内容（一句话理解/代码/示例），点“显示答案”对照
  quiz: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle-quiz'])

const { toggleStar, mastery, setMastery, starred, markReviewed } = useProgress()

const inputText = ref(props.algo.defaultInput ?? '')
const outputText = ref('')
const errorText = ref('')
const revealed = ref(false)
const codeDetails = ref(null)

const steps = [
  { key: 'idea', label: '① 一句话懂' },
  { key: 'viz', label: '② 看演示' },
  { key: 'try', label: '③ 自己试一试' },
  { key: 'code', label: '④ 代码实现' },
]

const goStep = (key) => {
  if (key === 'code') {
    if (props.quiz && !revealed.value) onReveal()
    if (codeDetails.value) codeDetails.value.open = true
  }
  document.getElementById(`step-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

watch(
  () => props.algo.id,
  () => {
    inputText.value = props.algo.defaultInput ?? ''
    outputText.value = ''
    errorText.value = ''
    revealed.value = false
    // 打开即记一次“复习过”（供今日复习排序用）
    markReviewed(props.algo.id)
  },
  { immediate: true },
)

watch(
  () => props.quiz,
  (q) => {
    if (q) revealed.value = false
  },
)

const complexityText = computed(() => {
  const c = props.algo.complexity ?? {}
  const t = c.time ? `时间：${c.time}` : ''
  const s = c.space ? `空间：${c.space}` : ''
  return [t, s].filter(Boolean).join(' · ')
})

const run = () => {
  errorText.value = ''
  outputText.value = ''
  try {
    let parsed
    try {
      parsed = JSON.parse(inputText.value)
    } catch (e) {
      throw new Error(friendlyJsonError(e, inputText.value))
    }
    // 运行前先做规模防护，大输入直接拒绝，避免卡死页面
    checkInputLimits(props.algo.limits, parsed)
    const result = props.algo.run(parsed)
    outputText.value = JSON.stringify(result, null, 2)
  } catch (e) {
    errorText.value = e instanceof Error ? e.message : String(e)
  }
}

const onReveal = () => {
  revealed.value = true
}
const blur = (revealed) => ({ 'blur-when-quiz': props.quiz && !revealed })
</script>

<template>
  <article class="detail">
    <header class="detail__header">
      <div>
        <div class="detail__category">{{ algo.category }}</div>
        <h1 class="detail__title">{{ algo.title }}</h1>
        <div class="detail__meta">
          <span v-if="!quiz && complexityText">{{ complexityText }}</span>
        </div>
      </div>
    </header>

    <!-- 学习进度操作区 -->
    <div class="studybar">
      <button
        class="starbtn"
        :class="{ 'starbtn--on': starred(algo.id) }"
        type="button"
        :aria-label="starred(algo.id) ? '取消收藏' : '收藏'"
        @click="toggleStar(algo.id)"
      >
        {{ starred(algo.id) ? '⭐ 已收藏' : '☆ 收藏' }}
      </button>
      <div class="mastery" role="group" aria-label="掌握程度">
        <button
          v-for="m in MASTERY_LEVELS"
          :key="m.v"
          class="mastery__opt"
          :class="{ 'mastery__opt--on': mastery(algo.id) === m.v }"
          type="button"
          @click="setMastery(algo.id, m.v)"
        >
          {{ m.label }}
        </button>
      </div>
      <div class="studybar__spacer"></div>
      <button class="btn" type="button" @click="emit('toggle-quiz')">
        {{ quiz ? '退出自测' : '🧠 自测模式' }}
      </button>
    </div>

    <div v-if="quiz" class="quizbanner">
      <span>自测中：先自己回忆思路、复杂度和写法，再对照答案。</span>
      <button v-if="!revealed" class="btn" type="button" @click="onReveal">显示答案</button>
      <span v-else>已显示答案</span>
    </div>

    <!-- 四步导航：先懂思路 → 看演示 → 自己试 → 再看代码 -->
    <nav class="steps" aria-label="学习步骤">
      <button v-for="s in steps" :key="s.key" class="steps__item" type="button" @click="goStep(s.key)">
        {{ s.label }}
      </button>
    </nav>

    <section id="step-idea" class="card" :class="blur(revealed)" @click="quiz && !revealed && onReveal()">
      <div class="card__title">① 一句话懂</div>
      <div class="card__content">{{ algo.summary }}</div>

      <div v-if="algo.learn" class="learn">
        <div class="learn__quick">
          <div class="learn__item">
            <span class="learn__k">🏠 生活例子</span>
            <p class="learn__v">{{ algo.learn.life }}</p>
          </div>
          <div class="learn__item">
            <span class="learn__k">🎯 为什么用</span>
            <p class="learn__v">{{ algo.learn.why }}</p>
          </div>
        </div>

        <details class="learn__more">
          <summary class="learn__more-summary">🪜 展开：三步思路 · 常见坑 · 记忆口诀</summary>
          <div class="learn__more-body">
            <div class="learn__item">
              <span class="learn__k">🪜 三步思路</span>
              <ol class="learn__steps">
                <li v-for="(st, si) in algo.learn.steps" :key="si">{{ st }}</li>
              </ol>
            </div>
            <div class="learn__item">
              <span class="learn__k">⚠️ 常见坑</span>
              <ul class="learn__list">
                <li v-for="(p, pi) in algo.learn.pitfalls" :key="pi">{{ p }}</li>
              </ul>
            </div>
            <div class="learn__memory">
              <span class="learn__k">🧠 一句话记忆</span>
              <p class="learn__memory-text">{{ algo.learn.memory }}</p>
            </div>
          </div>
        </details>
      </div>
    </section>

    <section id="step-viz" class="card card--viz">
      <div class="card__title">② 看演示 · 跟着步骤走</div>
      <div class="card__hint">遇到「先猜一猜」先自己选下一步，选错了有提示，再继续看。</div>
      <AlgoVisualizer :algo-id="algo.id" :input-text="inputText" />
    </section>

    <section id="step-try" class="try">
      <div class="try__head">
        <div class="card__title">③ 自己试一试 · 输入 / 输出</div>
        <div class="card__hint">改一改输入数组，运行看看结果；再回演示里观察每一步。</div>
      </div>
      <div class="grid">
        <div class="card">
          <div class="card__title">输入</div>
          <div class="card__hint">{{ algo.inputHint }}</div>
          <textarea v-model="inputText" class="textarea" rows="5"></textarea>
          <div class="actions">
            <button class="btn" type="button" @click="run">运行示例</button>
          </div>
        </div>

        <div class="card">
          <div class="card__title">输出</div>
          <div v-if="errorText" class="error">{{ errorText }}</div>
          <pre v-else class="output"><code>{{ outputText || '（点击运行后显示）' }}</code></pre>
        </div>
      </div>
    </section>

    <details
      id="step-code"
      ref="codeDetails"
      class="card advance"
      :class="blur(revealed)"
      @click="quiz && !revealed && onReveal()"
    >
      <summary class="advance__summary">
        <span class="advance__title">④ 代码实现 · 5 种语言</span>
        <span class="advance__hint">想写代码 / 面试时再展开</span>
      </summary>
      <div class="advance__body">
        <CodeBlock :code="algo.code" />
      </div>
    </details>

    <section v-if="algo.examples?.length" class="card" :class="blur(revealed)">
      <div class="card__title">📝 更多例子 · 验证自己懂没懂</div>
      <div class="examples">
        <div v-for="(ex, idx) in algo.examples" :key="idx" class="example">
          <div class="example__k">输入</div>
          <pre class="example__v"><code>{{ ex.input }}</code></pre>
          <div class="example__k">预期输出</div>
          <pre class="example__v"><code>{{ ex.output }}</code></pre>
        </div>
      </div>
    </section>
  </article>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.detail__header {
  padding: 6px 0 2px;
}
.detail__category {
  color: var(--muted);
  font-size: 12px;
}
.detail__title {
  margin: 6px 0 6px;
  font-size: 26px;
  line-height: 1.2;
}
.detail__meta {
  color: var(--muted);
  font-size: 13px;
}

/* 四步导航：可点击跳到对应区块，窄屏横向滚动 */
.steps {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 2px 1px 4px;
  scrollbar-width: thin;
}
.steps__item {
  flex: 0 0 auto;
  min-height: var(--control-h-sm);
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--panel);
  color: var(--text-h);
  font-size: var(--fs-sm);
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.steps__item:hover {
  border-color: var(--accent);
  background: var(--accent-bg);
}

.grid {
  display: grid;
  /* 输入 | 输出 并排一行；演示单独占整行 */
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.card--viz {
  scroll-margin-top: 12px;
}
#step-idea,
#step-code,
#step-try {
  scroll-margin-top: 12px;
}
.try {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.try__head {
  padding: 2px 1px 0;
}
.try__head .card__title {
  margin-bottom: 2px;
}
.try__head .card__hint {
  margin-bottom: 0;
}
/* 两张卡内部做成弹性列：输入框/输出区撑满卡片，消除底部留白 */
.grid > .card {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.grid > .card .textarea,
.grid > .card .output {
  flex: 1 1 auto;
  min-height: 120px;
}
.advance {
  padding: 0;
}
.advance__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 13px 14px;
  cursor: pointer;
  list-style: none;
  user-select: none;
  border-radius: var(--radius-md);
}
.advance__summary::-webkit-details-marker {
  display: none;
}
.advance__summary::before {
  content: '▸';
  color: var(--accent);
  font-weight: 700;
  margin-right: -4px;
  transition: transform 0.15s ease;
}
.advance[open] .advance__summary::before {
  transform: rotate(90deg);
}
.advance__title {
  flex: 1 1 auto;
  font-size: var(--fs-md);
  font-weight: 650;
  color: var(--text-h);
}
.advance__hint {
  font-size: var(--fs-xs);
  color: var(--muted);
}
.advance__body {
  padding: 0 12px 12px;
}
@media (max-width: 980px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

.card {
  border: 1px solid var(--border);
  background: var(--panel);
  border-radius: var(--radius-md);
  padding: 11px;
}
.card__title {
  font-size: 12px;
  letter-spacing: 0.2px;
  color: var(--muted);
  margin-bottom: 8px;
}
.card__content {
  color: var(--text-h);
}
.learn {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.learn__quick {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.learn__item {
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--panel) 72%, var(--code-bg));
}
.learn__k {
  display: inline-block;
  margin-bottom: 4px;
  font-size: var(--fs-xs);
  font-weight: 650;
  color: var(--muted);
}
.learn__v {
  margin: 0;
  font-size: var(--fs-sm);
  line-height: 1.65;
  color: var(--text);
}
.learn__more {
  border: 1px dashed var(--accent-border);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--accent-bg) 35%, var(--panel));
}
.learn__more-summary {
  padding: 9px 11px;
  cursor: pointer;
  font-size: var(--fs-sm);
  font-weight: 650;
  color: var(--text-h);
  list-style: none;
  user-select: none;
}
.learn__more-summary::-webkit-details-marker {
  display: none;
}
.learn__more-summary::before {
  content: '▸ ';
  color: var(--accent);
  font-weight: 700;
}
.learn__more[open] .learn__more-summary::before {
  content: '▾ ';
}
.learn__more-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 10px 10px;
}
.learn__steps,
.learn__list {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--fs-sm);
  line-height: 1.65;
  color: var(--text);
}
.learn__memory {
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
  background: color-mix(in srgb, var(--accent-bg) 70%, var(--panel));
}
.learn__memory-text {
  margin: 0;
  font-size: var(--fs-sm);
  line-height: 1.6;
  font-weight: 600;
  color: var(--text-h);
}
@media (max-width: 640px) {
  .learn__quick {
    grid-template-columns: 1fr;
  }
}
.card__hint {
  color: var(--muted);
  font-size: 12px;
  margin-bottom: 8px;
}

.textarea {
  width: 100%;
  box-sizing: border-box;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--code-bg);
  color: var(--text-h);
  padding: 10px;
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.45;
  resize: vertical;
}
.actions {
  margin-top: 10px;
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
.btn {
  min-height: var(--control-h-sm);
  border-radius: var(--radius-sm);
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
  padding: 8px 12px;
  cursor: pointer;
  font-size: var(--fs-sm);
}
.btn:hover {
  border-color: var(--accent);
}

.output {
  margin: 0;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--code-bg);
  color: var(--text-h);
  min-height: 138px;
  overflow-y: auto;
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.5;
  /* 输出长行换行显示，不做横向滚动 */
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: anywhere;
}
.error {
  border: 1px solid color-mix(in srgb, #ef4444 50%, var(--border));
  background: color-mix(in srgb, #ef4444 10%, var(--panel));
  color: var(--text-h);
  border-radius: 12px;
  padding: 10px;
  font-size: 13px;
}

.examples {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
@media (max-width: 980px) {
  .examples {
    grid-template-columns: 1fr;
  }
}
.example {
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 10px;
  background: color-mix(in srgb, var(--panel) 75%, var(--code-bg));
}
.example__k {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 6px;
}
.example__v {
  margin: 0 0 8px;
  padding: 8px;
  border-radius: 10px;
  background: var(--code-bg);
  border: 1px solid var(--border);
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: anywhere;
}
</style>

<style scoped>
/* 移动端：按钮加大、输入字体 ≥16px 防 iOS 聚焦缩放 */
@media (max-width: 980px) {
  .btn {
    padding: 12px 16px;
  }
  .detail__title {
    font-size: 22px;
  }
  .textarea {
    font-size: 16px;
  }
}
</style>
