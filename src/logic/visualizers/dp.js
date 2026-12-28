// 动态规划类的 trace：knapsack-01 / lis-length
import { dpStep } from './helpers.js'

export function traceKnapsack(input) {
  const weights = input?.weights
  const values = input?.values
  const capacity = Number(input?.capacity)
  if (!Array.isArray(weights) || !Array.isArray(values)) {
    throw new Error('需要对象：{ weights: [...], values: [...], capacity: n }')
  }
  if (weights.length !== values.length) throw new Error('weights 和 values 长度必须一致')
  if (!Number.isFinite(capacity) || capacity < 0 || Math.floor(capacity) !== capacity) {
    throw new Error('capacity 必须是非负整数')
  }
  if (weights.length > 20)
    throw new Error(`背包演示最多支持 20 个物品（当前 ${weights.length} 个），请缩小输入。`)
  if (capacity > 40) throw new Error(`背包演示最多支持容量 40（当前 ${capacity}），请缩小输入。`)

  const W = capacity
  const dp = Array(W + 1).fill(0)
  const steps = []

  steps.push(
    dpStep(dp, `初始化：dp[c] 表示容量 c 能装出的最大价值，全 0（共 ${weights.length} 个物品待考虑）`, {
      active: -1,
      kv: { 阶段: '初始化' },
    }),
  )

  for (let i = 0; i < weights.length; i++) {
    const w = Number(weights[i])
    const v = Number(values[i])
    if (!Number.isFinite(w) || !Number.isFinite(v)) throw new Error('weights/values 必须是数字')
    steps.push(
      dpStep(
        dp,
        `考虑第 ${i + 1} 个物品（w=${w}, v=${v}）：容量从 ${W} 往下扫到 ${w}，倒序保证每个物品只选一次`,
        {
          active: -1,
          kv: { 阶段: '考虑物品', 物品: `${i + 1}（w=${w}, v=${v}）` },
        },
      ),
    )
    for (let c = W; c >= w; c--) {
      const keep = dp[c]
      const take = dp[c - w] + v
      if (take > keep) {
        dp[c] = take
        steps.push(
          dpStep(dp, `dp[${c}] = max(不选=${keep}, 选=${dp[c - w]}+${v}) = ${take}，更新`, {
            active: c,
            kv: { 阶段: '更新', 物品: `${i + 1}（w=${w}, v=${v}）`, 容量: c },
          }),
        )
      }
    }
  }

  steps.push(
    dpStep(dp, `完成：最优值 = dp[${W}] = ${dp[W]}`, { active: W, kv: { 阶段: '完成', 最优值: dp[W] } }),
  )
  return {
    view: 'dp',
    title: '0/1 背包过程（一维 dp）',
    static: { cols: Array.from({ length: W + 1 }, (_, c) => c), rowLabel: 'dp' },
    steps,
  }
}

export function traceLis(input) {
  if (!Array.isArray(input)) throw new Error('需要数组输入，例如 [10,9,2,5,3,7]')
  const nums = input.map(Number)
  if (nums.some((x) => !Number.isFinite(x))) throw new Error('数组元素必须是数字')
  if (nums.length > 40) throw new Error(`LIS 演示最多支持 40 个元素（当前 ${nums.length} 个），请缩小输入。`)

  const n = nums.length
  const dp = Array(n).fill(1) // dp[i] = 以 nums[i] 结尾的 LIS 长度
  const steps = []
  const snap = (note, active, kv = {}) => steps.push(dpStep(dp, note, { active, kv }))

  for (let i = 0; i < n; i++) {
    snap(`考虑 nums[${i}] = ${nums[i]}：往前找比它小的 j，让 LIS 接在后面`, i, { i, 当前值: nums[i] })
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1
        snap(`nums[${j}] = ${nums[j]} < ${nums[i]}，接上：dp[${i}] = dp[${j}] + 1 = ${dp[i]}`, i, {
          i,
          接自: `j=${j}`,
        })
      }
    }
  }

  const ans = Math.max(0, ...dp)
  snap(`完成：LIS 长度 = max(dp) = ${ans}`, -1, { 阶段: '完成', LIS长度: ans })
  return {
    view: 'dp',
    title: '最长递增子序列（O(n²) 动态规划视角，与运行结果一致）',
    static: { cols: nums, rowLabel: 'dp' },
    steps,
  }
}
