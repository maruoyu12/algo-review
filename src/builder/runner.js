// 沙箱运行器：执行积木生成的 JS 代码
// - __out：输出捕获（对应「输出」积木）
// - __loopLimit__：循环保险丝（由 Blockly INFINITE_LOOP_TRAP 注入），防死循环卡死页面
// - __trace：慢放执行追踪（只在生成的追踪版代码里调用，不污染界面展示的干净代码）
export const TRACE_LIMIT = 400

const cloneValue = (v) => {
  if (v === undefined) return null
  if (v === null || typeof v !== 'object') return v
  try {
    return JSON.parse(JSON.stringify(v))
  } catch {
    return String(v)
  }
}

export function friendlyRunError(raw) {
  const msg = String(raw || '')
  if (!msg) return '运行出现错误，请检查是否有空着的输入格或写错的变量名。'
  if (msg.includes('循环执行次数超过上限') || msg.includes('循环太多啦') || /call stack/i.test(msg)) {
    return '循环无法正常结束：请检查「循环」的次数，或「当条件成立时循环」的条件是否始终为真。'
  }
  const notDefined = msg.match(/([\p{L}\p{N}_$]+)\s+is not defined/u)
  if (notDefined) {
    return `变量或函数「${notDefined[1]}」尚未定义或名称拼写不一致。请检查变量名、函数名是否一致，并确认函数已经定义后再调用。`
  }
  if (/Cannot read propert|undefined is not an object|null is not an object/i.test(msg)) {
    return '访问了尚未赋值或超出范围的数据。请检查数组是否包含该下标（下标从 0 开始）。'
  }
  if (/Assignment to constant/i.test(msg)) {
    return '该变量不能重新赋值，请更换变量名。'
  }
  if (/Invalid or unexpected token|Unexpected token|SyntaxError/i.test(msg)) {
    return '生成的代码有语法问题：请检查是否有未连接的输入格，或重新拖放出错位置附近的积木。'
  }
  if (/Maximum call stack/i.test(msg)) {
    return '调用层级过深，可能存在无法停止的递归或循环，请检查循环与终止条件。'
  }
  return `运行出错：${msg}。请检查出错位置附近的积木是否有空缺的输入格或变量名错误。`
}

export function runGenerated(code, { trace = false } = {}) {
  const logs = []
  const steps = []
  const frames = []
  const preamble = 'let __loopLimit__ = 200000;\n'
  let traceTruncated = false
  const cloneParams = (raw) => {
    const out = {}
    if (raw && typeof raw === 'object') {
      for (const key of Object.keys(raw)) out[key] = cloneValue(raw[key])
    }
    return out
  }
  const __trace = (blockId, snapshot, meta) => {
    if (!trace) return
    const event = meta && typeof meta === 'object' ? String(meta.event || '') : ''
    if (event === 'enter') {
      frames.push({ name: String(meta.fn || '函数'), params: cloneParams(meta.params) })
    }
    if (steps.length >= TRACE_LIMIT) {
      traceTruncated = true
    } else {
      const vars = {}
      try {
        const raw = typeof snapshot === 'function' ? snapshot() : snapshot
        if (raw && typeof raw === 'object') {
          for (const key of Object.keys(raw)) vars[key] = cloneValue(raw[key])
        }
      } catch {
        /* 某一步读不到变量就留空，不影响继续运行 */
      }
      const step = {
        blockId: String(blockId),
        vars,
        frames: frames.map((f) => ({ name: f.name, params: cloneParams(f.params) })),
      }
      if (event) {
        step.event = event
        if (meta.fn != null) step.fn = String(meta.fn)
        if (event === 'enter') step.params = cloneParams(meta.params)
        if (event === 'return' && Object.prototype.hasOwnProperty.call(meta, 'returnValue')) {
          step.returnValue = cloneValue(meta.returnValue)
        }
      }
      steps.push(step)
    }
    // 返回/结束这一步本身仍显示当前帧，记录完再弹出调用帧
    if (event === 'return' || event === 'exit') frames.pop()
  }
  try {
    const fn = new Function('__out', '__trace', preamble + code)
    fn((x) => logs.push(fmt(x)), __trace)
    return { ok: true, logs, error: '', errorBlockId: '', steps, traceTruncated }
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e)
    const errorBlockId = e && typeof e === 'object' && e.__pbBlockId ? String(e.__pbBlockId) : ''
    return {
      ok: false,
      logs,
      error: raw,
      friendly: friendlyRunError(raw),
      errorBlockId,
      steps,
      traceTruncated,
    }
  }
}

const fmt = (v) => {
  if (typeof v === 'string') return v
  if (v === undefined) return 'undefined'
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}
