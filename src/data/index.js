// 每个算法一个文件（items/<id>.js），本文件负责注册并保持固定顺序。
// 新增算法：在 items/ 下加一个文件、在 ORDER 里加一个 id，即可自动出现在 UI。
import { ALGO_LIMIT_DEFAULTS } from './limits.js'

const modules = import.meta.glob('./items/*.js', { eager: true })

const ORDER = [
  'bubble-sort',
  'quick-sort',
  'merge-sort',
  'insertion-sort',
  'selection-sort',
  'binary-search',
  'linear-search',
  'gcd-euclid',
  'two-sum-sorted',
  'valid-parentheses',
  'max-subarray',
  'fib-dp',
  'knapsack-01',
  'dfs-stack',
  'bfs-queue',
  'two-sum-unsorted',
  'lcm-euclid',
  'fast-pow',
  'sieve-primes',
  'range-sum-queries',
  'reverse-string',
  'is-palindrome',
  'kmp-search',
  'next-greater-elements',
  'sliding-window-max',
  'topo-sort-kahn',
  'dijkstra',
  'dsu-components',
  'heap-sort',
  'merge-intervals',
  'lis-length',
]

const byId = new Map()
for (const mod of Object.values(modules)) {
  const item = mod.default
  if (item && typeof item.id === 'string') byId.set(item.id, item)
}

// 未列入 ORDER 的新文件追加在末尾，避免“写了文件但界面不出现”的困惑
const extras = [...byId.keys()].filter((id) => !ORDER.includes(id))
export const ALGORITHMS = [...ORDER, ...extras].map((id) => {
  const item = byId.get(id)
  // 统一补默认输入限额
  item.limits = { ...ALGO_LIMIT_DEFAULTS, ...(item.limits ?? {}) }
  return item
})

export function getAlgoById(id) {
  return byId.get(id) ?? null
}
