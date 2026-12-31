// 积木定义与工具箱：原子积木集
// 理念：不提供“成品算法积木”，只给最基础的原子操作（变量/循环/判断/数组索引读写/交换/输出），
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
    style: 'list_blocks',
    tooltip: '数组字面量：用逗号分隔元素，例如 1,2,3（点击积木可编辑）',
  },
  {
    type: 'pb_swap',
    message0: '交换 %1 中第 %2 项与第 %3 项',
    args0: [
      { type: 'input_value', name: 'LIST' },
      { type: 'input_value', name: 'A' },
      { type: 'input_value', name: 'B' },
    ],
    previousStatement: null,
    nextStatement: null,
    style: 'list_blocks',
    tooltip: '交换数组中两个下标位置的值（下标从 0 开始）',
  },
  {
    type: 'pb_print',
    message0: '输出 %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    previousStatement: null,
    nextStatement: null,
    style: 'text_blocks',
    tooltip: '把表达式的值输出到右侧「运行结果」面板',
  },
]

export function initBlocks() {
  if (initialized) return
  initialized = true

  // 开发时 HMR 会重新执行本模块；已定义过的积木不再重复定义（否则 Blockly 会刷警告）
  if (!Blockly.Blocks['pb_array']) Blockly.defineBlocksWithJsonArray(BASE_DEFS)

  // 统一使用标准编程术语，方便把积木和真实代码概念对应起来（只改显示文字，不改生成逻辑）
  Object.assign(Blockly.Msg, {
    CONTROLS_REPEAT_TITLE: '循环 %1 次',
    CONTROLS_REPEAT_INPUT_DO: '执行',
    CONTROLS_WHILEUNTIL_OPERATOR_WHILE: '当条件成立时循环',
    CONTROLS_WHILEUNTIL_OPERATOR_UNTIL: '循环直到条件成立',
    CONTROLS_FOR_TITLE: '计数循环：%1 从 %2 到 %3，每次增加 %4',
    CONTROLS_FOREACH_TITLE: '遍历数组 %2 中的每一项 %1',
    CONTROLS_IF_MSG_THEN: '那么',
    CONTROLS_IF_MSG_ELSE: '否则',
    CONTROLS_IF_MSG_ELSEIF: '否则如果',
    CONTROLS_REPEAT_TOOLTIP: '循环：把里面的积木重复执行指定次数',
    CONTROLS_WHILEUNTIL_TOOLTIP_WHILE: '当条件成立时，一直重复执行里面的积木',
    CONTROLS_WHILEUNTIL_TOOLTIP_UNTIL: '重复执行里面的积木，直到条件成立时停止',
    CONTROLS_FOR_TOOLTIP: '计数循环：让循环变量从起始值到结束值，每次按步长增加并执行一遍',
    CONTROLS_FOREACH_TOOLTIP: '遍历数组：依次取出数组中的每一项，执行一遍里面的积木',
    CONTROLS_IF_TOOLTIP_1: '条件判断：如果条件成立，就执行里面的积木',
    CONTROLS_IF_TOOLTIP_2: '条件判断：如果条件成立执行第一段，否则执行第二段',
    VARIABLES_DEFAULT_NAME: '变量',
    VARIABLES_SET: '设置 %1 为 %2',
    VARIABLES_SET_TOOLTIP: '变量赋值：把右边算出的值保存到变量中',
    VARIABLES_GET_TOOLTIP: '读取变量的值',
    MATH_CHANGE_TITLE: '变量 %1 增加 %2',
    MATH_CHANGE_TOOLTIP: '给变量增加指定数值',
    LISTS_INLIST: '在数组中',
    LISTS_GET_INDEX_INPUT_IN_LIST: '从',
    LISTS_SET_INDEX_INPUT_IN_LIST: '在',
    LISTS_GET_INDEX_GET: '获取',
    LISTS_SET_INDEX_SET: '设置',
    LISTS_SET_INDEX_INPUT_TO: '值为',
    LISTS_LENGTH_TITLE: '%1 的长度',
    LISTS_LENGTH_TOOLTIP: '获取数组的长度（元素个数）',
    LISTS_CREATE_WITH_INPUT_WITH: '创建数组，元素：',
    LISTS_CREATE_WITH_TOOLTIP: '创建一个包含指定元素的新数组',
    LOGIC_NEGATE_TITLE: '非 %1',
    LOGIC_NEGATE_TOOLTIP: '逻辑非：真变假、假变真',
    LOGIC_OPERATION_AND: '与',
    LOGIC_OPERATION_OR: '或',
    LOGIC_OPERATION_TOOLTIP_AND: '逻辑与：两个条件都成立时结果才为真',
    LOGIC_OPERATION_TOOLTIP_OR: '逻辑或：至少一个条件成立时结果为真',
    LOGIC_BOOLEAN_TRUE: '真',
    LOGIC_BOOLEAN_FALSE: '假',
    LOGIC_BOOLEAN_TOOLTIP: '布尔值：真（true）或假（false），用于条件判断',
    MATH_MODULO_TOOLTIP: '取余运算：计算除法后的余数',
    MATH_ROUND_OPERATOR_ROUNDDOWN: '向下取整',
    MATH_ROUND_OPERATOR_ROUNDUP: '向上取整',
    MATH_ROUND_TOOLTIP: '取整：把小数取为整数',
    PROCEDURES_DEFNORETURN_TITLE: '定义函数',
    PROCEDURES_DEFNORETURN_PROCEDURE: '函数名',
    PROCEDURES_DEFRETURN_TITLE: '定义函数',
    PROCEDURES_DEFRETURN_PROCEDURE: '函数名',
    PROCEDURES_DEFNORETURN_DO: '',
    PROCEDURES_DEFRETURN_DO: '',
    PROCEDURES_BEFORE_PARAMS: '参数：',
    PROCEDURES_CALL_BEFORE_PARAMS: '参数：',
    PROCEDURES_DEFRETURN_RETURN: '返回',
    PROCEDURES_DEFNORETURN_TOOLTIP: '定义函数：把一段逻辑封装成可重复调用的函数（无返回值）',
    PROCEDURES_DEFRETURN_TOOLTIP: '定义函数：把一段逻辑封装成可重复调用的函数，并返回一个结果',
    PROCEDURES_CALLNORETURN_TOOLTIP: '调用自定义函数',
    PROCEDURES_CALLRETURN_TOOLTIP: '调用自定义函数并使用它的返回值',
    PROCEDURES_CREATE_DO: '创建函数「%1」',
    PROCEDURES_DEFNORETURN_COMMENT: '函数说明…',
    PROCEDURES_MUTATORCONTAINER_TITLE: '参数',
    PROCEDURES_MUTATORARG_TITLE: '参数名：',
    PROCEDURES_MUTATORARG_TOOLTIP: '添加一个函数参数',
    PROCEDURES_MUTATORCONTAINER_TOOLTIP: '添加、删除或调整函数参数顺序',
    PROCEDURES_IFRETURN_TOOLTIP: '如果条件为真，就返回指定值',
    TEXT_PRINT_TOOLTIP: '把文本输出到右侧「运行结果」面板',
  })

  // Blockly 默认把中文变量名转成 _E6_95_B0... 的转义形式（encodeURI 再替换）。
  // 其实 JS 允许用 Unicode 字母做变量名，这里放开：中文变量名直接输出，生成的代码更好读。
  if (Blockly.Names && !Blockly.Names.prototype.__pbUnicodeNames) {
    const origSafeName = Blockly.Names.prototype.safeName
    Blockly.Names.prototype.safeName = function (name) {
      if (name && /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(name)) return name
      return origSafeName.call(this, name)
    }
    Blockly.Names.prototype.__pbUnicodeNames = true
  }

  // 数组字面量：数字原样输出，非数字按字符串处理
  javascriptGenerator.forBlock['pb_array'] = (block, gen) => {
    const raw = String(block.getFieldValue('VALUES') ?? '').trim()
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (/^-?\d+(\.\d+)?$/.test(s) ? s : gen.quote_(s)))
    return [`[${items.join(', ')}]`, Order.ATOMIC]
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
    'if(--__loopLimit__ < 0) throw new Error("循环执行次数超过上限，已自动停止（请检查循环条件）");\n'
}

