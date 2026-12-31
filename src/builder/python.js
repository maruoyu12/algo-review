// Python 只读对照代码生成：按需动态加载 blockly/python，避免增加积木页首屏体积。
// 自定义积木补齐 Python 生成器；Python 代码只用于阅读对照，不参与运行。
let pyGen = null
let pyOrder = null
let loading = null

function defineCustomPythonBlocks(gen, Order) {
  gen.forBlock['pb_array'] = (block) => {
    const raw = String(block.getFieldValue('VALUES') ?? '').trim()
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (/^-?\d+(\.\d+)?$/.test(s) ? s : JSON.stringify(s)))
    return [`[${items.join(', ')}]`, Order.ATOMIC]
  }
  gen.forBlock['pb_swap'] = (block) => {
    const list = gen.valueToCode(block, 'LIST', Order.NONE) || '[]'
    const a = gen.valueToCode(block, 'A', Order.NONE) || '0'
    const b = gen.valueToCode(block, 'B', Order.NONE) || '0'
    return `${list}[${a}], ${list}[${b}] = ${list}[${b}], ${list}[${a}]\n`
  }
  gen.forBlock['pb_print'] = (block) => {
    const expr = gen.valueToCode(block, 'TEXT', Order.NONE) || "''"
    return `print(${expr})\n`
  }
  // 标准 Python 生成器会把“变量增加”写成 isinstance 判空并引入 numbers.Number，对照阅读太吵；
  // 这里直接输出 Python 的 +=（只读对照，不执行）。
  gen.forBlock['math_change'] = (block, generator) => {
    const delta = generator.valueToCode(block, 'DELTA', 0) || '0'
    const name = generator.getVariableName(block.getFieldValue('VAR'))
    return `${name} += ${delta}\n`
  }
}

export function loadPythonGenerator() {
  if (pyGen) return Promise.resolve(pyGen)
  if (!loading) {
    loading = import('blockly/python')
      .then((mod) => {
        pyGen = mod.pythonGenerator
        pyOrder = mod.Order
        defineCustomPythonBlocks(pyGen, pyOrder)
        return pyGen
      })
      .catch((e) => {
        loading = null
        throw e
      })
  }
  return loading
}

export function generatePythonCode(ws) {
  if (!ws || !pyGen) return ''
  try {
    const raw = pyGen.workspaceToCode(ws).trim()
    if (!raw) return ''
    // Blockly 的 Python 生成器会在顶部给每个变量自动补一行 `名字 = None`（包括函数参数），
    // Python 不需要变量声明，函数参数也不该出现在外面；去掉这些顶层自动声明，只保留真正的代码。
    const lines = raw.split('\n').filter((line) => !/^[\p{L}_$][\p{L}\p{N}_$]* = None$/u.test(line))
    while (lines.length && !lines[0].trim()) lines.shift()
    return lines.join('\n').trim()
  } catch {
    return ''
  }
}
