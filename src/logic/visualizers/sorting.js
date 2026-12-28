// 排序类算法的 trace 生成：bubble / quick / merge / insertion / selection / heap
// 每个 trace 与 src/logic/algorithms.js 里同名 run 的执行过程保持一致
import { requireArray, toNumbers, capLen, step } from './helpers.js'

export function traceBubbleSort(input) {
  const raw = requireArray(input)
  const arr = toNumbers(raw)
  capLen(arr, 300, '冒泡排序')

  const steps = []
  const n = arr.length

  for (let i = 0; i < n; i++) {
    let swapped = false
    for (let j = 0; j < n - 1 - i; j++) {
      steps.push(step(arr, `比较 ${arr[j]} 和 ${arr[j + 1]}`, { a: j, b: j + 1 }, null, { i, j, 交换: '否' }))
      if (arr[j] > arr[j + 1]) {
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        swapped = true
        steps.push(step(arr, `交换，较大值往右“冒”`, { a: j, b: j + 1 }, null, { i, j, 交换: '是' }))
      }
    }
    steps.push(
      step(arr, `第 ${i + 1} 轮结束`, { done: n - 1 - i }, [0, n - 1 - i], {
        本轮有交换: swapped ? '是' : '否',
      }),
    )
    if (!swapped) break
  }
  steps.push(step(arr, '排序完成', {}, [0, n - 1], {}))

  return { view: 'array', variant: 'bars', title: '冒泡排序过程', steps }
}

export function traceQuickSort(input) {
  const arr = toNumbers(requireArray(input))
  capLen(arr, 200, '快速排序')

  const a = [...arr]
  const n = a.length
  const steps = []
  const snap = (note, marks, range, kv = {}) => steps.push(step(a, note, marks, range, kv))

  const sort = (l, r) => {
    if (l >= r) return
    const p = Math.floor((l + r) / 2)
    const pivot = a[p]
    snap(`选基准 pivot = a[${p}] = ${pivot}，把小区间划到左、大区间划到右`, { pivot: p }, [l, r], {
      pivot,
      区间: `[${l}, ${r}]`,
    })
    let i = l
    let j = r
    while (i <= j) {
      while (a[i] < pivot) i++
      while (a[j] > pivot) j--
      if (i <= j) {
        ;[a[i], a[j]] = [a[j], a[i]]
        snap(`交换 a[${i}] ↔ a[${j}]（<pivot 的去左边，>pivot 的去右边）`, { i, j, pivot }, [l, r], {
          i,
          j,
          pivot,
        })
        i++
        j--
      }
    }
    if (l < j) sort(l, j)
    if (i < r) sort(i, r)
  }

  snap('开始快排', {}, [0, n - 1], {})
  sort(0, n - 1)
  snap('排序完成', {}, [0, n - 1], {})
  return { view: 'array', variant: 'bars', title: '快速排序过程', steps }
}

export function traceMergeSort(input) {
  const arr = toNumbers(requireArray(input))
  capLen(arr, 200, '归并排序')

  const a = [...arr]
  const n = a.length
  const buf = new Array(n)
  const steps = []
  const snap = (note, marks, range, kv = {}) => steps.push(step(a, note, marks, range, kv))

  // 下标版归并：与 run 的 slice 版语义一致，但能显示区间
  const sort = (l, r) => {
    if (r - l <= 1) return
    const mid = (l + r) >> 1
    sort(l, mid)
    sort(mid, r)
    let i = l
    let j = mid
    let k = l
    while (i < mid && j < r) buf[k++] = a[i] <= a[j] ? a[i++] : a[j++]
    while (i < mid) buf[k++] = a[i++]
    while (j < r) buf[k++] = a[j++]
    for (let t = l; t < r; t++) {
      a[t] = buf[t]
      snap(`写回 a[${t}] = ${a[t]}（合并 [${l}, ${mid}) 与 [${mid}, ${r})）`, { write: t }, [l, r - 1], {
        合并区间: `[${l}, ${r})`,
      })
    }
  }

  snap('开始归并（先递归拆分，再两两合并）', {}, [0, n - 1], {})
  sort(0, n)
  snap('排序完成', {}, [0, n - 1], {})
  return { view: 'array', variant: 'bars', title: '归并排序过程', steps }
}

