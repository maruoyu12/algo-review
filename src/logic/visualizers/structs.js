// 结构类 trace：有效括号 / DFS / BFS / 并查集
// 约定：最后一步 kv['结果'] = JSON.stringify(run 的真实输出)
import { rowStep, cell, step, capLen } from './helpers.js'

function parseGraph(input) {
  const graph = input?.graph
  if (!graph || typeof graph !== 'object') throw new Error('需要对象：{ graph: {...}, start: "A" }')
  const start = String(input?.start)
  if (!start) throw new Error('需要 start 字段')
  const nodes = []
  const seen = new Set()
  const add = (n) => {
    const k = String(n)
    if (!seen.has(k)) {
      seen.add(k)
      nodes.push(k)
    }
  }
  add(start)
  for (const [u, vs] of Object.entries(graph)) {
    if (!Array.isArray(vs)) throw new Error(`graph[${u}] 必须是数组`)
    add(u)
    for (const v of vs) add(v)
  }
  capLen(nodes, 14, '图遍历演示（节点数）')
  return { graph, start, nodes }
}

export function traceValidParentheses(input) {
  const s = input
  if (typeof s !== 'string') throw new Error('输入必须是字符串')
  const chars = [...s]
  capLen(chars, 30, '括号匹配演示')

  const map = { ')': '(', ']': '[', '}': '{' }
  const stack = [] // { c: 字符, i: 下标 }
  const steps = []
  const matched = new Set()
  const charRow = (cur = -1) => chars.map((c, i) => cell(c, i === cur ? 'acc' : matched.has(i) ? 'g' : ''))
  const stackRow = () => stack.map((e, i) => cell(e.c, i === stack.length - 1 ? 'p' : ''))

  let result = null
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    if (c === '(' || c === '[' || c === '{') {
      stack.push({ c, i })
      steps.push(
        rowStep([charRow(i), stackRow()], `'${c}' 是左括号：入栈，等它的右括号来配对`, {
          i,
          栈深: stack.length,
        }),
      )
    } else if (c in map) {
      const top = stack.pop()
      if (top === undefined || top.c !== map[c]) {
        steps.push(
          rowStep(
            [charRow(i), stackRow()],
            `'${c}' 期望栈顶是 '${map[c]}'，实际是 ${top ? `'${top.c}'` : '（栈空）'}：不匹配！`,
            {
              i,
            },
          ),
        )
        result = false
        break
      }
      matched.add(i)
      matched.add(top.i)
      steps.push(
        rowStep([charRow(i), stackRow()], `'${c}' 与栈顶 '${top.c}' 配对成功：弹出栈顶`, {
          i,
          栈深: stack.length,
        }),
      )
    } else {
      steps.push(rowStep([charRow(i), stackRow()], `'${c}' 不是括号字符：直接判定失败`, { i }))
      result = false
      break
    }
  }
  if (result === null) {
    result = stack.length === 0
    steps.push(
      rowStep(
        [charRow(chars.length - 1), stackRow()],
        result
          ? '扫描完毕且栈已空：全部配对成功，是有效括号 ✓'
          : `扫描完毕但栈里还剩 ${stack.length} 个左括号没配对：无效 ✗`,
        { 阶段: '收尾' },
      ),
    )
  }
  steps.push(
    rowStep([charRow(-1), stackRow()], result ? '结果：有效 ✓' : '结果：无效 ✗', {
      阶段: '完成',
      结果: JSON.stringify(result),
    }),
  )
  return { view: 'rows', title: '有效括号（栈）', static: { rows: ['字符', '栈（顶在右）'] }, steps }
}

export function traceDfsStack(input) {
  const { graph, start, nodes } = parseGraph(input)
  const visited = new Set()
  const order = []
  const stack = [start]
  const steps = []
  const nodeRow = (cur = null) => nodes.map((n) => cell(n, n === cur ? 'acc' : visited.has(n) ? 'g' : ''))
  const stackRow = () => stack.map((n, i) => cell(n, i === stack.length - 1 ? 'p' : ''))
  const orderRow = () => order.map((n) => cell(n, 'g'))

  steps.push(
    rowStep(
      [nodeRow(), stackRow(), orderRow()],
      `起点 '${start}' 入栈；DFS 用栈，永远处理最顶上（最新）的节点`,
      { 阶段: '初始化' },
    ),
  )

  while (stack.length) {
    const node = stack.pop()
    if (visited.has(node)) {
      steps.push(
        rowStep(
          [nodeRow(node), stackRow(), orderRow()],
          `弹出 '${node}'：已经访问过，跳过（栈里可能有重复节点）`,
          { 栈顶弹出: node },
        ),
      )
      continue
    }
    visited.add(node)
    order.push(node)
    const next = graph[node] ?? []
    const pushed = []
    for (let i = next.length - 1; i >= 0; i--) {
      const nb = String(next[i])
      stack.push(nb)
      pushed.push(nb)
    }
    steps.push(
      rowStep(
        [nodeRow(node), stackRow(), orderRow()],
        `弹出并访问 '${node}'（第 ${order.length} 个）；把邻居 ${pushed.join('、') || '（无）'} 逆序入栈，保证先访问第一个邻居`,
        { 已访问: order.length },
      ),
    )
  }
  steps.push(
    rowStep([nodeRow(), stackRow(), orderRow()], `栈空，遍历结束：访问序 = ${order.join(' → ')}`, {
      阶段: '完成',
      结果: JSON.stringify(order),
    }),
  )
  return { view: 'rows', title: 'DFS（栈实现）', static: { rows: ['节点', '栈（顶在右）', '访问序'] }, steps }
}

