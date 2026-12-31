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
    tooltip: '做一个数组：把数字用逗号隔开，比如 1,2,3（点一下积木就能改）',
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
    style: 'list_blocks',
    tooltip: '交换数组里两个位置的值（排序时最常用的小动作）',
  },
  {
    type: 'pb_print',
    message0: '输出 %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    previousStatement: null,
    nextStatement: null,
    style: 'text_blocks',
    tooltip: '把结果显示到右边的「运行结果」里，看看算得对不对',
  },
]

export function initBlocks() {
  if (initialized) return
  initialized = true

  // 开发时 HMR 会重新执行本模块；已定义过的积木不再重复定义（否则 Blockly 会刷警告）
  if (!Blockly.Blocks['pb_array']) Blockly.defineBlocksWithJsonArray(BASE_DEFS)

  // 把 Blockly 默认偏教材腔的文案，换成孩子一眼能懂的说法（只改显示文字，不改生成逻辑）
  Object.assign(Blockly.Msg, {
    CONTROLS_REPEAT_INPUT_DO: '就做',
    CONTROLS_WHILEUNTIL_OPERATOR_WHILE: '条件成立就重复',
    CONTROLS_WHILEUNTIL_OPERATOR_UNTIL: '重复到条件成立',
    CONTROLS_FOR_TITLE: '让 %1 从 %2 数到 %3，每次加 %4',
    CONTROLS_FOREACH_TITLE: '对数组 %2 里的每一项 %1',
    CONTROLS_IF_MSG_THEN: '就做',
    CONTROLS_IF_MSG_ELSE: '不然就做',
    CONTROLS_IF_MSG_ELSEIF: '不然如果',
    CONTROLS_REPEAT_TOOLTIP: '把里面的积木重复做指定的次数',
    CONTROLS_WHILEUNTIL_TOOLTIP_WHILE: '只要条件成立，就一直重复做里面的积木',
    CONTROLS_WHILEUNTIL_TOOLTIP_UNTIL: '一直重复做，直到条件成立才停下',
    CONTROLS_FOR_TOOLTIP: '让变量从开始数一路数到结束数，每数一次就做一遍',
    CONTROLS_FOREACH_TOOLTIP: '把数组里的每一项挨个拿出来，做一遍里面的积木',
    CONTROLS_IF_TOOLTIP_1: '如果条件成立，就做里面的积木',
    CONTROLS_IF_TOOLTIP_2: '如果条件成立就做第一段，不然就做第二段',
    VARIABLES_DEFAULT_NAME: '小盒子',
    VARIABLES_SET: '让 %1 变成 %2',
    VARIABLES_SET_TOOLTIP: '把右边算出的值，装进变量小盒子里',
    VARIABLES_GET_TOOLTIP: '把变量小盒子里的值拿出来用',
    LISTS_INLIST: '在数组里',
    LISTS_GET_INDEX_INPUT_IN_LIST: '从',
    LISTS_SET_INDEX_INPUT_IN_LIST: '把',
    LISTS_GET_INDEX_GET: '取出',
    LISTS_SET_INDEX_SET: '换成',
    LISTS_SET_INDEX_INPUT_TO: '为',
    LISTS_LENGTH_TITLE: '%1 里有几项',
    LISTS_LENGTH_TOOLTIP: '数一数数组里有几项',
    LISTS_CREATE_WITH_INPUT_WITH: '新数组，里面放：',
    LISTS_CREATE_WITH_TOOLTIP: '把几个数装进一个新数组',
    LOGIC_NEGATE_TITLE: '不是 %1',
    LOGIC_NEGATE_TOOLTIP: '「对」变成「错」，「错」变成「对」',
    LOGIC_OPERATION_OR: '或者',
    LOGIC_OPERATION_TOOLTIP_AND: '两边都对，结果才算对',
    LOGIC_OPERATION_TOOLTIP_OR: '只要有一边对，结果就算对',
    LOGIC_BOOLEAN_TRUE: '对',
    LOGIC_BOOLEAN_FALSE: '错',
    LOGIC_BOOLEAN_TOOLTIP: '「对」或「错」，用来做判断',
    MATH_MODULO_TOOLTIP: '算出除法除完后剩下的余数',
    MATH_ROUND_OPERATOR_ROUNDDOWN: '向下取整',
    MATH_ROUND_OPERATOR_ROUNDUP: '向上取整',
    MATH_ROUND_TOOLTIP: '把小数变成整数',
    TEXT_PRINT_TOOLTIP: '把内容输出到右边的「运行结果」面板',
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
    'if(--__loopLimit__ < 0) throw new Error("循环太多啦，已自动停下（看看循环条件是不是写错了）");\n'
}

// ---- 工具箱：按“孩子想做什么”分区，每区配一句大白话说明 ----
export const TOOLBOX_GROUPS = [
  {
    name: '🔁 重复做',
    style: 'loop_category',
    hint: '让一段积木重复做好多遍，不用一块块抄',
    blocks: ['controls_repeat_ext', 'controls_for', 'controls_whileUntil', 'controls_forEach'],
  },
  {
    name: '🤔 做选择',
    style: 'logic_category',
    hint: '如果条件成立就做，不成立就走「不然」',
    blocks: ['controls_if'],
  },
  {
    name: '📦 变量盒',
    style: 'variable_category',
    custom: 'VARIABLE',
    hint: '给数据起个名字装进小盒子，随时拿来用或换新值',
  },
  {
    name: '🧺 数组篮',
    style: 'list_category',
    hint: '把一串数字放进篮子：按位置取、放、交换，还能数有几项',
    blocks: ['pb_array', 'lists_length', 'lists_getIndex', 'lists_setIndex', 'pb_swap', 'lists_create_with'],
  },
  {
    name: '🔢 算一算',
    style: 'math_category',
    hint: '加减乘除、取余数和取整，都靠它来算数字',
    blocks: ['math_number', 'math_arithmetic', 'math_modulo', 'math_round'],
  },
  {
    name: '⚖️ 比一比',
    style: 'logic_category',
    hint: '比大小、判断对错，还能拼出「并且 / 或者 / 不是」',
    blocks: ['logic_compare', 'logic_operation', 'logic_boolean', 'logic_negate'],
  },
  {
    name: '📢 输出',
    style: 'text_category',
    hint: '把结果输出到右边的「运行结果」，或者写一段文字',
    blocks: ['pb_print', 'text'],
  },
]

export const TOOLBOX_HINTS = Object.fromEntries(TOOLBOX_GROUPS.map((g) => [g.name, g.hint]))
export const DEFAULT_TOOLBOX_HINT = '👆 点左边分类挑积木，拖到画布上拼起来；不会搭可以先点「🍬 示范」看一遍'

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

// 小熊排队任务：把「数组 = [5,3,8,2,1] → n=数组长度 → 两层循环 → 条件交换 → 输出」拆成 5 步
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

  // 第 2 步：n = 数组里有几项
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

export function buildTaskStep(ws, stepNumber) {
  buildBubbleTask(ws, Math.max(1, Math.min(5, Number(stepNumber) || 1)))
}

export const EXAMPLES = [
  {
    name: '冒泡排序示范',
    hint: '🍬 冒泡排序：从左到右两两比较，左边比右边大就交换，最大的数会像泡泡一样“浮”到最后',
    predict: {
      q: '先猜一猜：把 [5, 3, 8, 2, 1] 从小到大排，第一轮结束后最大的数字会跑到哪里？',
      options: ['跑到最前面', '跑到最后面', '还在中间不动'],
      answer: 1,
      explain: '冒泡排序每一轮都会把当前最大的数“冒”到最后面，所以第一轮结束后 8 会在最后。',
    },
    modify: {
      label: '🔧 改一改：数组换成 3,1,2',
      tip: '改好啦！数组变成 [3, 1, 2]，猜猜运行后会变成什么？',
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
    name: '二分查找示范',
    hint: '🍬 二分查找：每次看中间那个数，比目标大就往左找，比目标小就往右找，一次排除一半',
    predict: {
      q: '先猜一猜：在 [1, 3, 4, 6, 7, 9, 11] 里找 7，第一次看到中间数 6 后，下一步会往哪边找？',
      options: ['往 6 的左边找', '往 6 的右边找', '从第一个数重新找'],
      answer: 1,
      explain: '6 比 7 小，7 只可能在 6 的右边，所以下一次只看右半边。',
    },
    modify: {
      label: '🔧 改一改：目标换成 9',
      tip: '改好啦！目标从 7 换成了 9，运行看看「位置」会不会变。',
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
]
