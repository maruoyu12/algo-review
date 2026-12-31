<script setup>
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AlgoSidebar from './components/AlgoSidebar.vue'
import AlgoDetail from './components/AlgoDetail.vue'
import EntryChooser from './components/EntryChooser.vue'
import DailyQuiz from './components/DailyQuiz.vue'
import LearningReport from './components/LearningReport.vue'
import PwaNotice from './components/PwaNotice.vue'
import { ALGORITHMS } from './data'
import { useTheme } from './composables/useTheme'
import { useProgress } from './composables/useProgress'
import { useEntryChoice } from './composables/useEntryChoice'

// 积木编程页独立布局（含 Blockly），懒加载成独立 chunk，不影响复习页首包
const BuilderPage = defineAsyncComponent(() => import('./builder/BuilderPage.vue'))

const route = useRoute()
const router = useRouter()
const { label: themeLabel, title: themeTitle, cycle: cycleTheme } = useTheme()
const { pickRandom, pickToday } = useProgress()
const { choice: entryChoice, setChoice: setEntryChoice } = useEntryChoice()

const isBuilder = computed(() => route.name === 'builder')
const isRootAlgo = computed(() => route.name === 'algo' && !route.params.id)
// 首次访问根路径显示入口选择；已经记住选择时直接进入对应模式
const isWelcome = computed(
  () => route.name === 'welcome' || (isRootAlgo.value && entryChoice.value !== 'review'),
)

const goWelcome = () => router.push('/welcome')
const goBuilder = () => {
  setEntryChoice('builder')
  router.push('/builder')
}
const onPickEntry = (key) => {
  setEntryChoice(key)
  if (key === 'builder') router.push('/builder')
  else if (route.name === 'welcome') router.push('/')
}

// 深链接 / 直接进入某个页面时同步记住入口选择
watch(
  [() => route.name, () => route.params.id, entryChoice],
  ([name, id, ch]) => {
    if (name === 'builder') {
      if (ch !== 'builder') setEntryChoice('builder')
      return
    }
    if (name === 'algo') {
      if (typeof id === 'string' && id) {
        if (ch !== 'review') setEntryChoice('review')
      } else if (ch === 'builder') {
        router.replace('/builder')
      }
    }
  },
  { immediate: true },
)

const query = ref('')
const dailyOpen = ref(false)
const dailyTab = ref('today')
const reportOpen = ref(false)
const openDaily = (tab = 'today') => {
  dailyTab.value = tab
  dailyOpen.value = true
}
const openReport = () => {
  dailyOpen.value = false
  reportOpen.value = true
}
// 移动端单栏时靠它切换“列表/详情”；深链接带算法 id 时直接进详情。
// 注意 router 首次导航是异步的，setup 时 params 可能还是空的，所以用 watch 而不是一次性初始化。
const showList = ref(true)
watch(
  () => route.params.id,
  (id) => {
    if (typeof id === 'string' && id) showList.value = false
  },
  { immediate: true },
)
const filterMode = ref('all')
const quizMode = ref(false)
const toast = ref('')
let toastTimer = null

const showToast = (msg) => {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2200)
}

// 当前算法由 URL 驱动：/#/bubble-sort 这样的深链接可以直接分享/收藏
const byId = new Map(ALGORITHMS.map((a) => [a.id, a]))
const activeId = computed(() => {
  const id = route.params.id
  return typeof id === 'string' && byId.has(id) ? id : (ALGORITHMS[0]?.id ?? '')
})
const activeAlgo = computed(() => byId.get(activeId.value) ?? null)

const selectAlgo = (id) => {
  setEntryChoice('review')
  router.push(`/${id}`)
  showList.value = false
}

const onRandom = () => {
  const pick = pickRandom(ALGORITHMS, filterMode.value)
  if (!pick) return
  quizMode.value = true
  selectAlgo(pick.id)
  showToast(`随机抽到「${pick.title}」，自测模式已开启`)
}

const onToday = () => {
  const pick = pickToday(ALGORITHMS)
  if (!pick) {
    showToast('都掌握啦，没有待复习的条目 🎉')
    return
  }
  quizMode.value = true
  selectAlgo(pick.id)
  showToast(`今日复习「${pick.title}」`)
}
</script>

<template>
  <!-- 积木编程页：独立布局（含 Blockly），不套复习页的侧栏壳 -->
  <BuilderPage v-if="isBuilder" />

  <!-- 入口选择：第一次来 / 主动切换入口 -->
  <EntryChooser v-else-if="isWelcome" @pick="onPickEntry" />

  <div v-else class="app-shell">
    <header class="topbar">
      <div class="topbar__left">
        <button class="iconbtn iconbtn--back" type="button" aria-label="返回列表" @click="showList = true">
          ←
        </button>
        <button class="brand brand--btn" type="button" title="返回入口，切换复习 / 积木" @click="goWelcome">
          <span class="brand__title">算法复习</span>
          <span class="brand__sub">离线 · Vue</span>
        </button>
      </div>
      <div class="topbar__tools">
        <input
          v-model.trim="query"
          class="search"
          type="search"
          placeholder="搜索：二分 / 快排 / BFS / 背包…"
          aria-label="搜索算法"
        />
        <button
          class="iconbtn iconbtn--tool"
          type="button"
          title="积木编程：用基础积木自己搭算法，实时生成代码并运行"
          @click="goBuilder"
        >
          🧩
        </button>
        <button
          class="iconbtn iconbtn--tool"
          type="button"
          title="随机抽题（优先没掌握的，进入自测）"
          @click="onRandom"
        >
          🎲
        </button>
        <button
          class="iconbtn iconbtn--tool"
          type="button"
          title="今日复习（最久没看且未掌握）"
          @click="onToday"
        >
          🎯
        </button>
        <button class="iconbtn iconbtn--tool" type="button" :title="themeTitle" @click="cycleTheme">
          {{ themeLabel }}
        </button>
      </div>
    </header>

    <div class="body">
      <aside class="sidebar" :class="{ 'sidebar--mobileHidden': !showList }">
        <AlgoSidebar
          v-model:filter-mode="filterMode"
          :algorithms="ALGORITHMS"
          :query="query"
          :active-id="activeId"
          @select="selectAlgo"
          @open-daily="openDaily('today')"
          @open-book="openDaily('wrong')"
          @open-report="openReport"
        />
      </aside>

      <main class="main" :class="{ 'main--mobileHidden': showList }">
        <AlgoDetail
          v-if="activeAlgo"
          :algo="activeAlgo"
          :quiz="quizMode"
          @toggle-quiz="quizMode = !quizMode"
        />
        <div v-else class="empty">没有找到算法条目</div>
      </main>
    </div>

    <transition name="toast">
      <div v-if="toast" class="toast" role="status">{{ toast }}</div>
    </transition>
  </div>

  <DailyQuiz v-if="dailyOpen" :initial-tab="dailyTab" @close="dailyOpen = false" @open-report="openReport" />
  <LearningReport v-if="reportOpen" @close="reportOpen = false" />
  <PwaNotice />
</template>

<style scoped>
.brand--btn {
  border: none;
  background: transparent;
  padding: 2px 0;
  font: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: var(--radius-xs);
}
.brand--btn:hover .brand__title {
  color: var(--accent);
}
.toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  background: color-mix(in srgb, var(--panel) 92%, var(--accent-bg));
  border: 1px solid var(--accent-border);
  color: var(--text-h);
  border-radius: 12px;
  padding: 10px 16px;
  font-size: 13px;
  box-shadow: var(--shadow);
  z-index: 50;
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}
</style>
