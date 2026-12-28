import { computed, reactive, watch } from 'vue'

// 学习进度单例（localStorage 持久化）：
// { [algoId]: { mastery: 0|1|2, starred: bool, lastAt: 时间戳, count: 复习次数 } }
const KEY = 'algo-review-progress-v1'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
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

export const MASTERY_LEVELS = [
  { v: 0, label: '不会' },
  { v: 1, label: '模糊' },
  { v: 2, label: '已掌握' },
]

export const FILTER_MODES = [
  { v: 'all', label: '全部' },
  { v: 'starred', label: '⭐' },
  { v: 'm0', label: '不会' },
  { v: 'm1', label: '模糊' },
  { v: 'm2', label: '已掌握' },
]

function ensure(id) {
  if (!state[id]) state[id] = { mastery: null, starred: false, lastAt: 0, count: 0 }
  return state[id]
}

export function useProgress() {
  const get = (id) => state[id] ?? null
  const starred = (id) => !!state[id]?.starred
  const mastery = (id) => state[id]?.mastery ?? null

  const toggleStar = (id) => {
    ensure(id).starred = !ensure(id).starred
  }
  const setMastery = (id, m) => {
    ensure(id).mastery = m
    markReviewed(id)
  }
  const markReviewed = (id) => {
    const e = ensure(id)
    e.lastAt = Date.now()
    e.count = (e.count ?? 0) + 1
  }

  const stats = computed(() => {
    const ids = Object.keys(state)
    const count = (m) => ids.filter((id) => state[id]?.mastery === m).length
    return {
      mastered: count(2),
      fuzzy: count(1),
      unknown: count(0),
      starred: ids.filter((id) => state[id]?.starred).length,
      seen: ids.filter((id) => state[id]?.lastAt).length,
    }
  })

  const matchFilter = (algo, mode) => {
    if (mode === 'starred') return starred(algo.id)
    if (mode === 'm0' || mode === 'm1' || mode === 'm2') return mastery(algo.id) === Number(mode[1])
    return true
  }

  /** 随机抽题：优先“没掌握”的（不会/模糊/没记录），都掌握了才抽全部 */
  const pickRandom = (algos, mode = 'all') => {
    const inScope = algos.filter((a) => matchFilter(a, mode))
    const pool = inScope.filter((a) => (mastery(a.id) ?? -1) < 2)
    const from = pool.length ? pool : inScope
    if (!from.length) return null
    return from[Math.floor(Math.random() * from.length)]
  }

  /** 今日复习：优先“未掌握且最久没看”的；全部已掌握则返回 null */
  const pickToday = (algos) => {
    const due = algos
      .filter((a) => (mastery(a.id) ?? -1) < 2)
      .sort((a, b) => (state[a.id]?.lastAt ?? 0) - (state[b.id]?.lastAt ?? 0))
    return due[0] ?? null
  }

  return {
    get,
    starred,
    mastery,
    toggleStar,
    setMastery,
    markReviewed,
    stats,
    matchFilter,
    pickRandom,
    pickToday,
  }
}
