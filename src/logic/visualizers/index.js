// 可视化注册表：新增演示只需
//   1) 写一个 trace 函数（输出统一 shape）
//   2) 在下面 VISUALIZERS 里注册一行
// AlgoVisualizer.vue 按 trace.view 选择渲染器，不需要改组件。
import {
  traceBubbleSort,
  traceQuickSort,
  traceMergeSort,
  traceInsertionSort,
  traceSelectionSort,
  traceHeapSort,
} from './sorting.js'
import { traceBinarySearch, traceTwoSumSorted, traceKmp } from './searching.js'
import { traceDijkstra, traceTopoKahn } from './graphs.js'
import { traceKnapsack, traceLis } from './dp.js'
import {
  traceLinearSearch,
  traceTwoSumUnsorted,
  traceNextGreater,
  traceSlidingWindowMax,
  traceMaxSubarray,
  traceRangeSum,
  traceReverseString,
  traceIsPalindrome,
  traceMergeIntervals,
  traceSievePrimes,
} from './linear.js'
import { traceGcd, traceLcm, traceFastPow, traceFibDP } from './math.js'
import { traceValidParentheses, traceDfsStack, traceBfsQueue, traceDsuComponents } from './structs.js'

export const VISUALIZERS = {
  'bubble-sort': { build: traceBubbleSort, defaultMs: 250 },
  'quick-sort': { build: traceQuickSort, defaultMs: 160 },
  'merge-sort': { build: traceMergeSort, defaultMs: 160 },
  'insertion-sort': { build: traceInsertionSort, defaultMs: 200 },
  'selection-sort': { build: traceSelectionSort, defaultMs: 200 },
  'heap-sort': { build: traceHeapSort, defaultMs: 200 },
  'binary-search': { build: traceBinarySearch, defaultMs: 600 },
  'linear-search': { build: traceLinearSearch, defaultMs: 500 },
  'two-sum-sorted': { build: traceTwoSumSorted, defaultMs: 600 },
  'two-sum-unsorted': { build: traceTwoSumUnsorted, defaultMs: 500 },
  'kmp-search': { build: traceKmp, defaultMs: 400 },
  dijkstra: { build: traceDijkstra, defaultMs: 500 },
  'topo-sort-kahn': { build: traceTopoKahn, defaultMs: 500 },
  'dfs-stack': { build: traceDfsStack, defaultMs: 400 },
  'bfs-queue': { build: traceBfsQueue, defaultMs: 400 },
  'valid-parentheses': { build: traceValidParentheses, defaultMs: 400 },
  'next-greater-elements': { build: traceNextGreater, defaultMs: 350 },
  'sliding-window-max': { build: traceSlidingWindowMax, defaultMs: 350 },
  'max-subarray': { build: traceMaxSubarray, defaultMs: 300 },
  'range-sum-queries': { build: traceRangeSum, defaultMs: 400 },
  'merge-intervals': { build: traceMergeIntervals, defaultMs: 400 },
  'reverse-string': { build: traceReverseString, defaultMs: 400 },
  'is-palindrome': { build: traceIsPalindrome, defaultMs: 400 },
  'knapsack-01': { build: traceKnapsack, defaultMs: 150 },
  'lis-length': { build: traceLis, defaultMs: 250 },
  'fib-dp': { build: traceFibDP, defaultMs: 250 },
  'gcd-euclid': { build: traceGcd, defaultMs: 500 },
  'lcm-euclid': { build: traceLcm, defaultMs: 500 },
  'fast-pow': { build: traceFastPow, defaultMs: 600 },
  'sieve-primes': { build: traceSievePrimes, defaultMs: 120 },
  'dsu-components': { build: traceDsuComponents, defaultMs: 350 },
}

// 步数上限：超过则均匀抽样，避免 UI 卡顿（保留最后一步）
const MAX_STEPS = 800

export function buildTrace(algoId, input) {
  const v = VISUALIZERS[algoId]
  if (!v) {
    return { view: 'none', title: '暂无动态演示', steps: [] }
  }
  const t = v.build(input)
  if ((t.steps?.length ?? 0) > MAX_STEPS) {
    const total = t.steps.length
    const stride = Math.ceil(total / MAX_STEPS)
    const sampled = []
    for (let k = 0; k < total; k += stride) sampled.push(t.steps[k])
    sampled[sampled.length - 1] = t.steps[total - 1]
    return { ...t, title: `${t.title}（已抽样）`, steps: sampled }
  }
  return t
}

export function hasVisualizer(algoId) {
  return algoId in VISUALIZERS
}

export function defaultSpeedMsFor(algoId) {
  return VISUALIZERS[algoId]?.defaultMs ?? 600
}

export function normalizeSpeedMs(ms) {
  const x = Number(ms)
  if (!Number.isFinite(x)) return 600
  return Math.max(60, Math.min(2000, Math.floor(x)))
}
