<script setup>
import { computed, ref, watch } from 'vue'
import CodeBlock from './CodeBlock.vue'
import AlgoVisualizer from './AlgoVisualizer.vue'
import GlossaryText from './GlossaryText.vue'
import { checkInputLimits, friendlyJsonError } from '../logic/input-guard'
import { ALGORITHMS } from '../data'
import { buildQuizQuestions } from './quizQuestions'
import { buildAiCheckQuestions } from './aiCheckQuestions'
import { buildSocraticHints, SOCRATIC_MAX } from './socratic'
import { useProgress, MASTERY_LEVELS } from '../composables/useProgress'
import { useQuizBook } from '../composables/useQuizBook'

const props = defineProps({
  algo: { type: Object, required: true },
  // 自测模式：隐藏答案类内容（一句话理解/代码/示例），点“显示答案”对照
  quiz: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle-quiz'])

const { toggleStar, mastery, setMastery, starred, markReviewed } = useProgress()
const { recordAttempt, recordReveal } = useQuizBook()

const inputText = ref(props.algo.defaultInput ?? '')
const outputText = ref('')
const errorText = ref('')
const revealed = ref(false)
const codeDetails = ref(null)

// 自测 2.0：随堂小题 + 思路 / 步骤 / 代码三层提示
const hintLevel = ref(0) // 0 未看提示；1 思路；2 步骤；3 代码开头
const qPicks = ref({})
const qDone = ref({})
const qWrong = ref({})
const qExplain = ref({})
const qOwl = ref({})

const questions = computed(() => buildQuizQuestions(props.algo, ALGORITHMS))
const solvedCount = computed(() => questions.value.filter((q) => qDone.value[q.id]).length)

// 「AI 时代看懂代码」小栏目：本地判断 / 找错题，结果同样记入错题本
const aiQuestions = computed(() => buildAiCheckQuestions(props.algo))
const aiSolved = computed(() => aiQuestions.value.filter((q) => aiDone.value[q.id]).length)
const aiPicks = ref({})
const aiDone = ref({})
const aiWrong = ref({})
const aiExplain = ref({})
const aiOwl = ref({})

const resetAiWork = () => {
  aiPicks.value = {}
  aiDone.value = {}
  aiWrong.value = {}
  aiExplain.value = {}
  aiOwl.value = {}
}

// 规则式苏格拉底提示：一次只多给一条反问 / 线索，不直接说答案
const owlCount = (q, isAi = false) => (isAi ? aiOwl.value : qOwl.value)[q.id] ?? 0
const owlHints = (q, isAi = false) => {
  const cur = owlCount(q, isAi)
  return cur ? buildSocraticHints(q, props.algo).slice(0, cur) : []
}
const owlLabel = (q, isAi = false) => {
  const cur = owlCount(q, isAi)
  if (cur === 0) return '🦉 提示一下（不直接说答案）'
  if (cur < SOCRATIC_MAX) return `🦉 再提示一点（${cur}/${SOCRATIC_MAX}）`
  return '🦉 提示用完啦，自己想想'
}
const showOwl = (q, isAi = false) => {
  const target = isAi ? aiOwl : qOwl
  const cur = target.value[q.id] ?? 0
  if (cur >= SOCRATIC_MAX) return
  target.value = { ...target.value, [q.id]: cur + 1 }
}

const answerAi = (q, oi) => {
  if (aiDone.value[q.id]) return
  aiPicks.value = { ...aiPicks.value, [q.id]: oi }
  if (oi === q.answer) {
    aiDone.value = { ...aiDone.value, [q.id]: true }
    recordAttempt({ algoId: props.algo.id, questionId: q.id, correct: true })
  } else {
    const cur = aiWrong.value[q.id] ?? []
    if (!cur.includes(oi)) aiWrong.value = { ...aiWrong.value, [q.id]: [...cur, oi] }
    recordAttempt({ algoId: props.algo.id, questionId: q.id, correct: false })
  }
}

const revealAi = (q) => {
  aiExplain.value = { ...aiExplain.value, [q.id]: true }
  recordReveal({ algoId: props.algo.id, questionId: q.id })
}
const codeHint = computed(() => {
  const all = String(props.algo.code?.js ?? '')
    .split('\n')
    .filter((l) => l.trim())
  const lines = all.slice(0, 7)
  return lines.join('\n') + (all.length > 7 ? '\n  // …剩下的自己补全' : '')
})

const resetQuizWork = () => {
  hintLevel.value = 0
  qPicks.value = {}
  qDone.value = {}
  qWrong.value = {}
  qExplain.value = {}
  qOwl.value = {}
}

const answerQuestion = (q, oi) => {
  if (qDone.value[q.id]) return
  qPicks.value = { ...qPicks.value, [q.id]: oi }
  if (oi === q.answer) {
    qDone.value = { ...qDone.value, [q.id]: true }
    recordAttempt({ algoId: props.algo.id, questionId: q.id, correct: true })
  } else {
    const cur = qWrong.value[q.id] ?? []
    if (!cur.includes(oi)) qWrong.value = { ...qWrong.value, [q.id]: [...cur, oi] }
    recordAttempt({ algoId: props.algo.id, questionId: q.id, correct: false })
  }
}

const revealExplain = (q) => {
  qExplain.value = { ...qExplain.value, [q.id]: true }
  recordReveal({ algoId: props.algo.id, questionId: q.id })
}

const showHint = (level) => {
  if (level > hintLevel.value) hintLevel.value = level
}

const collapseAnswer = () => {
  revealed.value = false
  resetQuizWork()
}

// 术语首次出现提示：同一页（同一个算法详情）里每个术语只标注一次
const termSeen = new Set()

const steps = [
  { key: 'idea', label: '① 一句话懂' },
  { key: 'viz', label: '② 看演示' },
  { key: 'try', label: '③ 自己试一试' },
  { key: 'code', label: '④ 代码实现' },
  { key: 'ai', label: '⑤ AI 审题' },
  { key: 'examples', label: '⑥ 更多例子' },
]

const goStep = (key) => {
  if (props.quiz && !revealed.value && (key === 'code' || key === 'examples')) onReveal()
  if (key === 'code' && codeDetails.value) codeDetails.value.open = true
  document.getElementById(`step-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

watch(
  () => props.algo.id,
  () => {
    inputText.value = props.algo.defaultInput ?? ''
    outputText.value = ''
    errorText.value = ''
    revealed.value = false
    resetQuizWork()
    resetAiWork()
    termSeen.clear()
    // 打开即记一次“复习过”（供今日复习排序用）
    markReviewed(props.algo.id)
  },
  { immediate: true },
)

watch(
  () => props.quiz,
  (q) => {
    if (q) revealed.value = false
    resetQuizWork()
    resetAiWork()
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

    <!-- 自测 2.0：先做随堂小题，再按 思路 → 步骤 → 代码 逐层看提示，最后对照完整答案 -->
    <section v-if="quiz" class="selftest card">
      <div class="selftest__head">
        <div>
          <div class="selftest__title">🧠 自测模式 · 先自己作答，再看答案</div>
          <p class="selftest__sub">
            先做 {{ questions.length }} 道随堂小题；不会就按「思路 → 步骤 →
            代码」一层一层看提示，最后再展开完整答案。
          </p>
        </div>
        <span class="selftest__score">答对 {{ solvedCount }} / {{ questions.length }}</span>
      </div>

      <div class="qz">
        <div v-for="(q, qi) in questions" :key="q.id" class="qz__item">
          <div class="qz__prompt">
            <span class="qz__no">{{ qi + 1 }}</span>
            <span>{{ q.prompt }}</span>
          </div>
          <div class="qz__opts">
            <button
              v-for="(opt, oi) in q.options"
              :key="oi"
              class="qz__opt"
              :class="{
                'qz__opt--right': qDone[q.id] && oi === q.answer,
                'qz__opt--wrong': (qWrong[q.id] || []).includes(oi),
                'qz__opt--picked': qPicks[q.id] === oi && !qDone[q.id] && !(qWrong[q.id] || []).includes(oi),
              }"
              type="button"
              :disabled="qDone[q.id] || (qWrong[q.id] || []).includes(oi)"
              @click="answerQuestion(q, oi)"
            >
              <span class="qz__mark" aria-hidden="true">
                {{ qDone[q.id] && oi === q.answer ? '✅' : (qWrong[q.id] || []).includes(oi) ? '❌' : '○' }}
              </span>
              <span>{{ opt }}</span>
            </button>
          </div>

          <div v-if="qDone[q.id]" class="qz__explain qz__explain--ok" role="status">
            ✅ 答对了！{{ q.explain }}
          </div>
          <div v-else-if="qExplain[q.id]" class="qz__explain" role="status">
            💡 {{ q.explain }}
            <span v-if="(qWrong[q.id] || []).length" class="qz__retry">（现在再选一次试试）</span>
          </div>
          <div v-else-if="(qWrong[q.id] || []).length" class="qz__wrong" role="status">
            ❌ 不太对，再想一想；也可以点「🦉 提示一下」或「不会，看解析」。
          </div>
          <div v-if="!qDone[q.id] && !qExplain[q.id]" class="qz__foot">
            <button
              class="qz__owlbtn"
              type="button"
              :disabled="(qOwl[q.id] || 0) >= SOCRATIC_MAX"
              @click="showOwl(q)"
            >
              {{ owlLabel(q) }}
            </button>
            <button class="qz__link" type="button" @click="revealExplain(q)">不会，看解析</button>
          </div>
          <div v-if="!qDone[q.id] && !qExplain[q.id] && (qOwl[q.id] || 0) > 0" class="owl" role="status">
            <div v-for="(h, hi) in owlHints(q)" :key="hi" class="owl__line">
              <span class="owl__icon" aria-hidden="true">🦉</span>
              <span>{{ h }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="!revealed" class="selftest__hints">
        <div class="selftest__hints-label">需要提示？一层一层来：</div>
        <div class="selftest__hintbtns">
          <button class="btn" type="button" :disabled="hintLevel >= 1" @click="showHint(1)">
            💡 思路提示
          </button>
          <button class="btn" type="button" :disabled="hintLevel !== 1" @click="showHint(2)">
            🪜 步骤提示
          </button>
          <button class="btn" type="button" :disabled="hintLevel !== 2" @click="showHint(3)">
            🧩 代码提示
          </button>
        </div>

        <div v-if="hintLevel >= 1" class="selftest__hintbody">
          💡 <strong>思路：</strong><GlossaryText :text="algo.summary" :seen="termSeen" />
          <template v-if="algo.learn?.life">
            生活里可以这样想：<GlossaryText :text="algo.learn.life" :seen="termSeen"
          /></template>
        </div>
        <div v-if="hintLevel >= 2" class="selftest__hintbody">
          🪜 <strong>步骤：</strong>
          <ol v-if="algo.learn?.steps?.length" class="selftest__steps">
            <li v-for="(st, si) in algo.learn.steps" :key="si">{{ st }}</li>
          </ol>
          <template v-else> 打开下面「② 看演示」，按「下一步」一步步看它怎么走，再回来自己说一遍。 </template>
        </div>
        <div v-if="hintLevel >= 3" class="selftest__hintbody">
          🧩 <strong>代码开头（先看前几行，剩下的自己补）：</strong>
          <pre class="selftest__code"><code>{{ codeHint }}</code></pre>
        </div>
      </div>

      <div class="selftest__actions">
        <template v-if="!revealed">
          <span class="selftest__tip">提示看完还是不会？可以直接看完整答案。</span>
          <button class="btn" type="button" @click="onReveal">显示完整答案</button>
        </template>
        <template v-else>
          <span class="selftest__tip">答案已展开：先对照思路和代码，再自己复述一遍。</span>
          <button class="btn" type="button" @click="collapseAnswer">收起答案，再试一次</button>
        </template>
      </div>
    </section>

    <!-- 页面目录 / 锚点导航：长页也能一键直达 -->
    <nav class="steps" aria-label="页面目录">
      <span class="steps__label">📑 目录</span>
      <button v-for="s in steps" :key="s.key" class="steps__item" type="button" @click="goStep(s.key)">
        {{ s.label }}
      </button>
    </nav>

    <section id="step-idea" class="card" :class="blur(revealed)" @click="quiz && !revealed && onReveal()">
      <div class="card__title">① 一句话懂</div>
      <div class="card__hint term-note">💡 带虚线的词是术语，点一下或把鼠标放上去，就能看到大白话解释。</div>
      <div class="card__content"><GlossaryText :text="algo.summary" :seen="termSeen" /></div>

      <div v-if="algo.learn" class="learn">
        <div class="learn__quick">
          <div class="learn__item">
            <span class="learn__k">🏠 生活例子</span>
            <p class="learn__v"><GlossaryText :text="algo.learn.life" :seen="termSeen" /></p>
          </div>
          <div class="learn__item">
            <span class="learn__k">🎯 为什么用</span>
            <p class="learn__v"><GlossaryText :text="algo.learn.why" :seen="termSeen" /></p>
          </div>
        </div>

        <details class="learn__more">
          <summary class="learn__more-summary">🪜 展开：三步思路 · 常见坑 · 记忆口诀</summary>
          <div class="learn__more-body">
            <div class="learn__item">
              <span class="learn__k">🪜 三步思路</span>
              <ol class="learn__steps">
                <li v-for="(st, si) in algo.learn.steps" :key="si">
                  <GlossaryText :text="st" :seen="termSeen" />
                </li>
              </ol>
            </div>
            <div class="learn__item">
              <span class="learn__k">⚠️ 常见坑</span>
              <ul class="learn__list">
                <li v-for="(p, pi) in algo.learn.pitfalls" :key="pi">
                  <GlossaryText :text="p" :seen="termSeen" />
                </li>
              </ul>
            </div>
            <div class="learn__memory">
              <span class="learn__k">🧠 一句话记忆</span>
              <p class="learn__memory-text">
                <GlossaryText :text="algo.learn.memory" :seen="termSeen" />
              </p>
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

    <!-- A4：AI 时代看懂代码 · 判断 / 找错小栏目 -->
    <section id="step-ai" class="card ai-card">
      <div class="ai-card__head">
        <div>
          <div class="card__title">🤖 AI 时代看懂代码 · 小验收</div>
          <div class="card__hint">
            AI 很会写代码，但也会写错。做 {{ aiQuestions.length }} 道「判断 AI 说的对不对 /
            找错误」小题，练出检查 AI 的眼光。
          </div>
        </div>
        <span class="ai-card__score">答对 {{ aiSolved }} / {{ aiQuestions.length }}</span>
      </div>
      <div v-if="aiQuestions.length && aiSolved === aiQuestions.length" class="ai-card__done" role="status">
        🎉 全部答对！你已经能看出 AI 代码里的小毛病啦。
      </div>
      <div class="qz ai-qz">
        <div v-for="(q, qi) in aiQuestions" :key="q.id" class="qz__item">
          <div class="qz__prompt">
            <span class="qz__no">{{ qi + 1 }}</span>
            <span>{{ q.prompt }}</span>
          </div>
          <pre v-if="q.snippet" class="ai-snippet"><code>{{ q.snippet }}</code></pre>
          <div class="qz__opts">
            <button
              v-for="(opt, oi) in q.options"
              :key="oi"
              class="qz__opt"
              :class="{
                'qz__opt--right': aiDone[q.id] && oi === q.answer,
                'qz__opt--wrong': (aiWrong[q.id] || []).includes(oi),
                'qz__opt--picked':
                  aiPicks[q.id] === oi && !aiDone[q.id] && !(aiWrong[q.id] || []).includes(oi),
              }"
              type="button"
              :disabled="aiDone[q.id] || (aiWrong[q.id] || []).includes(oi)"
              @click="answerAi(q, oi)"
            >
              <span class="qz__mark" aria-hidden="true">
                {{ aiDone[q.id] && oi === q.answer ? '✅' : (aiWrong[q.id] || []).includes(oi) ? '❌' : '○' }}
              </span>
              <span>{{ opt }}</span>
            </button>
          </div>
          <div v-if="aiDone[q.id]" class="qz__explain qz__explain--ok" role="status">
            ✅ 答对了！{{ q.explain }}
          </div>
          <div v-else-if="aiExplain[q.id]" class="qz__explain" role="status">
            💡 {{ q.explain }}
            <span v-if="(aiWrong[q.id] || []).length" class="qz__retry">（现在再选一次试试）</span>
          </div>
          <div v-else-if="(aiWrong[q.id] || []).length" class="qz__wrong" role="status">
            ❌ 再检查一下 AI 的写法，也可以点「🦉 提示一下」或「不会，看解析」。
          </div>
          <div v-if="!aiDone[q.id] && !aiExplain[q.id]" class="qz__foot">
            <button
              class="qz__owlbtn"
              type="button"
              :disabled="(aiOwl[q.id] || 0) >= SOCRATIC_MAX"
              @click="showOwl(q, true)"
            >
              {{ owlLabel(q, true) }}
            </button>
            <button class="qz__link" type="button" @click="revealAi(q)">不会，看解析</button>
          </div>
          <div v-if="!aiDone[q.id] && !aiExplain[q.id] && (aiOwl[q.id] || 0) > 0" class="owl" role="status">
            <div v-for="(h, hi) in owlHints(q, true)" :key="hi" class="owl__line">
              <span class="owl__icon" aria-hidden="true">🦉</span>
              <span>{{ h }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section v-if="algo.examples?.length" id="step-examples" class="card" :class="blur(revealed)">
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
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  padding: 2px 1px 4px;
  scrollbar-width: thin;
}
.steps__label {
  flex: 0 0 auto;
  color: var(--muted);
  font-size: var(--fs-xs);
  font-weight: 700;
  white-space: nowrap;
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
#step-viz,
#step-code,
#step-ai,
#step-examples,
#step-try {
  scroll-margin-top: 12px;
}
.term-note {
  margin-top: -2px;
  margin-bottom: 6px;
  font-size: 12px;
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
/* 自测 2.0：随堂小题 + 分层提示 */
.selftest {
  border-color: var(--accent-border);
  background:
    radial-gradient(
      420px 220px at 100% 0%,
      color-mix(in srgb, var(--accent) 10%, transparent),
      transparent 72%
    ),
    var(--panel);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.selftest__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.selftest__title {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: var(--text-h);
}
.selftest__sub {
  margin: 4px 0 0;
  max-width: 660px;
  font-size: var(--fs-sm);
  line-height: 1.6;
  color: var(--muted);
}
.selftest__score {
  flex: 0 0 auto;
  padding: 4px 10px;
  border: 1px solid var(--accent-border);
  border-radius: var(--radius-pill);
  background: var(--accent-bg);
  color: var(--text-h);
  font-size: var(--fs-xs);
  font-weight: 700;
  white-space: nowrap;
}
.qz {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.qz__item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 11px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--panel);
}
.qz__prompt {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: var(--fs-md);
  font-weight: 600;
  line-height: 1.55;
  color: var(--text-h);
}
.qz__no {
  flex: 0 0 auto;
  width: 21px;
  height: 21px;
  margin-top: 1px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--accent-bg);
  color: var(--text-h);
  font-size: 12px;
  font-weight: 700;
}
.qz__opts {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.qz__opt {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  width: 100%;
  min-height: var(--control-h-sm);
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  background: var(--panel);
  color: var(--text-h);
  font-family: inherit;
  font-size: var(--fs-sm);
  line-height: 1.5;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}
.qz__opt:hover:not(:disabled) {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent-bg) 55%, var(--panel));
}
.qz__opt:disabled {
  cursor: default;
}
.qz__mark {
  flex: 0 0 auto;
  font-size: 12px;
  line-height: 1.4;
}
.qz__opt--right {
  border-color: color-mix(in srgb, #22c55e 65%, var(--border));
  background: color-mix(in srgb, #22c55e 12%, var(--panel));
  font-weight: 600;
}
.qz__opt--wrong {
  opacity: 0.6;
  text-decoration: line-through;
  border-color: color-mix(in srgb, #ef4444 40%, var(--border));
}
.qz__opt--picked {
  border-color: var(--accent-border);
}
.qz__explain {
  padding: 7px 9px;
  border-radius: var(--radius-xs);
  background: color-mix(in srgb, var(--accent-bg) 60%, var(--panel));
  color: var(--text-h);
  font-size: var(--fs-sm);
  line-height: 1.6;
}
.qz__explain--ok {
  background: color-mix(in srgb, #22c55e 12%, var(--panel));
}
.qz__retry {
  color: var(--muted);
  font-size: var(--fs-xs);
}
.qz__wrong {
  padding: 6px 9px;
  border-radius: var(--radius-xs);
  background: color-mix(in srgb, #ef4444 8%, var(--panel));
  color: var(--text-h);
  font-size: var(--fs-sm);
  line-height: 1.5;
}
.qz__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.qz__owlbtn {
  min-height: 30px;
  padding: 4px 10px;
  border: 1px dashed var(--accent-border);
  border-radius: 999px;
  background: color-mix(in srgb, #f59e0b 8%, var(--panel));
  color: var(--text-h);
  font-family: inherit;
  font-size: var(--fs-xs);
  font-weight: 650;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.qz__owlbtn:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-bg);
}
.qz__owlbtn:disabled {
  opacity: 0.6;
  cursor: default;
}
.owl {
  margin-top: 7px;
  padding: 8px 10px;
  border: 1px dashed var(--accent-border);
  border-radius: var(--radius-xs);
  background: color-mix(in srgb, #f59e0b 7%, var(--panel));
  color: var(--text-h);
  font-size: var(--fs-sm);
  line-height: 1.6;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.owl__line {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.owl__icon {
  flex: 0 0 auto;
  line-height: 1.55;
}
.qz__link {
  border: none;
  background: transparent;
  padding: 2px 0;
  color: var(--muted);
  font-size: var(--fs-xs);
  text-decoration: underline;
  cursor: pointer;
}
.qz__link:hover {
  color: var(--text-h);
}
.selftest__hints {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px dashed var(--border);
}
.selftest__hints-label {
  font-size: var(--fs-sm);
  font-weight: 650;
  color: var(--text-h);
}
.selftest__hintbtns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.selftest__hintbtns .btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}
.selftest__hintbtns .btn:not(:disabled):hover {
  border-color: var(--accent);
}
.selftest__hintbody {
  padding: 8px 10px;
  border-radius: var(--radius-xs);
  background: color-mix(in srgb, var(--accent-bg) 55%, var(--panel));
  color: var(--text);
  font-size: var(--fs-sm);
  line-height: 1.65;
}
.selftest__steps {
  margin: 6px 0 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.selftest__code {
  margin: 7px 0 0;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  background: var(--code-bg);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1.55;
  overflow-x: auto;
  white-space: pre;
}
.selftest__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px dashed var(--border);
}
.selftest__tip {
  font-size: var(--fs-xs);
  line-height: 1.5;
  color: var(--muted);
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

/* A4：AI 时代看懂代码小栏目 */
.ai-card {
  border-color: color-mix(in srgb, #f59e0b 32%, var(--border));
  background:
    radial-gradient(360px 160px at 100% 0%, color-mix(in srgb, #f59e0b 10%, transparent), transparent 70%),
    var(--panel);
}
.ai-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.ai-card__head .card__title {
  margin-bottom: 4px;
}
.ai-card__head .card__hint {
  margin-bottom: 0;
}
.ai-card__score {
  flex: 0 0 auto;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, #f59e0b 40%, var(--border));
  background: color-mix(in srgb, #f59e0b 10%, var(--panel));
  color: var(--text-h);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}
.ai-card__done {
  margin: 0 0 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, #22c55e 42%, var(--border));
  background: color-mix(in srgb, #22c55e 10%, var(--panel));
  color: var(--text-h);
  font-size: 12.5px;
  font-weight: 650;
}
.ai-qz {
  margin-top: 2px;
}
.ai-snippet {
  margin: -2px 0 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--code-bg);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>

<style scoped>
/* 移动端：按钮加大、输入字体 ≥16px 防 iOS 聚焦缩放 */
@media (max-width: 980px) {
  .btn {
    padding: 12px 16px;
  }
  .qz__opt {
    min-height: 42px;
    padding: 10px 11px;
  }
  .qz__link {
    padding: 6px 0;
  }
  .detail__title {
    font-size: 22px;
  }
  .textarea {
    font-size: 16px;
  }
}
</style>
