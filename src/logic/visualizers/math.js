// 数学类 trace：gcd / lcm / 快速幂 / 斐波那契
// 约定：最后一步 kv['结果'] = JSON.stringify(run 的真实输出)
import { dpStep, rowStep, cell, capLen } from './helpers.js'

export function traceGcd(input) {
  const a = Math.abs(Math.floor(Number(input?.a)))
  const b = Math.abs(Math.floor(Number(input?.b)))
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('需要对象：{ a: 数字, b: 数字 }')

  let x = a
  let y = b
  const steps = []
  steps.push(
    rowStep(
      [[cell(`x = ${x}`), cell(`y = ${y}`, 'acc')]],
      `目标：gcd(${x}, ${y})，辗转相除：x % y 替换 x，y 替换余数`,
      { 阶段: '开始' },
    ),
  )
  let guard = 0
  while (y !== 0) {
    const t = x % y
    steps.push(
      rowStep(
        [[cell(`x = ${x}`, 'acc'), cell(`y = ${y}`)]],
        `${x} % ${y} = ${t}：新的 x = ${y}，新的 y = ${t}`,
        { 第几轮: guard + 1 },
      ),
    )
    x = y
    y = t
    guard++
    if (guard > 200) throw new Error('步数异常，请检查输入')
  }
  steps.push(
    rowStep(
      [[cell(`x = ${x}`, 'g'), cell('y = 0')]],
      `y 变成 0，此时的 x 就是最大公约数：gcd(${a}, ${b}) = ${x}`,
      {
        阶段: '完成',
        结果: JSON.stringify(x),
      },
    ),
  )
  return { view: 'rows', title: '欧几里得算法（辗转相除）', static: { rows: ['当前 (x, y)'] }, steps }
}

export function traceLcm(input) {
  const ax = Math.abs(Math.floor(Number(input?.a)))
  const ay = Math.abs(Math.floor(Number(input?.b)))
  if (!Number.isFinite(ax) || !Number.isFinite(ay)) throw new Error('需要对象：{ a: 数字, b: 数字 }')
  if (ax === 0 || ay === 0) throw new Error('a/b 需要非零数字才有演示意义')

  let x = ax
  let y = ay
  const steps = []
  steps.push(
    rowStep(
      [[cell(`x = ${x}`), cell(`y = ${y}`, 'acc')]],
      `lcm(a, b) = a × b / gcd(a, b)，先用辗转相除求 gcd(${x}, ${y})`,
      { 阶段: '开始' },
    ),
  )
  while (y !== 0) {
    const t = x % y
    steps.push(rowStep([[cell(`x = ${x}`, 'acc'), cell(`y = ${y}`)]], `${x} % ${y} = ${t}，继续迭代`, {}))
    x = y
    y = t
  }
  const lcm = (ax / x) * ay
  steps.push(
    rowStep(
      [[cell(`gcd = ${x}`, 'g'), cell(`lcm = ${ax}/${x} × ${ay}`, 'g')]],
      `gcd = ${x}；lcm(${ax}, ${ay}) = ${ax} × ${ay} ÷ ${x} = ${lcm}（先除后乘避免溢出）`,
      { 阶段: '完成', gcd: x, 结果: JSON.stringify(lcm) },
    ),
  )
  return { view: 'rows', title: '最小公倍数（借助 gcd）', static: { rows: ['当前状态'] }, steps }
}

export function traceFastPow(input) {
  const base = Number(input?.base)
  const exp = Math.floor(Number(input?.exp))
  if (!Number.isFinite(base) || !Number.isFinite(exp) || exp < 0)
    throw new Error('需要对象：{ base: 数字, exp: 非负整数 }')
  if (exp > 2 ** 40) throw new Error('指数太大，演示最多支持 2^40')

  let ans = 1
  let x = base
  let n = exp
  const bits = exp.toString(2)
  const steps = []
  const bitRow = (pos) => [...bits].map((b, i) => cell(b, i === pos ? 'acc' : i > pos ? 'mut' : ''))
  const stateRow = () => [
    cell(`ans = ${ans}`, 'g'),
    cell(`x = ${x}`, 'p'),
    cell(`n = ${n} (2进制 ${n.toString(2)})`),
  ]

  steps.push(
    rowStep([bitRow(0), stateRow()], `快速幂：把指数 ${exp} 看成二进制 ${bits}，从低位往高位平方累乘`, {
      阶段: '初始化',
      ans: 1,
    }),
  )
  let i = 0
  while (n > 0) {
    const bit = n & 1
    if (bit) {
      ans *= x
      steps.push(
        rowStep([bitRow(i), stateRow()], `当前二进制位是 1：ans ×= x，ans = ${ans}（指数的这一位“要算”）`, {
          第几位: i + 1,
        }),
      )
    } else {
      steps.push(
        rowStep([bitRow(i), stateRow()], `当前二进制位是 0：ans 不动（这一位“不算”）`, { 第几位: i + 1 }),
      )
    }
    x *= x
    n = n >> 1
    i++
    if (n > 0) {
      steps.push(
        rowStep([bitRow(i), stateRow()], `x 自乘（x² 对应指数翻倍）：x = ${x}；指数右移一位`, { 第几位: i }),
      )
    }
  }
  steps.push(
    rowStep([bitRow(i), stateRow()], `指数归零：${base}^${exp} = ${ans}`, {
      阶段: '完成',
      结果: JSON.stringify(ans),
    }),
  )
  return {
    view: 'rows',
    title: '快速幂（二进制幂）',
    static: { rows: ['指数二进制（低位→高位）', '状态'] },
    steps,
  }
}

export function traceFibDP(input) {
  const n = Math.floor(Number(input))
  if (!Number.isFinite(n) || n < 0) throw new Error('n 必须是非负整数')
  capLen(Array(n), 20, '斐波那契演示（n）')

  const dp = Array(Math.max(n + 1, 2)).fill(null)
  dp[0] = 0
  dp[1] = 1
  const steps = []
  steps.push(
    dpStep(dp, '边界：F(0)=0，F(1)=1（自底向上，从 2 算到 n）', { active: 1, kv: { 阶段: '初始化' } }),
  )
  if (n <= 1) {
    steps.push(
      dpStep(dp, `n = ${n}，直接返回边界值 F(${n}) = ${n <= 1 ? n : ''}`, {
        active: n,
        kv: { 阶段: '完成', 结果: JSON.stringify(n) },
      }),
    )
    return {
      view: 'dp',
      title: '斐波那契（动态规划）',
      static: { cols: dp.map((_, i) => String(i)), rowLabel: 'F(i)' },
      steps,
    }
  }
  for (let i = 2; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2]
    steps.push(
      dpStep(dp, `F(${i}) = F(${i - 1}) + F(${i - 2}) = ${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}`, {
        active: i,
        kv: { 阶段: '递推', 状态转移: 'F(i) = F(i-1) + F(i-2)' },
      }),
    )
  }
  steps.push(
    dpStep(dp, `完成：F(${n}) = ${dp[n]}（只依赖前两个状态，空间可以优化到 O(1)）`, {
      active: n,
      kv: { 阶段: '完成', 结果: JSON.stringify(dp[n]) },
    }),
  )
  return {
    view: 'dp',
    title: '斐波那契（动态规划）',
    static: { cols: dp.map((_, i) => String(i)), rowLabel: 'F(i)' },
    steps,
  }
}
