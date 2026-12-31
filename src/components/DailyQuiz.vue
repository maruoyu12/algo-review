<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ALGORITHMS } from '../data'
import { useProgress } from '../composables/useProgress'
import { QUESTION_MASTERY_LABELS, questionMastery, useQuizBook } from '../composables/useQuizBook'
import { buildQuestionPool, localDateKey, reasonForQuestion, recommendDailyQuestions } from './dailyQuiz'

const props = defineProps({
  initialTab: { type: String, default: 'today' },
})
const emit = defineEmits(['close', 'open-report'])

const DAILY_KEY = 'algo-review-daily-v1'
const { get: getProgress } = useProgress()
const { getRecord, recordAttempt, recordReveal, wrongEntries, removeRecord } = useQuizBook()

const tab = ref(props.initialTab === 'wrong' ? 'wrong' : 'today')
const pool = computed(() => buildQuestionPool(ALGORITHMS))
const poolById = computed(() => new Map(pool.value.map((q) => [q.id, q])))
const todayList = ref([])

const session = ref(null) // { mode: 'today' | 'wrong', items: [...], idx }
const wrongPicks = ref([])
const solved = ref(false)
const revealed = ref(false)
const finished = ref(false)
const sessionResults = ref([])

const currentQuestion = computed(() => session.value?.items[session.value.idx] ?? null)
const isLast = computed(() => {
  const s = session.value
  return Boolean(s && s.idx >= s.items.length - 1)
})

const wrongList = computed(() => {
  const list = []
  for (const e of wrongEntries.value) {
    const q = poolById.value.get(e.questionId)
    if (!q) continue
    list.push({ ...q, rec: e, mastery: questionMastery(e) })
  }
  return list.sort(
    (a, b) =>
      a.mastery - b.mastery ||
      (b.rec.lastWrongAt ?? b.rec.lastAt ?? 0) - (a.rec.lastWrongAt ?? a.rec.lastAt ?? 0),
  )
})
const wrongStats = computed(() => ({
  weak: wrongList.value.filter((x) => x.mastery === 0).length,
  reviewing: wrongList.value.filter((x) => x.mastery === 1).length,
  mastered: wrongList.value.filter((x) => x.mastery === 2).length,
}))

const firstTryCount = computed(() => sessionResults.value.filter((r) => r.status === 'first').length)
const retryCount = computed(() => sessionResults.value.filter((r) => r.status === 'retry').length)
const revealCount = computed(() => sessionResults.value.filter((r) => r.status === 'revealed').length)
const doneEmoji = computed(() => {
  const total = sessionResults.value.length || 1
  if (firstTryCount.value / total >= 0.6) return '🌟'
  if (retryCount.value >= revealCount.value) return '💪'
  return '🌱'
})
const STATUS_LABELS = { first: '一次答对', retry: '改正后答对', revealed: '看了解析' }

const loadTodayList = () => {
  const today = localDateKey()
  const recommended = recommendDailyQuestions(pool.value, {
    getProgress,
    getRecord,
    now: Date.now(),
    count: 5,
  })
  const recById = new Map(recommended.map((q) => [q.id, q]))
  try {
    const cached = JSON.parse(localStorage.getItem(DAILY_KEY) ?? 'null')
    if (cached?.date === today && Array.isArray(cached.ids)) {
      const kept = cached.ids.map((id) => poolById.value.get(id)).filter(Boolean)
      const ids = new Set(kept.map((q) => q.id))
      const merged = [...kept]
      for (const q of recommended) {
        if (merged.length >= 5) break
        if (!ids.has(q.id)) {
          merged.push(q)
          ids.add(q.id)
        }
      }
      if (merged.length) {
        return merged.map((q) => ({
          ...q,
          reason:
            recById.get(q.id)?.reason ?? reasonForQuestion(q, { getProgress, getRecord, now: Date.now() }),
        }))
      }
    }
  } catch {
    /* 坏缓存忽略，重新推荐 */
  }
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify({ date: today, ids: recommended.map((q) => q.id) }))
  } catch {
    /* 隐私模式忽略 */
  }
  return recommended
}

const resetPlayState = () => {
  wrongPicks.value = []
  solved.value = false
  revealed.value = false
}

