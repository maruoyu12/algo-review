<script setup>
import { computed } from 'vue'
import { useProgress, FILTER_MODES } from '../composables/useProgress'
import { useQuizBook } from '../composables/useQuizBook'

const props = defineProps({
  algorithms: { type: Array, required: true },
  query: { type: String, default: '' },
  activeId: { type: String, required: true },
  filterMode: { type: String, default: 'all' },
})

const emit = defineEmits(['select', 'update:filterMode', 'open-daily', 'open-book', 'open-report'])

const { starred, mastery, stats, matchFilter } = useProgress()
const { stats: quizStats } = useQuizBook()

const normalized = computed(() => props.query.trim().toLowerCase())

const filtered = computed(() => {
  const byText = () => {
    if (!normalized.value) return props.algorithms
    const q = normalized.value
    return props.algorithms.filter((a) => {
      // title/category/summary + aliases（别名，如“快排”→ 快速排序）
      const hay = `${a.title} ${a.category} ${a.summary} ${(a.aliases ?? []).join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
  }
  return byText().filter((a) => matchFilter(a, props.filterMode))
})

const groups = computed(() => {
  const m = new Map()
  for (const a of filtered.value) {
    const key = a.category || '其他'
    if (!m.has(key)) m.set(key, [])
    m.get(key).push(a)
  }
  return [...m.entries()].map(([category, items]) => ({ category, items }))
})

const statText = computed(() => {
  const s = stats.value
  const total = props.algorithms.length
  const parts = [`已掌握 ${s.mastered}/${total}`]
  if (s.unknown) parts.push(`不会 ${s.unknown}`)
  if (s.fuzzy) parts.push(`模糊 ${s.fuzzy}`)
  if (s.starred) parts.push(`收藏 ${s.starred}`)
  return parts.join(' · ')
})

const MASTERY_DOT = { 0: 'dot--red', 1: 'dot--amber', 2: 'dot--green' }
const masteryDot = (id) => {
  const m = mastery(id)
  return m === null || m === undefined ? null : (MASTERY_DOT[m] ?? null)
}
</script>

<template>
  <nav class="nav">
    <div class="daily">
      <button class="daily__btn daily__btn--today" type="button" @click="emit('open-daily')">
        <span class="daily__title">📅 今日 5 题</span>
        <span class="daily__sub">错题 + 没掌握 + 最久没看</span>
      </button>
      <button class="daily__btn daily__btn--book" type="button" @click="emit('open-book')">
        <span class="daily__title">
          📕 错题本
          <span v-if="quizStats.wrongTotal" class="daily__badge">{{ quizStats.wrongTotal }}</span>
        </span>
        <span class="daily__sub">{{ quizStats.wrongTotal ? '点开复习错题' : '暂无错题' }}</span>
      </button>
    </div>
    <button class="reportbtn" type="button" @click="emit('open-report')">
      <span class="reportbtn__title">📊 学习报告</span>
      <span class="reportbtn__sub">今天学得怎么样 · 给家长看</span>
    </button>

    <div class="progress" role="group" aria-label="按掌握程度筛选">
      <button
        v-for="f in FILTER_MODES"
        :key="f.v"
        class="progress__chip"
        :class="{ 'progress__chip--on': filterMode === f.v }"
        type="button"
        @click="emit('update:filterMode', f.v)"
      >
        {{ f.label }}
      </button>
      <div class="progress__stat">{{ statText }}</div>
    </div>

    <div v-if="filtered.length === 0" class="nav__empty">没有匹配结果</div>

    <section v-for="g in groups" :key="g.category" class="group">
      <div class="group__title">{{ g.category }}</div>
      <button
        v-for="a in g.items"
        :key="a.id"
        class="item"
        :class="{ 'item--active': a.id === activeId }"
        type="button"
        @click="emit('select', a.id)"
      >
        <div class="item__title">
          <span v-if="masteryDot(a.id)" class="dot" :class="masteryDot(a.id)" aria-hidden="true"></span>
          {{ a.title }}
          <span v-if="starred(a.id)" class="item__star" aria-label="已收藏">⭐</span>
        </div>
        <div class="item__summary">{{ a.summary }}</div>
      </button>
    </section>
  </nav>
</template>

<style scoped>
.nav {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px;
}
.daily {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.daily__btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  text-align: left;
  padding: 8px 9px;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  font-family: inherit;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    border-color 0.15s ease,
    background 0.15s ease;
}
.daily__btn:hover {
  transform: translateY(-1px);
  border-color: var(--accent-border);
}
.daily__btn--today {
  border-color: var(--accent-border);
  background:
    radial-gradient(
      90px 60px at 100% 0%,
      color-mix(in srgb, var(--accent) 16%, transparent),
      transparent 70%
    ),
    var(--accent-bg);
}
.daily__title {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  font-weight: 750;
  line-height: 1.3;
}
.daily__sub {
  font-size: 10.5px;
  line-height: 1.35;
  color: var(--muted);
}
.daily__badge {
  min-width: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-ink);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
}
.reportbtn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  border: 1.5px dashed var(--border);
  background: color-mix(in srgb, var(--panel) 70%, var(--code-bg));
  color: var(--text-h);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.reportbtn:hover {
  border-color: var(--accent-border);
  background: var(--accent-bg);
}
.reportbtn__title {
  font-size: 12.5px;
  font-weight: 750;
  white-space: nowrap;
}
.reportbtn__sub {
  font-size: 10.5px;
  color: var(--muted);
  text-align: right;
  line-height: 1.3;
}
.nav__empty {
  padding: 10px 12px;
  border: 1px dashed var(--border);
  border-radius: 10px;
  color: var(--muted);
}
.group__title {
  font-size: 12px;
  letter-spacing: 0.3px;
  color: var(--muted);
  margin: 0 0 8px;
  text-transform: uppercase;
}
.item {
  width: 100%;
  text-align: left;
  border: 1px solid var(--border);
  background: var(--panel);
  border-radius: var(--radius-sm);
  padding: 9px 10px;
  cursor: pointer;
  transition:
    transform 0.05s,
    border-color 0.2s,
    background 0.2s;
}
.item:hover {
  border-color: var(--accent-border);
}
.item:active {
  transform: translateY(1px);
}
.item--active {
  border-color: var(--accent);
  background: var(--accent-bg);
}
.item__title {
  font-size: 14px;
  color: var(--text-h);
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.item__star {
  font-size: 11px;
}
.item__summary {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.25;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex: 0 0 auto;
}
.dot--red {
  background: #ef4444;
}
.dot--amber {
  background: #f59e0b;
}
.dot--green {
  background: #22c55e;
}
</style>

<style scoped>
@media (max-width: 980px) {
  .progress__chip {
    padding: 7px 12px;
  }
}
</style>
