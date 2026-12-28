// 线性结构类 trace：线性查找 / 哈希两数之和 / 单调栈 / 单调队列 / Kadane / 前缀和 /
// 字符串反转 / 回文 / 合并区间 / 素数筛
// 约定：每个 trace 的最后一步 kv['结果'] = JSON.stringify(run 的真实输出)
import { requireArray, toNumbers, capLen, step, dpStep, rowStep, cell } from './helpers.js'

export function traceLinearSearch(input) {
  const arr = input?.arr
  const target = input?.target
  if (!Array.isArray(arr)) throw new Error('需要对象：{ arr: [...], target: ... }')

  const steps = []
  let found = -1
  for (let i = 0; i < arr.length; i++) {
    steps.push(
      step(
        arr,
        `检查 arr[${i}] = ${arr[i]}，${arr[i] === target ? '等于' : '不等于'} target`,
        { cur: i },
        null,
        {
          target,
          已比较: `${i + 1} 次`,
        },
      ),
    )
    if (arr[i] === target) {
      found = i
      break
    }
  }
  steps.push(
    step(
      arr,
      found >= 0 ? `找到 target，返回下标 ${found}` : '扫完整个数组，没找到，返回 -1',
      found >= 0 ? { done: found } : {},
      null,
      { target, 结果: JSON.stringify(found) },
    ),
  )
  return { view: 'array', variant: 'chips', title: '线性查找过程', steps }
}

export function traceTwoSumUnsorted(input) {
  const arr = input?.arr
  const target = input?.target
  if (!Array.isArray(arr)) throw new Error('需要对象：{ arr: [...], target: ... }')

  const seen = new Map()
  const steps = []
  const seenRow = () => [...seen.entries()].map(([k, v]) => cell(`${k}→${v}`))

  for (let i = 0; i < arr.length; i++) {
    const need = target - arr[i]
    steps.push(
      rowStep(
        [[...arr.map((x, k) => cell(x, k === i ? 'acc' : ''))], seenRow()],
        `看 arr[${i}] = ${arr[i]}：需要配对的数是 target - ${arr[i]} = ${need}，查哈希表里有没有`,
        { target, i, 需要找: need },
      ),
    )
    if (seen.has(need)) {
      const j = seen.get(need)
      steps.push(
        rowStep(
          [[...arr.map((x, k) => cell(x, k === i ? 'g' : k === j ? 'g' : ''))], seenRow()],
          `哈希表里已有 ${need}（下标 ${j}）！答案 = [${j}, ${i}]`,
          { target, 结果: JSON.stringify([j, i]) },
        ),
      )
      return { view: 'rows', title: '两数之和（哈希表）', static: { rows: ['数组', '哈希表 seen'] }, steps }
    }
    seen.set(arr[i], i)
    steps.push(
      rowStep(
        [[...arr.map((x, k) => cell(x, k === i ? 'acc' : ''))], seenRow()],
        `没找到 ${need}，把 ${arr[i]}→${i} 存进哈希表，继续往右`,
        { target, i },
      ),
    )
  }
  steps.push(
    rowStep([[...arr.map((x) => cell(x))], seenRow()], '扫完了也没有配对，返回 [-1, -1]', {
      target,
      结果: JSON.stringify([-1, -1]),
    }),
  )
  return { view: 'rows', title: '两数之和（哈希表）', static: { rows: ['数组', '哈希表 seen'] }, steps }
}

export function traceNextGreater(input) {
  const arr = toNumbers(requireArray(input, '需要数组'))
  capLen(arr, 40, '单调栈演示')

  const res = Array(arr.length).fill(-1)
  const st = []
  const steps = []
  const arrRow = (marks = {}) =>
    arr.map((v, k) => cell(v, marks.cur === k ? 'acc' : marks.done === k ? 'done' : ''))
  const stackRow = () => st.map((j) => cell(`${arr[j]}@${j}`, 'g'))
  const resRow = () => res.map((v) => cell(v))

  for (let i = 0; i < arr.length; i++) {
    steps.push(
      rowStep(
        [arrRow({ cur: i }), stackRow(), resRow()],
        `处理 arr[${i}] = ${arr[i]}：把栈里比它小的都弹出来`,
        {
          i,
          栈内规则: '下标对应的值保持递减',
        },
      ),
    )
    while (st.length && arr[st[st.length - 1]] < arr[i]) {
      const j = st.pop()
      res[j] = arr[i]
      steps.push(
        rowStep(
          [arrRow({ cur: i }), stackRow(), resRow()],
          `栈顶 ${arr[j]}@${j} < ${arr[i]}：弹出，它的“下一个更大元素” = ${arr[i]}`,
          {
            i,
            刚回填: j,
          },
        ),
      )
    }
    st.push(i)
    steps.push(
      rowStep([arrRow({ cur: i }), stackRow(), resRow()], `arr[${i}] 自己入栈，等它右边更大的数出现`, { i }),
    )
  }
  steps.push(
    rowStep([arrRow(), stackRow(), resRow()], `扫描结束：栈里剩下的元素右边没有更大的，结果保持 -1`, {
      结果: JSON.stringify(res),
    }),
  )
  return {
    view: 'rows',
    title: '下一个更大元素（单调栈）',
    static: { rows: ['数组', '栈(值@下标)', '结果'] },
    steps,
  }
}

