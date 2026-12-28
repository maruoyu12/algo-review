// 可视化 trace 冒烟测试：对全部已注册算法，用各条目的 defaultInput 跑一遍 trace，
// 校验步骤结构完整（有 note、数组型有 arr、dp 型有 row、rows 型有 rows 等），
// 并做语义校验：演示的最终状态必须与 run() 的真实输出一致。
// 运行：node scripts/verify-traces.mjs
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// 纯 Node 环境无法用 import.meta.glob，直接从源码注册表里抽 build 映射：
const registrySrc = readFileSync(join(root, 'src/logic/visualizers/index.js'), 'utf8')
if (!registrySrc.includes('VISUALIZERS')) throw new Error('注册表结构变化，请检查该脚本')

const { VISUALIZERS } = await import(pathToFileURL(join(root, 'src/logic/visualizers/index.js')).href)

const itemsDir = join(root, 'src/data/items')
let ok = 0
const failures = []

for (const file of readdirSync(itemsDir)
  .filter((f) => f.endsWith('.js'))
  .sort()) {
  const { default: item } = await import(pathToFileURL(join(itemsDir, file)).href)
  const entry = VISUALIZERS[item.id]
  if (!entry) {
    failures.push(`${item.id}: 未注册可视化（VISUALIZERS 里没有这一条）`)
    continue
  }
  try {
    const input = JSON.parse(item.defaultInput)
    const t = entry.build(input)
    if (!t || !Array.isArray(t.steps) || t.steps.length === 0) throw new Error('steps 为空')
    if (!t.view || !t.title) throw new Error('缺 view/title')
    const checkStep = (s, i) => {
      if (typeof s.note !== 'string' || !s.note) throw new Error(`step[${i}] 缺 note`)
      if (t.view === 'array' && !Array.isArray(s.arr)) throw new Error(`step[${i}] 缺 arr`)
      if (t.view === 'dp' && !Array.isArray(s.row)) throw new Error(`step[${i}] 缺 row`)
      if (t.view === 'match' && typeof s.ti === 'undefined') throw new Error(`step[${i}] 缺 ti`)
      if (t.view === 'rows' && !Array.isArray(s.rows)) throw new Error(`step[${i}] 缺 rows`)
    }
    t.steps.forEach(checkStep)

    // 语义校验：trace 的最终状态必须与 run() 的真实输出一致（防止“演示”和“结果”两张皮）
    const last = t.steps[t.steps.length - 1]
    const runOut = item.run(JSON.parse(item.defaultInput))
    const seq = (v) => JSON.stringify(v)
    const SORT_IDS = [
      'bubble-sort',
      'quick-sort',
      'merge-sort',
      'insertion-sort',
      'selection-sort',
      'heap-sort',
    ]
    if (SORT_IDS.includes(item.id)) {
      if (seq(last.arr) !== seq(runOut.map(Number))) {
        throw new Error(`最终数组与 run 输出不符：trace=${seq(last.arr)} vs run=${seq(runOut)}`)
      }
    }
    if (item.id === 'dijkstra') {
      const want = t.labels.map((n) => (runOut[n] === null ? '∞' : String(runOut[n])))
      const got = last.arr.map((x) => String(x))
      if (seq(got) !== seq(want)) {
        throw new Error(`最终 dist 与 run 输出不符：trace=${seq(got)} vs run=${seq(want)}`)
      }
    }
    if (item.id === 'knapsack-01') {
      const W = JSON.parse(item.defaultInput).capacity
      if (Number(last.row[W]) !== Number(runOut)) throw new Error('背包最终 dp[W] 与 run 输出不符')
    }
    if (item.id === 'lis-length') {
      if (Math.max(...last.row) !== Number(runOut)) throw new Error('LIS 最终 max(dp) 与 run 输出不符')
    }
    if (item.id === 'topo-sort-kahn') {
      const got = last.rows[2].map((c) => c.t)
      if (seq(got) !== seq(runOut.map(String))) throw new Error('拓扑序列与 run 输出不符')
    }
    // 新增的 18 个 trace 统一约定：最后一步 kv['结果'] = JSON.stringify(run 输出)
    const RESULT_KV_IDS = [
      'linear-search',
      'two-sum-unsorted',
      'next-greater-elements',
      'sliding-window-max',
      'max-subarray',
      'range-sum-queries',
      'reverse-string',
      'is-palindrome',
      'merge-intervals',
      'sieve-primes',
      'gcd-euclid',
      'lcm-euclid',
      'fast-pow',
      'fib-dp',
      'valid-parentheses',
      'dfs-stack',
      'bfs-queue',
      'dsu-components',
    ]
    if (RESULT_KV_IDS.includes(item.id)) {
      if (last.kv?.['结果'] !== seq(runOut)) {
        throw new Error(`最终 kv['结果'] 与 run 输出不符：trace=${last.kv?.['结果']} vs run=${seq(runOut)}`)
      }
    }
    ok++
    console.log(`✓ ${item.id}: ${t.steps.length} 步 (${t.view}/${t.variant ?? '-'})`)
  } catch (e) {
    failures.push(`${item.id}: ${e.message}`)
  }
}

console.log(`\n— ${ok} 个可视化 trace 通过（共 ${Object.keys(VISUALIZERS).length} 个已注册） —`)
if (failures.length) {
  for (const f of failures) console.error(`✗ ${f}`)
  process.exit(1)
}
