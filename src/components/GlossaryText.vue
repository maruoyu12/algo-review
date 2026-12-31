<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { GLOSSARY, GLOSSARY_TERMS } from './terms'

const props = defineProps({
  text: { type: String, default: '' },
  // 跨多个讲解区块共享的 Set：同一个术语整页只在第一次出现时标注解释
  seen: { type: [Object, Set], default: null },
})

const active = ref(-1)
const tipStyle = ref({})

const segments = computed(() => {
  const source = String(props.text ?? '')
  const out = []
  let cursor = 0
  let guard = 0
  while (cursor < source.length && guard < 120) {
    guard += 1
    let found = null
    for (const term of GLOSSARY_TERMS) {
      const idx = source.indexOf(term, cursor)
      if (idx === -1) continue
      if (!found || idx < found.idx || (idx === found.idx && term.length > found.term.length)) {
        found = { idx, term }
      }
    }
    if (!found) {
      out.push({ type: 'text', value: source.slice(cursor) })
      break
    }
    if (found.idx > cursor) out.push({ type: 'text', value: source.slice(cursor, found.idx) })
    const already = props.seen ? props.seen.has(found.term) : false
    if (already) {
      out.push({ type: 'text', value: found.term })
    } else {
      if (props.seen) props.seen.add(found.term)
      out.push({
        type: 'term',
        value: found.term,
        tip: GLOSSARY[found.term],
        key: `${cursor}-${found.term}`,
      })
    }
    cursor = found.idx + found.term.length
  }
  return out
})

// 提示气泡用 fixed 定位并夹在视口内，避免靠边的术语被裁切
const showTip = (i, ev) => {
  const btn = ev?.currentTarget
  if (!btn) return
  const tip = btn.querySelector('.term__tip')
  if (!tip) return
  const r = btn.getBoundingClientRect()
  const tw = tip.offsetWidth || Math.min(250, window.innerWidth * 0.72)
  const th = tip.offsetHeight || 64
  const left = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2))
  let top = r.top - th - 8
  if (top < 8) top = Math.min(window.innerHeight - th - 8, r.bottom + 8)
  tipStyle.value = { left: `${Math.round(left)}px`, top: `${Math.round(top)}px` }
  active.value = i
}
const hideTip = () => {
  active.value = -1
}
const onEnter = (i, ev) => {
  if (ev.pointerType && ev.pointerType !== 'mouse') return
  showTip(i, ev)
}
const onFuncLeave = (ev) => {
  if (ev.pointerType && ev.pointerType !== 'mouse') return
  hideTip()
}
const onToggle = (i, ev) => {
  showTip(i, ev)
}
const onWindowScroll = () => {
  if (active.value !== -1) hideTip()
}
const onDocPointerDown = (ev) => {
  if (active.value === -1) return
  if (ev.target instanceof Element && ev.target.closest('.term')) return
  hideTip()
}
const onKeydown = (ev) => {
  if (ev.key === 'Escape') hideTip()
}
onMounted(() => {
  window.addEventListener('scroll', onWindowScroll, true)
  window.addEventListener('resize', onWindowScroll)
  document.addEventListener('pointerdown', onDocPointerDown, true)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onWindowScroll, true)
  window.removeEventListener('resize', onWindowScroll)
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <span class="gloss"
    ><template v-for="(seg, i) in segments" :key="seg.key || i"
      ><span v-if="seg.type === 'text'">{{ seg.value }}</span
      ><button
        v-else
        type="button"
        class="term"
        :class="{ 'term--open': active === i }"
        :aria-label="`${seg.value}：${seg.tip}`"
        :aria-expanded="active === i"
        @pointerenter="onEnter(i, $event)"
        @pointerleave="onFuncLeave($event)"
        @focus="showTip(i, $event)"
        @blur="hideTip()"
        @click.stop="onToggle(i, $event)"
      >
        {{ seg.value }}<span class="term__mark" aria-hidden="true">?</span>
        <span class="term__tip" role="tooltip" :style="active === i ? tipStyle : undefined">{{
          seg.tip
        }}</span>
      </button></template
    ></span
  >
</template>

<style scoped>
.gloss {
  display: inline;
}
.term {
  position: relative;
  display: inline;
  margin: 0;
  padding: 0 1px;
  border: 0;
  border-bottom: 1.5px dashed var(--accent);
  border-radius: 2px;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: inherit;
  cursor: help;
  text-align: inherit;
}
.term:hover,
.term:focus-visible,
.term--open {
  background: var(--accent-bg);
}
.term__mark {
  display: inline-block;
  margin-left: 1px;
  color: var(--accent);
  font-size: 0.68em;
  font-weight: 800;
  line-height: 1;
  vertical-align: super;
  user-select: none;
}
.term__tip {
  position: fixed;
  left: 8px;
  top: 8px;
  z-index: 70;
  width: max-content;
  max-width: min(250px, 72vw);
  padding: 8px 10px;
  border: 1px solid var(--accent-border);
  border-radius: 10px;
  background: var(--panel);
  color: var(--text-h);
  box-shadow: 0 10px 24px -12px rgba(40, 24, 60, 0.45);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.55;
  text-align: left;
  white-space: normal;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(3px);
  transition:
    opacity 0.14s ease,
    transform 0.14s ease,
    visibility 0.14s ease;
}
.term:hover .term__tip,
.term:focus-visible .term__tip,
.term--open .term__tip {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}
</style>
