// 运行前静态检查：不执行代码，先找出空输入格、未定义/不匹配的函数、重复参数、
// 不存在的变量引用和明显停不下来的死循环。每条问题都带 blockId，点击即可定位。
const BLOCK_NAMES = {
  variables_set: '设置变量',
  math_change: '增加变量值',
  math_arithmetic: '算术运算',
  logic_compare: '比较',
  logic_operation: '逻辑运算',
  controls_repeat_ext: '计数循环',
  controls_repeat: '计数循环',
  controls_whileUntil: '条件循环',
  controls_for: '计数循环',
  controls_forEach: '遍历循环',
  controls_if: '条件判断',
  pb_print: '输出',
  pb_swap: '交换数组元素',
  pb_array: '数组',
  procedures_defreturn: '定义函数（带返回值）',
  procedures_defnoreturn: '定义函数（无返回值）',
  procedures_callreturn: '调用函数',
  procedures_callnoreturn: '调用函数',
  lists_getIndex: '读取数组元素',
  lists_setIndex: '修改数组元素',
  lists_length: '数组长度',
}

const blockLabel = (block) => BLOCK_NAMES[block?.type] || String(block?.type || '积木').replace(/_/g, ' ')

const procName = (block) => String(block?.getFieldValue?.('NAME') ?? '').trim()

export function inspectWorkspace(ws) {
  if (!ws) return []
  const items = []
  const seenBlocks = new Set()
  const add = (block, message, level = 'error') => {
    if (!block || seenBlocks.has(block.id)) return
    seenBlocks.add(block.id)
    items.push({ level, blockId: block.id, message })
  }
  const blocks = ws.getAllBlocks(false).filter((b) => !b.isInsertionMarker?.())

  // 1) 空着的值输入格（跳过语句仓；检查输入口是否有积木或影子块）
  for (const block of blocks) {
    const emptyInputs = []
    for (const input of block.inputList || []) {
      if (input.type !== 1 || !input.connection) continue
      if (input.connection.targetConnection) continue
      emptyInputs.push(input)
    }
    if (!emptyInputs.length) continue
    if (block.type === 'procedures_defreturn' && emptyInputs.some((i) => i.name === 'RETURN')) {
      const name = procName(block) || '未命名'
      add(block, `函数「${name}」声明了返回值，但「返回」输入格是空的：请把要返回的结果放进去。`)
      continue
    }
    if (block.type === 'procedures_ifreturn' && !block.hasReturnValue_) {
      continue
    }
    const names = emptyInputs.map((i) => i.name).join('、')
    add(block, `「${blockLabel(block)}」有空的输入格（${names}）：请拖入或填入缺失的积木/数值。`)
  }

  // 2) 函数定义：重复参数、空函数名
  const defs = new Map()
  for (const block of blocks) {
    if (block.type !== 'procedures_defreturn' && block.type !== 'procedures_defnoreturn') continue
    const name = procName(block)
    if (!name) {
      add(block, '函数还没有名字：请点击函数积木上的名称，填写一个清晰的函数名。')
      continue
    }
    if (defs.has(name)) {
      add(block, `函数名「${name}」重复定义了：同一个名字只能定义一个函数，请改成不同的名称。`)
    } else {
      defs.set(name, block)
    }
    const params = (block.getVars?.() || []).map(String)
    const dup = params.find((p, i) => params.indexOf(p) !== i)
    if (dup) {
      add(block, `函数「${name}」有重复的参数名「${dup}」：每个参数需要不同的名字。`)
    }
  }

  // 3) 函数调用：未定义函数、参数个数/顺序不匹配
  for (const block of blocks) {
    if (!block.type?.startsWith('procedures_call')) continue
    const name = String(block.getProcedureCall?.() ?? '').trim()
    if (!name) {
      add(block, '函数调用积木没有指定函数名：请从「🧩 函数」分类拖出带函数名的调用积木。')
      continue
    }
    const def = defs.get(name)
    if (!def) {
      add(
        block,
        `调用了未定义的函数「${name}」：请先在「🧩 函数」中创建同名函数定义，或检查函数名拼写是否一致。`,
      )
      continue
    }
    const defParams = (def.getVars?.() || []).map(String)
    const callParams = (block.getVars?.() || []).map(String)
    if (defParams.length !== callParams.length || defParams.some((p, i) => p !== callParams[i])) {
      add(
        block,
        `调用「${name}」时参数不匹配：定义要求（${defParams.join('、') || '无'}），当前调用是（${callParams.join('、') || '无'}）。请重新从函数分类拖出调用积木。`,
      )
    }
  }

  // 4) 变量引用：变量 ID 已不存在（例如旧存档损坏或被删除）
  for (const block of blocks) {
    if (!['variables_get', 'variables_set', 'math_change'].includes(block.type)) continue
    const varId = block.getFieldValue('VAR')
    if (!varId || !ws.getVariableById?.(varId)) {
      add(block, '这个变量积木引用的变量不存在：请重新选择变量名，或从「📦 变量」分类中创建变量。')
    }
  }

  // 5) 明显死循环：仅「当条件成立时循环」且条件写死为「真」；「直到条件成立」遇到真会直接跳过，不是死循环
  for (const block of blocks) {
    if (block.type !== 'controls_whileUntil') continue
    if ((block.getFieldValue?.('MODE') || 'WHILE') !== 'WHILE') continue
    const cond = block.getInputTargetBlock?.('BOOL')
    if (cond?.type === 'logic_boolean' && cond.getFieldValue('BOOL') === 'TRUE') {
      add(block, '「当条件成立时循环」的条件永远是「真」：循环无法自己停下来，请改成会变化的比较条件。')
    }
  }

  return items.slice(0, 12)
}