// ---- 工具箱：按标准编程概念分区，每区配一句简明说明 ----
export const TOOLBOX_GROUPS = [
  {
    name: '🔁 循环',
    style: 'loop_category',
    hint: '循环：重复执行一段代码，避免重复编写相同积木',
    blocks: ['controls_repeat_ext', 'controls_for', 'controls_whileUntil', 'controls_forEach'],
  },
  {
    name: '🔀 条件判断',
    style: 'logic_category',
    hint: '条件判断：条件成立时执行「那么」分支，否则执行「否则」分支',
    blocks: ['controls_if'],
  },
  {
    name: '📦 变量',
    style: 'variable_category',
    custom: 'VARIABLE',
    hint: '变量：给数据起名字保存起来，可以随时读取或重新赋值',
  },
  {
    name: '📚 数组',
    style: 'list_category',
    hint: '数组：按索引存放一组数据，支持读取、修改、交换和获取长度',
    blocks: ['pb_array', 'lists_length', 'lists_getIndex', 'lists_setIndex', 'pb_swap', 'lists_create_with'],
  },
  {
    name: '🔢 算术运算',
    style: 'math_category',
    hint: '算术运算：加、减、乘、除、取余和取整',
    blocks: ['math_number', 'math_arithmetic', 'math_modulo', 'math_round'],
  },
  {
    name: '⚖️ 比较与逻辑',
    style: 'logic_category',
    hint: '比较与逻辑：比较大小或是否相等，并用「与 / 或 / 非」组合条件',
    blocks: ['logic_compare', 'logic_operation', 'logic_boolean', 'logic_negate'],
  },
  {
    name: '🧩 函数',
    style: 'procedure_category',
    custom: 'PROCEDURE',
    hint: '函数：把一段逻辑封装成可重复调用的模块，支持参数和返回值',
  },
  {
    name: '📢 输出',
    style: 'text_category',
    hint: '输出：把结果打印到右侧「运行结果」面板，或输出一段文本',
    blocks: ['pb_print', 'text'],
  },
]

