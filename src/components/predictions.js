// 「先猜一猜」预测点：根据 trace 的实际步骤生成，输入变化后依然成立。
// 每个预测点：{ id, at, tag, prompt, options:[{text, ok}], hint, success }
// at = 当前停在第几步（0 起），答对/跳过后进入 at + 1 步。

const makeOptions = (correctText, wrongText, correctFirst = true) =>
  correctFirst
    ? [
        { text: correctText, ok: true },
        { text: wrongText, ok: false },
      ]
    : [
        { text: wrongText, ok: false },
        { text: correctText, ok: true },
      ]

function buildBubbleSort(trace) {
  const steps = trace.steps ?? []
  const swapCps = []
  const keepCps = []
  for (let k = 0; k < steps.length - 1; k++) {
    const m = /^比较 (-?\d+(?:\.\d+)?) 和 (-?\d+(?:\.\d+)?)/.exec(steps[k].note ?? '')
    if (!m) continue
    const [, a, b] = m
    const willSwap = /交换/.test(steps[k + 1].note ?? '')
    if (willSwap) {
      swapCps.push({
        id: `bubble-swap-${k}`,
        at: k,
        tag: '冒泡排序 · 比大小',
        prompt: `比较 ${a} 和 ${b}：左边 ${a} 比右边 ${b} 大，下一步会怎样？`,
        options: makeOptions('交换它们，大的往右“冒”', '不交换，继续看下一对', swapCps.length % 2 === 0),
        hint: `${a} > ${b}，左边更大，所以要交换位置，让大的往右走。`,
        success: `答对啦！${a} 比 ${b} 大，交换后大的往右“冒”了一步。`,
      })
    } else {
      keepCps.push({
        id: `bubble-keep-${k}`,
        at: k,
        tag: '冒泡排序 · 比大小',
        prompt: `比较 ${a} 和 ${b}：左边不比右边大，下一步会怎样？`,
        options: makeOptions('不交换，继续看下一对', '交换它们，大的往右“冒”', keepCps.length % 2 === 0),
        hint: `${a} ≤ ${b}，顺序已经对了，不用交换。`,
        success: `答对啦！${a} 不比 ${b} 大，这一对不用动。`,
      })
    }
  }
  const chosen = []
  if (swapCps[0]) chosen.push(swapCps[0])
  if (keepCps[0]) chosen.push(keepCps[0])
  // 极端输入（全逆序 / 全有序）可能只有一种情况，再从同类里补一个
  const rest = [...swapCps.slice(1), ...keepCps.slice(1)]
  while (chosen.length < 2 && rest.length) chosen.push(rest.shift())
  return chosen.sort((a, b) => a.at - b.at)
}

function buildBinarySearch(trace) {
  const steps = trace.steps ?? []
  const cps = []
  for (let k = 0; k < steps.length - 1; k++) {
    const s = steps[k]
    const mid = s.kv?.mid
    const target = s.kv?.target
    if (!Number.isFinite(mid) || !Array.isArray(s.arr) || s.arr[mid] === undefined) continue
    const val = s.arr[mid]
    if (val === target) continue
    const goRight = val < target
    cps.push({
      id: `binary-${k}`,
      at: k,
      tag: '二分查找 · 缩区间',
      prompt: `中间的数 ${val} ${goRight ? '<' : '>'} 目标 ${target}，下一步缩哪边？`,
      options: makeOptions(
        goRight ? '丢掉左半边，往右找' : '丢掉右半边，往左找',
        goRight ? '丢掉右半边，往左找' : '丢掉左半边，往右找',
        cps.length % 2 === 1,
      ),
      hint: goRight
        ? `${val} < ${target}，目标在右半边，所以让 left = mid + 1。`
        : `${val} > ${target}，目标在左半边，所以让 right = mid - 1。`,
      success: goRight
        ? `对！${val} 比 ${target} 小，左半边可以整个排除。`
        : `对！${val} 比 ${target} 大，右半边可以整个排除。`,
    })
    if (cps.length >= 2) break
  }
  return cps
}

function buildBfs(trace) {
  const steps = trace.steps ?? []
  if (steps.length < 2) return []
  const start = /'([^']+)'/.exec(steps[0].note ?? '')?.[1]
  if (!start) return []
  const cps = [
    {
      id: 'bfs-first-0',
      at: 0,
      tag: 'BFS · 队列',
      prompt: `起点「${start}」入队后，第一个出队访问的是谁？`,
      options: makeOptions(
        `${start}（起点最先入队）`,
        '离起点最近的邻居先出队',
        true,
      ),
      hint: '队列是先进先出：起点最先入队，所以最先出队。',
      success: `对！队列先进先出，起点「${start}」第一个被访问。`,
    },
  ]
  // 第一步访问完起点后，队列里排着下一层的节点
  const queueCells = steps[1].rows?.[1]
  const queue = Array.isArray(queueCells) ? queueCells.map((c) => String(c?.t ?? '')) : []
  const nextName = /出队并访问 '([^']+)'/.exec(steps[2]?.note ?? '')?.[1]
  if (queue.length >= 2 || (queue.length === 1 && nextName)) {
    const first = queue[0]
    const second = queue[1] ?? nextName ?? '没有别的节点了'
    cps.push({
      id: 'bfs-next-1',
      at: 1,
      tag: 'BFS · 队列',
      prompt: `访问完「${start}」后，队列里排着 [${queue.join(', ')}]。下一个出队访问的是谁？`,
      options: makeOptions(
        `${first}（排在队头）`,
        `${second}（排在后面）`,
        false,
      ),
      hint: '队列从队头出队：排在最左边的先被访问，后面的要继续排队。',
      success: `对！「${first}」排在队头，先出队；同一层访问完才轮到下一层。`,
    })
  }
  return cps
}

const BUILDERS = {
  'bubble-sort': buildBubbleSort,
  'binary-search': buildBinarySearch,
  'bfs-queue': buildBfs,
}

export function buildPredictions(algoId, trace) {
  const builder = BUILDERS[algoId]
  if (!builder || !Array.isArray(trace?.steps) || trace.steps.length < 2) return []
  try {
    return builder(trace).filter((cp) => cp.at >= 0 && cp.at < trace.steps.length - 1)
  } catch {
    return []
  }
}
