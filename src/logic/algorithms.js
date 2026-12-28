const attachCode = (fn, code) => Object.assign(fn, { code })

export const bubbleSort = attachCode(
  (input) => {
    const arr = Array.isArray(input) ? [...input] : []
    for (let i = 0; i < arr.length; i++) {
      let swapped = false
      for (let j = 0; j < arr.length - 1 - i; j++) {
        if (arr[j] > arr[j + 1]) {
          ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
          swapped = true
        }
      }
      if (!swapped) break
    }
    return arr
  },
  `function bubbleSort(arr) {
  arr = [...arr]
  for (let i = 0; i < arr.length; i++) {
    let swapped = false
    for (let j = 0; j < arr.length - 1 - i; j++) {
      if (arr[j] > arr[j + 1]) {
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        swapped = true
      }
    }
    if (!swapped) break
  }
  return arr
}`,
)

export const quickSort = attachCode(
  (input) => {
    const arr = Array.isArray(input) ? [...input] : []
    const sort = (l, r) => {
      if (l >= r) return
      const pivot = arr[Math.floor((l + r) / 2)]
      let i = l
      let j = r
      while (i <= j) {
        while (arr[i] < pivot) i++
        while (arr[j] > pivot) j--
        if (i <= j) {
          ;[arr[i], arr[j]] = [arr[j], arr[i]]
          i++
          j--
        }
      }
      if (l < j) sort(l, j)
      if (i < r) sort(i, r)
    }
    sort(0, arr.length - 1)
    return arr
  },
  `function quickSort(arr) {
  arr = [...arr]
  function sort(l, r) {
    if (l >= r) return
    const pivot = arr[Math.floor((l + r) / 2)]
    let i = l
    let j = r
    while (i <= j) {
      while (arr[i] < pivot) i++
      while (arr[j] > pivot) j--
      if (i <= j) {
        ;[arr[i], arr[j]] = [arr[j], arr[i]]
        i++
        j--
      }
    }
    if (l < j) sort(l, j)
    if (i < r) sort(i, r)
  }
  sort(0, arr.length - 1)
  return arr
}`,
)

export const mergeSort = attachCode(
  (input) => {
    const arr = Array.isArray(input) ? [...input] : []
    const merge = (a, b) => {
      const res = []
      let i = 0
      let j = 0
      while (i < a.length && j < b.length) {
        if (a[i] <= b[j]) res.push(a[i++])
        else res.push(b[j++])
      }
      while (i < a.length) res.push(a[i++])
      while (j < b.length) res.push(b[j++])
      return res
    }
    const sort = (xs) => {
      if (xs.length <= 1) return xs
      const mid = Math.floor(xs.length / 2)
      return merge(sort(xs.slice(0, mid)), sort(xs.slice(mid)))
    }
    return sort(arr)
  },
  `function mergeSort(arr) {
  function merge(a, b) {
    const res = []
    let i = 0, j = 0
    while (i < a.length && j < b.length) {
      if (a[i] <= b[j]) res.push(a[i++])
      else res.push(b[j++])
    }
    while (i < a.length) res.push(a[i++])
    while (j < b.length) res.push(b[j++])
    return res
  }
  function sort(xs) {
    if (xs.length <= 1) return xs
    const mid = Math.floor(xs.length / 2)
    return merge(sort(xs.slice(0, mid)), sort(xs.slice(mid)))
  }
  return sort([...arr])
}`,
)

export const binarySearch = attachCode(
  (arr, target) => {
    if (!Array.isArray(arr)) return -1
    let l = 0
    let r = arr.length - 1
    while (l <= r) {
      const mid = l + Math.floor((r - l) / 2)
      if (arr[mid] === target) return mid
      if (arr[mid] < target) l = mid + 1
      else r = mid - 1
    }
    return -1
  },
  `function binarySearch(arr, target) {
  let l = 0, r = arr.length - 1
  while (l <= r) {
    const mid = l + Math.floor((r - l) / 2)
    if (arr[mid] === target) return mid
    if (arr[mid] < target) l = mid + 1
    else r = mid - 1
  }
  return -1
}`,
)