export const TOOLBOX_HINTS = Object.fromEntries(TOOLBOX_GROUPS.map((g) => [g.name, g.hint]))
export const DEFAULT_TOOLBOX_HINT =
  '从左侧分类选择积木，拖到画布上组合；不确定时可以从「📚 示例」加载一个完整算法'

export function buildToolbox() {
  return {
    kind: 'categoryToolbox',
    contents: TOOLBOX_GROUPS.map((g) =>
      g.custom
        ? { kind: 'category', name: g.name, categorystyle: g.style, custom: g.custom }
        : {
            kind: 'category',
            name: g.name,
            categorystyle: g.style,
            contents: g.blocks.map((type) => ({ kind: 'block', type })),
          },
    ),
  }
}

// ---- 主题（跟随站点浅/深色）：奶油马卡龙色系，低饱和、暖呼呼的 ----
// Blockly 的 zelos 渲染器里：colourPrimary = 积木填充色，colourTertiary = 描边色，
// colourSecondary = 阴影/拖动时的颜色。文字统一在 CSS 里改成暖棕色。
const BLOCK_STYLES = {
  loop_blocks: { colourPrimary: '#CBEBD4', colourSecondary: '#B4E0C0', colourTertiary: '#8DC49F' },
  logic_blocks: { colourPrimary: '#E6D8F8', colourSecondary: '#D3BFEF', colourTertiary: '#B198D8' },
  math_blocks: { colourPrimary: '#FDEBC3', colourSecondary: '#F9DD9E', colourTertiary: '#DFBB74' },
  variable_blocks: { colourPrimary: '#FBD5DE', colourSecondary: '#F6BDCC', colourTertiary: '#E19AAD' },
  variable_dynamic_blocks: {
    colourPrimary: '#FBD5DE',
    colourSecondary: '#F6BDCC',
    colourTertiary: '#E19AAD',
  },
  list_blocks: { colourPrimary: '#D2E8FB', colourSecondary: '#B9D9F3', colourTertiary: '#8FBDE0' },
  text_blocks: { colourPrimary: '#FFDFC6', colourSecondary: '#FCC7A7', colourTertiary: '#E5A07B' },
  procedure_blocks: { colourPrimary: '#E9E2DA', colourSecondary: '#D6CCC1', colourTertiary: '#BBAEA0' },
  colour_blocks: { colourPrimary: '#F9D5D2', colourSecondary: '#F2BEBB', colourTertiary: '#DD9E99' },
  hat_blocks: { colourPrimary: '#CBEBD4', colourSecondary: '#B4E0C0', colourTertiary: '#8DC49F' },
}