export function traceInsertionSort(input) {
  const arr = toNumbers(requireArray(input))
  capLen(arr, 200, '插入排序')

  const a = [...arr]
  const n = a.length
  const steps = []
  const snap = (note, marks, range, kv = {}) => steps.push(step(a, note, marks, range, kv))

  for (let i = 1; i < n; i++) {
    const x = a[i]
    let j = i - 1
    snap(`取出 key = a[${i}] = ${x}，往左侧已排序区找插入位`, { key: i }, [0, i], { key: x })
    while (j >= 0 && a[j] > x) {
      a[j + 1] = a[j]
      snap(`a[${j}] = ${a[j]} > key，右移一格腾位置`, { key: j + 1, cmp: j }, [0, i], {
        key: x,
        比较对象: `a[${j}]`,
      })
      j--
    }
    a[j + 1] = x
    snap(`插到位置 ${j + 1}`, { key: j + 1 }, [0, i], { key: x })
  }
  snap('排序完成', {}, [0, n - 1], {})
  return { view: 'array', variant: 'bars', title: '插入排序过程', steps }
}

export function traceSelectionSort(input) {
  const arr = toNumbers(requireArray(input))
  capLen(arr, 200, '选择排序')

  const a = [...arr]
  const n = a.length
  const steps = []
  const snap = (note, marks, range, kv = {}) => steps.push(step(a, note, marks, range, kv))

  for (let i = 0; i < n; i++) {
    let min = i
    snap(`第 ${i + 1} 轮：在 [${i}, ${n - 1}] 里找最小值，先假设 a[${i}]`, { min: i }, [i, n - 1], { min })
    for (let j = i + 1; j < n; j++) {
      if (a[j] < a[min]) {
        min = j
        snap(`a[${j}] = ${a[j]} 更小，更新 min = ${j}`, { min: j, cmp: j }, [i, n - 1], { min })
      }
    }
    if (min !== i) {
      ;[a[i], a[min]] = [a[min], a[i]]
      snap(`交换 a[${i}] ↔ a[${min}]（最小值归位）`, { i, min }, [i, n - 1], { min })
    } else {
      snap(`a[${i}] 本就是最小，无需交换`, { min: i }, [i, n - 1], { min })
    }
  }
  snap('排序完成', {}, [0, n - 1], {})
  return { view: 'array', variant: 'bars', title: '选择排序过程', steps }
}

export function traceHeapSort(input) {
  const arr = toNumbers(requireArray(input))
  capLen(arr, 200, '堆排序')

  const a = [...arr]
  const n = a.length
  const steps = []
  const snap = (note, marks, kv = {}) => steps.push(step(a, note, marks, null, kv))

  const siftDown = (i, size, phase) => {
    while (true) {
      let largest = i
      const l = i * 2 + 1
      const r = i * 2 + 2
      if (l < size && a[l] > a[largest]) largest = l
      if (r < size && a[r] > a[largest]) largest = r
      if (largest === i) return
      ;[a[i], a[largest]] = [a[largest], a[i]]
      snap(
        `${phase}：a[${i}] 下沉，与 a[${largest}] 交换`,
        { i, cmp: largest, heapEnd: size - 1 },
        { 阶段: phase, 节点: i, 堆末尾: size - 1 },
      )
      i = largest
    }
  }

  snap('阶段一：从最后一个非叶子节点开始建大顶堆', { heapEnd: n - 1 }, { 堆范围: `[0, ${n - 1}]` })
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(i, n, '建堆')

  snap('阶段二：堆顶（最大值）与堆尾交换，堆缩小一位，再下沉修复', { heapEnd: n - 1 }, {})
  for (let end = n - 1; end > 0; end--) {
    ;[a[0], a[end]] = [a[end], a[0]]
    snap(
      `堆顶 ${a[end]} 归位到 [${end}]，与堆尾交换`,
      { i: 0, cmp: end, heapEnd: end - 1 },
      { 堆范围: `[0, ${end - 1}]`, 已排序: `[${end}, ${n - 1}]` },
    )
    siftDown(0, end, '修复堆')
  }
  snap('排序完成', { heapEnd: -1 }, {})
  return { view: 'array', variant: 'bars', title: '堆排序过程', steps }
}