export const twoSumSorted = attachCode(
  (arr, target) => {
    if (!Array.isArray(arr)) return [-1, -1]
    let i = 0
    let j = arr.length - 1
    while (i < j) {
      const sum = arr[i] + arr[j]
      if (sum === target) return [i, j]
      if (sum < target) i++
      else j--
    }
    return [-1, -1]
  },
  `function twoSumSorted(arr, target) {
  let i = 0, j = arr.length - 1
  while (i < j) {
    const sum = arr[i] + arr[j]
    if (sum === target) return [i, j]
    if (sum < target) i++
    else j--
  }
  return [-1, -1]
}`,
)

export const validParentheses = attachCode(
  (s) => {
    if (typeof s !== 'string') return false
    const map = { ')': '(', ']': '[', '}': '{' }
    const stack = []
    for (const ch of s) {
      if (ch === '(' || ch === '[' || ch === '{') stack.push(ch)
      else if (ch in map) {
        if (stack.pop() !== map[ch]) return false
      } else {
        return false
      }
    }
    return stack.length === 0
  },
  `function validParentheses(s) {
  const map = { ')': '(', ']': '[', '}': '{' }
  const stack = []
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') stack.push(ch)
    else if (ch in map) {
      if (stack.pop() !== map[ch]) return false
    } else return false
  }
  return stack.length === 0
}`,
)

export const fibDP = attachCode(
  (n) => {
    const x = Number(n)
    if (!Number.isFinite(x) || x < 0 || Math.floor(x) !== x) {
      throw new Error('n 必须是非负整数')
    }
    if (x <= 1) return x
    let a = 0
    let b = 1
    for (let i = 2; i <= x; i++) {
      const c = a + b
      a = b
      b = c
    }
    return b
  },
  `function fibDP(n) {
  if (n < 0 || n !== Math.floor(n)) throw new Error('n 必须是非负整数')
  if (n <= 1) return n
  let a = 0, b = 1
  for (let i = 2; i <= n; i++) {
    const c = a + b
    a = b
    b = c
  }
  return b
}`,
)

export const knapsack01 = attachCode(
  (weights, values, capacity) => {
    if (!Array.isArray(weights) || !Array.isArray(values)) {
      throw new Error('weights/values 必须是数组')
    }
    if (weights.length !== values.length) {
      throw new Error('weights 和 values 长度必须一致')
    }
    const W = Number(capacity)
    if (!Number.isFinite(W) || W < 0 || Math.floor(W) !== W) {
      throw new Error('capacity 必须是非负整数')
    }
    const dp = Array(W + 1).fill(0)
    for (let i = 0; i < weights.length; i++) {
      const w = Number(weights[i])
      const v = Number(values[i])
      if (!Number.isFinite(w) || !Number.isFinite(v)) throw new Error('weights/values 必须是数字')
      for (let c = W; c >= w; c--) {
        dp[c] = Math.max(dp[c], dp[c - w] + v)
      }
    }
    return dp[W]
  },
  `function knapsack01(weights, values, capacity) {
  const dp = Array(capacity + 1).fill(0)
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i], v = values[i]
    for (let c = capacity; c >= w; c--) {
      dp[c] = Math.max(dp[c], dp[c - w] + v)
    }
  }
  return dp[capacity]
}`,
)