const CATEGORY_STYLES = {
  loop_category: { colour: '#B9E3C6' },
  variable_category: { colour: '#F7C3D0' },
  variable_dynamic_category: { colour: '#F7C3D0' },
  list_category: { colour: '#C1DFF7' },
  math_category: { colour: '#FAE0A5' },
  logic_category: { colour: '#DAC8F2' },
  text_category: { colour: '#FBC7A5' },
  procedure_category: { colour: '#DDD5CC' },
  colour_category: { colour: '#F6CBC8' },
}

const COMPONENT = {
  light: {
    workspaceBackgroundColour: '#FFFBF4',
    toolboxBackgroundColour: '#FFF8EE',
    toolboxForegroundColour: '#6E584A',
    flyoutBackgroundColour: '#FFF9F1',
    flyoutForegroundColour: '#6E584A',
    flyoutOpacity: 1,
    scrollbarColour: '#E2CBB5',
    scrollbarOpacity: 0.8,
    insertionMarkerColour: '#F29A80',
    insertionMarkerOpacity: 0.45,
  },
  dark: {
    workspaceBackgroundColour: '#221C19',
    toolboxBackgroundColour: '#2B2320',
    toolboxForegroundColour: '#F0E2D4',
    flyoutBackgroundColour: '#2F2724',
    flyoutForegroundColour: '#F0E2D4',
    flyoutOpacity: 1,
    scrollbarColour: '#5C4A41',
    scrollbarOpacity: 0.8,
    insertionMarkerColour: '#FFA68D',
    insertionMarkerOpacity: 0.45,
  },
}

const FONT_STYLE = {
  family: "'Nunito', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
  weight: '600',
}

