// 积木定义与工具箱：原子积木集
// 理念：不提供“成品算法积木”，只给最基础的原子操作（变量/循环/判断/数组索引读写/交换/打印），
// 让用户自己把算法的逻辑搭出来——搭的过程就是理解算法的过程。
// 标准积木（variables/controls/math/logic/lists）由 'blockly/blocks' 提供，代码生成器内置。
import * as Blockly from 'blockly/core'
import 'blockly/blocks' // 标准积木（variables_set / math_number / controls_whileUntil / lists_getIndex 等）
import { javascriptGenerator, Order } from 'blockly/javascript'

let initialized = false

// ---- 自定义原子积木 ----
const BASE_DEFS = [
  {
    type: 'pb_array',
    message0: '数组 [ %1 ]',
    args0: [{ type: 'field_input', name: 'VALUES', text: '1,2,3' }],
    output: 'Array',
    colour: '#0ea5e9',
    tooltip: '创建一个数组：用逗号分隔的数字，例如 1,2,3（点击积木直接改）',
  },
  {
    type: 'pb_swap',
    message0: '交换 %1 的第 %2 项 ↔ 第 %3 项',
    args0: [
      { type: 'input_value', name: 'LIST' },
      { type: 'input_value', name: 'A' },
      { type: 'input_value', name: 'B' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: '#0ea5e9',
    tooltip: '借助临时变量交换数组里两个位置的值（排序算法的基本动作）',
  },
  {
    type: 'pb_print',
    message0: '打印 %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    previousStatement: null,
    nextStatement: null,
    colour: '#10b981',
    tooltip: '把内容输出到右边的“运行结果”面板',
  },
]

export function initBlocks() {
  if (initialized) return
  initialized = true

  Blockly.defineBlocksWithJsonArray(BASE_DEFS)

  // 数组字面量：数字原样输出，非数字按字符串处理
  javascriptGenerator.forBlock['pb_array'] = (block, gen) => {
    const raw = String(block.getFieldValue('VALUES') ?? '').trim()
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (/^-?\d+(\.\d+)?$/.test(s) ? s : gen.quote_(s)))
    return [`[${items.join(', ')}]`, Order.NONE]
  }

  // 交换：三行临时变量交换（每个积木一个唯一临时名，避免作用域冲突）
  javascriptGenerator.forBlock['pb_swap'] = (block, gen) => {
    const list = gen.valueToCode(block, 'LIST', Order.NONE) || '[]'
    const a = gen.valueToCode(block, 'A', Order.NONE) || '0'
    const b = gen.valueToCode(block, 'B', Order.NONE) || '0'
    const tmp = '__tmp_' + block.id.replace(/[^a-zA-Z0-9]/g, '')
    return `const ${tmp} = ${list}[${a}];\n${list}[${a}] = ${list}[${b}];\n${list}[${b}] = ${tmp};\n`
  }

  javascriptGenerator.forBlock['pb_print'] = (block, gen) => {
    const expr = gen.valueToCode(block, 'TEXT', Order.NONE) || "''"
    return `__out(${expr});\n`
  }

  // 循环保险丝：生成的代码里每个循环都会消耗步数，超限自动停止
  javascriptGenerator.INFINITE_LOOP_TRAP =
    'if(--__loopLimit__ < 0) throw new Error("循环步数超限，已自动停止（检查循环条件是否收敛）");\n'
}

// ---- 工具箱：全部是原子积木，算法由用户自己搭 ----
export function buildToolbox() {
  return {
    kind: 'categoryToolbox',
    contents: [
      { kind: 'category', name: '控制', categorystyle: 'loop_category', contents: [
        { kind: 'block', type: 'controls_repeat_ext' },
        { kind: 'block', type: 'controls_whileUntil' },
        { kind: 'block', type: 'controls_for' },
        { kind: 'block', type: 'controls_forEach' },
        { kind: 'block', type: 'controls_if' },
      ] },
      { kind: 'category', name: '变量', custom: 'VARIABLE' },
      { kind: 'category', name: '数组', categorystyle: 'list_category', contents: [
        { kind: 'block', type: 'pb_array' },
        { kind: 'block', type: 'lists_create_with' },
        { kind: 'block', type: 'lists_length' },
        { kind: 'block', type: 'lists_getIndex' },
        { kind: 'block', type: 'lists_setIndex' },
        { kind: 'block', type: 'pb_swap' },
      ] },
      { kind: 'category', name: '数学与逻辑', categorystyle: 'math_category', contents: [
        { kind: 'block', type: 'math_number' },
        { kind: 'block', type: 'math_arithmetic' },
        { kind: 'block', type: 'math_modulo' },
        { kind: 'block', type: 'math_round' },
        { kind: 'block', type: 'logic_compare' },
        { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_boolean' },
        { kind: 'block', type: 'logic_negate' },
      ] },
      { kind: 'category', name: '文本与输出', categorystyle: 'text_category', contents: [
        { kind: 'block', type: 'text' },
        { kind: 'block', type: 'pb_print' },
      ] },
    ],
  }
}

// ---- 主题（跟随站点浅/深色） ----
const COMPONENT = {
  light: {
    workspaceBackgroundColour: '#f4f3ec',
    toolboxBackgroundColour: '#ffffff',
    toolboxForegroundColour: '#3f3a45',
    flyoutBackgroundColour: '#ffffff',
    flyoutForegroundColour: '#3f3a45',
    flyoutOpacity: 1,
    scrollbarColour: '#c9c4d4',
    insertionMarkerColour: '#7c3aed',
    insertionMarkerOpacity: 0.4,
  },
  dark: {
    workspaceBackgroundColour: '#101420',
    toolboxBackgroundColour: '#141722',
    toolboxForegroundColour: '#d8d3e0',
    flyoutBackgroundColour: '#141722',
    flyoutForegroundColour: '#d8d3e0',
    flyoutOpacity: 1,
    scrollbarColour: '#2a2f3d',
    insertionMarkerColour: '#c084fc',
    insertionMarkerOpacity: 0.4,
  },
}

let themeCache = {}
export function builderTheme(mode) {
  const key = mode === 'dark' ? 'dark' : 'light'
  if (!themeCache[key]) {
    themeCache[key] = Blockly.Theme.defineTheme(`pb_${key}`, {
      base: Blockly.Themes.Classic,
      componentStyles: COMPONENT[key],
    })
  }
  return themeCache[key]
}

// ---- 示例：用原子积木“自己搭”出来的完整算法实现 ----
// 组装方式：基础块用 Blockly API（newBlock + 连接）；
// 含“否则”分支的 if/else 没有公开的 API 构造法，用 serialization.blocks.append 挂子树。
function make(ws, type, id) {
  const b = ws.newBlock(type, id)
  b.initSvg()
  return b
}
// 值输入：子块经 outputConnection 接入
function val(parent, input, child) {
  parent.getInput(input).connection.connect(child.outputConnection)
}
// 语句输入：子块经 previousConnection 接入（与 val 的区别是这类坑的真凶）
function stmt(parent, input, child) {
  parent.getInput(input).connection.connect(child.previousConnection)
}
function seq(parent, child) {
  parent.nextConnection.connect(child.previousConnection)
}
// 变量字段在 v11 按“变量 ID”存值（按名字 set 会被静默拒绝），所以先拿 ID 再 set
function ensureVar(ws, name) {
  const existing = ws.getVariable(name, '')
  if (existing) return existing.getId()
  const created = ws.createVariable(name)
  if (created && typeof created.getId === 'function') return created.getId()
  if (Array.isArray(created)) return created[0]
  return created
}
function varGet(ws, varId, id) {
  const b = make(ws, 'variables_get', id)
  b.setFieldValue(varId, 'VAR')
  return b
}
function num(ws, id, n) {
  const b = make(ws, 'math_number', id)
  b.setFieldValue(String(n), 'NUM')
  return b
}
function setVarBlk(ws, id, varId, valueBlk) {
  const b = make(ws, 'variables_set', id)
  b.setFieldValue(varId, 'VAR')
  val(b, 'VALUE', valueBlk)
  return b
}
function mathOp(ws, id, op, aBlk, bBlk) {
  const b = make(ws, 'math_arithmetic', id)
  b.setFieldValue(op, 'OP')
  val(b, 'A', aBlk)
  val(b, 'B', bBlk)
  return b
}
function cmp(ws, id, op, aBlk, bBlk) {
  const b = make(ws, 'logic_compare', id)
  b.setFieldValue(op, 'OP')
  val(b, 'A', aBlk)
  val(b, 'B', bBlk)
  return b
}
// 取 数组[下标表达式]（Blockly 的 FROM_START 是 1 基：AT 传 1 代表第 1 项，生成代码自动 -1）
function arrGet(ws, id, idxBlk) {
  const b = make(ws, 'lists_getIndex', id)
  b.setFieldValue('GET', 'MODE')
  b.setFieldValue('FROM_START', 'WHERE')
  val(b, 'AT', idxBlk)
  val(b, 'VALUE', varGet(ws, ensureVar(ws, '数组'), id + '_l'))
  return b
}
function arrLen(ws, id) {
  const b = make(ws, 'lists_length', id)
  val(b, 'VALUE', varGet(ws, ensureVar(ws, '数组'), id + '_l'))
  return b
}

export const EXAMPLES = [
  {
    name: '示例：自己搭冒泡排序',
    build(ws) {
      const V = {}
      for (const name of ['数组', 'n', 'i', 'j']) V[name] = ensureVar(ws, name)

      // 数组 = [5,3,8,2,1]
      const setArr = make(ws, 'variables_set', 'e1')
      setArr.setFieldValue(V['数组'], 'VAR')
      const arrLit = make(ws, 'pb_array', 'e1a')
      arrLit.setFieldValue('5,3,8,2,1', 'VALUES')
      val(setArr, 'VALUE', arrLit)

      const setN = setVarBlk(ws, 'e2', V['n'], arrLen(ws, 'e2a'))
      const setI = setVarBlk(ws, 'e3', V['i'], num(ws, 'e3n', 0))

      // 外层：重复 (n-1) 次
      const outer = make(ws, 'controls_repeat_ext', 'e4')
      val(outer, 'TIMES', mathOp(ws, 'e4a', 'MINUS', varGet(ws, V['n'], 'e4b'), num(ws, 'e4c', 1)))

      // 内层体：如果 数组[j] > 数组[j+1] → 交换（FROM_START 是 1 基，AT 用 j+1 / j+2）
      const ifBlk = make(ws, 'controls_if', 'e7')
      val(
        ifBlk,
        'IF0',
        cmp(
          ws,
          'e7c',
          'GT',
          arrGet(ws, 'e7a', mathOp(ws, 'e7x', 'ADD', varGet(ws, V['j'], 'e7xa'), num(ws, 'e7xb', 1))),
          arrGet(ws, 'e7b', mathOp(ws, 'e7y', 'ADD', varGet(ws, V['j'], 'e7ya'), num(ws, 'e7yb', 2))),
        ),
      )
      const swap = make(ws, 'pb_swap', 'e8')
      val(swap, 'LIST', varGet(ws, V['数组'], 'e8l'))
      val(swap, 'A', varGet(ws, V['j'], 'e8a'))
      val(swap, 'B', mathOp(ws, 'e8p', 'ADD', varGet(ws, V['j'], 'e8pa'), num(ws, 'e8pn', 1)))
      stmt(ifBlk, 'DO0', swap)
      const incJ = make(ws, 'math_change', 'e9')
      incJ.setFieldValue(V['j'], 'VAR')
      val(incJ, 'DELTA', num(ws, 'e9n', 1))
      seq(ifBlk, incJ)

      // 内层：重复 (n - 1 - i) 次
      const inner = make(ws, 'controls_repeat_ext', 'e6')
      val(
        inner,
        'TIMES',
        mathOp(
          ws,
          'e6a',
          'MINUS',
          mathOp(ws, 'e6b', 'MINUS', varGet(ws, V['n'], 'e6ba'), varGet(ws, V['i'], 'e6bb')),
          num(ws, 'e6c', 1),
        ),
      )
      stmt(inner, 'DO', ifBlk)
      const incI = make(ws, 'math_change', 'e10')
      incI.setFieldValue(V['i'], 'VAR')
      val(incI, 'DELTA', num(ws, 'e10n', 1))
      // 内轮开头 j 归零：setJ → inner → incI（整条链挂在外层循环的 DO 里）
      const setJ = setVarBlk(ws, 'e5', V['j'], num(ws, 'e5n', 0))
      seq(setJ, inner)
      seq(inner, incI)
      stmt(outer, 'DO', setJ)

      const print = make(ws, 'pb_print', 'e11')
      val(print, 'TEXT', varGet(ws, V['数组'], 'e11l'))

      seq(setArr, setN)
      seq(setN, setI)
      seq(setI, outer)
      seq(outer, print)
      setArr.moveBy(20, 20)
    },
  },
  {
    name: '示例：自己搭二分查找',
    build(ws) {
      const V = {}
      for (const name of ['数组', '目标', 'low', 'high', 'mid', '位置']) V[name] = ensureVar(ws, name)

      const setArr = make(ws, 'variables_set', 'c1')
      setArr.setFieldValue(V['数组'], 'VAR')
      const arrLit = make(ws, 'pb_array', 'c1a')
      arrLit.setFieldValue('1,3,4,6,7,9,11', 'VALUES')
      val(setArr, 'VALUE', arrLit)

      const setTarget = setVarBlk(ws, 'c2', V['目标'], num(ws, 'c2n', 7))
      const setLow = setVarBlk(ws, 'c3', V['low'], num(ws, 'c3n', 0))
      const setHigh = setVarBlk(ws, 'c4', V['high'], mathOp(ws, 'c4a', 'MINUS', arrLen(ws, 'c4l'), num(ws, 'c4b', 1)))
      const setPos = setVarBlk(ws, 'c5', V['位置'], num(ws, 'c5n', -1))

      // while (low <= high 且 位置 == -1)
      const whileBlk = make(ws, 'controls_whileUntil', 'c6')
      whileBlk.setFieldValue('WHILE', 'MODE')
      val(
        whileBlk,
        'BOOL',
        (() => {
          const and = make(ws, 'logic_operation', 'c6a')
          and.setFieldValue('AND', 'OP')
          val(and, 'A', cmp(ws, 'c6b', 'LTE', varGet(ws, V['low'], 'c6ba'), varGet(ws, V['high'], 'c6bb')))
          val(and, 'B', cmp(ws, 'c6c', 'EQ', varGet(ws, V['位置'], 'c6ca'), num(ws, 'c6cb', -1)))
          return and
        })(),
      )

      // 循环体：mid = 取整((low+high)/2)，其后挂 if/else-if/else 收缩区间
      const setMid = setVarBlk(
        ws,
        'c7',
        V['mid'],
        (() => {
          const round = make(ws, 'math_round', 'c7a')
          round.setFieldValue('ROUNDDOWN', 'OP')
          val(
            round,
            'VALUE',
            mathOp(
              ws,
              'c7b',
              'DIVIDE',
              mathOp(ws, 'c7c', 'ADD', varGet(ws, V['low'], 'c7ca'), varGet(ws, V['high'], 'c7cb')),
              num(ws, 'c7d', 2),
            ),
          )
          return round
        })(),
      )

      const ifElseJson = {
        type: 'controls_if',
        id: 'c8',
        extraState: { elseCount: 1 },
        inputs: {
          IF0: {
            block: {
              type: 'logic_compare',
              id: 'c8c',
              fields: { OP: 'EQ' },
              inputs: {
                A: {
                  block: {
                    type: 'lists_getIndex',
                    id: 'c8a',
                    fields: { MODE: 'GET', WHERE: 'FROM_START' },
                    inputs: {
                      AT: {
                        block: {
                          type: 'math_arithmetic',
                          id: 'c8am',
                          fields: { OP: 'ADD' },
                          inputs: {
                            A: { block: { type: 'variables_get', id: 'c8ai', fields: { VAR: 'mid' } } },
                            B: { block: { type: 'math_number', id: 'c8an', fields: { NUM: 1 } } },
                          },
                        },
                      },
                      VALUE: { block: { type: 'variables_get', id: 'c8al', fields: { VAR: '数组' } } },
                    },
                  },
                },
                B: { block: { type: 'variables_get', id: 'c8b', fields: { VAR: '目标' } } },
              },
            },
          },
          DO0: {
            block: {
              type: 'variables_set',
              id: 'c8d',
              fields: { VAR: '位置' },
              inputs: { VALUE: { block: { type: 'variables_get', id: 'c8e', fields: { VAR: 'mid' } } } },
            },
          },
          ELSE: {
            block: {
              type: 'controls_if',
              id: 'c9',
              extraState: { elseCount: 1 },
              inputs: {
                IF0: {
                  block: {
                    type: 'logic_compare',
                    id: 'c9c',
                    fields: { OP: 'LT' },
                    inputs: {
                      A: {
                        block: {
                          type: 'lists_getIndex',
                          id: 'c9a',
                          fields: { MODE: 'GET', WHERE: 'FROM_START' },
                          inputs: {
                            AT: {
                              block: {
                                type: 'math_arithmetic',
                                id: 'c9am',
                                fields: { OP: 'ADD' },
                                inputs: {
                                  A: { block: { type: 'variables_get', id: 'c9ai', fields: { VAR: 'mid' } } },
                                  B: { block: { type: 'math_number', id: 'c9an', fields: { NUM: 1 } } },
                                },
                              },
                            },
                            VALUE: { block: { type: 'variables_get', id: 'c9al', fields: { VAR: '数组' } } },
                          },
                        },
                      },
                      B: { block: { type: 'variables_get', id: 'c9b', fields: { VAR: '目标' } } },
                    },
                  },
                },
                DO0: {
                  block: {
                    type: 'variables_set',
                    id: 'c9d',
                    fields: { VAR: 'low' },
                    inputs: {
                      VALUE: {
                        block: {
                          type: 'math_arithmetic',
                          id: 'c9e',
                          fields: { OP: 'ADD' },
                          inputs: {
                            A: { block: { type: 'variables_get', id: 'c9ea', fields: { VAR: 'mid' } } },
                            B: { block: { type: 'math_number', id: 'c9eb', fields: { NUM: 1 } } },
                          },
                        },
                      },
                    },
                  },
                },
                ELSE: {
                  block: {
                    type: 'variables_set',
                    id: 'c9f',
                    fields: { VAR: 'high' },
                    inputs: {
                      VALUE: {
                        block: {
                          type: 'math_arithmetic',
                          id: 'c9g',
                          fields: { OP: 'MINUS' },
                          inputs: {
                            A: { block: { type: 'variables_get', id: 'c9ga', fields: { VAR: 'mid' } } },
                            B: { block: { type: 'math_number', id: 'c9gb', fields: { NUM: 1 } } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }
      // 循环体：setMid 开头，其后挂 if/else 子树
      stmt(whileBlk, 'DO', setMid)
      Blockly.serialization.blocks.appendInternal({ ...ifElseJson }, ws, { parentConnection: setMid.nextConnection })

      const print = make(ws, 'pb_print', 'c10')
      val(print, 'TEXT', varGet(ws, V['位置'], 'c10l'))

      seq(setArr, setTarget)
      seq(setTarget, setLow)
      seq(setLow, setHigh)
      seq(setHigh, setPos)
      seq(setPos, whileBlk)
      seq(whileBlk, print)
      setArr.moveBy(20, 20)
    },
  },
]