export const dfsStack = attachCode(
  (graph, start) => {
    if (!graph || typeof graph !== 'object') throw new Error('graph 必须是对象')
    const s = String(start)
    const visited = new Set()
    const order = []
    const stack = [s]
    while (stack.length) {
      const node = stack.pop()
      if (visited.has(node)) continue
      visited.add(node)
      order.push(node)
      const next = graph[node] ?? []
      if (!Array.isArray(next)) throw new Error(`graph[${node}] 必须是数组`)
      for (let i = next.length - 1; i >= 0; i--) {
        stack.push(String(next[i]))
      }
    }
    return order
  },
  `function dfsStack(graph, start) {
  const visited = new Set()
  const order = []
  const stack = [start]
  while (stack.length) {
    const node = stack.pop()
    if (visited.has(node)) continue
    visited.add(node)
    order.push(node)
    const next = graph[node] ?? []
    for (let i = next.length - 1; i >= 0; i--) stack.push(next[i])
  }
  return order
}`,
)

export const insertionSort = attachCode(
  (input) => {
    const arr = Array.isArray(input) ? [...input] : []
    for (let i = 1; i < arr.length; i++) {
      const x = arr[i]
      let j = i - 1
      while (j >= 0 && arr[j] > x) {
        arr[j + 1] = arr[j]
        j--
      }
      arr[j + 1] = x
    }
    return arr
  },
  `function insertionSort(arr) {
  arr = [...arr]
  for (let i = 1; i < arr.length; i++) {
    const x = arr[i]
    let j = i - 1
    while (j >= 0 && arr[j] > x) {
      arr[j + 1] = arr[j]
      j--
    }
    arr[j + 1] = x
  }
  return arr
}`,
)

export const selectionSort = attachCode(
  (input) => {
    const arr = Array.isArray(input) ? [...input] : []
    for (let i = 0; i < arr.length; i++) {
      let min = i
      for (let j = i + 1; j < arr.length; j++) {
        if (arr[j] < arr[min]) min = j
      }
      if (min !== i) {
        ;[arr[i], arr[min]] = [arr[min], arr[i]]
      }
    }
    return arr
  },
  `function selectionSort(arr) {
  arr = [...arr]
  for (let i = 0; i < arr.length; i++) {
    let min = i
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[j] < arr[min]) min = j
    }
    if (min !== i) {
      ;[arr[i], arr[min]] = [arr[min], arr[i]]
    }
  }
  return arr
}`,
)

export const bfsQueue = attachCode(
  (graph, start) => {
    if (!graph || typeof graph !== 'object') throw new Error('graph 必须是对象')
    const s = String(start)
    const visited = new Set([s])
    const order = []
    const q = [s]
    while (q.length) {
      const node = q.shift()
      order.push(node)
      const next = graph[node] ?? []
      if (!Array.isArray(next)) throw new Error(`graph[${node}] 必须是数组`)
      for (const nb of next) {
        const k = String(nb)
        if (!visited.has(k)) {
          visited.add(k)
          q.push(k)
        }
      }
    }
    return order
  },
  `function bfsQueue(graph, start) {
  const visited = new Set([start])
  const order = []
  const q = [start]
  while (q.length) {
    const node = q.shift()
    order.push(node)
    for (const nb of (graph[node] ?? [])) {
      if (!visited.has(nb)) {
        visited.add(nb)
        q.push(nb)
      }
    }
  }
  return order
}`,
)

export const gcdEuclid = attachCode(
  (a, b) => {
    let x = Math.abs(Number(a))
    let y = Math.abs(Number(b))
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('a/b 必须是数字')
    x = Math.floor(x)
    y = Math.floor(y)
    while (y !== 0) {
      const t = x % y
      x = y
      y = t
    }
    return x
  },
  `function gcdEuclid(a, b) {
  let x = Math.abs(a), y = Math.abs(b)
  while (y !== 0) {
    const t = x % y
    x = y
    y = t
  }
  return x
}`,
)

