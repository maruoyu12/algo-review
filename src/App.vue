<script setup>
import { computed, ref } from 'vue'
import AlgoSidebar from './components/AlgoSidebar.vue'
import AlgoDetail from './components/AlgoDetail.vue'
import { ALGORITHMS } from './data/algorithms'

const query = ref('')
const activeId = ref(ALGORITHMS[0]?.id ?? '')
const showList = ref(true)

const activeAlgo = computed(() => ALGORITHMS.find((a) => a.id === activeId.value) ?? null)

const selectAlgo = (id) => {
  activeId.value = id
  showList.value = false
}
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar__left">
        <button class="iconbtn iconbtn--back" type="button" aria-label="返回列表" @click="showList = true">
          ←
        </button>
        <div class="brand">
          <span class="brand__title">算法复习</span>
          <span class="brand__sub">离线 · Vue</span>
        </div>
      </div>
      <div class="topbar__right">
        <input
          v-model.trim="query"
          class="search"
          type="search"
          placeholder="搜索：二分 / 快排 / BFS / 背包…"
          aria-label="搜索算法"
        />
      </div>
    </header>

    <div class="body">
      <aside class="sidebar" :class="{ 'sidebar--mobileHidden': !showList }">
        <AlgoSidebar
          :algorithms="ALGORITHMS"
          :query="query"
          :active-id="activeId"
          @select="selectAlgo"
        />
      </aside>

      <main class="main" :class="{ 'main--mobileHidden': showList }">
        <AlgoDetail v-if="activeAlgo" :algo="activeAlgo" />
        <div v-else class="empty">没有找到算法条目</div>
      </main>
    </div>
  </div>
</template>