let themeCache = {}
export function builderTheme(mode) {
  const key = mode === 'dark' ? 'dark' : 'light'
  if (!themeCache[key]) {
    themeCache[key] = Blockly.Theme.defineTheme(`pb_${key}`, {
      base: Blockly.Themes.Classic,
      blockStyles: BLOCK_STYLES,
      categoryStyles: CATEGORY_STYLES,
      componentStyles: COMPONENT[key],
      fontStyle: FONT_STYLE,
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

// 冒泡排序分步练习：把「数组 = [5,3,8,2,1] → n=数组长度 → 两层循环 → 条件交换 → 输出」拆成 5 步
// upTo: 1..5，返回生成到第几步；EXAMPLES 的冒泡排序等于 upTo=5
export function buildBubbleTask(ws, upTo = 5) {
  const V = {}
  for (const name of ['数组', 'n', 'i', 'j']) V[name] = ensureVar(ws, name)

  // 第 1 步：数组 = [5,3,8,2,1]
  const setArr = make(ws, 'variables_set', 't1')
  setArr.setFieldValue(V['数组'], 'VAR')
  const arrLit = make(ws, 'pb_array', 't1a')
  arrLit.setFieldValue('5,3,8,2,1', 'VALUES')
  val(setArr, 'VALUE', arrLit)
  setArr.moveBy(20, 20)
  if (upTo < 2) return setArr

  // 第 2 步：n = 数组的长度
  const setN = setVarBlk(ws, 't2', V['n'], arrLen(ws, 't2a'))
  seq(setArr, setN)
  if (upTo < 3) return setN

  // 第 3 步：两层重复（外层轮数、内层比较次数）
  const setI = setVarBlk(ws, 't3', V['i'], num(ws, 't3n', 0))
  seq(setN, setI)
  const outer = make(ws, 'controls_repeat_ext', 't4')
  val(outer, 'TIMES', mathOp(ws, 't4a', 'MINUS', varGet(ws, V['n'], 't4b'), num(ws, 't4c', 1)))
  const setJ = setVarBlk(ws, 't5', V['j'], num(ws, 't5n', 0))
  const inner = make(ws, 'controls_repeat_ext', 't6')
  val(
    inner,
    'TIMES',
    mathOp(
      ws,
      't6a',
      'MINUS',
      mathOp(ws, 't6b', 'MINUS', varGet(ws, V['n'], 't6ba'), varGet(ws, V['i'], 't6bb')),
      num(ws, 't6c', 1),
    ),
  )
  const incJ = make(ws, 'math_change', 't9')
  incJ.setFieldValue(V['j'], 'VAR')
  val(incJ, 'DELTA', num(ws, 't9n', 1))
  const incI = make(ws, 'math_change', 't10')
  incI.setFieldValue(V['i'], 'VAR')
  val(incI, 'DELTA', num(ws, 't10n', 1))

  let bodyHead = incJ
  if (upTo >= 4) {
    // 第 4 步：如果 数组[j] > 数组[j+1] 就交换
    const ifBlk = make(ws, 'controls_if', 't7')
    val(
      ifBlk,
      'IF0',
      cmp(
        ws,
        't7c',
        'GT',
        arrGet(ws, 't7a', mathOp(ws, 't7x', 'ADD', varGet(ws, V['j'], 't7xa'), num(ws, 't7xb', 1))),
        arrGet(ws, 't7b', mathOp(ws, 't7y', 'ADD', varGet(ws, V['j'], 't7ya'), num(ws, 't7yb', 2))),
      ),
    )
    const swap = make(ws, 'pb_swap', 't8')
    val(swap, 'LIST', varGet(ws, V['数组'], 't8l'))
    val(swap, 'A', varGet(ws, V['j'], 't8a'))
    val(swap, 'B', mathOp(ws, 't8p', 'ADD', varGet(ws, V['j'], 't8pa'), num(ws, 't8pn', 1)))
    stmt(ifBlk, 'DO0', swap)
    seq(ifBlk, incJ)
    bodyHead = ifBlk
  }
  stmt(inner, 'DO', bodyHead)
  seq(setJ, inner)
  seq(inner, incI)
  stmt(outer, 'DO', setJ)
  seq(setI, outer)
  if (upTo < 5) return outer

  // 第 5 步：输出数组
  const print = make(ws, 'pb_print', 't11')
  val(print, 'TEXT', varGet(ws, V['数组'], 't11l'))
  seq(outer, print)
  return print
}

// 函数分步练习：定义 求和(a, b) → 添加参数 → 返回 a + b → 调用并输出
// upTo: 1..4；函数示例等于 upTo=4
export function buildFunctionTask(ws, upTo = 4) {
  const va = ensureVar(ws, 'a')
  const vb = ensureVar(ws, 'b')
  const def = {
    type: 'procedures_defreturn',
    id: 'fdef',
    x: 24,
    y: 24,
    fields: { NAME: '求和' },
    extraState: {},
  }
  if (upTo >= 2) {
    def.extraState.params = [
      { name: 'a', id: va },
      { name: 'b', id: vb },
    ]
  }
  if (upTo >= 3) {
    def.inputs = {
      RETURN: {
        block: {
          type: 'math_arithmetic',
          id: 'fadd',
          fields: { OP: 'ADD' },
          inputs: {
            A: { block: { type: 'variables_get', id: 'fva', fields: { VAR: { id: va } } } },
            B: { block: { type: 'variables_get', id: 'fvb', fields: { VAR: { id: vb } } } },
          },
        },
      },
    }
  }
  Blockly.serialization.blocks.append(def, ws)
  if (upTo < 4) return

  const printJson = {
    type: 'pb_print',
    id: 'fprint',
    x: 24,
    y: 260,
    inputs: {
      TEXT: {
        block: {
          type: 'procedures_callreturn',
          id: 'fcall',
          extraState: { name: '求和', params: ['a', 'b'] },
          inputs: {
            ARG0: { block: { type: 'math_number', id: 'farg0', fields: { NUM: 3 } } },
            ARG1: { block: { type: 'math_number', id: 'farg1', fields: { NUM: 4 } } },
          },
        },
      },
    },
  }
  Blockly.serialization.blocks.append(printJson, ws)
}

export function buildTaskStep(ws, stepNumber, taskId = 'bubble') {
  if (taskId === 'function') {
    buildFunctionTask(ws, Math.max(1, Math.min(4, Number(stepNumber) || 1)))
    return
  }
  buildBubbleTask(ws, Math.max(1, Math.min(5, Number(stepNumber) || 1)))
}

export const EXAMPLES = [
  {
    name: '冒泡排序示例',
    hint: '冒泡排序：从左到右比较相邻两项，若左边大于右边则交换，每轮把当前最大值移到末尾',
    predict: {
      q: '先预测：把 [5, 3, 8, 2, 1] 按升序排列，第 1 轮结束后最大值 8 会在哪个位置？',
      options: ['移动到数组开头', '移动到数组末尾', '保持在数组中间'],
      answer: 1,
      explain: '冒泡排序每一轮都会把当前最大值交换到末尾，所以第 1 轮结束后 8 会位于数组末尾。',
    },
    modify: {
      label: '🔧 修改数据：数组改为 [3, 1, 2]',
      tip: '已修改：数组变为 [3, 1, 2]。预测运行结果，然后点击「▶ 运行」。',
      run(ws) {
        const arr = ws.getBlocksByType('pb_array', false)[0]
        if (arr) arr.setFieldValue('3,1,2', 'VALUES')
      },
    },
    build(ws) {
      buildBubbleTask(ws, 5)
    },
  },
  {
    name: '二分查找示例',
    hint: '二分查找：每次比较中间元素，若目标更大则查找右半区间，否则查找左半区间，每次排除一半',
    predict: {
      q: '先预测：在 [1, 3, 4, 6, 7, 9, 11] 中查找 7，第一次比较中间元素 6 后，下一步会查找哪一半？',
      options: ['在 6 的左半区间查找', '在 6 的右半区间查找', '从第一个元素重新查找'],
      answer: 1,
      explain: '6 < 7，目标只可能在 6 的右侧，所以下一次只在右半区间继续查找。',
    },
    modify: {
      label: '🔧 修改数据：目标值改为 9',
      tip: '已修改：目标值从 7 改为 9。运行后观察「位置」是否变化。',
      run(ws) {
        const targetVar = ws.getVariable('目标', '')
        if (!targetVar) return
        const setBlock = ws
          .getBlocksByType('variables_set', false)
          .find((b) => b.getFieldValue('VAR') === targetVar.getId())
        const numBlock = setBlock?.getInputTargetBlock('VALUE')
        if (numBlock && numBlock.type === 'math_number') numBlock.setFieldValue('9', 'NUM')
      },
    },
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
      const setHigh = setVarBlk(
        ws,
        'c4',
        V['high'],
        mathOp(ws, 'c4a', 'MINUS', arrLen(ws, 'c4l'), num(ws, 'c4b', 1)),
      )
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
            'NUM',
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
        extraState: { hasElse: true },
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
                            A: {
                              block: { type: 'variables_get', id: 'c8ai', fields: { VAR: { id: V['mid'] } } },
                            },
                            B: { block: { type: 'math_number', id: 'c8an', fields: { NUM: 1 } } },
                          },
                        },
                      },
                      VALUE: {
                        block: { type: 'variables_get', id: 'c8al', fields: { VAR: { id: V['数组'] } } },
                      },
                    },
                  },
                },
                B: { block: { type: 'variables_get', id: 'c8b', fields: { VAR: { id: V['目标'] } } } },
              },
            },
          },
          DO0: {
            block: {
              type: 'variables_set',
              id: 'c8d',
              fields: { VAR: { id: V['位置'] } },
              inputs: {
                VALUE: { block: { type: 'variables_get', id: 'c8e', fields: { VAR: { id: V['mid'] } } } },
              },
            },
          },
          ELSE: {
            block: {
              type: 'controls_if',
              id: 'c9',
              extraState: { hasElse: true },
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
                                  A: {
                                    block: {
                                      type: 'variables_get',
                                      id: 'c9ai',
                                      fields: { VAR: { id: V['mid'] } },
                                    },
                                  },
                                  B: { block: { type: 'math_number', id: 'c9an', fields: { NUM: 1 } } },
                                },
                              },
                            },
                            VALUE: {
                              block: {
                                type: 'variables_get',
                                id: 'c9al',
                                fields: { VAR: { id: V['数组'] } },
                              },
                            },
                          },
                        },
                      },
                      B: { block: { type: 'variables_get', id: 'c9b', fields: { VAR: { id: V['目标'] } } } },
                    },
                  },
                },
                DO0: {
                  block: {
                    type: 'variables_set',
                    id: 'c9d',
                    fields: { VAR: { id: V['low'] } },
                    inputs: {
                      VALUE: {
                        block: {
                          type: 'math_arithmetic',
                          id: 'c9e',
                          fields: { OP: 'ADD' },
                          inputs: {
                            A: {
                              block: { type: 'variables_get', id: 'c9ea', fields: { VAR: { id: V['mid'] } } },
                            },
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
                    fields: { VAR: { id: V['high'] } },
                    inputs: {
                      VALUE: {
                        block: {
                          type: 'math_arithmetic',
                          id: 'c9g',
                          fields: { OP: 'MINUS' },
                          inputs: {
                            A: {
                              block: { type: 'variables_get', id: 'c9ga', fields: { VAR: { id: V['mid'] } } },
                            },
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
      Blockly.serialization.blocks.appendInternal({ ...ifElseJson }, ws, {
        parentConnection: setMid.nextConnection,
      })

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
  {
    name: '函数示例：求和',
    hint: '函数：定义函数 求和(a, b) 返回 a + b；调用时参数 a 得到 3、b 得到 4，返回值 7，再交给输出积木。',
    predict: {
      q: '先预测：定义函数 求和(a, b) 返回 a + b，然后调用 输出 求和(3, 4)，程序会输出什么？',
      options: ['7', '34', '什么也不输出（只定义函数）'],
      answer: 0,
      explain:
        '定义函数只是写下规则，不会立即执行；调用 求和(3, 4) 时参数 a=3、b=4，返回 3+4=7，再由输出积木输出 7。',
    },
    modify: {
      label: '🔧 修改数据：调用参数改为 10 和 20',
      tip: '已修改：调用改为 求和(10, 20)。预测输出后再点击「▶ 运行」。',
      run(ws) {
        const call = ws
          .getBlocksByType('procedures_callreturn', false)
          .find((b) => b.getProcedureCall?.() === '求和')
        const arg0 = call?.getInputTargetBlock?.('ARG0')
        const arg1 = call?.getInputTargetBlock?.('ARG1')
        if (arg0?.type === 'math_number') arg0.setFieldValue('10', 'NUM')
        if (arg1?.type === 'math_number') arg1.setFieldValue('20', 'NUM')
      },
    },
    build(ws) {
      buildFunctionTask(ws, 4)
    },
  },
]