export const maxSubarrayKadane = attachCode(
  (input) => {
    if (!Array.isArray(input) || input.length === 0) throw new Error('需要非空数组')
    let best = Number(input[0])
    let cur = Number(input[0])
    if (!Number.isFinite(best)) throw new Error('数组元素必须是数字')
    for (let i = 1; i < input.length; i++) {
      const x = Number(input[i])
      if (!Number.isFinite(x)) throw new Error('数组元素必须是数字')
      cur = Math.max(x, cur + x)
      best = Math.max(best, cur)
    }
    return best
  },
  `function maxSubarrayKadane(nums) {
  let best = nums[0]
  let cur = nums[0]
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i]
    cur = Math.max(x, cur + x)
    best = Math.max(best, cur)
  }
  return best
}`,
)

export const linearSearch = attachCode(
  (arr, target) => {
    if (!Array.isArray(arr)) return -1
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] === target) return i
    }
    return -1
  },
  `function linearSearch(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) return i
  }
  return -1
}`,
)

export const twoSumUnsorted = attachCode(
  (arr, target) => {
    if (!Array.isArray(arr)) return [-1, -1]
    const seen = new Map()
    for (let i = 0; i < arr.length; i++) {
      const x = Number(arr[i])
      if (!Number.isFinite(x)) throw new Error('数组元素必须是数字')
      const need = target - x
      if (seen.has(need)) return [seen.get(need), i]
      seen.set(x, i)
    }
    return [-1, -1]
  },
  `function twoSumUnsorted(arr, target) {
  const seen = new Map()
  for (let i = 0; i < arr.length; i++) {
    const x = arr[i]
    const need = target - x
    if (seen.has(need)) return [seen.get(need), i]
    seen.set(x, i)
  }
  return [-1, -1]
}`,
)

export const reverseString = attachCode(
  (s) => {
    if (typeof s !== 'string') throw new Error('输入必须是字符串')
    return s.split('').reverse().join('')
  },
  `function reverseString(s) {
  return s.split('').reverse().join('')
}`,
)

export const isPalindrome = attachCode(
  (s) => {
    if (typeof s !== 'string') throw new Error('输入必须是字符串')
    let i = 0
    let j = s.length - 1
    while (i < j) {
      if (s[i] !== s[j]) return false
      i++
      j--
    }
    return true
  },
  `function isPalindrome(s) {
  let i = 0, j = s.length - 1
  while (i < j) {
    if (s[i] !== s[j]) return false
    i++; j--
  }
  return true
}`,
)

export const fastPow = attachCode(
  (base, exp) => {
    const b = Number(base)
    const e = Number(exp)
    if (!Number.isFinite(b) || !Number.isFinite(e) || e < 0 || Math.floor(e) !== e) {
      throw new Error('exp 必须是非负整数，base 必须是数字')
    }
    let ans = 1
    let x = b
    let n = e
    while (n > 0) {
      if (n & 1) ans *= x
      x *= x
      n = n >> 1
    }
    return ans
  },
  `function fastPow(base, exp) {
  let ans = 1
  let x = base
  let n = exp
  while (n > 0) {
    if (n & 1) ans *= x
    x *= x
    n >>= 1
  }
  return ans
}`,
)

export const lcmEuclid = attachCode(
  (a, b) => {
    const x = Number(a)
    const y = Number(b)
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('a/b 必须是数字')
    const ax = Math.abs(Math.floor(x))
    const ay = Math.abs(Math.floor(y))
    if (ax === 0 || ay === 0) return 0
    const g = gcdEuclid(ax, ay)
    return (ax / g) * ay
  },
  `function lcmEuclid(a, b) {
  a = Math.abs(Math.floor(a))
  b = Math.abs(Math.floor(b))
  if (a === 0 || b === 0) return 0
  function gcd(x, y) {
    while (y !== 0) {
      const t = x % y
      x = y
      y = t
    }
    return x
  }
  const g = gcd(a, b)
  return (a / g) * b
}`,
)

