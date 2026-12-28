// 查找 / 指针类算法的 trace：binary-search / two-sum-sorted / kmp
import { step, capLen } from './helpers.js'

export function traceBinarySearch(input) {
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
    steps.push(
      step(
        arr,
        midVal === target
          ? `命中：arr[${mid}] = ${midVal}`
          : midVal < target
            ? `arr[mid] = ${midVal} < target，丢掉左半边`
            : `arr[mid] = ${midVal} > target，丢掉右半边`,
        { l, r, mid },
        [l, r],
        { target, l, r, mid },
      ),
    )
    if (midVal === target) {
      foundIndex = mid
      break
    }
    if (midVal < target) l = mid + 1
    else r = mid - 1
  }

  if (steps.length === 0) {
    steps.push(step(arr, '空数组', { mid: -1 }, null, { target }))
  } else if (foundIndex === -1) {
    steps.push(step(arr, '区间为空，没找到', { l, r }, [l, r], { target }))
  }

  return { view: 'array', variant: 'chips', title: '二分查找过程', steps }
}

export function traceTwoSumSorted(input) {
  const arr = input?.arr
  const target = input?.target
  if (!Array.isArray(arr)) throw new Error('需要对象：{ arr: [...], target: ... }')

  let i = 0
  let j = arr.length - 1
  const steps = []

  while (i < j) {
    const sum = Number(arr[i]) + Number(arr[j])
    steps.push(
      step(
        arr,
        sum === target
          ? `命中：${arr[i]} + ${arr[j]} = ${target}`
          : sum < target
            ? `sum = ${sum} < target，左指针右移`
            : `sum = ${sum} > target，右指针左移`,
        { i, j },
        [i, j],
        { target, i, j, sum },
      ),
    )
    if (sum === target) break
    if (sum < target) i++
    else j--
  }

  if (steps.length === 0) {
    steps.push(step(arr, '数组过短', { i: 0, j: -1 }, null, { target }))
  } else if (i >= j) {
    steps.push(step(arr, '指针交错，没找到', { i, j }, [i, j], { target }))
  }

  return { view: 'array', variant: 'chips', title: '双指针夹逼过程', steps }
}

export function traceKmp(input) {
  const text = input?.text
  const pattern = input?.pattern
  if (typeof text !== 'string' || typeof pattern !== 'string') {
    throw new Error('需要对象：{ text: "主串", pattern: "模式串" }')
  }
  if (pattern.length === 0) throw new Error('pattern 不能为空串')
  capLen([...text], 80, 'KMP 主串')
  capLen([...pattern], 40, 'KMP 模式串')

  const m = pattern.length
  const lps = Array(m).fill(0)
  const steps = []

  // 阶段一：构建失配表（lps / next 数组）
  for (let i = 1, len = 0; i < m;) {
    if (pattern[i] === pattern[len]) {
      lps[i++] = ++len
      steps.push({
        ti: -1,
        pj: -1,
        lpsK: i,
        note: `pattern[${i - 1}] 与 pattern[${len - 1}] 相同 → lps[${i - 1}] = ${len}`,
        kv: { 阶段: '构建失配表', i: i - 1, len },
      })
    } else if (len > 0) {
      len = lps[len - 1]
      steps.push({
        ti: -1,
        pj: -1,
        lpsK: i,
        note: `失配，len 回退为 lps[${len}] = ${lps[len]}`,
        kv: { 阶段: '构建失配表', i: i - 1, len },
      })
    } else {
      lps[i++] = 0
      steps.push({
        ti: -1,
        pj: -1,
        lpsK: i,
        note: `失配且 len=0 → lps[${i - 1}] = 0`,
        kv: { 阶段: '构建失配表', i: i - 1, len: 0 },
      })
    }
  }
  steps.push({
    ti: -1,
    pj: -1,
    lpsK: m,
    note: '失配表构建完成，开始匹配主串',
    kv: { 阶段: '准备匹配' },
  })

  // 阶段二：主串匹配
  let matchedAt = -1
  for (let i = 0, j = 0; i < text.length;) {
    if (text[i] === pattern[j]) {
      steps.push({
        ti: i,
        pj: j,
        lpsK: m,
        note: `text[${i}] = pattern[${j}] = '${text[i]}'，两指针同进`,
        kv: { 阶段: '匹配中', i, j },
      })
      i++
      j++
      if (j === m) {
        matchedAt = i - j
        steps.push({
          ti: i - 1,
          pj: j - 1,
          lpsK: m,
          note: `整段匹配成功！起始下标 = ${matchedAt}`,
          kv: { 阶段: '匹配成功', 起始位置: matchedAt },
        })
        break
      }
    } else if (j > 0) {
      const nj = lps[j - 1]
      steps.push({
        ti: i,
        pj: j,
        lpsK: m,
        note: `失配：j 从 ${j} 回退为 lps[${j - 1}] = ${nj}（主串 i 不动，这就是 KMP 的精髓）`,
        kv: { 阶段: '匹配中', i, j },
      })
      j = nj
    } else {
      steps.push({
        ti: i,
        pj: 0,
        lpsK: m,
        note: `失配且 j=0：主串 i 右移一位`,
        kv: { 阶段: '匹配中', i, j: 0 },
      })
      i++
    }
  }

  if (matchedAt === -1) {
    steps.push({ ti: text.length - 1, pj: 0, lpsK: m, note: '主串扫完，没有匹配', kv: { 阶段: '未找到' } })
  }

  return {
    view: 'match',
    title: 'KMP 字符串匹配过程',
    static: { text: [...text], pattern: [...pattern], lps },
    steps,
  }
}