const startSession = (items, mode = 'today') => {
  if (!items?.length) {
    session.value = null
    return
  }
  session.value = { mode, items: items.map((q) => ({ ...q })), idx: 0 }
  resetPlayState()
  sessionResults.value = []
  finished.value = false
}

const restartSession = () => {
  const s = session.value
  if (!s) return
  startSession(s.items, s.mode)
}

const switchTab = (next) => {
  tab.value = next === 'wrong' ? 'wrong' : 'today'
  resetPlayState()
  finished.value = false
  sessionResults.value = []
  if (tab.value === 'wrong') {
    session.value = null
  } else {
    startSession(todayList.value, 'today')
  }
}

const backToWrongBook = () => {
  tab.value = 'wrong'
  session.value = null
  finished.value = false
  resetPlayState()
}

const answer = (oi) => {
  const q = currentQuestion.value
  if (!q || solved.value || revealed.value) return
  if (wrongPicks.value.includes(oi)) return
  if (oi === q.answer) {
    const hadWrong = wrongPicks.value.length > 0
    solved.value = true
    recordAttempt({ algoId: q.algoId, questionId: q.id, correct: true })
    sessionResults.value = [
      ...sessionResults.value,
      { id: q.id, title: q.algoTitle, status: hadWrong ? 'retry' : 'first' },
    ]
  } else {
    wrongPicks.value = [...wrongPicks.value, oi]
    recordAttempt({ algoId: q.algoId, questionId: q.id, correct: false })
  }
}

const revealCurrent = () => {
  const q = currentQuestion.value
  if (!q || solved.value || revealed.value) return
  revealed.value = true
  recordReveal({ algoId: q.algoId, questionId: q.id })
  sessionResults.value = [...sessionResults.value, { id: q.id, title: q.algoTitle, status: 'revealed' }]
}

const nextQuestion = () => {
  const s = session.value
  if (!s) return
  if (s.idx >= s.items.length - 1) {
    finished.value = true
    return
  }
  s.idx += 1
  resetPlayState()
}

const startWrongPractice = () => {
  if (!wrongList.value.length) return
  startSession(wrongList.value, 'wrong')
}

const startSingleWrong = (item) => {
  startSession([item], 'wrong')
}

const removeWrong = (id) => {
  removeRecord(id)
}

