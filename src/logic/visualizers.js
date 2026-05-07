const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

/**
 * 统一输出步骤（trace），给 UI 播放。
 * - kind: 渲染类型
 * - steps: 每一步的状态快照（纯 JSON）
 */
export function buildTrace(algoId, input) {
  switch (algoId) {
    case 'binary-search':
      return traceBinarySearch(input)
    case 'two-sum-sorted':
      return traceTwoSumSorted(input)
    case 'bubble-sort':
      return traceBubbleSort(input)
    default:
      return { kind: 'unsupported', steps: [], title: '暂无动态演示' }
  }
}

function traceBinarySearch(input) {
  const arr = input?.arr
  const target = input?.target
  if (!Array.isArray(arr)) throw new Error('需要对象：{ arr: [...], target: ... }')

  let l = 0
  let r = arr.length - 1
  const steps = []
  let foundIndex = -1

  while (l <= r) {
    const mid = l + Math.floor((r - l) / 2)
    const midVal = arr[mid]
    steps.push({
      arr: [...arr],
      target,
      l,
      r,
      mid,
      midVal,
      note:
        midVal === target
          ? `命中：arr[${mid}]=${midVal}`
          : midVal < target
            ? `arr[mid]=${midVal} < target，丢掉左半边`
            : `arr[mid]=${midVal} > target，丢掉右半边`,
    })
    if (midVal === target) {
      foundIndex = mid
      break
    }
    if (midVal < target) l = mid + 1
    else r = mid - 1
  }

  if (steps.length === 0) {
    steps.push({ arr: [...arr], target, l: 0, r: -1, mid: -1, midVal: undefined, note: '空数组' })
  } else if (foundIndex === -1) {
    steps.push({
      arr: [...arr],
      target,
      l,
      r,
      mid: -1,
      midVal: undefined,
      note: '区间为空，没找到',
    })
  }

  return { kind: 'binary-search', title: '二分查找过程', steps }
}

function traceTwoSumSorted(input) {
  const arr = input?.arr
  const target = input?.target
  if (!Array.isArray(arr)) throw new Error('需要对象：{ arr: [...], target: ... }')

  let i = 0
  let j = arr.length - 1
  const steps = []

  while (i < j) {
    const sum = Number(arr[i]) + Number(arr[j])
    steps.push({
      arr: [...arr],
      target,
      i,
      j,
      sum,
      note:
        sum === target
          ? `命中：${arr[i]} + ${arr[j]} = ${target}`
          : sum < target
            ? `sum=${sum} < target，左指针右移`
            : `sum=${sum} > target，右指针左移`,
    })
    if (sum === target) break
    if (sum < target) i++
    else j--
  }

  if (steps.length === 0) {
    steps.push({ arr: [...arr], target, i: 0, j: -1, sum: 0, note: '数组过短' })
  } else if (i >= j) {
    steps.push({ arr: [...arr], target, i, j, sum: 0, note: '指针交错，没找到' })
  }

  return { kind: 'two-sum-sorted', title: '双指针夹逼过程', steps }
}

function traceBubbleSort(input) {
  const raw = Array.isArray(input) ? [...input] : null
  if (!raw) throw new Error('需要数组输入，例如 [5,3,2]')

  const arr = raw.map((x) => Number(x))
  if (arr.some((x) => !Number.isFinite(x))) throw new Error('数组元素必须是数字')

  const steps = []
  const n = arr.length

  const push = (state) => {
    steps.push({
      arr: [...arr],
      ...state,
    })
  }

  for (let i = 0; i < n; i++) {
    let swapped = false
    for (let j = 0; j < n - 1 - i; j++) {
      push({ i, j, comparing: [j, j + 1], swapped: false, note: `比较 ${arr[j]} 和 ${arr[j + 1]}` })
      if (arr[j] > arr[j + 1]) {
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        swapped = true
        push({ i, j, comparing: [j, j + 1], swapped: true, note: `交换，较大值往右“冒”` })
      }
    }
    push({ i, j: n - 1 - i, comparing: null, swapped: false, note: `第 ${i + 1} 轮结束` })
    if (!swapped) break
  }
  push({ i: n, j: -1, comparing: null, swapped: false, note: '排序完成' })

  // 控制步数过多时，最多保留 800 步（避免卡顿）
  const maxSteps = 800
  if (steps.length > maxSteps) {
    const stride = Math.ceil(steps.length / maxSteps)
    const sampled = []
    for (let k = 0; k < steps.length; k += stride) sampled.push(steps[k])
    sampled[sampled.length - 1] = steps[steps.length - 1]
    return { kind: 'bubble-sort', title: '冒泡排序过程（已抽样）', steps: sampled }
  }

  return { kind: 'bubble-sort', title: '冒泡排序过程', steps }
}

export function defaultSpeedMsForKind(kind) {
  if (kind === 'bubble-sort') return 250
  if (kind === 'binary-search') return 600
  if (kind === 'two-sum-sorted') return 600
  return 600
}

export function normalizeSpeedMs(ms) {
  const x = Number(ms)
  if (!Number.isFinite(x)) return 600
  return clamp(Math.floor(x), 60, 2000)
}