export function traceSlidingWindowMax(input) {
  const arr = input?.arr
  const k = Number(input?.k)
  if (!Array.isArray(arr)) throw new Error('需要对象：{ arr: [...], k: n }')
  const K = k
  const nums = toNumbers(arr)
  capLen(nums, 40, '滑动窗口演示')
  if (!(K > 0)) throw new Error('k 必须是正整数')

  const q = []
  const res = []
  const steps = []
  const arrRow = (cur = -1) =>
    nums.map((v, i) => cell(v, i === cur ? 'acc' : q.length && i >= q[0] && i <= cur ? 'g' : ''))
  const queueRow = () => q.map((j) => cell(`${nums[j]}@${j}`))
  const resRow = () => res.map((v) => cell(v))

  for (let i = 0; i < nums.length; i++) {
    steps.push(
      rowStep([arrRow(i), queueRow(), resRow()], `窗口右移：新进入的是 nums[${i}] = ${nums[i]}`, {
        i,
        窗口: `[${Math.max(0, i - K + 1)}, ${i}]`,
      }),
    )
    if (q.length && q[0] <= i - K) {
      const out = q.shift()
      steps.push(
        rowStep([arrRow(i), queueRow(), resRow()], `队头 ${nums[out]}@${out} 已滑出窗口，出队`, { i }),
      )
    }
    while (q.length && nums[q[q.length - 1]] <= nums[i]) {
      const popped = q.pop()
      steps.push(
        rowStep(
          [arrRow(i), queueRow(), resRow()],
          `队尾 ${nums[popped]} ≤ ${nums[i]}：它不可能再成为最大值，从队尾弹出`,
          { i },
        ),
      )
    }
    q.push(i)
    if (i >= K - 1) {
      res.push(nums[q[0]])
      steps.push(
        rowStep(
          [arrRow(i), queueRow(), resRow()],
          `窗口成形：队头 ${nums[q[0]]} 就是窗口 [${i - K + 1}, ${i}] 的最大值，记入结果`,
          {
            i,
            窗口最大: nums[q[0]],
          },
        ),
      )
    }
  }
  steps.push(rowStep([arrRow(), queueRow(), resRow()], '结束', { 结果: JSON.stringify(res) }))
  return {
    view: 'rows',
    title: '滑动窗口最大值（单调队列）',
    static: { rows: ['数组', '队列(值@下标)', '窗口最大值'] },
    steps,
  }
}

export function traceMaxSubarray(input) {
  const nums = toNumbers(requireArray(input, '需要非空数组'))
  capLen(nums, 40, 'Kadane 演示')
  if (nums.length === 0) throw new Error('需要非空数组')

  const dp = Array(nums.length).fill(null) // dp[i] = 以 i 结尾的最大子序和
  const steps = []
  let best = nums[0]
  dp[0] = nums[0]
  steps.push(
    dpStep(dp, `dp[0] = nums[0] = ${nums[0]}（以 0 结尾的最大子序和）`, {
      active: 0,
      kv: { 当前最优: best },
    }),
  )

  for (let i = 1; i < nums.length; i++) {
    const extend = dp[i - 1] + nums[i]
    dp[i] = Math.max(nums[i], extend)
    best = Math.max(best, dp[i])
    steps.push(
      dpStep(
        dp,
        extend > nums[i]
          ? `接上前面的更划算：dp[${i}] = dp[${i - 1}] + ${nums[i]} = ${dp[i]}`
          : `前面是累赘，从自己重新开始：dp[${i}] = ${nums[i]}`,
        { active: i, kv: { '以 i 结尾': dp[i], 全局最优: best } },
      ),
    )
  }
  steps.push(
    dpStep(
      dp,
      `完成：最大子数组和 = max(dp) = ${best}（dp[i] 表示“必须以 i 结尾”时的最优，取全局最大即可）`,
      {
        active: -1,
        kv: { 全局最优: best, 结果: JSON.stringify(best) },
      },
    ),
  )
  return {
    view: 'dp',
    title: '最大子数组和（Kadane 动态规划）',
    static: { cols: nums, rowLabel: 'dp' },
    steps,
  }
}

