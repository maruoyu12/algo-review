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

    <section class="card" :class="blur(revealed)">
      <div class="card__title">一句话理解</div>
      <div class="card__content">{{ algo.summary }}</div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="card__title">输入</div>
        <div class="card__hint">{{ algo.inputHint }}</div>
        <textarea v-model="inputText" class="textarea" rows="6"></textarea>
        <div class="actions">
          <button class="btn" type="button" @click="run">运行示例</button>
        </div>
      </div>

      <div class="card">
        <div class="card__title">输出</div>
        <div v-if="errorText" class="error">{{ errorText }}</div>
        <pre v-else class="output"><code>{{ outputText || '（点击运行后显示）' }}</code></pre>
      </div>

      <div class="card card--viz">
        <div class="card__title">动态演示</div>
        <AlgoVisualizer :algo-id="algo.id" :input-text="inputText" />
      </div>
    </section>

    <div :class="blur(revealed)" @click="quiz && !revealed && onReveal()">
      <CodeBlock :code="algo.code" />
    </div>

    <section v-if="algo.examples?.length" class="card" :class="blur(revealed)">
      <div class="card__title">更多例子</div>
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

.grid {
  display: grid;
  /* 输入 | 输出 并排一行，动态演示独占整行（演示是主角，宽了才看得清） */
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.card--viz {
  grid-column: 1 / -1;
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
  min-height: 150px;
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
