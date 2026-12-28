import { computed, ref } from 'vue'

// 主题三态单例：'auto'（跟随系统）/ 'light' / 'dark'
const KEY = 'algo-review-theme'
const theme = ref(safeGet() ?? 'auto')

function safeGet() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function apply() {
  const el = document.documentElement
  if (theme.value === 'auto') delete el.dataset.theme
  else el.dataset.theme = theme.value
}

apply()

export function useTheme() {
  const cycle = () => {
    theme.value = theme.value === 'auto' ? 'dark' : theme.value === 'dark' ? 'light' : 'auto'
    try {
      localStorage.setItem(KEY, theme.value)
    } catch {
      /* 隐私模式下忽略 */
    }
    apply()
  }
  const label = computed(() => (theme.value === 'auto' ? '🌗' : theme.value === 'dark' ? '🌙' : '☀️'))
  const title = computed(
    () =>
      `主题：${theme.value === 'auto' ? '跟随系统' : theme.value === 'dark' ? '深色' : '浅色'}（点击切换）`,
  )
  return { theme, cycle, label, title }
}
