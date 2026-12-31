<script setup>
import { onBeforeUnmount, watch } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

// 后台定期检查新版本（长开的标签页也能发现更新）
const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000
let updateTimer = null
let readyHideTimer = null

const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    updateTimer = setInterval(() => {
      if (!registration.installing && navigator.onLine) {
        registration.update().catch(() => {
          /* 离线或网络抖动时忽略，下次检查再试 */
        })
      }
    }, UPDATE_CHECK_INTERVAL)
  },
})

watch(
  offlineReady,
  (ready) => {
    if (!ready) return
    clearTimeout(readyHideTimer)
    readyHideTimer = setTimeout(() => {
      offlineReady.value = false
    }, 4500)
  },
  { immediate: true },
)

const applyUpdate = () => updateServiceWorker(true)
const dismissUpdate = () => {
  needRefresh.value = false
}

onBeforeUnmount(() => {
  clearInterval(updateTimer)
  clearTimeout(readyHideTimer)
})
</script>

<template>
  <div class="pwa-layer" aria-live="polite">
    <transition name="pwa-pop">
      <div v-if="needRefresh" class="pwa-card pwa-card--update" role="status">
        <span class="pwa-card__icon" aria-hidden="true">✨</span>
        <div class="pwa-card__body">
          <strong>发现新版本</strong>
          <span>刷新后使用最新内容，离线缓存也会一起更新。</span>
        </div>
        <div class="pwa-card__actions">
          <button class="pwa-btn pwa-btn--ghost" type="button" @click="dismissUpdate">稍后</button>
          <button class="pwa-btn pwa-btn--primary" type="button" @click="applyUpdate">立即更新</button>
        </div>
      </div>
    </transition>

    <transition name="pwa-pop">
      <div v-if="offlineReady && !needRefresh" class="pwa-card pwa-card--ready" role="status">
        <span class="pwa-card__icon" aria-hidden="true">🌱</span>
        <div class="pwa-card__body">
          <strong>离线内容已就绪</strong>
          <span>断网也能继续看算法、练积木。</span>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.pwa-layer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  z-index: 100;
  display: flex;
  justify-content: center;
  padding: 0 12px;
  pointer-events: none;
}

.pwa-card {
  pointer-events: auto;
  width: min(100%, 440px);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #f1dcc6;
  border-radius: 18px;
  background: #fffaf1;
  color: #5b473b;
  box-shadow:
    0 14px 30px -16px rgba(150, 104, 72, 0.38),
    0 4px 10px -6px rgba(150, 104, 72, 0.2);
}

.pwa-card--update {
  flex-wrap: wrap;
}

.pwa-card__icon {
  flex: none;
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #ffe9d6;
  font-size: 17px;
  line-height: 1;
}

.pwa-card__body {
  flex: 1 1 170px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pwa-card__body strong {
  font-size: 14px;
  font-weight: 650;
  color: #4f3b30;
}

.pwa-card__body span {
  font-size: 12.5px;
  line-height: 1.45;
  color: #836858;
}

.pwa-card__actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.pwa-btn {
  min-height: 34px;
  padding: 0 13px;
  border-radius: 999px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    transform 0.18s ease;
}

.pwa-btn:active {
  transform: scale(0.97);
}

.pwa-btn--ghost {
  border: 1px solid #ecd7c1;
  background: transparent;
  color: #866b5a;
}

.pwa-btn--ghost:hover {
  background: #fff1e2;
}

.pwa-btn--primary {
  border: 1px solid transparent;
  background: linear-gradient(135deg, #ffae90 0%, #ee8d73 100%);
  color: #fffdf8;
}

.pwa-btn--primary:hover {
  filter: brightness(1.03);
}

.pwa-pop-enter-active,
.pwa-pop-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.pwa-pop-enter-from,
.pwa-pop-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.98);
}

@media (max-width: 420px) {
  .pwa-card {
    gap: 10px;
    padding: 11px 12px;
  }

  .pwa-card--update .pwa-card__actions {
    width: 100%;
    justify-content: flex-end;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pwa-pop-enter-active,
  .pwa-pop-leave-active {
    transition: opacity 0.15s ease;
  }

  .pwa-pop-enter-from,
  .pwa-pop-leave-to {
    transform: none;
  }
}
</style>