export const sievePrimes = attachCode(
  (n) => {
    const N = Number(n)
    if (!Number.isFinite(N) || N < 0 || Math.floor(N) !== N) throw new Error('n 必须是非负整数')
    if (N < 2) return []
    const isPrime = Array(N + 1).fill(true)
    isPrime[0] = false
    isPrime[1] = false
    for (let p = 2; p * p <= N; p++) {
      if (!isPrime[p]) continue
      for (let x = p * p; x <= N; x += p) isPrime[x] = false
    }
    const res = []
    for (let i = 2; i <= N; i++) if (isPrime[i]) res.push(i)
    return res
  },
  `function sievePrimes(n) {
  if (n < 2) return []
  const isPrime = Array(n + 1).fill(true)
  isPrime[0] = isPrime[1] = false
  for (let p = 2; p * p <= n; p++) {
    if (!isPrime[p]) continue
    for (let x = p * p; x <= n; x += p) isPrime[x] = false
  }
  const res = []
  for (let i = 2; i <= n; i++) if (isPrime[i]) res.push(i)
  return res
}`,
)

export const rangeSumQueries = attachCode(
  (arr, queries) => {
    if (!Array.isArray(arr)) throw new Error('arr 必须是数组')
    if (!Array.isArray(queries)) throw new Error('queries 必须是数组')
    const pre = [0]
    for (let i = 0; i < arr.length; i++) {
      const x = Number(arr[i])
      if (!Number.isFinite(x)) throw new Error('数组元素必须是数字')
      pre.push(pre[pre.length - 1] + x)
    }
    return queries.map((q) => {
      if (!Array.isArray(q) || q.length !== 2) throw new Error('query 必须是 [l,r]')
      const l = Number(q[0])
      const r = Number(q[1])
      if (!Number.isFinite(l) || !Number.isFinite(r) || l < 0 || r < 0) throw new Error('l/r 必须是非负整数')
      const L = Math.floor(l)
      const R = Math.floor(r)
      if (L > R || R >= arr.length) throw new Error('query 越界或 L>R')
      return pre[R + 1] - pre[L]
    })
  },
  `function rangeSumQueries(arr, queries) {
  const pre = [0]
  for (let i = 0; i < arr.length; i++) pre.push(pre[pre.length - 1] + arr[i])
  return queries.map(([l, r]) => pre[r + 1] - pre[l])
}`,
)

export const nextGreaterElements = attachCode(
  (input) => {
    if (!Array.isArray(input)) throw new Error('需要数组')
    const arr = input.map((x) => {
      const v = Number(x)
      if (!Number.isFinite(v)) throw new Error('数组元素必须是数字')
      return v
    })
    const res = Array(arr.length).fill(-1)
    const st = [] // 存下标，栈内保持递减
    for (let i = 0; i < arr.length; i++) {
      while (st.length && arr[st[st.length - 1]] < arr[i]) {
        const j = st.pop()
        res[j] = arr[i]
      }
      st.push(i)
    }
    return res
  },
  `function nextGreaterElements(arr) {
  const res = Array(arr.length).fill(-1)
  const st = []
  for (let i = 0; i < arr.length; i++) {
    while (st.length && arr[st[st.length - 1]] < arr[i]) {
      res[st.pop()] = arr[i]
    }
    st.push(i)
  }
  return res
}`,
)

export const slidingWindowMax = attachCode(
  (arr, k) => {
    if (!Array.isArray(arr)) throw new Error('arr 必须是数组')
    const K = Number(k)
    if (!Number.isFinite(K) || K <= 0 || Math.floor(K) !== K) throw new Error('k 必须是正整数')
    if (K > arr.length) return []
    const nums = arr.map((x) => {
      const v = Number(x)
      if (!Number.isFinite(v)) throw new Error('数组元素必须是数字')
      return v
    })
    const q = [] // 存下标，队列内保持递减
    const res = []
    for (let i = 0; i < nums.length; i++) {
      while (q.length && q[0] <= i - K) q.shift()
      while (q.length && nums[q[q.length - 1]] <= nums[i]) q.pop()
      q.push(i)
      if (i >= K - 1) res.push(nums[q[0]])
    }
    return res
  },
  `function slidingWindowMax(arr, k) {
  const q = []
  const res = []
  for (let i = 0; i < arr.length; i++) {
    while (q.length && q[0] <= i - k) q.shift()
    while (q.length && arr[q[q.length - 1]] <= arr[i]) q.pop()
    q.push(i)
    if (i >= k - 1) res.push(arr[q[0]])
  }
  return res
}`,
)