export function traceBfsQueue(input) {
  const { graph, start, nodes } = parseGraph(input)
  const visited = new Set([start])
  const order = []
  const q = [start]
  const steps = []
  const nodeRow = (cur = null) => nodes.map((n) => cell(n, n === cur ? 'acc' : visited.has(n) ? 'g' : ''))
  const queueRow = () => q.map((n, i) => cell(n, i === 0 ? 'p' : ''))
  const orderRow = () => order.map((n) => cell(n, 'g'))

  steps.push(
    rowStep(
      [nodeRow(start), queueRow(), orderRow()],
      `起点 '${start}' 入队并标记已访问；BFS 用队列，一层一层往外扩`,
      { 阶段: '初始化' },
    ),
  )

  while (q.length) {
    const node = q.shift()
    order.push(node)
    const fresh = []
    for (const nb0 of graph[node] ?? []) {
      const nb = String(nb0)
      if (!visited.has(nb)) {
        visited.add(nb)
        q.push(nb)
        fresh.push(nb)
      }
    }
    steps.push(
      rowStep(
        [nodeRow(node), queueRow(), orderRow()],
        `出队并访问 '${node}'（第 ${order.length} 个）；${fresh.length ? `把未访问的邻居 ${fresh.join('、')} 入队并标记` : '邻居都已访问过，不入队'}`,
        { 已访问: order.length },
      ),
    )
  }
  steps.push(
    rowStep(
      [nodeRow(), queueRow(), orderRow()],
      `队列空，遍历结束：访问序 = ${order.join(' → ')}（同一层先访问完再进下一层）`,
      {
        阶段: '完成',
        结果: JSON.stringify(order),
      },
    ),
  )
  return { view: 'rows', title: 'BFS（队列）', static: { rows: ['节点', '队列（头在左）', '访问序'] }, steps }
}

export function traceDsuComponents(input) {
  const n = Math.floor(Number(input?.n))
  const edges = input?.edges
  if (!Number.isFinite(n) || n < 0) throw new Error('需要对象：{ n: 数字, edges: [[u,v],...] }')
  if (!Array.isArray(edges)) throw new Error('edges 必须是数组')
  if (n > 16) throw new Error(`并查集演示最多支持 16 个节点（当前 ${n}）`)
  if (edges.length > 40) throw new Error(`并查集演示最多支持 40 条边`)

  const parent = Array.from({ length: n }, (_, i) => i)
  const rank = Array(n).fill(0)
  const steps = []
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]]
      x = parent[x]
    }
    return x
  }
  let components = n
  const snap = (note, marks = {}, kv = {}) =>
    steps.push(step([...parent], note, marks, null, { 分量数: components, ...kv }))

  snap(`初始：${n} 个节点各自独立，parent[i] = i`, {}, { 阶段: '初始化' })

  for (const [k, e] of edges.entries()) {
    if (!Array.isArray(e) || e.length !== 2) throw new Error('edge 必须是 [u,v]')
    const u = Math.floor(Number(e[0]))
    const v = Math.floor(Number(e[1]))
    if (!Number.isFinite(u) || !Number.isFinite(v) || u < 0 || v < 0 || u >= n || v >= n)
      throw new Error('边越界')
    let ra = find(u)
    let rb = find(v)
    if (ra === rb) {
      snap(
        `边 ${u}-${v}（第 ${k + 1} 条）：两端的根都是 ${ra}，已连通，跳过（这正是判环的方法）`,
        { a: u, b: v },
        { 当前边: `${u}-${v}` },
      )
      continue
    }
    if (rank[ra] < rank[rb]) {
      ;[ra, rb] = [rb, ra]
    }
    parent[rb] = ra
    if (rank[ra] === rank[rb]) rank[ra]++
    components--
    snap(
      `边 ${u}-${v}（第 ${k + 1} 条）：根不同（${ra} vs ${rb}），合并！小树挂到大树下，分量数 -1`,
      { a: u, b: v },
      { 当前边: `${u}-${v}`, 合并方向: `${rb} → ${ra}` },
    )
  }
  snap(
    `处理完所有边：parent 表定型，剩下 ${components} 个连通分量`,
    {},
    { 阶段: '完成', 结果: JSON.stringify(components) },
  )
  return {
    view: 'array',
    variant: 'chips',
    title: '并查集：连通分量个数',
    labels: parent.map((_, i) => String(i)),
    steps,
  }
}