export function traceRangeSum(input) {
  const arr = input?.arr
  const queries = input?.queries
  if (!Array.isArray(arr) || !Array.isArray(queries))
    throw new Error('需要对象：{ arr: [...], queries: [[l,r],...] }')
  const nums = toNumbers(arr)
  capLen(nums, 40, '前缀和演示')

  const pre = [0]
  const steps = []
  for (let i = 0; i < nums.length; i++) {
    pre.push(pre[pre.length - 1] + nums[i])
    steps.push(
      dpStep(pre, `pre[${i + 1}] = pre[${i}] + ${nums[i]} = ${pre[i + 1]}（前 i+1 个数的和）`, {
        active: i + 1,
        kv: { 阶段: '建前缀和', 刚算出: `pre[${i + 1}]` },
      }),
    )
  }
  const results = []
  for (const q of queries) {
    if (!Array.isArray(q) || q.length !== 2) throw new Error('query 必须是 [l,r]')
    const l = Math.floor(Number(q[0]))
    const r = Math.floor(Number(q[1]))
    if (!Number.isFinite(l) || !Number.isFinite(r) || l < 0 || l > r || r >= nums.length) {
      throw new Error('query 越界或 l>r')
    }
    const ans = pre[r + 1] - pre[l]
    results.push(ans)
    steps.push(
      dpStep(pre, `区间 [${l}, ${r}] 的和 = pre[${r + 1}] − pre[${l}] = ${pre[r + 1]} − ${pre[l]} = ${ans}`, {
        active: r + 1,
        kv: { 阶段: '回答查询', 查询: `[${l}, ${r}]`, 结果: ans },
      }),
    )
  }
  steps.push(
    dpStep(pre, '完成：每个查询都是一次减法 O(1)', {
      active: -1,
      kv: { 阶段: '完成', 结果: JSON.stringify(results) },
    }),
  )
  return {
    view: 'dp',
    title: '区间和查询（前缀和）',
    static: { cols: Array.from({ length: nums.length + 1 }, (_, i) => i), rowLabel: 'pre' },
    steps,
  }
}

export function traceReverseString(input) {
  const s = input
  if (typeof s !== 'string') throw new Error('输入必须是字符串')
  const chars = [...s]
  capLen(chars, 30, '字符串反转演示')

  const arr = [...chars]
  const steps = []
  let i = 0
  let j = arr.length - 1
  steps.push(step(arr, '双指针从两端出发，不断交换并向中间靠拢', { l: i, r: j }, null, { 阶段: '开始' }))
  while (i < j) {
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    steps.push(
      step(arr, `交换 a[${i}] ↔ a[${j}]（${chars[i]} ↔ ${chars[j]}）`, { l: i, r: j }, null, {
        已交换对数: i + 1,
      }),
    )
    i++
    j--
  }
  steps.push(
    step(arr, `指针相遇，反转完成：${arr.join('')}`, {}, null, { 结果: JSON.stringify(arr.join('')) }),
  )
  return { view: 'array', variant: 'chips', title: '字符串反转（双指针）', steps }
}

export function traceIsPalindrome(input) {
  const s = input
  if (typeof s !== 'string') throw new Error('输入必须是字符串')
  const arr = [...s]
  capLen(arr, 30, '回文演示')

  const steps = []
  let i = 0
  let j = arr.length - 1
  let result = true
  steps.push(step(arr, '左右指针向中间收缩，逐个字符比较', { l: i, r: j }, null, { 阶段: '开始' }))
  while (i < j) {
    const ok = arr[i] === arr[j]
    steps.push(
      step(
        arr,
        ok
          ? `s[${i}] = s[${j}] = '${arr[i]}'，对称 ✓`
          : `s[${i}] = '${arr[i]}' ≠ s[${j}] = '${arr[j]}'，不对称！`,
        { l: i, r: j, ...(ok ? {} : { mid: i }) },
        null,
        { 比较位置: `${i} ↔ ${j}` },
      ),
    )
    if (!ok) {
      result = false
      break
    }
    i++
    j--
  }
  steps.push(
    step(arr, result ? '全部对称，是回文 ✓' : '出现不对称，不是回文 ✗', result ? {} : { mid: i }, null, {
      结果: JSON.stringify(result),
    }),
  )
  return { view: 'array', variant: 'chips', title: '回文判断（双指针）', steps }
}

