// 执行追踪代码生成：临时给每个语句积木加上 __trace(调用栈/变量快照) 调用，
// 并给函数定义加上进入/返回记录；生成完立刻还原生成器，界面展示的 jsCode 仍然是干净的。
import { javascriptGenerator, Order } from 'blockly/javascript'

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

const catchTag = (blockId) =>
  `catch (__pbErr) { if (__pbErr && typeof __pbErr === "object" && !__pbErr.__pbBlockId) { __pbErr.__pbBlockId = ${JSON.stringify(String(blockId))}; } throw __pbErr; }`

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
  const snapshotFor = (gen) => {
    const parts = snapshotExpr(gen)
    return parts.length ? `() => ({ ${parts.join(', ')} })` : '() => ({})'
  }

  for (const type of Object.keys(javascriptGenerator.forBlock)) {
    const orig = javascriptGenerator.forBlock[type]
    if (typeof orig !== 'function') continue
    originals[type] = orig
    javascriptGenerator.forBlock[type] = function tracedBlockToCode(block, gen) {
      const res = orig.call(this, block, gen)
      if (typeof res === 'string' && res && block && block.previousConnection) {
        const snapshot = snapshotFor(gen)
        const trace = `__trace(${JSON.stringify(block.id)}, ${snapshot});\n`
        const body = AFTER_TYPES.has(block.type) ? `${res}${trace}` : `${trace}${res}`
        return `try {\n${body}} ${catchTag(block.id)}\n`
      }
      return res
    }
  }

  // 函数定义：进入函数时记录调用栈帧和实参；return 前记录返回值；
  // 函数体内的其他语句已经由上面的通用包装记录了变量快照和出错积木。
  const tracedProcedureDef = function (block, gen) {
    const rawName = String(block.getFieldValue('NAME') ?? '')
    const funcName = gen.getProcedureName(rawName)
    const paramNames = block.getVars().map(String)
    const args = paramNames.map((name) => gen.getVariableName(name))
    const snapshot = snapshotFor(gen)
    const blockId = JSON.stringify(block.id)
    const fnName = JSON.stringify(rawName)
    const paramPairs = paramNames
      .map((name, i) => `${JSON.stringify(name)}: typeof ${args[i]} === "undefined" ? null : ${args[i]}`)
      .join(', ')
    const entry = `__trace(${blockId}, ${snapshot}, { event: "enter", fn: ${fnName}, params: { ${paramPairs} } });\n`

    let loopTrap = ''
    if (gen.INFINITE_LOOP_TRAP) {
      loopTrap = gen.prefixLines(gen.injectId(gen.INFINITE_LOOP_TRAP, block), gen.INDENT)
    }
    const branch = block.getInput('STACK') ? gen.statementToCode(block, 'STACK') : ''

    let returnValue = ''
    if (block.getInput('RETURN')) {
      const expr = gen.valueToCode(block, 'RETURN', Order.NONE) || ''
      if (expr) {
        const safeId = String(block.id || 'fn').replace(/[^a-zA-Z0-9_$]/g, '_')
        const retVar = `__pbRet_${safeId}`
        returnValue =
          `${gen.INDENT}let ${retVar} = null;\n` +
          `${gen.INDENT}try {\n` +
          `${gen.INDENT}${gen.INDENT}${retVar} = ${expr};\n` +
          `${gen.INDENT}} ${catchTag(block.id)}\n` +
          `${gen.INDENT}__trace(${blockId}, ${snapshot}, { event: "return", fn: ${fnName}, returnValue: ${retVar} });\n` +
          `${gen.INDENT}return ${retVar};\n`
      }
    }
    const exitTrace = returnValue
      ? ''
      : `${gen.INDENT}__trace(${blockId}, ${snapshot}, { event: "exit", fn: ${fnName} });\n`

    let code =
      'function ' +
      funcName +
      '(' +
      args.join(', ') +
      ') {\n' +
      gen.prefixLines(entry, gen.INDENT) +
      loopTrap +
      branch +
      exitTrace +
      returnValue +
      '}'
    if (typeof gen.scrub_ === 'function') code = gen.scrub_(block, code)
    // 和 Blockly 原生生成器保持一致：以 % 开头避免与内部辅助函数重名
    if (gen.definitions_) gen.definitions_['%' + funcName] = code
    return null
  }
  javascriptGenerator.forBlock['procedures_defreturn'] = tracedProcedureDef
  javascriptGenerator.forBlock['procedures_defnoreturn'] = tracedProcedureDef

  try {
    return javascriptGenerator.workspaceToCode(ws)
  } finally {
    for (const [type, fn] of Object.entries(originals)) {
      javascriptGenerator.forBlock[type] = fn
    }
  }
}
