// 把 Blockly 生成的 JS 代码与积木 ID/行号对应起来：
// 1. 临时包裹 generator.scrub_，在每个积木生成的代码片段外包一对注释标记
// 2. 从带标记的代码里算出每个积木占用的行范围，并去掉标记还原出真正的代码
// 3. 生成「行号 → 积木 ID」的反查表（嵌套时优先内层积木）
// 标记里的积木 ID 先做 URI 编码，避免 Blockly 随机 ID 中的 % / * ( ) 等字符破坏标记解析
const MARKER_RE = /\/\*__(\/?)B:(.+?)__\*\//g

function decodeMarkerId(raw) {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function parseMarkedCode(raw) {
  const rawRanges = {}
  let stripped = ''
  let line = 0
  let lastIndex = 0
  let m
  MARKER_RE.lastIndex = 0
  while ((m = MARKER_RE.exec(raw))) {
    const text = raw.slice(lastIndex, m.index)
    stripped += text
    for (let i = 0; i < text.length; i++) {
      if (text.charCodeAt(i) === 10) line++
    }
    const id = decodeMarkerId(m[2])
    const isEnd = m[1] === '/'
    if (!rawRanges[id]) rawRanges[id] = { start: line, end: line }
    if (isEnd) rawRanges[id].end = line
    else rawRanges[id].start = line
    lastIndex = m.index + m[0].length
  }
  stripped += raw.slice(lastIndex)

  // 和直接的 code.trim() 对齐：去掉首尾空白后，行号整体上移 leadingLines 行
  const leading = stripped.match(/^\s*/)?.[0] ?? ''
  const leadingLines = (leading.match(/\n/g) || []).length
  const code = stripped.trim()
  const totalLines = code ? code.split('\n').length : 0

  const ranges = {}
  for (const [id, r] of Object.entries(rawRanges)) {
    const start = Math.max(0, r.start - leadingLines)
    const end = Math.min(totalLines - 1, Math.max(start, r.end - leadingLines))
    if (start >= totalLines || end < 0) continue
    ranges[id] = { start, end }
  }
  return { code, ranges, lineToBlock: buildLineToBlock(ranges) }
}

function buildLineToBlock(ranges, workspace) {
  const lineToBlock = {}
  const entries = Object.entries(ranges)
    .map(([id, r]) => {
      const block = workspace?.getBlockById?.(id)
      // 同一行里既有语句块又有内嵌的值积木（如「如果」里套比较）时，点击代码行优先选语句块
      const isValue = Boolean(block?.outputConnection)
      return { id, r, priority: isValue ? 1 : 0, span: r.end - r.start }
    })
    .sort((a, b) => a.priority - b.priority || a.span - b.span)
  for (const { id, r } of entries) {
    for (let i = r.start; i <= r.end; i++) {
      if (lineToBlock[i] == null) lineToBlock[i] = id
    }
  }
  return lineToBlock
}

export function generateCodeWithMap(generator, workspace) {
  const prevScrub = generator.scrub_
  const wrapped = function (block, code, thisOnly) {
    const out = prevScrub ? prevScrub.call(this, block, code, thisOnly) : code
    if (!block?.id || !out) return out
    const markerId = encodeURIComponent(block.id)
    return `/*__B:${markerId}__*/${out}/*__/B:${markerId}__*/`
  }
  generator.scrub_ = wrapped
  let raw = ''
  try {
    raw = generator.workspaceToCode(workspace)
  } finally {
    if (generator.scrub_ === wrapped) generator.scrub_ = prevScrub
  }
  const result = parseMarkedCode(raw)
  // Blockly 的语句生成会把「下一块积木（nextBlock）」的代码也拼进当前块的代码里。
  // 这里把每块的结束行收缩到自己真正生成的那几行，避免悬停第一块却高亮整个程序。
  for (const block of workspace.getAllBlocks(false)) {
    if (block.isInsertionMarker?.() || !block.getNextBlock) continue
    const next = block.getNextBlock()
    if (!next) continue
    const r = result.ranges[block.id]
    const nr = result.ranges[next.id]
    if (r && nr && nr.start > r.start) {
      r.end = Math.max(r.start, Math.min(r.end, nr.start - 1))
    }
  }
  result.lineToBlock = buildLineToBlock(result.ranges, workspace)
  return result
}