export const kmpSearch = attachCode(
  (text, pattern) => {
    if (typeof text !== 'string' || typeof pattern !== 'string') throw new Error('text/pattern 必须是字符串')
    if (pattern.length === 0) return 0
    const m = pattern.length
    const lps = Array(m).fill(0)
    for (let i = 1, len = 0; i < m;) {
      if (pattern[i] === pattern[len]) {
        lps[i++] = ++len
      } else if (len > 0) {
        len = lps[len - 1]
      } else {
        lps[i++] = 0
      }
    }
    for (let i = 0, j = 0; i < text.length;) {
      if (text[i] === pattern[j]) {
        i++
        j++
        if (j === m) return i - j
      } else if (j > 0) {
        j = lps[j - 1]
      } else {
        i++
      }
    }
    return -1
  },
  `function kmpSearch(text, pattern) {
  if (pattern.length === 0) return 0
  const m = pattern.length
  const lps = Array(m).fill(0)
  for (let i = 1, len = 0; i < m; ) {
    if (pattern[i] === pattern[len]) lps[i++] = ++len
    else if (len) len = lps[len - 1]
    else lps[i++] = 0
  }
  for (let i = 0, j = 0; i < text.length; ) {
    if (text[i] === pattern[j]) {
      i++; j++
      if (j === m) return i - j
    } else if (j) j = lps[j - 1]
    else i++
  }
  return -1
}`,
)

export const topoSortKahn = attachCode(
  (graph) => {
    if (!graph || typeof graph !== 'object') throw new Error('graph 必须是对象')
    const nodes = new Set(Object.keys(graph).map(String))
    for (const [u, vs] of Object.entries(graph)) {
      if (!Array.isArray(vs)) throw new Error(`graph[${u}] 必须是数组`)
      for (const v of vs) nodes.add(String(v))
    }
    const indeg = new Map()
    for (const n of nodes) indeg.set(n, 0)
    for (const [u, vs] of Object.entries(graph)) {
      for (const v of vs) indeg.set(String(v), (indeg.get(String(v)) ?? 0) + 1)
      nodes.add(String(u))
    }
    const q = []
    for (const [n, d] of indeg.entries()) if (d === 0) q.push(n)
    const order = []
    while (q.length) {
      const u = q.shift()
      order.push(u)
      const vs = graph[u] ?? []
      for (const v0 of vs) {
        const v = String(v0)
        indeg.set(v, indeg.get(v) - 1)
        if (indeg.get(v) === 0) q.push(v)
      }
    }
    if (order.length !== nodes.size) throw new Error('图中存在环，无法拓扑排序')
    return order
  },
  `function topoSortKahn(graph) {
  const nodes = new Set(Object.keys(graph))
  for (const [u, vs] of Object.entries(graph)) for (const v of vs) nodes.add(v)
  const indeg = new Map()
  for (const n of nodes) indeg.set(n, 0)
  for (const [u, vs] of Object.entries(graph)) for (const v of vs) indeg.set(v, indeg.get(v) + 1)
  const q = []
  for (const [n, d] of indeg.entries()) if (d === 0) q.push(n)
  const order = []
  while (q.length) {
    const u = q.shift()
    order.push(u)
    for (const v of (graph[u] ?? [])) {
      indeg.set(v, indeg.get(v) - 1)
      if (indeg.get(v) === 0) q.push(v)
    }
  }
  if (order.length !== nodes.size) throw new Error('cycle')
  return order
}`,
)

