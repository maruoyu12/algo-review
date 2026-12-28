/**
 * 输入规模防护：在真正运行算法前拒绝过大的输入，避免阻塞主线程把页面卡死。
 * limits 来自条目的 limits 字段（data/index.js 已合并默认值），形如：
 *   { maxArrayLen: 20000, maxNumber: 1e9, maxStringLength: 100000 }
 */

export function checkInputLimits(limits, input) {
  walk(input, '输入', limits, 0)
}

function walk(v, path, limits, depth) {
  if (v === null || v === undefined) return
  const t = typeof v

  if (t === 'number') {
    if (!Number.isFinite(v)) throw new Error(`${path} 中包含非法数值（${v}）`)
    if (Math.abs(v) > limits.maxNumber) {
      throw new Error(
        `${path}=${v} 超出允许范围（|数值| ≤ ${limits.maxNumber.toExponential()}）。请减小输入规模再运行。`,
      )
    }
    return
  }

  if (t === 'string') {
    if (v.length > limits.maxStringLength) {
      throw new Error(`${path} 字符串长度 ${v.length} 超过上限 ${limits.maxStringLength}，请减小输入规模。`)
    }
    return
  }

  if (t !== 'object') return

  if (depth > 8) throw new Error(`${path} 嵌套过深（超过 8 层）`)

  if (Array.isArray(v)) {
    if (v.length > limits.maxArrayLen) {
      throw new Error(
        `${path} 数组长度 ${v.length} 超过上限 ${limits.maxArrayLen}，请减小输入规模（本页面为复习演示，不适合跑大数据）。`,
      )
    }
    for (let i = 0; i < v.length; i++) walk(v[i], `${path}[${i}]`, limits, depth + 1)
    return
  }

  for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`, limits, depth + 1)
}

/**
 * 把 JSON.parse 的原生英文报错翻译成人话，并尽量指出出错位置。
 */
export function friendlyJsonError(e, raw = '') {
  const msg = e instanceof Error ? e.message : String(e)
  const posMatch = msg.match(/position (\d+)/i)
  let at = ''
  if (posMatch) {
    const pos = Number(posMatch[1])
    const snippet = String(raw)
      .slice(Math.max(0, pos - 12), pos + 12)
      .replace(/\s+/g, ' ')
    at = `（出错位置约在第 ${pos} 个字符：…${snippet}…）`
  }

  if (/Unexpected end/i.test(msg)) return `JSON 不完整，通常是少了闭合的 } 或 ]${at}`
  if (/Expected property name|property name/i.test(msg)) {
    return `对象的键名必须用英文双引号，例如 {"arr":[1,2]}${at}`
  }
  if (/Unexpected token '/.test(msg)) {
    const tok = msg.match(/Unexpected token '(.+?)'/)?.[1]
    if (tok === "'") return `JSON 的字符串和键名必须用英文双引号，不能用单引号${at}`
    return `JSON 中有非法字符 ${tok}${at}（常见原因：多余逗号、缺逗号、用了中文标点）`
  }
  if (/is not valid JSON/i.test(msg)) return `输入不是合法 JSON${at}`
  return `JSON 解析失败：${msg}`
}
