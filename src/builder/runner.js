// 沙箱运行器：执行积木生成的 JS 代码
// - __out：输出捕获（对应「输出」积木）
// - __loopLimit__：循环保险丝（由 Blockly INFINITE_LOOP_TRAP 注入），防死循环卡死页面
export function runGenerated(code) {
  const logs = []
  const preamble = 'let __loopLimit__ = 200000;\n'
  try {
    const fn = new Function('__out', preamble + code)
    fn((x) => logs.push(fmt(x)))
    return { ok: true, logs, error: '' }
  } catch (e) {
    return {
      ok: false,
      logs,
      error: e instanceof Error ? e.message : String(e),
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
