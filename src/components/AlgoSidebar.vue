<script setup>
import { computed } from 'vue'

const props = defineProps({
  algorithms: { type: Array, required: true },
  query: { type: String, default: '' },
  activeId: { type: String, required: true },
})

const emit = defineEmits(['select'])

const normalized = computed(() => props.query.trim().toLowerCase())

const filtered = computed(() => {
  if (!normalized.value) return props.algorithms
  const q = normalized.value
  return props.algorithms.filter((a) => {
    const hay = `${a.title} ${a.category} ${a.summary}`.toLowerCase()
    return hay.includes(q)
  })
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
</script>

<template>
  <nav class="nav">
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
        <div class="item__title">{{ a.title }}</div>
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
  border-radius: 12px;
  padding: 9px 10px;
  cursor: pointer;
  transition: transform 0.05s, border-color 0.2s, background 0.2s;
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
}
.item__summary {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.25;
}
</style>

