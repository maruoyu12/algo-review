import { ref } from 'vue'

// 记住上次选择的入口：'review'（复习/面试）或 'builder'（积木/零基础）
const KEY = 'algo-review-entry-v1'

function safeGet() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'review' || v === 'builder' ? v : null
  } catch {
    return null
  }
}

const choice = ref(safeGet())

export function useEntryChoice() {
  const setChoice = (v) => {
    if (v !== 'review' && v !== 'builder') return
    choice.value = v
    try {
      localStorage.setItem(KEY, v)
    } catch {
      /* 隐私模式下忽略 */
    }
  }
  return { choice, setChoice }
}