export const dijkstraShortestPath = attachCode(
  (graph, start) => {
    if (!graph || typeof graph !== 'object') throw new Error('graph 必须是对象')
    const s = String(start)
    const nodes = new Set(Object.keys(graph).map(String))
    nodes.add(s)
    for (const [u, edges] of Object.entries(graph)) {
      if (!Array.isArray(edges)) throw new Error(`graph[${u}] 必须是数组`)
      for (const e of edges) {
        if (!Array.isArray(e) || e.length !== 2) throw new Error('边必须是 [to, weight]')
        nodes.add(String(e[0]))
      }
    }
    const dist = {}
    for (const n of nodes) dist[n] = Infinity
    dist[s] = 0
    const pq = [[0, s]] // [dist,node]
    while (pq.length) {
      pq.sort((a, b) => a[0] - b[0])
      const [d, u] = pq.shift()
      if (d !== dist[u]) continue
      const edges = graph[u] ?? []
      for (const [v0, w0] of edges) {
        const v = String(v0)
        const w = Number(w0)
        if (!Number.isFinite(w) || w < 0) throw new Error('Dijkstra 需要非负权重')
        const nd = d + w
        if (nd < dist[v]) {
          dist[v] = nd
          pq.push([nd, v])
        }
      }
    }
    // Infinity 无法 JSON 化成数字，转成 null 更直观
    for (const k of Object.keys(dist)) if (!Number.isFinite(dist[k])) dist[k] = null
    return dist
  },
  `function dijkstraShortestPath(graph, start) {
  const dist = {}
  for (const k of Object.keys(graph)) dist[k] = Infinity
  dist[start] = 0
  const pq = [[0, start]]
  while (pq.length) {
    pq.sort((a, b) => a[0] - b[0])
    const [d, u] = pq.shift()
    if (d !== dist[u]) continue
    for (const [v, w] of (graph[u] ?? [])) {
      const nd = d + w
      if (nd < (dist[v] ?? Infinity)) {
        dist[v] = nd
        pq.push([nd, v])
      }
    }
  }
  for (const k of Object.keys(dist)) if (!Number.isFinite(dist[k])) dist[k] = null
  return dist
}`,
)

export const dsuComponentsCount = attachCode(
  (n, edges) => {
    const N = Number(n)
    if (!Number.isFinite(N) || N < 0 || Math.floor(N) !== N) throw new Error('n 必须是非负整数')
    if (!Array.isArray(edges)) throw new Error('edges 必须是数组')
    const parent = Array(N)
    const rank = Array(N).fill(0)
    for (let i = 0; i < N; i++) parent[i] = i
    const find = (x) => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]]
        x = parent[x]
      }
      return x
    }
    const union = (a, b) => {
      let ra = find(a)
      let rb = find(b)
      if (ra === rb) return
      if (rank[ra] < rank[rb]) {
        ;[ra, rb] = [rb, ra]
      }
      parent[rb] = ra
      if (rank[ra] === rank[rb]) rank[ra]++
    }
    for (const e of edges) {
      if (!Array.isArray(e) || e.length !== 2) throw new Error('edge 必须是 [u,v]')
      const u = Number(e[0])
      const v = Number(e[1])
      if (!Number.isFinite(u) || !Number.isFinite(v)) throw new Error('u/v 必须是数字')
      const U = Math.floor(u)
      const V = Math.floor(v)
      if (U < 0 || U >= N || V < 0 || V >= N) throw new Error('边越界')
      union(U, V)
    }
    const roots = new Set()
    for (let i = 0; i < N; i++) roots.add(find(i))
    return roots.size
  },
  `function dsuComponentsCount(n, edges) {
  const parent = Array(n).fill(0).map((_, i) => i)
  const rank = Array(n).fill(0)
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  const union = (a, b) => {
    a = find(a); b = find(b)
    if (a === b) return
    if (rank[a] < rank[b]) [a, b] = [b, a]
    parent[b] = a
    if (rank[a] === rank[b]) rank[a]++
  }
  for (const [u, v] of edges) union(u, v)
  const roots = new Set()
  for (let i = 0; i < n; i++) roots.add(find(i))
  return roots.size
}`,
)