export function traceMergeIntervals(input) {
  const intervals = input
  if (!Array.isArray(intervals)) throw new Error('intervals 必须是数组')
  const parsed = intervals.map((it) => {
    if (!Array.isArray(it) || it.length !== 2) throw new Error('区间必须是 [l,r]')
    const l = Math.floor(Number(it[0]))
    const r = Math.floor(Number(it[1]))
    if (!Number.isFinite(l) || !Number.isFinite(r) || l > r) throw new Error('区间要求数字且 l<=r')
    return [l, r]
  })
  capLen(parsed, 20, '合并区间演示')

  const sorted = [...parsed].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const steps = []
  const fmt = (iv) => `[${iv[0]},${iv[1]}]`
  const res = []

  steps.push(
    rowStep([sorted.map((iv) => cell(fmt(iv))), []], '先按左端点排序（相同左端点按右端点）', {
      阶段: '排序后',
    }),
  )
  for (const iv of sorted) {
    if (!res.length) {
      res.push([...iv])
      steps.push(
        rowStep(
          [sorted.map((x) => cell(fmt(x), x === iv ? 'acc' : '')), res.map((x) => cell(fmt(x), 'g'))],
          `结果为空，直接放入 ${fmt(iv)}`,
          {
            阶段: '合并中',
          },
        ),
      )
      continue
    }
    const last = res[res.length - 1]
    if (iv[0] > last[1]) {
      res.push([...iv])
      steps.push(
        rowStep(
          [
            sorted.map((x) => cell(fmt(x), x === iv ? 'acc' : '')),
            res.map((x) => cell(fmt(x), x === iv ? 'g' : 'g')),
          ],
          `${fmt(iv)} 的左端点 > 结果末尾的右端点（${iv[0]} > ${last[1]}），无交集，直接放入`,
          { 阶段: '合并中' },
        ),
      )
    } else {
      const old = fmt(last)
      last[1] = Math.max(last[1], iv[1])
      steps.push(
        rowStep(
          [sorted.map((x) => cell(fmt(x), x === iv ? 'acc' : '')), res.map((x) => cell(fmt(x), 'g'))],
          `${fmt(iv)} 与末尾区间相交：右端点取 max，${old} → ${fmt(last)}`,
          { 阶段: '合并中' },
        ),
      )
    }
  }
  steps.push(
    rowStep([sorted.map((x) => cell(fmt(x))), res.map((x) => cell(fmt(x), 'g'))], '完成', {
      阶段: '完成',
      结果: JSON.stringify(res),
    }),
  )
  return { view: 'rows', title: '合并区间', static: { rows: ['排序后', '合并结果'] }, steps }
}

export function traceSievePrimes(input) {
  const N = Number(input)
  if (!Number.isFinite(N) || N < 0 || Math.floor(N) !== N) throw new Error('n 必须是非负整数')
  if (N < 2) throw new Error('n 至少为 2 才有演示意义')
  capLen(Array(N + 1), 60, '素数筛演示（n）')

  const isPrime = Array(N + 1).fill(true)
  isPrime[0] = false
  isPrime[1] = false
  const steps = []
  const snapshot = (note, marks, kv = {}) =>
    steps.push(
      step(
        isPrime.map((v, i) => (i < 2 ? '·' : i)),
        note,
        marks,
        null,
        kv,
      ),
    )

  snapshot('0 和 1 不是质数，先划掉', {}, { 阶段: '初始化' })
  for (let p = 2; p * p <= N; p++) {
    if (!isPrime[p]) continue
    snapshot(
      `从 ${p} 开始：${p} 没被划掉，是质数；把它的倍数（从 ${p * p} 起）都划掉`,
      { p, cur: p },
      { 当前质数: p },
    )
    for (let x = p * p; x <= N; x += p) {
      isPrime[x] = false
      snapshot(`划掉 ${p} 的倍数：${x} = ${p} × ${Math.floor(x / p)}`, { cur: x, p }, { 当前质数: p })
    }
  }
  const res = []
  for (let i = 2; i <= N; i++) if (isPrime[i]) res.push(i)
  steps.push(
    step(
      isPrime.map((v, i) => (i < 2 ? '·' : isPrime[i] ? `${i}✓` : `${i}×`)),
      `筛完了：≤ ${N} 的质数共 ${res.length} 个`,
      {},
      null,
      { 质数: res.join('、'), 结果: JSON.stringify(res) },
    ),
  )
  return { view: 'array', variant: 'chips', title: '素数筛（埃氏筛）过程', steps }
}
