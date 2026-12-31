// 执行追踪代码生成：临时给每个语句积木加上 __trace(blockId, () => 变量快照) 调用，
// 生成完立刻还原生成器，界面展示的 jsCode 仍然是干净的。
import { javascriptGenerator } from 'blockly/javascript'

const JS_IDENT = /^[\p{L}_$][\p{L}\p{N}_$]*$/u
// 赋值、交换、输出这类“叶子语句”执行完再拍快照，这样慢放能立刻看到变量/数组的变化；
// 循环、如果这类“控制语句”进入前拍快照，用来显示“现在要检查条件了”。
const AFTER_TYPES = new Set([
  'variables_set',
  'math_change',
  'pb_swap',
  'pb_print',
  'text_print',
  'lists_setIndex',
])

export function generateTracedCode(ws) {
  const originals = {}
  let varParts = null

  const snapshotExpr = (gen) => {
    if (varParts) return varParts
    varParts = []
    for (const v of ws.getAllVariables()) {
      let jsName = ''
      try {
        jsName = gen.getVariableName ? gen.getVariableName(v.getId()) : v.name
      } catch {
        jsName = v.name
      }
      if (!jsName || !JS_IDENT.test(jsName)) continue
      varParts.push(`${JSON.stringify(v.name)}: typeof ${jsName} === "undefined" ? null : ${jsName}`)
    }
    return varParts
  }

  for (const type of Object.keys(javascriptGenerator.forBlock)) {
    const orig = javascriptGenerator.forBlock[type]
    if (typeof orig !== 'function') continue
    originals[type] = orig
    javascriptGenerator.forBlock[type] = function tracedBlockToCode(block, gen) {
      const res = orig.call(this, block, gen)
      if (typeof res === 'string' && block && block.previousConnection) {
        const parts = snapshotExpr(gen)
        const snapshot = parts && parts.length ? `() => ({ ${parts.join(', ')} })` : '() => ({})'
        const trace = `__trace(${JSON.stringify(block.id)}, ${snapshot});\n`
        return AFTER_TYPES.has(block.type) ? `${res}${trace}` : `${trace}${res}`
      }
      return res
    }
  }

  try {
    return javascriptGenerator.workspaceToCode(ws)
  } finally {
    for (const [type, fn] of Object.entries(originals)) {
      javascriptGenerator.forBlock[type] = fn
    }
  }
}
