<script setup>
import { computed } from 'vue'
import { useProgress, FILTER_MODES } from '../composables/useProgress'

const props = defineProps({
  algorithms: { type: Array, required: true },
  query: { type: String, default: '' },
  activeId: { type: String, required: true },
  filterMode: { type: String, default: 'all' },
})

const emit = defineEmits(['select', 'update:filterMode'])

const { starred, mastery, stats, matchFilter } = useProgress()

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