export const heapSort = attachCode(
  (input) => {
    const arr = Array.isArray(input) ? input.map(Number) : []
    for (const x of arr) if (!Number.isFinite(x)) throw new Error('数组元素必须是数字')
    const a = [...arr]
    const n = a.length
    const siftDown = (i, size) => {
      while (true) {
        let largest = i
        const l = i * 2 + 1
        const r = i * 2 + 2
        if (l < size && a[l] > a[largest]) largest = l
        if (r < size && a[r] > a[largest]) largest = r
        if (largest === i) return
        ;[a[i], a[largest]] = [a[largest], a[i]]
        i = largest
      }
    }
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(i, n)
    for (let end = n - 1; end > 0; end--) {
      ;[a[0], a[end]] = [a[end], a[0]]
      siftDown(0, end)
    }
    return a
  },
  `function heapSort(arr) {
  arr = [...arr]
  const n = arr.length
  function siftDown(i, size) {
    while (true) {
      let largest = i
      const l = i * 2 + 1
      const r = i * 2 + 2
      if (l < size && arr[l] > arr[largest]) largest = l
      if (r < size && arr[r] > arr[largest]) largest = r
      if (largest === i) return
      ;[arr[i], arr[largest]] = [arr[largest], arr[i]]
      i = largest
    }
  }
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(i, n)
  for (let end = n - 1; end > 0; end--) {
    ;[arr[0], arr[end]] = [arr[end], arr[0]]
    siftDown(0, end)
  }
  return arr
}`,
)

export const mergeIntervals = attachCode(
  (intervals) => {
    if (!Array.isArray(intervals)) throw new Error('intervals 必须是数组')
    const a = intervals.map((it) => {
      if (!Array.isArray(it) || it.length !== 2) throw new Error('区间必须是 [l,r]')
      const l = Number(it[0])
      const r = Number(it[1])
      if (!Number.isFinite(l) || !Number.isFinite(r)) throw new Error('区间端点必须是数字')
      const L = Math.floor(l)
      const R = Math.floor(r)
      if (L > R) throw new Error('区间要求 l<=r')
      return [L, R]
    })
    a.sort((x, y) => x[0] - y[0] || x[1] - y[1])
    const res = []
    for (const [l, r] of a) {
      if (!res.length || l > res[res.length - 1][1]) res.push([l, r])
      else res[res.length - 1][1] = Math.max(res[res.length - 1][1], r)
    }
    return res
  },
  `function mergeIntervals(intervals) {
  intervals = intervals.map(([l, r]) => [l, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const res = []
  for (const [l, r] of intervals) {
    if (!res.length || l > res[res.length - 1][1]) res.push([l, r])
    else res[res.length - 1][1] = Math.max(res[res.length - 1][1], r)
  }
  return res
}`,
)

export const lisLength = attachCode(
  (input) => {
    if (!Array.isArray(input)) throw new Error('需要数组')
    const arr = input.map((x) => {
      const v = Number(x)
      if (!Number.isFinite(v)) throw new Error('数组元素必须是数字')
      return v
    })
    const tails = []
    for (const x of arr) {
      let l = 0
      let r = tails.length
      while (l < r) {
        const mid = (l + r) >> 1
        if (tails[mid] < x) l = mid + 1
        else r = mid
      }
      tails[l] = x
    }
    return tails.length
  },
  `function lisLength(arr) {
  const tails = []
  for (const x of arr) {
    let l = 0, r = tails.length
    while (l < r) {
      const mid = (l + r) >> 1
      if (tails[mid] < x) l = mid + 1
      else r = mid
    }
    tails[l] = x
  }
  return tails.length
}`,
)
