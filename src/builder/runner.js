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
  if (!msg) return '运行出了点小问题，检查一下积木有没有空着的格子。'
  if (msg.includes('循环太多啦') || /call stack/i.test(msg)) {
    return '循环停不下来啦！检查一下「重复做」的次数，或者「条件成立就重复」的条件是不是永远为真。'
  }
  const notDefined = msg.match(/([\p{L}\p{N}_$]+)\s+is not defined/u)
  if (notDefined) {
    return `有一个叫「${notDefined[1]}」的东西还没创建或名字写错了。先去找找「📦 变量盒」，确认它已经被「让 … 变成 …」装好，而且名字没有写错。`
  }
  if (/Cannot read propert|undefined is not an object|null is not an object/i.test(msg)) {
    return '你取了一个还没有值的东西，或者下标超出范围了。检查一下数组里有没有这一项，索引是不是从 0 开始的。'
  }
  if (/Assignment to constant/i.test(msg)) {
    return '这个变量不能被改成别的值，换一个变量名字试试。'
  }
  if (/Invalid or unexpected token|Unexpected token|SyntaxError/i.test(msg)) {
    return '积木拼出来的代码有一点语法问题：先看看有没有空着的格子，或者把出问题附近的积木重新拖一下。'
  }
  if (/Maximum call stack/i.test(msg)) {
    return '这段积木可能一直调用自己停不下来，检查一下重复和条件。'
  }
  return `运行出了点小问题：${msg}。先检查一下出问题附近的积木有没有空着的格子或写错的变量名。`
}

export function runGenerated(code, { trace = false } = {}) {
  const logs = []
  const steps = []
  const preamble = 'let __loopLimit__ = 200000;\n'
  let traceTruncated = false
  const __trace = (blockId, snapshot) => {
    if (!trace) return
    if (steps.length >= TRACE_LIMIT) {
      traceTruncated = true
      return
    }
    const vars = {}
    try {
      const raw = typeof snapshot === 'function' ? snapshot() : snapshot
      if (raw && typeof raw === 'object') {
        for (const key of Object.keys(raw)) vars[key] = cloneValue(raw[key])
      }
    } catch {
      /* 某一步读不到变量就留空，不影响继续运行 */
    }
    steps.push({ blockId: String(blockId), vars })
  }
  try {
    const fn = new Function('__out', '__trace', preamble + code)
    fn((x) => logs.push(fmt(x)), __trace)
    return { ok: true, logs, error: '', steps, traceTruncated }
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e)
    return {
      ok: false,
      logs,
      error: raw,
      friendly: friendlyRunError(raw),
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
