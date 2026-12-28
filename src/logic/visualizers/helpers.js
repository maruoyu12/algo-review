// trace 步骤的公共小工具
// 统一约定：每个步骤 = { arr?, note, marks, range, kv }
// - marks: { 名称 -> 下标 }，如 { pivot: 3, i: 1, j: 7 }
// - range: [l, r] 高亮/圈定的区间，区间外的元素变暗
// - kv:    右侧状态面板里要展示的键值（按插入顺序显示）

export function requireArray(input, msg = '需要数组输入，例如 [5,3,2]') {
  if (!Array.isArray(input)) throw new Error(msg)
  return input
}

export function toNumbers(arr) {
  const a = arr.map(Number)
  if (a.some((x) => !Number.isFinite(x))) throw new Error('数组元素必须是数字')
  return a
}

/** 演示专用的规模上限：超出时给出友好提示（与 limits 的运行防护是两回事） */
export function capLen(arr, max, name) {
  if (arr.length > max) {
    throw new Error(`「${name}」动态演示最多支持 ${max} 个元素（当前 ${arr.length} 个），请缩小输入。`)
  }
}

/** 生成一个数组型步骤的快照 */
export function step(arr, note, marks = {}, range = null, kv = {}) {
  return { arr: [...arr], note, marks, range, kv }
}

/** 生成一个 dp 表型步骤的快照 */
export function dpStep(row, note, { active = -1, kv = {} } = {}) {
  return { row: [...row], note, active, kv }
}

export function fmtNum(x) {
  return Number.isFinite(x) ? String(x) : '∞'
}

// ---- rows 视图：若干“标签行”，每行若干单元格（覆盖栈/队列/图遍历/哈希表类演示）----
// 单元格种类 k：'' 普通 | acc 高亮 | g 绿 | o 橙 | p 紫 | mut 弱化 | done 灰
export function cell(t, k = '') {
  return { t: String(t), k }
}

export function rowStep(rows, note, kv = {}) {
  return {
    rows: rows.map((r) => r.map((c) => (typeof c === 'string' ? cell(c) : c))),
    note,
    kv,
  }
}
