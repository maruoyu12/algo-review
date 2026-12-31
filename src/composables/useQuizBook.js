import { computed, reactive, watch } from 'vue'

// 错题本（localStorage 持久化，无账号）：
// { records: { [questionId]: { algoId, wrong, right, reveals, lastAt, lastWrongAt, lastCorrectAt } } }
const KEY = 'algo-review-quizbook-v1'

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (raw && typeof raw === 'object' && raw.records && typeof raw.records === 'object') {
      return { records: raw.records }
    }
  } catch {
    /* 存储损坏时从空开始 */
  }
  return { records: {} }
}

const state = reactive(load())

watch(
  state,
  (v) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v))
    } catch {
      /* 隐私模式下忽略 */
    }
  },
  { deep: true },
)

function ensure(id, algoId) {
  if (!state.records[id]) {
    state.records[id] = {
      algoId: algoId ?? '',
      wrong: 0,
      right: 0,
      reveals: 0,
      lastAt: 0,
      lastWrongAt: 0,
      lastCorrectAt: 0,
    }
  }
  if (algoId) state.records[id].algoId = algoId
  return state.records[id]
}

/** 单题掌握度：0 没掌握 / 1 复查中 / 2 已掌握 */
export function questionMastery(rec) {
  if (!rec) return 0
  if (rec.wrong > 0 && rec.right === 0) return 0
  if (rec.wrong > 0 && rec.right <= rec.wrong) return 1
  if (rec.right > 0) return 2
  if (rec.reveals > 0) return 0
  return 0
}

export const QUESTION_MASTERY_LABELS = ['还没掌握', '复查中', '已掌握']

export function useQuizBook() {
  const getRecord = (questionId) => state.records[questionId] ?? null

  const recordAttempt = ({ algoId, questionId, correct }) => {
    if (!questionId) return
    const rec = ensure(questionId, algoId)
    const now = Date.now()
    rec.lastAt = now
    if (correct) {
      rec.right += 1
      rec.lastCorrectAt = now
    } else {
      rec.wrong += 1
      rec.lastWrongAt = now
    }
  }

  const recordReveal = ({ algoId, questionId }) => {
    if (!questionId) return
    const rec = ensure(questionId, algoId)
    rec.reveals += 1
    rec.lastAt = Date.now()
  }

  const removeRecord = (questionId) => {
    if (questionId && state.records[questionId]) delete state.records[questionId]
  }

  const clearRecords = () => {
    state.records = {}
  }

  const recordEntries = computed(() =>
    Object.entries(state.records).map(([questionId, rec]) => ({ questionId, ...rec })),
  )

  const wrongEntries = computed(() =>
    Object.entries(state.records)
      .filter(([, r]) => (r?.wrong ?? 0) > 0 || ((r?.reveals ?? 0) > 0 && (r?.right ?? 0) === 0))
      .map(([questionId, rec]) => ({ questionId, ...rec })),
  )

  const stats = computed(() => {
    const entries = wrongEntries.value
    return {
      wrongTotal: entries.length,
      weak: entries.filter((e) => questionMastery(e) === 0).length,
      reviewing: entries.filter((e) => questionMastery(e) === 1).length,
      mastered: entries.filter((e) => questionMastery(e) === 2).length,
      attempts: Object.values(state.records).reduce((n, r) => n + (r?.wrong ?? 0) + (r?.right ?? 0), 0),
    }
  })

  return {
    getRecord,
    recordAttempt,
    recordReveal,
    removeRecord,
    clearRecords,
    recordEntries,
    wrongEntries,
    stats,
  }
}