const agoText = (ts) => {
  if (!ts) return '还没做过'
  const diff = Math.max(0, Date.now() - ts)
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`
  return `${Math.floor(diff / 86400000)} 天前`
}

let prevOverflow = ''
const onKeydown = (e) => {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => {
  prevOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKeydown)
  todayList.value = loadTodayList()
  if (tab.value === 'today') startSession(todayList.value, 'today')
})

onBeforeUnmount(() => {
  document.body.style.overflow = prevOverflow
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="dq" role="dialog" aria-modal="true" aria-label="今日 5 题与错题本" @click.self="emit('close')">
    <div class="dq__card">
      <header class="dq__head">
        <div class="dq__headtext">
          <div class="dq__title">{{ tab === 'today' ? '📅 今日 5 题' : '📕 错题本' }}</div>
          <div class="dq__sub">
            {{
              tab === 'today'
                ? '按「错题 + 没掌握 + 最久没看」组合推荐，每天 5 道'
                : '答错的小题都会记在这里，弄懂后可以移除'
            }}
          </div>
        </div>
        <button class="dq__close" type="button" aria-label="关闭" @click="emit('close')">✕</button>
      </header>

      <nav class="dq__tabs" role="tablist" aria-label="切换今日 5 题 / 错题本">
        <button
          class="dq__tab"
          :class="{ 'dq__tab--on': tab === 'today' }"
          type="button"
          role="tab"
          :aria-selected="tab === 'today'"
          @click="switchTab('today')"
        >
          📅 今日 5 题
        </button>
        <button
          class="dq__tab"
          :class="{ 'dq__tab--on': tab === 'wrong' }"
          type="button"
          role="tab"
          :aria-selected="tab === 'wrong'"
          @click="switchTab('wrong')"
        >
          📕 错题本
          <span v-if="wrongList.length" class="dq__badge">{{ wrongList.length }}</span>
        </button>
      </nav>

      <div class="dq__body">
        <!-- 做题中 -->
        <template v-if="session && !finished && currentQuestion">
          <div class="dq__progressbar">
            <button v-if="session.mode === 'wrong'" class="dq__back" type="button" @click="backToWrongBook">
              ← 返回错题本
            </button>
            <span class="dq__progressText">
              {{ session.mode === 'wrong' ? '错题练习' : '今日 5 题' }} · 第 {{ session.idx + 1 }} /
              {{ session.items.length }} 题
            </span>
            <span class="dq__dots" aria-hidden="true">
              <span
                v-for="(it, i) in session.items"
                :key="it.id"
                class="dq__dot"
                :class="{
                  'dq__dot--done': i < session.idx || (i === session.idx && (solved || revealed)),
                  'dq__dot--now': i === session.idx && !(solved || revealed),
                }"
              ></span>
            </span>
          </div>

          <div class="dq__qmeta">
            <span class="dq__algotag">🧩 {{ currentQuestion.algoTitle }}</span>
            <span v-if="currentQuestion.kind === 'ai'" class="dq__aitag">🤖 AI 审题</span>
            <span v-if="currentQuestion.reason" class="dq__reason">
              {{ currentQuestion.reason }}
            </span>
          </div>
          <h3 class="dq__prompt">{{ currentQuestion.prompt }}</h3>

          <div class="dq__opts">
            <button
              v-for="(opt, oi) in currentQuestion.options"
              :key="oi"
              class="dq__opt"
              :class="{
                'dq__opt--right': (solved || revealed) && oi === currentQuestion.answer,
                'dq__opt--wrong': wrongPicks.includes(oi),
              }"
              type="button"
              :disabled="solved || revealed || wrongPicks.includes(oi)"
              @click="answer(oi)"
            >
              <span class="dq__optkey">{{ 'ABC'[oi] }}</span>
              <span>{{ opt }}</span>
            </button>
          </div>

          <div v-if="solved" class="dq__fb dq__fb--ok" role="status">
            <div>✅ 答对啦！</div>
            <div class="dq__explain">💡 {{ currentQuestion.explain }}</div>
          </div>
          <div v-else-if="revealed" class="dq__fb dq__fb--reveal" role="status">
            <div>💡 解析：{{ currentQuestion.explain }}</div>
          </div>
          <div v-else-if="wrongPicks.length" class="dq__fb dq__fb--bad" role="status">
            ❌ 不太对，再想一想；也可以点「不会，看解析」。
          </div>

          <div class="dq__actions">
            <button
              v-if="!solved && !revealed"
              class="dq__btn dq__btn--ghost"
              type="button"
              @click="revealCurrent"
            >
              不会，看解析
            </button>
            <button
              v-if="solved || revealed"
              class="dq__btn dq__btn--primary"
              type="button"
              @click="nextQuestion"
            >
              {{ isLast ? '看看今天的结果 →' : '下一题 →' }}
            </button>
          </div>
        </template>

        <!-- 完成总结 -->
        <template v-else-if="finished">
          <div class="dq__done">
            <div class="dq__doneemoji" aria-hidden="true">{{ doneEmoji }}</div>
            <div class="dq__donetitle">
              {{ session?.mode === 'wrong' ? '错题练习完成！' : '今日 5 题完成！' }}
            </div>
            <div class="dq__stats">
              <div class="dq__stat">
                <div class="dq__statnum">{{ firstTryCount }}</div>
                <div class="dq__statlabel">一次答对</div>
              </div>
              <div class="dq__stat">
                <div class="dq__statnum">{{ retryCount }}</div>
                <div class="dq__statlabel">改正后答对</div>
              </div>
              <div class="dq__stat">
                <div class="dq__statnum">{{ revealCount }}</div>
                <div class="dq__statlabel">看了解析</div>
              </div>
            </div>
            <div v-if="sessionResults.length" class="dq__reslist">
              <div v-for="r in sessionResults" :key="r.id" class="dq__resrow">
                <span class="dq__restitle">🧩 {{ r.title }}</span>
                <span class="dq__reschip" :class="`dq__reschip--${r.status}`">
                  {{ STATUS_LABELS[r.status] }}
                </span>
              </div>
            </div>
            <div class="dq__actions dq__actions--center">
              <template v-if="session?.mode === 'wrong'">
                <button class="dq__btn dq__btn--primary" type="button" @click="restartSession">
                  再练一遍
                </button>
                <button class="dq__btn" type="button" @click="backToWrongBook">返回错题本</button>
                <button class="dq__btn dq__btn--ghost" type="button" @click="emit('close')">完成</button>
              </template>
              <template v-else>
                <button class="dq__btn dq__btn--primary" type="button" @click="switchTab('wrong')">
                  📕 去错题本看看
                </button>
                <button class="dq__btn" type="button" @click="emit('open-report')">📊 看学习报告</button>
                <button class="dq__btn dq__btn--ghost" type="button" @click="emit('close')">
                  完成，回复习
                </button>
              </template>
            </div>
          </div>
        </template>

        <!-- 错题本列表 -->
        <template v-else-if="tab === 'wrong'">
          <div v-if="!wrongList.length" class="dq__empty">
            <div class="dq__emptyemoji" aria-hidden="true">🍀</div>
            <div class="dq__emptytitle">错题本还是空的</div>
            <div class="dq__emptysub">做「今日 5 题」或者算法详情里的自测时，答错的小题会自动记到这里。</div>
            <button class="dq__btn dq__btn--primary" type="button" @click="switchTab('today')">
              📅 去做今日 5 题
            </button>
          </div>
          <template v-else>
            <div class="dq__bookhead">
              <div class="dq__bookstat">
                共 {{ wrongList.length }} 道错题
                <span class="dq__statdot dq__statdot--weak">还没掌握 {{ wrongStats.weak }}</span>
                <span class="dq__statdot dq__statdot--review">复查中 {{ wrongStats.reviewing }}</span>
                <span class="dq__statdot dq__statdot--ok">已掌握 {{ wrongStats.mastered }}</span>
              </div>
              <button class="dq__btn dq__btn--primary" type="button" @click="startWrongPractice">
                ▶ 练一遍错题（{{ wrongList.length }}）
              </button>
            </div>
            <div class="dq__booklist">
              <article v-for="item in wrongList" :key="item.id" class="dq__bookitem">
                <div class="dq__booktop">
                  <span class="dq__algotag">🧩 {{ item.algoTitle }}</span>
                  <span class="dq__mlevel" :class="`dq__mlevel--${item.mastery}`">
                    {{ QUESTION_MASTERY_LABELS[item.mastery] }}
                  </span>
                </div>
                <div class="dq__bookprompt">{{ item.prompt }}</div>
                <div class="dq__bookmeta">
                  <template v-if="item.rec.wrong > 0">
                    错过 {{ item.rec.wrong }} 次 · 答对 {{ item.rec.right }} 次 · 最近
                    {{ agoText(item.rec.lastWrongAt) }}
                  </template>
                  <template v-else> 看过解析还没答对 · 最近 {{ agoText(item.rec.lastAt) }} </template>
                </div>
                <div class="dq__bookactions">
                  <button class="dq__btn" type="button" @click="startSingleWrong(item)">▶ 再练这题</button>
                  <button class="dq__btn dq__btn--ghost" type="button" @click="removeWrong(item.id)">
                    移除
                  </button>
                </div>
              </article>
            </div>
          </template>
        </template>

        <!-- 兜底空状态 -->
        <template v-else>
          <div class="dq__empty">
            <div class="dq__emptyemoji" aria-hidden="true">🌙</div>
            <div class="dq__emptytitle">今天暂时没有题目</div>
            <div class="dq__emptysub">题库好像空啦，刷新页面再试试。</div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dq {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(42, 30, 48, 0.42);
  backdrop-filter: blur(5px);
}
.dq__card {
  width: min(720px, 100%);
  max-height: min(88vh, 820px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 24px;
  border: 1px solid var(--accent-border);
  background:
    radial-gradient(
      460px 220px at 0% 0%,
      color-mix(in srgb, var(--accent-bg) 85%, transparent),
      transparent 70%
    ),
    var(--panel);
  box-shadow: 0 28px 60px -24px rgba(50, 28, 70, 0.45);
  color: var(--text);
}
.dq__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px 8px;
}
.dq__headtext {
  min-width: 0;
}
.dq__title {
  font-size: 18px;
  font-weight: 800;
  color: var(--text-h);
}
.dq__sub {
  margin-top: 3px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--muted);
}
.dq__close {
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  font-size: 14px;
  cursor: pointer;
}
.dq__close:hover {
  border-color: var(--accent-border);
}
.dq__tabs {
  display: flex;
  gap: 6px;
  padding: 4px 20px 10px;
  border-bottom: 1px solid var(--border);
  flex-wrap: wrap;
}
.dq__tab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: var(--control-h-sm, 34px);
  padding: 5px 12px;
  border-radius: 999px;
  border: 1.5px solid transparent;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}
.dq__tab:hover {
  color: var(--text-h);
}
.dq__tab--on {
  border-color: var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
}
.dq__badge {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
}
.dq__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 20px;
}
.dq__progressbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--muted);
}
.dq__back {
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  border-radius: 999px;
  padding: 3px 10px;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dq__back:hover {
  border-color: var(--accent-border);
}
.dq__dots {
  display: inline-flex;
  gap: 4px;
  margin-left: auto;
}
.dq__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--border);
}
.dq__dot--done {
  background: #8fcf9f;
}
.dq__dot--now {
  width: 18px;
  border-radius: 999px;
  background: var(--accent);
}
.dq__qmeta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  margin-bottom: 8px;
}
.dq__algotag {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
  font-size: 12px;
  font-weight: 700;
}
.dq__aitag {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, #f59e0b 45%, var(--border));
  background: color-mix(in srgb, #f59e0b 10%, var(--panel));
  color: var(--text-h);
  font-size: 11.5px;
  font-weight: 700;
}
.dq__reason {
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px dashed var(--border);
  color: var(--muted);
  font-size: 11.5px;
}
.dq__prompt {
  margin: 0 0 12px;
  font-size: 16px;
  line-height: 1.6;
  font-weight: 700;
  color: var(--text-h);
}
.dq__opts {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dq__opt {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.dq__opt:hover:not(:disabled) {
  border-color: var(--accent-border);
  background: var(--accent-bg);
}
.dq__opt:disabled {
  cursor: default;
}
.dq__optkey {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--accent-bg);
  color: var(--text-h);
  font-size: 12px;
  font-weight: 800;
  line-height: 22px;
  text-align: center;
}
.dq__opt--right {
  border-color: #22c55e;
  background: color-mix(in srgb, #22c55e 12%, var(--panel));
}
.dq__opt--wrong {
  border-color: #ef4444;
  background: color-mix(in srgb, #ef4444 9%, var(--panel));
  color: var(--muted);
}
.dq__fb {
  margin-top: 11px;
  padding: 9px 12px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.6;
  border: 1px solid var(--border);
}
.dq__fb--ok {
  border-color: color-mix(in srgb, #22c55e 45%, var(--border));
  background: color-mix(in srgb, #22c55e 10%, var(--panel));
  color: var(--text-h);
}
.dq__fb--bad {
  border-color: color-mix(in srgb, #ef4444 40%, var(--border));
  background: color-mix(in srgb, #ef4444 8%, var(--panel));
  color: var(--text-h);
}
.dq__fb--reveal {
  border-color: var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
}
.dq__explain {
  margin-top: 4px;
  color: var(--text);
}
.dq__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}
.dq__actions--center {
  justify-content: center;
}
.dq__btn {
  min-height: var(--control-h, 38px);
  padding: 7px 14px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  font-family: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    border-color 0.15s ease;
}
.dq__btn:hover {
  border-color: var(--accent-border);
  transform: translateY(-1px);
}
.dq__btn--primary {
  border-color: transparent;
  background: linear-gradient(135deg, var(--accent) 0%, color-mix(in srgb, var(--accent) 78%, #7c3aed) 100%);
  color: var(--accent-ink);
  font-weight: 750;
  box-shadow: 0 8px 16px -10px color-mix(in srgb, var(--accent) 70%, transparent);
}
.dq__btn--ghost {
  border-style: dashed;
  background: transparent;
  color: var(--muted);
}
.dq__done {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 4px 4px 2px;
}
.dq__doneemoji {
  font-size: 38px;
  line-height: 1.1;
}
.dq__donetitle {
  margin-top: 4px;
  font-size: 18px;
  font-weight: 800;
  color: var(--text-h);
}
.dq__stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 14px;
}
.dq__stat {
  min-width: 96px;
  padding: 10px 14px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: var(--panel);
}
.dq__statnum {
  font-size: 20px;
  font-weight: 800;
  color: var(--text-h);
}
.dq__statlabel {
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted);
}
.dq__reslist {
  width: 100%;
  max-width: 460px;
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
}
.dq__resrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 11px;
  border-radius: 11px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 75%, var(--code-bg));
  font-size: 12.5px;
}
.dq__restitle {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-h);
}
.dq__reschip {
  flex: 0 0 auto;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 650;
  border: 1px solid var(--border);
}
.dq__reschip--first {
  border-color: color-mix(in srgb, #22c55e 45%, var(--border));
  background: color-mix(in srgb, #22c55e 12%, var(--panel));
}
.dq__reschip--retry {
  border-color: color-mix(in srgb, #f59e0b 45%, var(--border));
  background: color-mix(in srgb, #f59e0b 10%, var(--panel));
}
.dq__reschip--revealed {
  border-color: var(--accent-border);
  background: var(--accent-bg);
}
.dq__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px;
  padding: 28px 12px 20px;
}
.dq__emptyemoji {
  font-size: 38px;
  line-height: 1.1;
}
.dq__emptytitle {
  font-size: 16px;
  font-weight: 800;
  color: var(--text-h);
}
.dq__emptysub {
  max-width: 400px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted);
}
.dq__empty .dq__btn {
  margin-top: 8px;
}
.dq__bookhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.dq__bookstat {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-h);
  font-weight: 650;
}
.dq__statdot {
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  font-size: 11.5px;
  font-weight: 600;
}
.dq__statdot--weak {
  border-color: color-mix(in srgb, #ef4444 40%, var(--border));
  background: color-mix(in srgb, #ef4444 8%, var(--panel));
}
.dq__statdot--review {
  border-color: color-mix(in srgb, #f59e0b 45%, var(--border));
  background: color-mix(in srgb, #f59e0b 9%, var(--panel));
}
.dq__statdot--ok {
  border-color: color-mix(in srgb, #22c55e 45%, var(--border));
  background: color-mix(in srgb, #22c55e 9%, var(--panel));
}
.dq__booklist {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dq__bookitem {
  padding: 11px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: var(--panel);
}
.dq__booktop {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.dq__mlevel {
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 650;
  border: 1px solid var(--border);
}
.dq__mlevel--0 {
  border-color: color-mix(in srgb, #ef4444 42%, var(--border));
  background: color-mix(in srgb, #ef4444 9%, var(--panel));
}
.dq__mlevel--1 {
  border-color: color-mix(in srgb, #f59e0b 45%, var(--border));
  background: color-mix(in srgb, #f59e0b 10%, var(--panel));
}
.dq__mlevel--2 {
  border-color: color-mix(in srgb, #22c55e 45%, var(--border));
  background: color-mix(in srgb, #22c55e 10%, var(--panel));
}
.dq__bookprompt {
  margin-top: 6px;
  font-size: 13.5px;
  line-height: 1.55;
  font-weight: 650;
  color: var(--text-h);
}
.dq__bookmeta {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--muted);
}
.dq__bookactions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 8px;
}
.dq__bookactions .dq__btn {
  min-height: 30px;
  padding: 4px 11px;
  font-size: 12px;
}
@media (max-width: 520px) {
  .dq {
    padding: 8px;
  }
  .dq__card {
    max-height: 94vh;
    border-radius: 18px;
  }
  .dq__head {
    padding: 13px 14px 6px;
  }
  .dq__tabs {
    padding: 4px 14px 9px;
  }
  .dq__body {
    padding: 13px 14px 16px;
  }
  .dq__prompt {
    font-size: 15px;
  }
  .dq__opt {
    font-size: 13.5px;
    padding: 9px 10px;
  }
  .dq__stat {
    min-width: 82px;
    padding: 8px 10px;
  }
  .dq__actions .dq__btn {
    flex: 1 1 auto;
    justify-content: center;
  }
}
</style>
