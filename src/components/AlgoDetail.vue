<script setup>
import { computed, ref, watch } from 'vue'
import CodeBlock from './CodeBlock.vue'
import AlgoVisualizer from './AlgoVisualizer.vue'

const props = defineProps({
  algo: { type: Object, required: true },
})

const inputText = ref(props.algo.defaultInput ?? '')
const outputText = ref('')
const errorText = ref('')

watch(
  () => props.algo.id,
  () => {
    inputText.value = props.algo.defaultInput ?? ''
    outputText.value = ''
    errorText.value = ''
  }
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
    const parsed = JSON.parse(inputText.value)
    const result = props.algo.run(parsed)
    outputText.value = JSON.stringify(result, null, 2)
  } catch (e) {
    errorText.value = e instanceof Error ? e.message : String(e)
  }
}
</script>

<template>
  <article class="detail">
    <header class="detail__header">
      <div>
        <div class="detail__category">{{ algo.category }}</div>
        <h1 class="detail__title">{{ algo.title }}</h1>
        <div class="detail__meta">
          <span v-if="complexityText">{{ complexityText }}</span>
        </div>
      </div>
    </header>

    <section class="card">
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

      <div class="card">
        <div class="card__title">动态演示</div>
        <AlgoVisualizer :algo-id="algo.id" :input-text="inputText" />
      </div>
    </section>

    <CodeBlock :code="algo.code" />

    <section v-if="algo.examples?.length" class="card">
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
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
}
@media (max-width: 980px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

.card {
  border: 1px solid var(--border);
  background: var(--panel);
  border-radius: 14px;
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
  border-radius: 12px;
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
  border-radius: 12px;
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
  padding: 9px 12px;
  cursor: pointer;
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
  overflow: auto;
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.5;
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
  overflow: auto;
}
</style>

