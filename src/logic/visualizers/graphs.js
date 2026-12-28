// 图类算法的 trace：dijkstra / topo-sort-kahn
import { capLen, rowStep, cell } from './helpers.js'

function parseGraph(input) {
  const graph = input?.graph
  if (!graph || typeof graph !== 'object') throw new Error('需要对象：{ graph: {...}, start: "A" }')
  const start = String(input?.start)
  if (!start) throw new Error('需要 start 字段')
  return { graph, start }
}

export function traceDijkstra(input) {
  const { graph, start } = parseGraph(input)
  const nodes = []
  const seen = new Set()
  const addNode = (n) => {
    const k = String(n)
    if (!seen.has(k)) {
      seen.add(k)
      nodes.push(k)
    }
  }
  addNode(start)
  for (const [u, edges] of Object.entries(graph)) {
    if (!Array.isArray(edges)) throw new Error(`graph[${u}] 必须是 [to, weight] 数组的数组`)
    addNode(u)
    for (const e of edges) {
      if (!Array.isArray(e) || e.length !== 2) throw new Error('边必须是 [to, weight]')
      addNode(e[0])
    }
  }
  capLen(nodes, 14, 'Dijkstra 演示（节点数）')

  const idxOf = (n) => nodes.indexOf(n)
  const dist = nodes.map((n) => (n === start ? 0 : Infinity))
  const settled = new Set()
  const pq = [[0, start]]
  const steps = []
  const distRow = () => dist.map((d) => (Number.isFinite(d) ? d : '∞'))

  steps.push({
    arr: distRow(),
    note: `起点 ${start} 的 dist = 0，其余为 ∞；维护一个“候选最小 dist”的优先队列`,
    marks: { cur: idxOf(start) },
    range: null,
    kv: { 阶段: '初始化', 已确定: '—' },
  })

  while (pq.length) {
    pq.sort((a, b) => a[0] - b[0])
    const [d, u] = pq.shift()
    const ui = idxOf(u)
    if (d !== dist[ui]) {
      steps.push({
        arr: distRow(),
        note: `取出 (${d}, ${u}) 是过期条目（dist[${u}] 已更优），跳过`,
        marks: { cur: ui },
        range: null,
        kv: { 阶段: '跳过过期', 已确定: [...settled].join(',') || '—' },
      })
      continue
    }
    settled.add(u)
    steps.push({
      arr: distRow(),
      note: `取出当前 dist 最小的节点 ${u}（dist = ${d}），它的最短距离就此确定`,
      marks: { cur: ui, done: ui },
      range: null,
      kv: { 阶段: '确定节点', 已确定: [...settled].join(',') },
    })
    for (const [v0, w0] of graph[u] ?? []) {
      const v = String(v0)
      const w = Number(w0)
      if (!Number.isFinite(w) || w < 0) throw new Error('Dijkstra 需要非负权重')
      const nd = d + w
      if (nd < dist[idxOf(v)]) {
        dist[idxOf(v)] = nd
        pq.push([nd, v])
        steps.push({
          arr: distRow(),
          note: `松弛 ${u} → ${v}（权重 ${w}）：dist[${v}] = ${d} + ${w} = ${nd}，更优，入队`,
          marks: { cur: ui, relax: idxOf(v) },
          range: null,
          kv: { 阶段: '松弛', 已确定: [...settled].join(',') },
        })
      }
    }
  }

  steps.push({
    arr: distRow(),
    note: '队列空，算法结束；∞ 表示从起点不可达',
    marks: {},
    range: null,
    kv: { 阶段: '结束', 已确定: [...settled].join(',') },
  })

  return { view: 'array', variant: 'chips', title: 'Dijkstra 最短路过程', labels: nodes, steps }
}

export function traceTopoKahn(input) {
  const graph = input
  if (!graph || typeof graph !== 'object' || Array.isArray(graph)) {
    throw new Error('需要邻接表对象：{ "A":["B","C"], ... }')
  }
  const nodes = new Set(Object.keys(graph).map(String))
  for (const [, vs] of Object.entries(graph)) {
    if (!Array.isArray(vs)) throw new Error('graph 的每个值必须是数组')
    for (const v of vs) nodes.add(String(v))
  }
  capLen([...nodes], 14, '拓扑排序演示（节点数）')

  const nodeNames = [...nodes]
  const indeg = new Map(nodeNames.map((n) => [n, 0]))
  for (const vs of Object.values(graph)) {
    for (const v of vs) indeg.set(String(v), (indeg.get(String(v)) ?? 0) + 1)
  }

  const steps = []
  const snap = (note, { cur = null, queue, order }, kv = {}) => {
    steps.push(
      rowStep(
        [
          nodeNames.map((n) =>
            cell(`${n}:${indeg.get(n)}`, n === cur ? 'acc' : indeg.get(n) === 0 ? 'g' : ''),
          ),
          queue.map((n) => cell(n, n === cur ? 'acc' : '')),
          order.map((n) => cell(n, 'g')),
        ],
        note,
        kv,
      ),
    )
  }

  const q = nodeNames.filter((n) => indeg.get(n) === 0)
  snap(
    q.length ? `入度为 0 的节点入队：${q.join('、')}` : '没有入度为 0 的节点（可能有环）',
    { cur: null, queue: q, order: [] },
    { 阶段: '初始化' },
  )

  const order = []
  while (q.length) {
    const u = q.shift()
    order.push(u)
    snap(
      `出队 ${u}，放入结果序列（第 ${order.length} 个）`,
      { cur: u, queue: q, order },
      { 阶段: '出队', 已输出: order.length },
    )
    const vs = graph[u] ?? []
    for (const v0 of vs) {
      const v = String(v0)
      indeg.set(v, indeg.get(v) - 1)
      if (indeg.get(v) === 0) {
        q.push(v)
        snap(`${u} → ${v} 的边删除后，${v} 入度变 0，入队`, { cur: v, queue: q, order }, { 阶段: '减入度' })
      } else {
        snap(
          `${u} → ${v}：删除边，${v} 入度剩 ${indeg.get(v)}`,
          { cur: v, queue: q, order },
          { 阶段: '减入度' },
        )
      }
    }
  }

  if (order.length !== nodeNames.length) {
    throw new Error('图中存在环，无法拓扑排序（演示到此为止）')
  }

  snap(
    '队列空，所有节点都已输出，得到一个合法拓扑序',
    { cur: null, queue: [], order },
    { 阶段: '完成', 结果: JSON.stringify(order) },
  )
  return { view: 'rows', title: 'Kahn 拓扑排序过程', static: { rows: ['入度', '队列', '结果'] }, steps }
}
