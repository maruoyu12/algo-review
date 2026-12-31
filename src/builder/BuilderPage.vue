<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as Blockly from 'blockly/core'
import { javascriptGenerator } from 'blockly/javascript'
import * as zhHans from 'blockly/msg/zh-hans'
import {
  DEFAULT_TOOLBOX_HINT,
  EXAMPLES,
  TOOLBOX_HINTS,
  builderTheme,
  buildToolbox,
  initBlocks,
} from './blocks'
import { generateDisplayCode } from './codeMap'
import { inspectWorkspace } from './check'
import { generatePythonCode, loadPythonGenerator } from './python'
import { runGenerated } from './runner'
import { generateTracedCode } from './trace'
import { useTheme } from '../composables/useTheme'
import CodeBlock from '../components/CodeBlock.vue'

Blockly.setLocale(zhHans)
initBlocks()

const router = useRouter()
const { theme } = useTheme()

const wsDiv = ref(null)
const resultCard = ref(null)
const jsCode = ref('')
const pythonCode = ref('')
const codeLang = ref('js')
const runResult = ref(null) // { ok, logs, error, errorBlockId? }
const resultStale = ref(false) // 运行后画布又被改过，提醒重新运行
const inspectItems = ref([])
const inspectStatus = ref('') // '' | 'issues' | 'ok'
const hasBlocks = ref(false)
const toolboxHint = ref(DEFAULT_TOOLBOX_HINT)
const undoTip = ref(false)
const undoState = ref(null)
const activeSkills = ref([])
let ws = null
let resizeObserver = null
let regenTimer = null
let fitTimer = null
let undoTimer = null
let mediaQuery = null
let codeNoticeTimer = null
let traceTimer = null
let taskClueTimer = null
let autosaveTimer = null
let hydrated = false

const AUTOSAVE_KEY = 'algo-review-builder-v1'

// 积木 ↔ 代码双向高亮 / 遮挡小测状态
const blockRanges = ref({}) // blockId -> { start, end }（0 基行号）
const lineToBlock = ref({}) // 行号 -> blockId
const selectedBlockId = ref('')
const hoverBlockId = ref('')
const hoverLine = ref(-1)
const hideCode = ref(false)
const hideBlocks = ref(false)
const codeNotice = ref('')

// 慢放执行追踪状态
const traceSteps = ref([])
const traceIndex = ref(-1)
const tracePlaying = ref(false)
const traceTruncated = ref(false)

// 预测 / 示例步骤弹窗状态
const predict = ref(null)
const taskDemoOpen = ref(false)
const activeExampleIdx = ref(-1)
const exampleModified = ref(false)
const taskCopied = ref(false)
let copyTimer = null

// 实时读取当前应使用的主题（'auto' 时每次现查系统设置，系统切换深浅色也能跟上）
const currentMode = () => {
  if (theme.value === 'auto') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return theme.value
}

// 根据画布上真实出现的积木推导「学会了什么」，空画布/清空/撤销后自动更新
const SKILL_RULES = [
  { key: 'order', emoji: '🧱', label: '顺序', tip: '按从上到下的顺序依次执行积木', types: [] },
  {
    key: 'loop',
    emoji: '🔁',
    label: '循环',
    tip: '重复执行一段积木，减少重复代码',
    types: ['controls_repeat_ext', 'controls_for', 'controls_whileUntil', 'controls_forEach'],
  },
  {
    key: 'condition',
    emoji: '🔀',
    label: '条件判断',
    tip: '根据条件是否成立，选择执行不同分支',
    types: ['controls_if'],
  },
  {
    key: 'function',
    emoji: '🧩',
    label: '函数',
    tip: '把一段逻辑封装成函数，通过参数和返回值复用',
    types: [
      'procedures_defnoreturn',
      'procedures_defreturn',
      'procedures_callnoreturn',
      'procedures_callreturn',
    ],
  },
  {
    key: 'variable',
    emoji: '📦',
    label: '变量',
    tip: '用变量保存数据，可以随时读取或重新赋值',
    types: ['variables_set', 'variables_get', 'math_change'],
  },
  {
    key: 'array',
    emoji: '📚',
    label: '数组',
    tip: '按索引访问数组元素，支持读取、修改、交换和求长度',
    types: ['pb_array', 'lists_length', 'lists_getIndex', 'lists_setIndex', 'pb_swap', 'lists_create_with'],
  },
  {
    key: 'math',
    emoji: '🔢',
    label: '算术运算',
    tip: '进行加、减、乘、除、取余和取整运算',
    types: ['math_number', 'math_arithmetic', 'math_modulo', 'math_round'],
  },
  {
    key: 'output',
    emoji: '📢',
    label: '输出',
    tip: '把结果输出到右侧运行结果面板，用于验证程序',
    types: ['pb_print'],
  },
]

const regen = () => {
  if (!ws) return
  stopTraceTimer()
  traceIndex.value = -1
  traceSteps.value = []
  traceTruncated.value = false
  const generated = generateDisplayCode(javascriptGenerator, ws)
  jsCode.value = generated.code
  pythonCode.value = generatePythonCode(ws)
  blockRanges.value = generated.ranges
  lineToBlock.value = generated.lineToBlock
  hoverLine.value = -1
  // 积木被删掉或清空后，清掉指向不存在积木的高亮状态
  if (selectedBlockId.value && !generated.ranges[selectedBlockId.value]) {
    selectedBlockId.value = ''
  }
  if (hoverBlockId.value && !generated.ranges[hoverBlockId.value]) {
    hoverBlockId.value = ''
  }
  const blocks = ws.getAllBlocks(false)
  hasBlocks.value = blocks.length > 0
  const types = new Set(blocks.map((b) => b.type))
  activeSkills.value = blocks.length
    ? SKILL_RULES.filter((r) => r.key === 'order' || r.types.some((t) => types.has(t))).map(
        ({ key, emoji, label, tip }) => ({ key, emoji, label, tip }),
      )
    : []
  if (hydrated) saveStateSoon()
}

const codeView = computed(() => {
  const js = jsCode.value || '// 从左侧拖积木到这里，代码会实时生成'
  return pythonCode.value ? { js, python: pythonCode.value } : { js }
})

// ===== 慢放执行追踪 =====
const stopTraceTimer = () => {
  clearTimeout(traceTimer)
  traceTimer = null
  tracePlaying.value = false
}

const traceActive = computed(() => traceIndex.value >= 0 && traceSteps.value.length > 0)
const traceTotal = computed(() => traceSteps.value.length)
const traceCurrent = computed(() => traceSteps.value[traceIndex.value] || null)
const traceBlockId = computed(() => (traceActive.value ? traceCurrent.value?.blockId || '' : ''))
const traceFrames = computed(() => traceCurrent.value?.frames || [])

const formatTraceParams = (params) => {
  const entries = Object.entries(params || {})
  if (!entries.length) return '无参数'
  return entries.map(([key, value]) => `${key} = ${formatTraceValue(value)}`).join('，')
}

const describeTraceStep = computed(() => {
  const cur = traceCurrent.value
  if (!cur) return '积木在执行中…'
  if (cur.event === 'enter') {
    return `调用函数「${cur.fn}」：传入参数 ${formatTraceParams(cur.params)}，进入函数体`
  }
  if (cur.event === 'return') {
    return `函数「${cur.fn}」执行 return，返回值：${formatTraceValue(cur.returnValue)}`
  }
  if (cur.event === 'exit') {
    return `函数「${cur.fn}」执行结束，返回调用处`
  }
  const top = cur.frames?.[cur.frames.length - 1]
  const base = describeBlock(cur.blockId)
  return top ? `在函数「${top.name}」中：${base}` : base
})

const blockVarName = (block, field = 'VAR') => {
  if (!block) return ''
  const id = block.getFieldValue(field)
  return id && ws ? ws.getVariableById(id)?.name || '' : ''
}

const describeBlock = (blockId) => {
  const block = blockId && ws ? ws.getBlockById(blockId) : null
  if (!block) return '积木在执行中…'
  const vName = blockVarName(block)
  switch (block.type) {
    case 'variables_set':
      return vName ? `变量赋值：设置「${vName}」的值` : '变量赋值'
    case 'math_change':
      return vName ? `变量「${vName}」增加数值` : '增加变量值'
    case 'controls_repeat_ext':
      return '循环：开始新一轮执行'
    case 'controls_for':
      return '计数循环：更新循环变量'
    case 'controls_whileUntil':
      return '条件循环：检查循环条件'
    case 'controls_forEach':
      return '遍历数组：取出下一项'
    case 'controls_if':
      return '条件判断：检查「如果」条件'
    case 'pb_swap':
      return '交换数组中的两个元素'
    case 'pb_print':
      return '输出结果到运行结果面板'
    case 'text_print':
      return '输出文本'
    case 'lists_setIndex':
      return '修改数组中的元素'
    case 'procedures_defnoreturn':
    case 'procedures_defreturn':
      return '定义函数'
    case 'procedures_callnoreturn':
    case 'procedures_callreturn':
      return '调用函数'
    default:
      return '执行当前积木'
  }
}

const formatTraceValue = (value) => {
  if (value === null || value === undefined) return '还没装'
  if (Array.isArray(value)) {
    const items = value.map((x) =>
      typeof x === 'string' ? `"${x}"` : typeof x === 'object' ? JSON.stringify(x) : String(x),
    )
    return value.length > 12 ? `[${items.slice(0, 12).join(', ')}, …]` : `[${items.join(', ')}]`
  }
  if (typeof value === 'boolean') return value ? '真' : '假'
  if (typeof value === 'string') return `"${value}"`
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

const traceVarEntries = computed(() => {
  const current = traceCurrent.value?.vars || {}
  const prev = traceIndex.value > 0 ? traceSteps.value[traceIndex.value - 1]?.vars || {} : {}
  const toEntry = (key) => ({
    key,
    text: formatTraceValue(current[key]),
    changed:
      traceIndex.value > 0 && JSON.stringify(current[key] ?? null) !== JSON.stringify(prev[key] ?? null),
  })
  // 只展示积木里真正用到、而且已经装上值的变量，变量面板会随步骤逐步补齐
  if (ws) {
    return ws
      .getAllVariables()
      .filter(
        (v) =>
          v &&
          ws.getVariableUsesById(v.id).length > 0 &&
          Object.prototype.hasOwnProperty.call(current, v.name) &&
          current[v.name] !== null &&
          current[v.name] !== undefined,
      )
      .map((v) => toEntry(v.name))
  }
  return Object.keys(current).map(toEntry)
})

const scheduleTraceTick = () => {
  clearTimeout(traceTimer)
  if (!tracePlaying.value) return
  traceTimer = setTimeout(() => {
    if (!tracePlaying.value) return
    if (traceIndex.value >= traceSteps.value.length - 1) {
      tracePlaying.value = false
      return
    }
    traceIndex.value += 1
    scheduleTraceTick()
  }, 620)
}

const toggleTracePlay = () => {
  if (!traceSteps.value.length) return
  if (tracePlaying.value) {
    stopTraceTimer()
    return
  }
  if (traceIndex.value < 0 || traceIndex.value >= traceSteps.value.length - 1) {
    traceIndex.value = 0
  }
  tracePlaying.value = true
  scheduleTraceTick()
  revealTraceOnNarrow()
}

const nextTraceStep = () => {
  if (!traceSteps.value.length) return
  stopTraceTimer()
  if (traceIndex.value < 0) traceIndex.value = 0
  else if (traceIndex.value < traceSteps.value.length - 1) traceIndex.value += 1
}

const stopTrace = () => {
  stopTraceTimer()
  traceIndex.value = -1
}

const activeCodeLines = computed(() => {
  if (hideCode.value) return []
  if (traceBlockId.value) {
    const tr = blockRanges.value[traceBlockId.value]
    if (tr) {
      const out = []
      for (let i = tr.start; i <= tr.end; i++) out.push(i)
      return out
    }
  }
  if (hoverLine.value >= 0) return [hoverLine.value]
  const id = hoverBlockId.value || selectedBlockId.value
  const r = blockRanges.value[id]
  if (!r) return []
  const out = []
  for (let i = r.start; i <= r.end; i++) out.push(i)
  return out
})

const highlightedBlockId = computed(() => {
  if (hideBlocks.value) return ''
  if (traceBlockId.value && blockRanges.value[traceBlockId.value]) return traceBlockId.value
  if (hoverLine.value >= 0) return lineToBlock.value[hoverLine.value] || ''
  if (hoverBlockId.value && blockRanges.value[hoverBlockId.value]) return hoverBlockId.value
  if (selectedBlockId.value && blockRanges.value[selectedBlockId.value]) return selectedBlockId.value
  return ''
})

watch(highlightedBlockId, (id) => {
  if (!ws) return
  try {
    if (id && ws.getBlockById(id)) ws.highlightBlock(id)
    else ws.highlightBlock(null)
  } catch {
    /* 画布正在销毁或重绘时忽略 */
  }
})

watch(traceBlockId, (id) => {
  // 用一层柔光描边标出正在执行的那块积木，和代码高亮行一一对应
  document.querySelectorAll('.blocklyBlockCanvas .pb-trace-block').forEach((el) => {
    el.classList.remove('pb-trace-block')
  })
  if (id) {
    const el = document.querySelector(`.blocklyBlockCanvas .blocklyDraggable[data-id="${CSS.escape(id)}"]`)
    el?.classList.add('pb-trace-block')
  }
  const r = id ? blockRanges.value[id] : null
  // 窄屏单栏时代码卡在结果卡上面，别把页面滚回去抢走慢放变量面板的视野
  if (r && window.innerWidth > 980) scrollCodeLine(r.start)
})

const scrollCodeLine = (idx) => {
  if (typeof idx !== 'number' || idx < 0) return
  nextTick(() => {
    const el = document.querySelector(`.codeline[data-line="${idx}"]`)
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  })
}

const flashCodeNotice = (msg) => {
  codeNotice.value = msg
  clearTimeout(codeNoticeTimer)
  codeNoticeTimer = setTimeout(() => {
    codeNotice.value = ''
  }, 2800)
}

const resetCodeFocus = ({ masks = true } = {}) => {
  stopTraceTimer()
  traceIndex.value = -1
  selectedBlockId.value = ''
  hoverBlockId.value = ''
  hoverLine.value = -1
  codeNotice.value = ''
  inspectStatus.value = ''
  inspectItems.value = []
  clearTimeout(codeNoticeTimer)
  document.querySelectorAll('.blocklyBlockCanvas .pb-error-block').forEach((el) => {
    el.classList.remove('pb-error-block')
  })
  if (masks) {
    hideCode.value = false
    hideBlocks.value = false
  }
}

const locateBlockById = (id, { center = true } = {}) => {
  if (!ws || !id) return false
  const block = ws.getBlockById(id)
  if (!block) return false
  codeNotice.value = ''
  selectedBlockId.value = id
  hoverBlockId.value = ''
  hoverLine.value = -1
  try {
    ws.highlightBlock(id)
    if (center) ws.centerOnBlock(id)
  } catch {
    /* 忽略居中失败 */
  }
  const r = blockRanges.value[id]
  if (r) scrollCodeLine(r.start)
  return true
}

const runInspect = () => {
  const items = ws ? inspectWorkspace(ws) : []
  inspectItems.value = items
  inspectStatus.value = items.length ? 'issues' : 'ok'
  if (items.length) {
    locateBlockById(items[0].blockId)
    if (runResult.value?.inspectBlocked) {
      runResult.value = {
        ...runResult.value,
        error: `运行前检查发现 ${items.length} 个问题：已定位到第 1 个，请先修复右侧列表中的问题再运行。`,
        errorBlockId: items[0].blockId || '',
      }
    }
  } else {
    if (runResult.value?.inspectBlocked) {
      runResult.value = null
      resultStale.value = false
    }
    markErrorBlock('')
  }
  return items
}

const dismissInspect = () => {
  inspectStatus.value = ''
  inspectItems.value = []
}

const markErrorBlock = (id) => {
  document.querySelectorAll('.blocklyBlockCanvas .pb-error-block').forEach((el) => {
    el.classList.remove('pb-error-block')
  })
  if (!id) return
  const el = document.querySelector(`.blocklyBlockCanvas .blocklyDraggable[data-id="${CSS.escape(id)}"]`)
  el?.classList.add('pb-error-block')
}

const onCodeHover = (line) => {
  if (codeLang.value !== 'js') return
  hoverLine.value = typeof line === 'number' && line >= 0 ? line : -1
}

const onCodeClick = (line) => {
  if (codeLang.value !== 'js') return
  if (typeof line !== 'number' || line < 0 || !hasBlocks.value) return
  if (!(jsCode.value.split('\n')[line] ?? '').trim()) return
  const id = lineToBlock.value[line]
  if (!id) {
    flashCodeNotice('这一行是自动生成的变量声明（对应左侧「📦 变量」分类的积木），没有单独对应的积木块。')
    return
  }
  if (!ws || !ws.getBlockById(id)) return
  codeNotice.value = ''
  selectedBlockId.value = id
  hoverBlockId.value = ''
  hoverLine.value = -1
  try {
    ws.highlightBlock(id)
    ws.centerOnBlock(id)
  } catch {
    /* 忽略居中失败 */
  }
  scrollCodeLine(line)
}

const blockElOf = (target) => {
  if (!(target instanceof Element)) return null
  return target.closest('.blocklyDraggable[data-id]')
}

const onWsPointerOver = (e) => {
  if (e.pointerType === 'touch') return
  const el = blockElOf(e.target)
  if (!el) return
  const id = el.getAttribute('data-id')
  if (!id || !blockRanges.value[id]) return
  hoverBlockId.value = id
}

const onWsPointerOut = (e) => {
  if (e.pointerType === 'touch') return
  const from = blockElOf(e.target)
  if (!from) return
  const to = blockElOf(e.relatedTarget)
  if (from === to) return
  hoverBlockId.value = ''
}

const onWsClick = (e) => {
  const el = blockElOf(e.target)
  if (!el) {
    selectedBlockId.value = ''
    hoverBlockId.value = ''
    return
  }
  const id = el.getAttribute('data-id')
  if (!id || !blockRanges.value[id]) return
  selectedBlockId.value = id
  const r = blockRanges.value[id]
  if (r) scrollCodeLine(r.start)
}

const toggleHideCode = () => {
  hideCode.value = !hideCode.value
  if (hideCode.value) hideBlocks.value = false
}

const toggleHideBlocks = () => {
  hideBlocks.value = !hideBlocks.value
  if (hideBlocks.value) hideCode.value = false
}

const growthMessage = computed(() => {
  const keys = new Set(activeSkills.value.map((s) => s.key))
  if (!keys.size) return ''
  const learned = []
  if (keys.has('loop')) learned.push('循环')
  if (keys.has('condition')) learned.push('条件判断')
  if (keys.has('function')) learned.push('函数')
  if (keys.has('array')) learned.push('数组')
  else if (keys.has('variable')) learned.push('变量')
  if (keys.has('math')) learned.push('算术运算')
  if (!learned.length && keys.has('output')) learned.push('输出')
  if (!learned.length) learned.push('顺序执行')
  const sentence = learned.slice(0, 4).join('、')
  return runResult.value?.ok
    ? `运行成功！当前用到了：${sentence}，并已确认输出结果正确。`
    : `当前用到了：${sentence}。点「运行」验证结果。`
})

// ===== 分步练习：冒泡排序（5 步）与函数（4 步），每步引入一个新概念 =====
const TASK_DEFS = {
  bubble: {
    tab: '冒泡排序',
    emoji: '📘',
    title: '冒泡排序分步练习',
    total: 5,
    output: '[1,2,3,5,8]',
    goalHint: '📘 练习目标：用冒泡排序把数组 [5, 3, 8, 2, 1] 按升序排列',
    startHint: '按 5 个步骤完成冒泡排序：定义数组 → 求长度 → 嵌套循环 → 条件交换 → 输出结果。',
    resetMsg: '练习已重置：进入第 1 步，定义数组 [5, 3, 8, 2, 1]。',
    doneTitle: '🎉 练习完成！排序结果：[1, 2, 3, 5, 8]',
    doneSub: '掌握内容：数组定义 → 数组长度 → 嵌套循环 → 条件判断与交换 → 输出结果。',
    summary:
      '冒泡排序分步练习完成：将数组 [5, 3, 8, 2, 1] 按升序排列为 [1, 2, 3, 5, 8]。\n用到的概念：数组、数组长度、嵌套循环、条件判断、元素交换、输出。',
    emptyTitle: '按步骤完成冒泡排序练习',
    doneHelp: '🎉 练习完成！点「🐢 慢放看过程」逐步查看执行过程，或点「🔄 重新练习」。',
    steps: [
      {
        key: 'array',
        newBlock: '📚 数组',
        title: '定义数组并赋值',
        tip: '点左侧「📦 变量」创建变量「数组」，把「设置 数组 为 …」放到画布；再把「📚 数组」里的「数组 [ ]」放进右侧输入格，元素改为 5,3,8,2,1。',
      },
      {
        key: 'length',
        newBlock: '📚 数组 · 长度',
        title: '获取数组长度',
        tip: '点左侧「📚 数组」，把「… 的长度」拖到「设置 n 为 …」右侧输入格，并在其中放入变量「数组」，使 n = 数组.length。',
      },
      {
        key: 'loop',
        newBlock: '🔁 循环',
        title: '构建嵌套循环',
        tip: '点左侧「🔁 循环」，拖出「循环 … 次」：外层循环 n-1 次（控制轮数），内层循环 n-1-i 次（控制每轮比较次数），内层放入外层循环体。',
      },
      {
        key: 'if',
        newBlock: '🔀 条件判断 + 数组交换',
        title: '条件判断与元素交换',
        tip: '点「🔀 条件判断」拖出「如果 … 那么」，条件用「⚖️ 比较与逻辑」设置为 数组[j] > 数组[j+1]；点「📚 数组」找到「交换 … 中第 … 项与第 … 项」放进「那么」分支。',
      },
      {
        key: 'print',
        newBlock: '📢 输出',
        title: '输出排序结果',
        tip: '点左侧「📢 输出」，把「输出 …」接到程序末尾，放入变量「数组」，再点「▶ 运行并检查」。',
      },
    ],
    demos: [
      {
        title: '第 1 步：定义数组并赋值',
        blocks: [{ text: '设置 数组 为 [5, 3, 8, 2, 1]', tone: 'main' }],
        note: '把「设置 变量 为 …」放到画布，将变量命名为 数组；把「数组 [ ]」拖进右侧输入格，点击数字改为 5,3,8,2,1。',
      },
      {
        title: '第 2 步：获取数组长度',
        blocks: [
          { text: '设置 数组 为 [5, 3, 8, 2, 1]', tone: 'soft' },
          { text: '设置 n 为 数组 的长度', tone: 'main' },
        ],
        note: '把「… 的长度」拖到「设置 n 为 …」右侧输入格，并在其中放入变量「数组」，这样 n = 数组.length。',
      },
      {
        title: '第 3 步：嵌套循环',
        blocks: [
          { text: '循环 (n-1) 次：', tone: 'main' },
          { text: '↳ 循环 (n-1-i) 次：', tone: 'main', indent: 22 },
          { text: '（循环体下一步填入比较与交换）', tone: 'soft', indent: 36 },
        ],
        note: '外层循环控制排序轮数（n-1 轮），内层循环控制每轮比较次数（n-1-i 次）。内层循环必须放在外层循环的执行区域内。',
      },
      {
        title: '第 4 步：条件判断与元素交换',
        blocks: [
          { text: '循环 (n-1) 次：', tone: 'soft' },
          { text: '↳ 循环 (n-1-i) 次：', tone: 'soft', indent: 18 },
          { text: '↳ 如果 数组[j] > 数组[j+1]：', tone: 'main', indent: 36 },
          { text: '↳ 交换 数组 中第 j+1 项与第 j+2 项', tone: 'main', indent: 54 },
        ],
        note: '「如果 … 那么」放入内层循环；「交换 …」放入「那么」分支，只有当 数组[j] > 数组[j+1] 时才交换。',
      },
      {
        title: '第 5 步：输出数组',
        blocks: [
          { text: '……（前面的排序积木）', tone: 'soft' },
          { text: '输出 数组', tone: 'main' },
        ],
        note: '把「输出 …」接在程序末尾，放入变量「数组」，然后点击「▶ 运行并检查」。',
      },
    ],
    focus: [['数组', '变量'], ['数组', '变量'], ['循环'], ['条件判断', '数组'], ['输出']],
  },
  function: {
    tab: '函数',
    emoji: '🧩',
    title: '函数分步练习：参数与返回值',
    total: 4,
    output: '7',
    goalHint: '🧩 练习目标：定义函数 求和(a, b)，返回 a + b，并调用输出 7',
    startHint: '按 4 个步骤完成函数练习：定义函数 → 添加参数 → 返回 a + b → 调用并输出 7。',
    resetMsg: '练习已重置：进入第 1 步，定义带返回值的函数「求和」。',
    doneTitle: '🎉 练习完成！函数 求和(3, 4) 输出 7',
    doneSub: '掌握内容：定义函数 → 添加参数 → 返回值 → 函数调用与输出。',
    summary:
      '函数分步练习完成：定义函数 求和(a, b)，返回 a + b，调用 求和(3, 4) 输出 7。\n用到的概念：函数定义、参数、返回值、函数调用、输出。',
    emptyTitle: '按步骤完成函数求和练习',
    doneHelp: '🎉 练习完成！点「🐢 慢放看过程」查看调用栈、参数和返回值，或点「🔄 重新练习」。',
    steps: [
      {
        key: 'def',
        newBlock: '🧩 函数 · 定义',
        title: '定义函数并命名',
        tip: '点左侧「🧩 函数」，拖出「定义函数（带返回值）」到画布；点击函数名，把名称改为「求和」。定义函数只是写下规则，不会立即执行。',
      },
      {
        key: 'params',
        newBlock: '🧩 函数 · 参数',
        title: '为函数添加参数',
        tip: '点击函数积木上的齿轮（设置），点「+」依次添加参数 a 和 b。参数用来接收调用时传入的数据，顺序决定传值的对应关系。',
      },
      {
        key: 'return',
        newBlock: '🔢 算术运算 · 返回值',
        title: '返回 a + b',
        tip: '从「🔢 算术运算」拖出「a + b」放进函数积木的「返回」输入格；把两个默认数字换成参数变量 a 和 b（在「📦 变量」分类里）。',
      },
      {
        key: 'call',
        newBlock: '🧩 函数 · 调用 + 输出',
        title: '调用函数并输出结果',
        tip: '从「🧩 函数」拖出带返回值的「求和」调用积木，放进「📢 输出」的「输出 …」输入格；两个参数格分别填 3 和 4，再点「▶ 运行并检查」。',
      },
    ],
    demos: [
      {
        title: '第 1 步：定义函数并命名',
        blocks: [{ text: '定义函数 求和（带返回值）', tone: 'main' }],
        note: '从「🧩 函数」拖出「定义函数（带返回值）」，点击积木上的函数名，改成「求和」。注意：定义只是写规则，程序不会自动执行它。',
      },
      {
        title: '第 2 步：添加参数',
        blocks: [
          { text: '定义函数 求和（参数：a, b）', tone: 'main' },
          { text: '↳ 参数按顺序接收调用时传入的值', tone: 'soft', indent: 22 },
        ],
        note: '点击函数积木上的齿轮（设置），点「+」添加两个参数，分别命名为 a 和 b；第一个参数对应调用时的第一个实参。',
      },
      {
        title: '第 3 步：返回 a + b',
        blocks: [
          { text: '定义函数 求和(a, b)', tone: 'soft' },
          { text: '↳ 返回 a + b', tone: 'main', indent: 22 },
        ],
        note: '从「🔢 算术运算」拖出加法积木放进「返回」输入格，把左右两个数字换成参数变量 a 和 b。返回值就是函数运行后交回给调用者的结果。',
      },
      {
        title: '第 4 步：调用函数并输出',
        blocks: [
          { text: '定义函数 求和(a, b)：返回 a + b', tone: 'soft' },
          { text: '输出 求和(3, 4)', tone: 'main' },
        ],
        note: '从「🧩 函数」拖出「求和」调用积木放进「输出 …」输入格，两个参数格分别填 3 和 4，再点「▶ 运行并检查」，正确输出应为 7。',
      },
    ],
    focus: [['函数'], ['函数'], ['函数', '算术运算', '变量'], ['函数', '输出']],
  },
}

const taskId = ref('bubble')
const activeTask = computed(() => TASK_DEFS[taskId.value] || TASK_DEFS.bubble)
const taskSteps = computed(() => activeTask.value.steps)
const taskDemos = computed(() => activeTask.value.demos)
const taskFocus = computed(() => activeTask.value.focus)
const taskActive = ref(false)
const taskStep = ref(0)
const taskDone = ref(false)
const taskMsg = ref('')
const taskMsgKind = ref('info')
const taskCurrent = computed(() => taskSteps.value[taskStep.value] ?? taskSteps.value[0])
const taskDemo = computed(() => taskDemos.value[taskStep.value] ?? taskDemos.value[0])
const activeExample = computed(() =>
  activeExampleIdx.value >= 0 ? EXAMPLES[activeExampleIdx.value] || null : null,
)
const taskSummaryText = computed(() => activeTask.value.summary)

const taskOutputOk = () => {
  const logs = (runResult.value?.logs ?? []).map((x) => String(x).trim()).filter(Boolean)
  const last = logs.length ? logs[logs.length - 1].replace(/\s/g, '') : ''
  return Boolean(runResult.value?.ok && last === activeTask.value.output)
}

const toolboxRows = () => {
  const treeRows = [...document.querySelectorAll('.blocklyToolboxDiv .blocklyTreeRow')]
  return treeRows.length ? treeRows : [...document.querySelectorAll('.blocklyToolboxCategory')]
}

const syncTaskFocus = () => {
  const rows = toolboxRows()
  rows.forEach((r) => r.classList.remove('pb-task-focus', 'pb-clue'))
  if (!taskActive.value) return
  for (const key of taskFocus.value[taskStep.value] || []) {
    const row = rows.find((r) => (r.textContent || '').includes(key))
    row?.classList.add('pb-task-focus')
  }
}

const pulseTaskCategory = (key) => {
  clearTimeout(taskClueTimer)
  const rows = toolboxRows()
  rows.forEach((r) => r.classList.remove('pb-clue'))
  const row = rows.find((r) => (r.textContent || '').includes(key))
  row?.classList.add('pb-clue')
  taskClueTimer = setTimeout(() => {
    rows.forEach((r) => r.classList.remove('pb-clue'))
  }, 2600)
}

const validateTask = () => {
  if (!ws) return { ok: false, msg: '画布还没准备好，稍等一下再试。' }
  const blocks = ws.getAllBlocks(false)
  const byType = (type) => blocks.filter((b) => b.type === type)
  const inputOf = (block, name) => block?.getInputTargetBlock?.(name) ?? null
  const descendants = (root) => {
    if (!root) return []
    try {
      const list = root.getDescendants(false) || []
      return list.includes(root) ? list : [root, ...list]
    } catch {
      return [root]
    }
  }
  const contains = (root, predicate) => descendants(root).some(predicate)
  const isInside = (child, parent) => {
    let p = child?.getParent?.() ?? null
    while (p) {
      if (p === parent) return true
      p = p.getParent?.() ?? null
    }
    return false
  }
  const varSets = byType('variables_set')
  const loops = byType('controls_repeat_ext')

  if (taskId.value === 'function') {
    const defsRet = byType('procedures_defreturn')
    const defsNoRet = byType('procedures_defnoreturn')
    const def = defsRet[0]
    const needReturnDef = () => ({
      ok: false,
      msg: defsNoRet.length
        ? '你放的是「不带返回值」的函数积木。本练习需要带返回值的函数：请删除它，改拖「🧩 函数」里的「定义函数（带返回值）」。'
        : '先完成第 1 步：点左侧「🧩 函数」，拖出「定义函数（带返回值）」并命名为「求和」。',
    })
    switch (taskStep.value) {
      case 0: {
        if (!def) return needReturnDef()
        const name = String(def.getFieldValue('NAME') ?? '').trim()
        if (name !== '求和') {
          return {
            ok: false,
            msg: `函数名现在是「${name || '未命名'}」：点击函数积木上的名称，把它改为「求和」。`,
          }
        }
        return { ok: true, msg: '第 1 步完成：已定义带返回值的函数「求和」。' }
      }
      case 1: {
        if (!def) return needReturnDef()
        const params = (def.getVars?.() || []).map(String)
        if (params.length < 2) {
          return {
            ok: false,
            msg: `函数「求和」现在只有 ${params.length} 个参数：点击函数积木上的齿轮（设置），点「+」依次添加参数 a 和 b。`,
          }
        }
        if (params.length > 2 || params[0] !== 'a' || params[1] !== 'b') {
          return {
            ok: false,
            msg: `参数需要依次为 a、b（当前：${params.join('、')}）。点击齿轮检查参数名称和顺序。`,
          }
        }
        return { ok: true, msg: '第 2 步完成：函数参数为 a 和 b。' }
      }
      case 2: {
        if (!def) return needReturnDef()
        const retRoot = inputOf(def, 'RETURN')
        if (!retRoot) {
          return {
            ok: false,
            msg: '函数还缺返回值：从「🔢 算术运算」拖出加法积木放进函数积木的「返回」输入格，并把两个数换成参数 a 和 b。',
          }
        }
        const arith = descendants(retRoot).find((b) => b.type === 'math_arithmetic')
        if (!arith) {
          return {
            ok: false,
            msg: '「返回」输入格里需要放一个加法运算积木：点左侧「🔢 算术运算」，拖出加法并放入「返回」。',
          }
        }
        if (arith.getFieldValue('OP') !== 'ADD') {
          return { ok: false, msg: '返回的运算应为加法「+」：把运算下拉框改为「+」。' }
        }
        const names = descendants(arith)
          .filter((b) => b.type === 'variables_get')
          .map((b) => blockVarName(b))
        if (!(names.includes('a') && names.includes('b'))) {
          return {
            ok: false,
            msg: `加法里的变量现在是 ${names.join('、') || '空'}：请把左右两项换成函数参数「a」和「b」（可在「📦 变量」分类里找到）。`,
          }
        }
        return { ok: true, msg: '第 3 步完成：函数返回 a + b。' }
      }
      default: {
        const call = byType('procedures_callreturn').find((b) => (b.getProcedureCall?.() ?? '') === '求和')
        if (!call) {
          return {
            ok: false,
            msg: '还差函数调用：从「🧩 函数」拖出带返回值的「求和」调用积木，放进「📢 输出」的「输出 …」输入格。',
          }
        }
        if (!byType('pb_print').some((b) => contains(inputOf(b, 'TEXT'), (x) => x === call))) {
          return {
            ok: false,
            msg: '把「求和」调用积木放进「输出 …」的输入格，这样程序才会把返回值显示出来。',
          }
        }
        const arg0 = inputOf(call, 'ARG0')
        const arg1 = inputOf(call, 'ARG1')
        const numVal = (b) => (b?.type === 'math_number' ? Number(b.getFieldValue('NUM')) : null)
        if (numVal(arg0) !== 3 || numVal(arg1) !== 4) {
          return {
            ok: false,
            msg: `把「求和」调用的两个参数格分别填为 3 和 4（当前：${numVal(arg0) ?? '空'} 和 ${numVal(arg1) ?? '空'}）。`,
          }
        }
        if (!runResult.value) {
          return { ok: false, msg: '积木已就绪，点「▶ 运行并检查」查看是否输出 7。' }
        }
        if (!runResult.value.ok) {
          return {
            ok: false,
            msg: runResult.value.error
              ? `运行出错：${runResult.value.error}`
              : '点「▶ 运行并检查」查看运行结果。',
          }
        }
        if (!taskOutputOk()) {
          const logs = (runResult.value.logs ?? []).map((x) => String(x).trim()).filter(Boolean)
          const last = logs.length ? logs[logs.length - 1] : '空'
          return {
            ok: false,
            msg: `当前输出为 ${last}，还不是 7。请检查函数返回值是否为 a + b，以及调用参数是否为 3 和 4。`,
          }
        }
        return { ok: true, msg: '全部完成：调用 求和(3, 4) 返回 7，函数练习完成。' }
      }
    }
  }

  switch (taskStep.value) {
    case 0: {
      const arrSets = varSets.filter((b) => blockVarName(b) === '数组')
      if (!arrSets.length) {
        return {
          ok: false,
          msg: byType('pb_array').length
            ? '已找到「数组」积木，请把它放进「设置 数组 为 …」右侧输入格，并将变量名设为「数组」。'
            : '先创建变量「数组」：点左侧「📦 变量」创建变量并命名为「数组」，把「设置 数组 为 …」放到画布，再将「📚 数组」里的「数组 [ ]」放进右侧输入格。',
        }
      }
      const arrSet = arrSets[0]
      const arr = inputOf(arrSet, 'VALUE')
      if (!arr || arr.type !== 'pb_array') {
        return {
          ok: false,
          msg: '把「数组 [ ]」积木放进「设置 数组 为 …」右侧的输入格：点左侧「📚 数组」找到它。',
        }
      }
      const values = String(arr.getFieldValue('VALUES') ?? '').replace(/\s/g, '')
      if (values !== '5,3,8,2,1') {
        return { ok: false, msg: '数组元素需要改为 5, 3, 8, 2, 1。' }
      }
      return { ok: true, msg: '第 1 步完成：数组 = [5, 3, 8, 2, 1]。' }
    }
    case 1: {
      const nSet = varSets.find((b) => blockVarName(b) === 'n')
      if (!nSet) {
        return {
          ok: false,
          msg: '还差「设置 n 为 …」：点左侧「📦 变量」创建变量 n，把「设置 n 为 …」放到画布。',
        }
      }
      const lengthBlocks = byType('lists_length')
      const goodLength = lengthBlocks.find((b) =>
        contains(inputOf(b, 'VALUE'), (x) => x.type === 'variables_get' && blockVarName(x) === '数组'),
      )
      if (!goodLength) {
        return {
          ok: false,
          msg: lengthBlocks.length
            ? '「… 的长度」积木里还要放入变量「数组」，表示求 数组.length。'
            : '点左侧「📚 数组」，把「… 的长度」拖到「设置 n 为 …」右侧输入格，并在其中放入变量「数组」。',
        }
      }
      if (!contains(inputOf(nSet, 'VALUE'), (x) => x === goodLength)) {
        return {
          ok: false,
          msg: '把「… 的长度」放进「设置 n 为 …」右侧输入格，使 n = 数组.length。',
        }
      }
      return { ok: true, msg: '第 2 步完成：n = 数组.length = 5。' }
    }
    case 2: {
      if (!loops.length) {
        return { ok: false, msg: '还没看到「循环」：点左侧「🔁 循环」，拖出「循环 … 次」积木。' }
      }
      if (loops.length < 2) {
        return {
          ok: false,
          msg: '已经放了一块「循环」。冒泡排序需要两层循环：再放一块，并把它放进外层循环的执行区域。',
        }
      }
      const nested = loops.some((outer) => loops.some((inner) => inner !== outer && isInside(inner, outer)))
      if (!nested) {
        return {
          ok: false,
          msg: '两块「循环」目前是分开的：把内层循环拖进外层循环的执行区域，形成嵌套循环。',
        }
      }
      return { ok: true, msg: '第 3 步完成：两层循环嵌套正确（外层控制轮数，内层控制每轮比较次数）。' }
    }
    case 3: {
      const ifBlocks = byType('controls_if')
      const loopIf = ifBlocks.find((b) => loops.some((l) => isInside(b, l)))
      if (!loopIf) {
        return {
          ok: false,
          msg: ifBlocks.length
            ? '「如果 … 那么」需要放进循环体内，才能在每轮比较时执行判断。'
            : '还差「条件判断」：点左侧「🔀 条件判断」，拖出「如果 … 那么」放进循环体。',
        }
      }
      const swaps = byType('pb_swap')
      const swapInIf = swaps.find((b) => isInside(b, loopIf))
      if (!swapInIf) {
        return {
          ok: false,
          msg: swaps.length
            ? '「交换」需要放进「如果 … 那么」的「那么」分支里，只有条件成立时才交换。'
            : '条件判断已找到；还差「交换 … 中第 … 项与第 … 项」：点左侧「📚 数组」找到它，放入「那么」分支。',
        }
      }
      const cond = inputOf(loopIf, 'IF0')
      const compare = cond ? descendants(cond).find((b) => b.type === 'logic_compare') : null
      if (!compare) {
        return {
          ok: false,
          msg: '给「如果」添加比较条件：点左侧「⚖️ 比较与逻辑」，把比较积木放进「如果」左侧的条件输入格。',
        }
      }
      if (compare.getFieldValue('OP') !== 'GT') {
        return {
          ok: false,
          msg: '比较运算符应为「>」（大于）：冒泡排序在左边元素大于右边元素时交换。',
        }
      }
      return { ok: true, msg: '第 4 步完成：条件判断和交换位置正确（数组[j] > 数组[j+1] 时交换）。' }
    }
    default: {
      if (!byType('pb_print').length) {
        return {
          ok: false,
          msg: '第 5 步：点左侧「📢 输出」，把「输出 …」接到程序末尾，并放入变量「数组」。',
        }
      }
      if (!runResult.value) {
        return { ok: false, msg: '积木已就绪，点「▶ 运行并检查」查看运行结果。' }
      }
      if (!runResult.value.ok) {
        return {
          ok: false,
          msg: runResult.value.error
            ? `运行出错：${runResult.value.error}`
            : '积木已就绪，点「▶ 运行并检查」查看运行结果。',
        }
      }
      if (!taskOutputOk()) {
        const logs = (runResult.value.logs ?? []).map((x) => String(x).trim()).filter(Boolean)
        const last = logs.length ? logs[logs.length - 1] : '空'
        return {
          ok: false,
          msg: `当前输出为 ${last}，还不是 [1, 2, 3, 5, 8]。请检查比较条件和交换的位置。`,
        }
      }
      return { ok: true, msg: '全部完成：输出为 [1, 2, 3, 5, 8]，数组已按升序排列。' }
    }
  }
}

const startTask = (id) => {
  if (taskActive.value) {
    if (typeof id === 'string' && id !== taskId.value) switchTask(id)
    return
  }
  const nextId = typeof id === 'string' && TASK_DEFS[id] ? id : taskId.value || 'bubble'
  taskId.value = nextId
  taskActive.value = true
  taskStep.value = 0
  taskDone.value = false
  taskDemoOpen.value = false
  activeExampleIdx.value = -1
  exampleModified.value = false
  predict.value = null
  taskMsg.value = hasBlocks.value
    ? '画布上已有积木：可点「✅ 检查步骤」继续；需要帮助时点「💡 提示」或「👀 查看示例步骤」。'
    : activeTask.value.startHint
  taskMsgKind.value = 'info'
  toolboxHint.value = activeTask.value.goalHint
  nextTick(() => setTimeout(syncTaskFocus, 60))
  saveStateSoon()
}

const switchTask = (id) => {
  if (!TASK_DEFS[id] || id === taskId.value) return
  if (!taskActive.value) {
    startTask(id)
    return
  }
  if (hasBlocks.value) {
    const ok = window.confirm('切换练习会清空当前画布，继续吗？')
    if (!ok) return
  }
  resetCodeFocus()
  taskId.value = id
  taskStep.value = 0
  taskDone.value = false
  taskDemoOpen.value = false
  activeExampleIdx.value = -1
  exampleModified.value = false
  predict.value = null
  if (ws) {
    ws.clear()
    regen()
  }
  runResult.value = null
  resultStale.value = false
  taskCopied.value = false
  taskMsg.value = `已切换到「${activeTask.value.title}」：按 ${activeTask.value.total} 个步骤完成练习。`
  taskMsgKind.value = 'info'
  toolboxHint.value = activeTask.value.goalHint
  scheduleFit()
  nextTick(() => setTimeout(syncTaskFocus, 60))
  saveStateSoon()
}

const exitTask = () => {
  taskActive.value = false
  taskDone.value = false
  taskMsg.value = ''
  taskDemoOpen.value = false
  toolboxRows().forEach((r) => r.classList.remove('pb-task-focus', 'pb-clue'))
  toolboxHint.value = '已切换到自由搭建模式，可以自由拖拽积木。'
  saveStateSoon()
}

const restartTask = () => {
  if (!ws) return
  resetCodeFocus()
  ws.clear()
  regen()
  runResult.value = null
  resultStale.value = false
  taskStep.value = 0
  taskDone.value = false
  activeExampleIdx.value = -1
  exampleModified.value = false
  predict.value = null
  taskMsg.value = activeTask.value.resetMsg
  taskMsgKind.value = 'info'
  toolboxHint.value = taskSteps.value[0].tip
  scheduleFit()
  nextTick(() => setTimeout(syncTaskFocus, 60))
  saveStateSoon()
}

const checkTaskStep = () => {
  if (!ws || taskDone.value) return
  // 最后一步自动执行一次，检查最终输出
  if (taskStep.value === taskSteps.value.length - 1) {
    const hasPrint = ws.getAllBlocks(false).some((b) => b.type === 'pb_print')
    if (hasPrint && (resultStale.value || !taskOutputOk())) run()
  }
  const res = validateTask()
  taskMsg.value = res.msg
  taskMsgKind.value = res.ok ? 'ok' : 'warn'
  if (!res.ok) return
  if (taskStep.value >= taskSteps.value.length - 1) {
    taskDone.value = true
    toolboxHint.value = activeTask.value.doneHelp
    toolboxRows().forEach((r) => r.classList.remove('pb-task-focus', 'pb-clue'))
    saveStateSoon()
    return
  }
  taskStep.value += 1
  taskMsg.value = `✅ ${res.msg} 进入第 ${taskStep.value + 1} 步。`
  toolboxHint.value = taskCurrent.value.tip
  nextTick(() => setTimeout(syncTaskFocus, 60))
  saveStateSoon()
}

const giveTaskClue = () => {
  const res = validateTask()
  taskMsg.value = res.ok
    ? `✅ ${res.msg} 现在可点「${taskStep.value === taskSteps.value.length - 1 ? '▶ 运行并检查' : '✅ 检查步骤'}」完成本步。`
    : `💡 提示：${res.msg}`
  taskMsgKind.value = res.ok ? 'ok' : 'warn'
  const focus = taskFocus.value[taskStep.value] || []
  if (focus.length) pulseTaskCategory(focus[focus.length - 1])
}

const copyTaskSummary = async () => {
  const text = taskSummaryText.value
  let ok = false
  try {
    await navigator.clipboard.writeText(text)
    ok = true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      ok = document.execCommand('copy')
      ta.remove()
    } catch {
      ok = false
    }
  }
  if (ok) {
    taskCopied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      taskCopied.value = false
    }, 2200)
  }
}

const onRegenSoon = () => {
  clearTimeout(regenTimer)
  regenTimer = setTimeout(regen, 250)
}

// 点开左边某个分类时，在画布下方显示这个分类的作用说明
const onWorkspaceEvent = (e) => {
  if (e.type === Blockly.Events.TOOLBOX_ITEM_SELECT) {
    toolboxHint.value = TOOLBOX_HINTS[e.newItem] || DEFAULT_TOOLBOX_HINT
    return
  }
  // 移动画布、缩放、点选这些界面事件不改变积木代码，没必要反复重新生成
  if (e.isUiEvent) return
  if (inspectStatus.value) {
    inspectStatus.value = ''
    inspectItems.value = []
  }
  if (runResult.value) resultStale.value = true
  onRegenSoon()
}

const applyTheme = () => {
  ws?.setTheme(builderTheme(currentMode()))
}

// 把画布缩放到刚好能看见全部积木（加载示例 / 画布尺寸变化后调用，避免积木跑到视野外）
const fitView = () => {
  if (!ws || !ws.getAllBlocks(false).length) return
  try {
    ws.zoomToFit()
    // zoomToFit 刚好撑满视口，滚动条一出现就会盖住底部/右侧积木——再往里收一点，留出呼吸感
    ws.setScale(ws.getScale() * 0.92)
    ws.scrollCenter()
  } catch {
    /* 画布还没就绪时忽略 */
  }
}
const scheduleFit = () => {
  clearTimeout(fitTimer)
  fitTimer = setTimeout(fitView, 80)
}

// ===== 本地自动保存：只存在这台电脑的浏览器里，不上传 =====
const saveStateNow = () => {
  if (!hydrated || !ws) return
  clearTimeout(autosaveTimer)
  try {
    localStorage.setItem(
      AUTOSAVE_KEY,
      JSON.stringify({
        v: 1,
        state: Blockly.serialization.workspaces.save(ws),
        taskActive: taskActive.value,
        taskId: taskId.value,
        taskStep: taskStep.value,
        taskDone: taskDone.value,
        activeExampleIdx: activeExampleIdx.value,
        exampleModified: exampleModified.value,
        savedAt: Date.now(),
      }),
    )
  } catch {
    /* 浏览器禁用了本地存储就安静跳过 */
  }
}

const saveStateSoon = () => {
  if (!hydrated || !ws) return
  clearTimeout(autosaveTimer)
  autosaveTimer = setTimeout(saveStateNow, 350)
}

// ===== 预测 / 示例步骤弹窗 =====
const closePredict = () => {
  predict.value = null
}

const pickPredict = (i) => {
  const p = predict.value
  if (!p || p.picked != null) return
  predict.value = { ...p, picked: i }
}

const predictOptClass = (i) => {
  const p = predict.value
  if (!p || p.picked == null) return {}
  return {
    'is-picked': p.picked === i,
    'is-right': i === p.answer,
    'is-wrong': p.picked === i && i !== p.answer,
  }
}

const runFromPredict = () => {
  predict.value = null
  run()
}

const applyExampleModify = () => {
  const ex = activeExample.value
  if (!ex?.modify || !ws || exampleModified.value) return
  try {
    ex.modify.run(ws)
    exampleModified.value = true
    runResult.value = null
    resultStale.value = false
    resetCodeFocus()
    regen()
    toolboxHint.value = ex.modify.tip
    scheduleFit()
    saveStateSoon()
  } catch (e) {
    runResult.value = { ok: false, logs: [], error: `修改示例失败：${e?.message ?? e}` }
  }
}

const onKeydown = (e) => {
  if (e.key !== 'Escape') return
  if (taskDemoOpen.value) {
    taskDemoOpen.value = false
    return
  }
  if (predict.value) predict.value = null
}

onMounted(() => {
  ws = Blockly.inject(wsDiv.value, {
    toolbox: buildToolbox(),
    theme: builderTheme(currentMode()),
    renderer: 'zelos', // 圆润厚实的 Scratch 风格积木
    // 用本地打包的图标资源，别去拉 Blockly 官方远程 sprites（国内经常加载失败，变成一串破图绿蓝块）
    media: `${import.meta.env.BASE_URL}blockly-media/`,
    // 默认的灰色缩放/垃圾桶控件不用了，换成右下角我们自己做的奶油风小按钮
    zoom: { controls: false, wheel: true, startScale: 0.9, minScale: 0.35, maxScale: 1.6 },
    move: { scrollbars: false, drag: true, wheel: true },
    trashcan: false,
    grid: {
      spacing: 24,
      length: 2,
      colour: currentMode() === 'dark' ? '#3A302B' : '#EADBCB',
      snap: true,
    },
  })
  hydrated = false
  let restored = false
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      if (saved && saved.state) {
        Blockly.serialization.workspaces.load(saved.state, ws)
        restored = true
        taskId.value = TASK_DEFS[saved.taskId] ? saved.taskId : 'bubble'
        taskActive.value = Boolean(saved.taskActive)
        const maxStep = Math.max(0, activeTask.value.total - 1)
        taskStep.value = Math.max(0, Math.min(maxStep, Number(saved.taskStep) || 0))
        taskDone.value = Boolean(saved.taskDone)
        activeExampleIdx.value =
          Number.isInteger(saved.activeExampleIdx) &&
          saved.activeExampleIdx >= 0 &&
          saved.activeExampleIdx < EXAMPLES.length
            ? saved.activeExampleIdx
            : -1
        exampleModified.value = Boolean(saved.exampleModified)
        if (taskActive.value && taskDone.value && !ws.getAllBlocks(false).length) {
          // 兼容旧存档：已完成但画布被清空的练习不应再显示完成页
          taskDone.value = false
          taskStep.value = 0
          taskMsg.value = activeTask.value.startHint
          taskMsgKind.value = 'info'
        }
      }
    }
  } catch {
    restored = false
  }
  ws.addChangeListener(onWorkspaceEvent)
  const el = wsDiv.value
  el.addEventListener('pointerover', onWsPointerOver, true)
  el.addEventListener('pointerout', onWsPointerOut, true)
  el.addEventListener('click', onWsClick, true)
  window.addEventListener('keydown', onKeydown)
  resizeObserver = new ResizeObserver(() => {
    if (!ws) return
    Blockly.svgResize(ws)
    // 窗口/布局尺寸变化（含桌面↔窄屏切换）后把积木重新拉回视野，别让它们漂到看不见的地方
    if (ws.getAllBlocks(false).length) scheduleFit()
  })
  resizeObserver.observe(wsDiv.value)
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', applyTheme)
  applyTheme()
  hydrated = true
  regen()
  loadPythonGenerator()
    .then(() => {
      if (ws) pythonCode.value = generatePythonCode(ws)
    })
    .catch(() => {
      /* Python 对照加载失败不影响 JS 代码与运行 */
    })
  if (restored && ws.getAllBlocks(false).length) {
    const taskName = activeTask.value.title
    toolboxHint.value = taskActive.value
      ? taskDone.value
        ? `💾 上次的「${taskName}」已完成，可以「重新练习」或去自由搭建。`
        : `💾 已恢复上次未完成的「${taskName}」，继续。`
      : '💾 已恢复上次未完成的积木。'
    scheduleFit()
  }
  if (restored && taskActive.value && !taskDone.value) {
    nextTick(() => setTimeout(syncTaskFocus, 80))
  }
})

onBeforeUnmount(() => {
  saveStateNow()
  clearTimeout(regenTimer)
  clearTimeout(fitTimer)
  clearTimeout(undoTimer)
  clearTimeout(codeNoticeTimer)
  clearTimeout(traceTimer)
  clearTimeout(taskClueTimer)
  clearTimeout(autosaveTimer)
  clearTimeout(copyTimer)
  const el = wsDiv.value
  el?.removeEventListener('pointerover', onWsPointerOver, true)
  el?.removeEventListener('pointerout', onWsPointerOut, true)
  el?.removeEventListener('click', onWsClick, true)
  window.removeEventListener('keydown', onKeydown)
  mediaQuery?.removeEventListener('change', applyTheme)
  resizeObserver?.disconnect()
  ws?.dispose()
  ws = null
})

watch(theme, applyTheme)

const clearUndo = () => {
  clearTimeout(undoTimer)
  undoState.value = null
  undoTip.value = false
}

const loadExample = (idx) => {
  const ex = EXAMPLES[idx]
  if (!ex || !ws) return
  try {
    clearUndo()
    resetCodeFocus()
    ws.clear()
    ex.build(ws)
    activeExampleIdx.value = idx
    exampleModified.value = false
    predict.value = ex.predict ? { ...ex.predict, picked: null } : null
    toolboxHint.value = ex.hint || DEFAULT_TOOLBOX_HINT
    regen()
    runResult.value = null
    resultStale.value = false
    scheduleFit()
  } catch (e) {
    runResult.value = { ok: false, logs: [], error: `示例加载失败：${e?.message ?? e}` }
  }
}

const clearCanvas = () => {
  if (!ws) return
  const hadBlocks = ws.getAllBlocks(false).length > 0
  if (hadBlocks) {
    // 先记住清空前的积木，误点「清空」时还能一键撤销
    try {
      undoState.value = { state: Blockly.serialization.workspaces.save(ws), hint: toolboxHint.value }
      undoTip.value = true
      clearTimeout(undoTimer)
      undoTimer = setTimeout(() => {
        undoTip.value = false
        undoState.value = null
      }, 8000)
    } catch {
      undoState.value = null
    }
  }
  ws.clear()
  resetCodeFocus()
  activeExampleIdx.value = -1
  exampleModified.value = false
  predict.value = null
  taskDemoOpen.value = false
  toolboxHint.value = DEFAULT_TOOLBOX_HINT
  if (taskActive.value) {
    // 分步练习里清空画布后，之前完成的步骤已不存在，回到第 1 步重新开始
    taskStep.value = 0
    taskDone.value = false
    taskCopied.value = false
    taskMsg.value = '画布已清空：请从第 1 步重新开始练习。'
    taskMsgKind.value = 'info'
    toolboxHint.value = taskSteps.value[0]?.tip || activeTask.value.goalHint
    nextTick(() => setTimeout(syncTaskFocus, 60))
  }
  regen()
  runResult.value = null
  resultStale.value = false
}

const undoClear = () => {
  const saved = undoState.value
  if (!ws || !saved) return
  try {
    clearUndo()
    resetCodeFocus()
    ws.clear()
    Blockly.serialization.workspaces.load(saved.state, ws)
    toolboxHint.value = saved.hint || DEFAULT_TOOLBOX_HINT
    if (taskActive.value && hasBlocks.value) {
      taskMsg.value = '已撤销清空，积木已恢复。'
      taskMsgKind.value = 'info'
    }
    regen()
    runResult.value = null
    resultStale.value = false
    scheduleFit()
  } catch {
    clearUndo()
  }
}

// 画布右下角自带的缩放小按钮：dir=1 放大，dir=-1 缩小
const zoomCanvas = (dir) => {
  if (!ws) return
  try {
    ws.zoomCenter(dir)
  } catch {
    /* 画布还没就绪时忽略 */
  }
}

const run = () => {
  if (!jsCode.value) {
    inspectStatus.value = ''
    inspectItems.value = []
    runResult.value = {
      ok: false,
      logs: [],
      error: '画布为空：从左侧积木面板拖入积木，或点击上方「📚 示例」加载一个完整算法。',
    }
    resultStale.value = false
    revealResultOnNarrow()
    return
  }
  // 运行前先做静态检查：空输入格、未定义函数、参数不匹配、重复参数、疑似死循环
  const issues = ws ? inspectWorkspace(ws) : []
  if (issues.length) {
    inspectItems.value = issues
    inspectStatus.value = 'issues'
    stopTraceTimer()
    traceSteps.value = []
    traceIndex.value = -1
    traceTruncated.value = false
    runResult.value = {
      ok: false,
      logs: [],
      error: `运行前检查发现 ${issues.length} 个问题：已定位到第 1 个，请先修复右侧列表中的问题再运行。`,
      errorBlockId: issues[0].blockId || '',
      inspectBlocked: true,
    }
    resultStale.value = false
    if (issues[0].blockId) {
      locateBlockById(issues[0].blockId)
      markErrorBlock(issues[0].blockId)
    }
    revealResultOnNarrow()
    return
  }
  inspectStatus.value = ''
  inspectItems.value = []
  markErrorBlock('')
  let tracedCode = ''
  let genError = ''
  try {
    tracedCode = ws ? generateTracedCode(ws) : ''
  } catch (e) {
    genError = e?.message || String(e)
    tracedCode = ''
  }
  if (!tracedCode) {
    stopTraceTimer()
    traceSteps.value = []
    traceIndex.value = -1
    traceTruncated.value = false
    runResult.value = {
      ok: false,
      logs: [],
      error: `生成执行代码失败：${genError || '请检查积木结构后重试。'}`,
    }
    resultStale.value = false
    revealResultOnNarrow()
    return
  }
  const res = runGenerated(tracedCode, { trace: true })
  stopTraceTimer()
  traceSteps.value = res.steps || []
  traceIndex.value = -1
  traceTruncated.value = Boolean(res.traceTruncated)
  runResult.value = res.ok
    ? { ok: true, logs: res.logs, error: '', errorBlockId: '' }
    : {
        ok: false,
        logs: res.logs,
        error: res.friendly || res.error || '运行出现错误，请检查是否有空着的输入格或写错的变量名。',
        rawError: res.error,
        errorBlockId: res.errorBlockId || '',
      }
  if (!res.ok && res.errorBlockId) {
    const found = locateBlockById(res.errorBlockId, { center: window.innerWidth > 980 })
    if (found) markErrorBlock(res.errorBlockId)
  }
  resultStale.value = false
  revealResultOnNarrow()
}

// 窄屏单栏时结果在画布和代码下面，运行后自动滚过去显示结果
const revealResultOnNarrow = () => {
  if (window.innerWidth > 980) return
  nextTick(() => {
    const el = resultCard.value
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.top < 0 || r.bottom > window.innerHeight) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  })
}

const revealTraceOnNarrow = () => {
  if (window.innerWidth > 980) return
  nextTick(() => {
    const el = document.querySelector('.tracebox')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}
</script>

<template>
  <div class="builder" :class="{ 'builder--task': taskActive && !taskDone }">
    <header class="builder__bar">
      <button
        class="builder__back"
        type="button"
        aria-label="返回入口"
        title="返回入口，切换复习 / 积木"
        @click="router.push('/welcome')"
      >
        ←
      </button>
      <div class="builder__brand">
        <div class="builder__title">🧩 积木编程</div>
        <div class="builder__sub">拖拽积木，构建并验证算法</div>
      </div>
      <div class="builder__spacer"></div>
      <div v-if="!taskActive" class="builder__examples">
        <span class="builder__examplesLabel">📚 示例</span>
        <button v-for="(ex, i) in EXAMPLES" :key="ex.name" class="btn2" type="button" @click="loadExample(i)">
          {{ ex.name }}
        </button>
      </div>
      <button class="btn2" type="button" :disabled="!hasBlocks" @click="fitView">✨ 适应画布</button>
      <button class="btn2" type="button" @click="clearCanvas">🧹 清空</button>
      <button class="builder__run" type="button" @click="run">▶ 运行</button>
    </header>

    <!-- 分步练习：逐步引入新概念，可切换练习或随时退出回自由搭建 -->
    <section v-if="taskActive" class="taskbar" :aria-label="activeTask.title">
      <div class="taskbar__tabs" role="tablist" aria-label="选择分步练习">
        <span class="taskbar__tabsLabel">练习</span>
        <button
          v-for="(def, id) in TASK_DEFS"
          :key="id"
          class="tasktab"
          :class="{ 'is-on': taskId === id }"
          type="button"
          role="tab"
          :aria-selected="taskId === id"
          @click="switchTask(id)"
        >
          {{ def.emoji }} {{ def.tab }}
        </button>
      </div>
      <template v-if="!taskDone">
        <div class="taskbar__main">
          <div class="taskbar__left">
            <div class="taskbar__head">
              <span class="taskbar__emoji" aria-hidden="true">{{ activeTask.emoji }}</span>
              <span class="taskbar__title">{{ activeTask.title }}</span>
              <span class="taskbar__progress">第 {{ taskStep + 1 }} / {{ taskSteps.length }} 步</span>
              <span class="taskbar__new">新概念：{{ taskCurrent.newBlock }}</span>
            </div>
            <div class="taskbar__steptitle">{{ taskCurrent.title }}</div>
            <div class="taskbar__tip">{{ taskCurrent.tip }}</div>
          </div>
          <div class="taskbar__actions">
            <button class="taskbtn taskbtn--primary" type="button" @click="checkTaskStep">
              {{ taskStep === taskSteps.length - 1 ? '▶ 运行并检查' : '✅ 检查步骤' }}
            </button>
            <button
              class="taskbtn"
              type="button"
              title="只给出当前步骤的提示，不直接修改画布"
              @click="giveTaskClue"
            >
              💡 提示
            </button>
            <button
              class="taskbtn"
              type="button"
              title="查看当前步骤的积木结构示意，不修改画布"
              @click="taskDemoOpen = true"
            >
              👀 查看示例步骤
            </button>
            <button class="taskbtn taskbtn--ghost" type="button" @click="exitTask">退出练习</button>
          </div>
        </div>
        <div v-if="taskMsg" class="taskbar__msg" :class="`taskbar__msg--${taskMsgKind}`" role="status">
          {{ taskMsg }}
        </div>
        <div class="taskbar__dots" aria-hidden="true">
          <span
            v-for="(s, i) in taskSteps"
            :key="s.key"
            class="taskbar__dot"
            :class="{ 'is-done': i < taskStep, 'is-now': i === taskStep }"
          ></span>
        </div>
      </template>
      <div v-else class="taskbar__done">
        <div class="taskbar__doneTitle">{{ activeTask.doneTitle }}</div>
        <div class="taskbar__doneSub">
          {{ activeTask.doneSub }}
        </div>
        <div class="taskbar__actions">
          <button class="taskbtn taskbtn--primary" type="button" @click="restartTask">🔄 重新练习</button>
          <button class="taskbtn" type="button" @click="exitTask">自由搭建 →</button>
          <button class="taskbtn" type="button" @click="copyTaskSummary">
            {{ taskCopied ? '✅ 已复制，可粘贴发送' : '📋 复制学习小结' }}
          </button>
        </div>
        <details class="taskbar__summary">
          <summary>📝 查看学习小结（也可手动复制）</summary>
          <p>{{ taskSummaryText }}</p>
        </details>
      </div>
    </section>

    <div class="builder__main">
      <div class="builder__wscol">
        <div class="builder__wsbox">
          <div ref="wsDiv" class="builder__ws"></div>
          <div v-if="!hasBlocks" class="builder__emptyhint">
            <div class="builder__emptyhintCard">
              <div class="builder__emptyhintEmoji">🧸</div>
              <div class="builder__emptyhintTitle">
                {{ taskActive ? activeTask.emptyTitle : '从左侧积木面板拖拽积木到画布' }}
              </div>
              <div class="builder__emptyhintSub">
                {{
                  taskActive
                    ? '需要帮助时点上方「👀 查看示例步骤」，查看当前步骤的结构示意'
                    : '或点击上方「📚 示例」加载一个完整算法'
                }}
              </div>
            </div>
          </div>
          <div class="builder__zoombar" role="group" aria-label="画布缩放">
            <button
              class="zoombtn"
              type="button"
              title="缩小画布"
              aria-label="缩小画布"
              @click="zoomCanvas(-1)"
            >
              −
            </button>
            <button
              class="zoombtn"
              type="button"
              title="放大画布"
              aria-label="放大画布"
              @click="zoomCanvas(1)"
            >
              +
            </button>
            <button
              class="zoombtn zoombtn--fit"
              type="button"
              title="适应画布：把积木拉回视野"
              aria-label="适应画布"
              :disabled="!hasBlocks"
              @click="fitView"
            >
              🎯
            </button>
          </div>
          <transition name="undo">
            <div v-if="undoTip" class="builder__undo" role="status">
              <span>🧹 画布已清空</span>
              <button class="builder__undobtn" type="button" @click="undoClear">↩ 撤销</button>
            </div>
          </transition>
          <!-- 遮住积木看代码小测：半透明毛玻璃盖住画布，小朋友看右边代码猜积木 -->
          <div v-if="hideBlocks" class="blockmask">
            <div class="blockmask__card">
              <div class="blockmask__emoji" aria-hidden="true">🙈</div>
              <div class="blockmask__title">积木已遮住</div>
              <div class="blockmask__sub">看着右边代码，猜猜左边用了哪些积木？</div>
              <button class="taskbtn taskbtn--primary" type="button" @click="hideBlocks = false">
                👀 揭晓积木
              </button>
            </div>
          </div>
        </div>
        <div class="builder__hint" aria-live="polite">
          <span class="builder__hintIcon">💡</span>
          <span class="builder__hintText">{{ toolboxHint }}</span>
          <span class="builder__saved" title="积木会自动保存在这台电脑的浏览器里，不会上传">💾 自动保存</span>
          <div class="modeswitch" role="tablist" aria-label="积木模式">
            <button
              class="modeswitch__btn"
              :class="{ 'is-on': taskActive }"
              type="button"
              role="tab"
              :aria-selected="taskActive"
              @click="startTask"
            >
              🎯 分步练习
            </button>
            <button
              class="modeswitch__btn"
              :class="{ 'is-on': !taskActive }"
              type="button"
              role="tab"
              :aria-selected="!taskActive"
              @click="exitTask"
            >
              🧱 自由搭建
            </button>
          </div>
        </div>
      </div>

      <aside class="builder__panel">
        <section class="panelcard panelcard--code">
          <div class="panelcard__head panelcard__head--code">
            <div class="panelcard__title">📝 代码对照</div>
            <div class="codetools">
              <button
                class="codetool"
                :class="{ 'is-on': hideCode }"
                type="button"
                title="遮住代码，只看左边积木猜代码"
                @click="toggleHideCode"
              >
                {{ hideCode ? '👀 看代码' : '🙈 遮代码' }}
              </button>
              <button
                class="codetool"
                :class="{ 'is-on': hideBlocks }"
                type="button"
                title="遮住积木，只看右边代码猜积木"
                @click="toggleHideBlocks"
              >
                {{ hideBlocks ? '👀 看积木' : '🧱 遮积木' }}
              </button>
            </div>
          </div>
          <div v-if="codeNotice" class="codehint codehint--warn" role="status">{{ codeNotice }}</div>
          <div v-else-if="codeLang === 'python'" class="codehint codehint--readonly">
            🐍 Python 为只读对照，不参与运行；点击「▶ 运行」始终执行 JavaScript 版本。
          </div>
          <div v-else-if="hasBlocks && !hideCode" class="codehint">
            🔗 点一行代码或一个积木，两边互相对应高亮
          </div>
          <div class="codewrap">
            <CodeBlock
              v-model:lang="codeLang"
              :code="codeView"
              interactive
              :highlight-lines="activeCodeLines"
              @line-click="onCodeClick"
              @line-hover="onCodeHover"
            />
            <div v-if="hideCode" class="codemask">
              <div class="codemask__emoji" aria-hidden="true">🙈</div>
              <div class="codemask__title">代码已遮住</div>
              <div class="codemask__sub">根据左侧积木，写出这段算法对应的代码</div>
              <button class="taskbtn taskbtn--primary" type="button" @click="hideCode = false">
                👀 揭晓代码
              </button>
            </div>
          </div>
        </section>

        <section
          v-if="inspectStatus"
          class="panelcard panelcard--inspect"
          :class="{ 'panelcard--inspectOk': inspectStatus === 'ok' }"
          aria-label="运行前检查"
        >
          <div class="panelcard__head">
            <div class="panelcard__title">
              🔎 运行前检查
              <span v-if="inspectStatus === 'issues'" class="inspect__count"
                >{{ inspectItems.length }} 个问题</span
              >
            </div>
            <button class="codetool" type="button" @click="dismissInspect">收起</button>
          </div>
          <p v-if="inspectStatus === 'ok'" class="inspect__pass">
            ✅ 运行前检查通过：没有发现空输入格、未定义函数或疑似死循环。
          </p>
          <template v-else>
            <p class="inspect__lead">先修复下面的结构问题，再运行程序：</p>
            <div class="inspectlist">
              <button
                v-for="(item, i) in inspectItems"
                :key="i"
                class="inspectitem"
                type="button"
                :title="item.message"
                @click="locateBlockById(item.blockId)"
              >
                <span class="inspectitem__no">{{ i + 1 }}</span>
                <span class="inspectitem__msg">{{ item.message }}</span>
                <span class="inspectitem__go">定位 →</span>
              </button>
            </div>
          </template>
        </section>

        <section
          ref="resultCard"
          class="panelcard panelcard--result"
          :class="{ 'panelcard--traced': traceActive }"
        >
          <div class="panelcard__head">
            <div class="panelcard__title">🍭 运行结果</div>
            <div class="resulttools">
              <button
                class="codetool"
                type="button"
                title="运行前检查：空输入格、未定义函数、重复参数、疑似死循环"
                @click="runInspect"
              >
                🔎 检查
              </button>
              <button
                v-if="activeExample?.modify"
                class="codetool"
                type="button"
                :disabled="exampleModified"
                @click="applyExampleModify"
              >
                {{
                  exampleModified
                    ? runResult?.ok && !resultStale
                      ? '✅ 已修改，结果已更新'
                      : '🔧 已修改，点击运行'
                    : activeExample.modify.label
                }}
              </button>
              <button
                v-if="runResult?.ok && traceSteps.length && !traceActive"
                class="codetool codetool--trace"
                type="button"
                @click="toggleTracePlay"
              >
                🐢 慢放看过程
              </button>
              <span v-if="runResult && resultStale" class="panelstale"
                >🔄 积木已修改，请重新运行刷新结果</span
              >
            </div>
          </div>
          <div v-if="!runResult" class="panelhint">尚未运行，点击右上角「▶ 运行」查看输出。</div>
          <div v-else-if="runResult.error" class="panelerror">
            <div class="panelerror__text">{{ runResult.error }}</div>
            <button
              v-if="runResult.errorBlockId"
              class="taskbtn taskbtn--small panelerror__locate"
              type="button"
              @click="locateBlockById(runResult.errorBlockId)"
            >
              🎯 定位出错积木
            </button>
          </div>
          <template v-else>
            <pre
              class="panelout"
            ><code>{{ runResult.logs.length ? runResult.logs.join('\n') : '（✨ 运行成功，没有输出内容）' }}</code></pre>
            <div v-if="traceActive" class="tracebox">
              <div class="tracebox__head">
                <span class="tracebox__title"
                  >🐢 执行过程：第 {{ traceIndex + 1 }} / {{ traceTotal }} 步</span
                >
                <div class="tracebox__btns">
                  <button class="tracebtn" type="button" @click="toggleTracePlay">
                    {{ tracePlaying ? '⏸ 暂停' : traceIndex >= traceTotal - 1 ? '▶ 再看一遍' : '▶ 继续' }}
                  </button>
                  <button
                    class="tracebtn"
                    type="button"
                    :disabled="traceIndex >= traceTotal - 1"
                    @click="nextTraceStep"
                  >
                    ⏭ 下一步
                  </button>
                  <button class="tracebtn tracebtn--ghost" type="button" @click="stopTrace">✖ 收起</button>
                </div>
              </div>
              <div class="tracebox__now">
                <span class="tracebox__dot" aria-hidden="true"></span>
                <span>{{ describeTraceStep }}</span>
              </div>
              <div v-if="traceFrames.length" class="tracebox__stack">
                <div class="tracebox__stackTitle">调用栈（外层 → 当前函数）</div>
                <div class="tracesframeList">
                  <div
                    v-for="(frame, i) in traceFrames"
                    :key="i"
                    class="traceframe"
                    :class="{ 'is-top': i === traceFrames.length - 1 }"
                  >
                    <span class="traceframe__name">{{ frame.name }}</span>
                    <span class="traceframe__params">({{ formatTraceParams(frame.params) }})</span>
                  </div>
                </div>
              </div>
              <div class="tracebox__vars">
                <div
                  v-for="v in traceVarEntries"
                  :key="v.key"
                  class="tracevar"
                  :class="{ 'is-changed': v.changed }"
                >
                  <span class="tracevar__name">{{ v.key }}</span>
                  <span class="tracevar__val">{{ v.text }}</span>
                </div>
              </div>
              <div v-if="traceTruncated" class="tracebox__tip">
                过程较长，仅展示前 {{ traceSteps.length }} 步。
              </div>
              <div class="tracebox__tip">变量值会随执行步骤更新，高亮表示这一步发生了变化。</div>
            </div>
          </template>
        </section>

        <section v-if="activeSkills.length && !traceActive" class="panelcard panelcard--growth">
          <div class="panelcard__head">
            <div class="panelcard__title">🌱 今天学会了</div>
            <span v-if="runResult?.ok" class="growth__done">✨ 运行成功</span>
          </div>
          <div class="growth__badges">
            <span v-for="s in activeSkills" :key="s.key" class="growth__badge" :title="s.tip">
              {{ s.emoji }} {{ s.label }}
            </span>
          </div>
          <p class="growth__say">{{ growthMessage }}</p>
        </section>

        <details v-if="!traceActive" class="panelcard panelcard--muted panelcard--howto">
          <summary class="howto__summary">
            <span>💡 使用说明</span>
            <span class="howto__more">点开查看提示</span>
          </summary>
          <ul class="paneltips">
            <li>
              左侧按「循环 / 条件判断 / 变量 / 数组 / 算术运算 / 比较与逻辑 / 函数 /
              输出」分类，拖入积木即可查看对应说明
            </li>
            <li>
              点底部「🎯 分步练习」可切换「冒泡排序（5 步）」或「函数（4 步）」；函数练习会走完 定义函数 →
              参数 → 返回值 → 调用输出，自由搭建点「🧱 自由搭建」
            </li>
            <li>点击「📚 示例」加载完整算法，先预测输出，再运行对照；也可点「🔧 修改数据」观察输入变化</li>
            <li>
              代码面板支持 JavaScript / Python 对照并复制当前语言代码；Python 只读不运行，运行始终执行
              JavaScript 版本
            </li>
            <li>
              点「🔎
              检查」或直接运行会做运行前检查（空输入格、未定义函数、参数不匹配、重复参数、疑似死循环）；报错会定位并高亮出错积木
            </li>
            <li>
              运行后点「🐢
              慢放看过程」，可逐块查看执行顺序、对应代码行、变量值，以及函数的调用栈、参数和返回值
            </li>
            <li>画布可拖动空白处平移、滚轮缩放；积木偏离视野时点「✨ 适应画布」</li>
            <li>积木会自动保存在当前浏览器，刷新或离开后仍可继续编辑</li>
          </ul>
          <div class="glossary">
            <div class="glossary__title">🧠 术语卡：术语 ↔ JS / Python 关键字 ↔ 一句话解释</div>
            <div class="glossary__list">
              <div class="glossary__row">
                <span class="glossary__term">变量</span>
                <span class="glossary__kw"><code>JS: let / const</code><code>Python: 名字 = 值</code></span>
                <span class="glossary__desc">给数据起个名字保存起来，之后可以读取或重新赋值。</span>
              </div>
              <div class="glossary__row">
                <span class="glossary__term">循环</span>
                <span class="glossary__kw"><code>JS: for / while</code><code>Python: for / while</code></span>
                <span class="glossary__desc">重复执行一段语句，直到次数用尽或条件不再成立。</span>
              </div>
              <div class="glossary__row">
                <span class="glossary__term">条件判断</span>
                <span class="glossary__kw"
                  ><code>JS: if / else</code><code>Python: if / elif / else</code></span
                >
                <span class="glossary__desc">条件成立时执行「那么」分支，否则执行「否则」分支。</span>
              </div>
              <div class="glossary__row">
                <span class="glossary__term">函数</span>
                <span class="glossary__kw"
                  ><code>JS: function 名字(参数) { }</code><code>Python: def 名字(参数):</code></span
                >
                <span class="glossary__desc"
                  >把一段逻辑封装成可复用的规则；定义函数只是写下规则，调用时才会执行。</span
                >
              </div>
              <div class="glossary__row">
                <span class="glossary__term">参数</span>
                <span class="glossary__kw"
                  ><code>JS: function 求和(a, b)</code><code>Python: def 求和(a, b):</code></span
                >
                <span class="glossary__desc">函数接收输入数据的变量，调用时按顺序把实参传进来。</span>
              </div>
              <div class="glossary__row">
                <span class="glossary__term">返回值</span>
                <span class="glossary__kw"><code>JS: return 结果</code><code>Python: return 结果</code></span>
                <span class="glossary__desc"
                  >函数运行结束后交回给调用者的结果，可以被其他表达式继续使用。</span
                >
              </div>
              <div class="glossary__row">
                <span class="glossary__term">数组与下标</span>
                <span class="glossary__kw"><code>JS: 数组[下标]</code><code>Python: 列表[下标]</code></span>
                <span class="glossary__desc">按位置存放多个数据；两种语言的下标都从 0 开始。</span>
              </div>
              <div class="glossary__row">
                <span class="glossary__term">调用栈</span>
                <span class="glossary__kw"><code>JS / Python 调试器概念</code></span>
                <span class="glossary__desc"
                  >记录函数一层层调用关系的列表；慢放面板会显示当前帧、参数和返回值。</span
                >
              </div>
            </div>
          </div>
        </details>
      </aside>
    </div>

    <!-- 预测：载入示例后的运行结果预测 -->
    <div
      v-if="predict"
      class="guide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="predict-title"
      @click.self="closePredict"
    >
      <div class="guide__card">
        <div class="guide__emoji" aria-hidden="true">🔮</div>
        <div id="predict-title" class="guide__title">先预测，再运行</div>
        <p class="guide__q">{{ predict.q }}</p>
        <div class="guide__opts">
          <button
            v-for="(opt, i) in predict.options"
            :key="i"
            class="guide__opt"
            :class="predictOptClass(i)"
            type="button"
            :disabled="predict.picked != null"
            @click="pickPredict(i)"
          >
            {{ opt }}
          </button>
        </div>
        <div
          v-if="predict.picked != null"
          class="guide__result"
          :class="{ 'is-ok': predict.picked === predict.answer }"
        >
          {{ predict.picked === predict.answer ? '🎉 预测正确！' : '💡 解析：' }}
          {{ predict.explain }}
        </div>
        <div class="guide__actions">
          <button
            v-if="predict.picked != null"
            class="taskbtn taskbtn--primary"
            type="button"
            @click="runFromPredict"
          >
            ▶ 运行验证
          </button>
          <button v-else class="taskbtn" type="button" @click="closePredict">先跳过，直接运行</button>
          <button
            v-if="predict.picked != null"
            class="taskbtn taskbtn--ghost"
            type="button"
            @click="closePredict"
          >
            我自己运行
          </button>
        </div>
      </div>
    </div>

    <!-- 分步练习：查看当前步骤的静态结构示意（不改画布） -->
    <div
      v-if="taskDemoOpen"
      class="guide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-title"
      @click.self="taskDemoOpen = false"
    >
      <div class="guide__card guide__card--demo">
        <div class="guide__emoji" aria-hidden="true">👀</div>
        <div id="demo-title" class="guide__title">查看示例步骤</div>
        <div class="guide__sub">{{ taskDemo.title }}</div>
        <div class="taskdemo">
          <div
            v-for="(line, i) in taskDemo.blocks"
            :key="i"
            class="taskdemo__block"
            :class="`taskdemo__block--${line.tone || 'main'}`"
            :style="{ marginLeft: `${line.indent || 0}px` }"
          >
            {{ line.text }}
          </div>
        </div>
        <p class="guide__note">{{ taskDemo.note }}</p>
        <div class="guide__actions">
          <button class="taskbtn taskbtn--primary" type="button" @click="taskDemoOpen = false">
            我明白了，继续
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ===== 奶油暖色主题：只作用于积木页，不影响复习页 ===== */
.builder {
  --bg: #fff9f0;
  --panel: #fffefa;
  --text: #5f4c3f;
  --text-h: #43322a;
  --muted: #7a6352;
  --border: #f1e1d0;
  --code-bg: #fff8ed;
  --accent: #ee8d73;
  --accent-ink: #3f2a20;
  --accent-bg: rgba(238, 141, 115, 0.13);
  --accent-border: rgba(238, 141, 115, 0.42);
  --shadow: 0 16px 32px -22px rgba(186, 122, 86, 0.35), 0 6px 14px -10px rgba(186, 122, 86, 0.16);
  --hl-str: #2f7a50;
  --hl-num: #a9561c;
  --hl-com: #7d5f48;
  --hl-fn: #b04f38;
  --hl-type: #2a7474;

  height: 100vh;
  height: 100svh;
  display: flex;
  flex-direction: column;
  color: var(--text);
  background:
    radial-gradient(760px 380px at 6% -8%, #ffead8 0%, transparent 62%),
    radial-gradient(720px 400px at 98% 106%, #e7f5ea 0%, transparent 58%), var(--bg);
  font-family:
    ui-rounded, 'SF Pro Rounded', 'Nunito', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui,
    sans-serif;
}

/* 深色模式：暖可可色（跟随系统或手动切换） */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) .builder {
    --bg: #1f1917;
    --panel: #2b2320;
    --text: #d7c7b9;
    --text-h: #fbf0e3;
    --muted: #a79485;
    --border: #42342d;
    --code-bg: #1c1614;
    --accent: #ffa78d;
    --accent-ink: #3f2a20;
    --accent-bg: rgba(255, 167, 141, 0.14);
    --accent-border: rgba(255, 167, 141, 0.45);
    --shadow: 0 16px 32px -22px rgba(0, 0, 0, 0.6), 0 6px 14px -10px rgba(0, 0, 0, 0.35);
    --hl-str: #8fd6a2;
    --hl-num: #f3c27c;
    --hl-com: #8e7e74;
    --hl-fn: #ffb39b;
    --hl-type: #8ad4d4;
    background:
      radial-gradient(760px 380px at 6% -8%, #33241e 0%, transparent 62%),
      radial-gradient(720px 400px at 98% 106%, #23302a 0%, transparent 58%), var(--bg);
  }
}
:root[data-theme='dark'] .builder {
  --bg: #1f1917;
  --panel: #2b2320;
  --text: #d7c7b9;
  --text-h: #fbf0e3;
  --muted: #a79485;
  --border: #42342d;
  --code-bg: #1c1614;
  --accent: #ffa78d;
  --accent-ink: #3f2a20;
  --accent-bg: rgba(255, 167, 141, 0.14);
  --accent-border: rgba(255, 167, 141, 0.45);
  --shadow: 0 16px 32px -22px rgba(0, 0, 0, 0.6), 0 6px 14px -10px rgba(0, 0, 0, 0.35);
  --hl-str: #8fd6a2;
  --hl-num: #f3c27c;
  --hl-com: #8e7e74;
  --hl-fn: #ffb39b;
  --hl-type: #8ad4d4;
  background:
    radial-gradient(760px 380px at 6% -8%, #33241e 0%, transparent 62%),
    radial-gradient(720px 400px at 98% 106%, #23302a 0%, transparent 58%), var(--bg);
}
/* 避免手机端回弹时露出复习页的紫调底色 */
:global(html:has(.builder)),
:global(body:has(.builder)) {
  background-color: #fff9f0;
  background-image: none;
}
@media (prefers-color-scheme: dark) {
  :global(html:not([data-theme='light']):has(.builder)),
  :global(body:not([data-theme='light']):has(.builder)) {
    background-color: #1f1917;
    background-image: none;
  }
}
:global(html[data-theme='dark']:has(.builder)),
:global(body[data-theme='dark']:has(.builder)) {
  background-color: #1f1917;
  background-image: none;
}

/* ===== 顶栏 ===== */
.builder__bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1.5px solid var(--border);
  background: color-mix(in srgb, var(--panel) 86%, transparent);
  backdrop-filter: blur(12px);
  flex-wrap: wrap;
  z-index: 2;
}
.builder__back {
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  border-radius: 50%;
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  font-size: 16px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 0 rgba(170, 120, 90, 0.08);
  transition:
    transform 0.15s ease,
    border-color 0.15s ease,
    background 0.15s ease;
}
.builder__back:hover {
  transform: translateX(-2px);
  border-color: var(--accent-border);
  background: var(--accent-bg);
}
.builder__brand {
  display: flex;
  align-items: baseline;
  gap: 9px;
  min-width: 0;
}
.builder__title {
  color: var(--text-h);
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.4px;
  white-space: nowrap;
}
.builder__sub {
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
}
.builder__spacer {
  flex: 1;
}
.builder__examples {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 6px 4px 11px;
  border-radius: 999px;
  border: 1.5px dashed var(--accent-border);
  background: color-mix(in srgb, var(--accent-bg) 70%, transparent);
}
.builder__examplesLabel {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  white-space: nowrap;
}
.builder__examples .btn2 {
  padding: 5px 11px;
  font-size: 12.5px;
  box-shadow: none;
}
.btn2 {
  min-height: var(--control-h-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-pill);
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  padding: 6px 14px;
  cursor: pointer;
  font-size: var(--fs-sm);
  font-weight: 600;
  font-family: inherit;
  white-space: nowrap;
  box-shadow: 0 2px 0 rgba(170, 120, 90, 0.08);
  transition:
    transform 0.15s ease,
    border-color 0.15s ease,
    background 0.15s ease,
    box-shadow 0.15s ease;
}
.btn2:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: var(--accent-border);
  background: var(--accent-bg);
  box-shadow: 0 4px 10px -6px rgba(190, 120, 90, 0.4);
}
.btn2:active:not(:disabled) {
  transform: translateY(0);
}
.btn2:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}
.builder__run {
  min-height: var(--control-h);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--radius-pill);
  padding: 8px 20px;
  cursor: pointer;
  font-size: var(--fs-sm);
  font-weight: 800;
  font-family: inherit;
  letter-spacing: 0.3px;
  white-space: nowrap;
  color: var(--accent-ink);
  background: linear-gradient(135deg, #ffae90 0%, #f07e66 100%);
  box-shadow:
    0 8px 16px -8px rgba(240, 126, 102, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    filter 0.15s ease;
}
.builder__run:hover {
  transform: translateY(-1px);
  filter: brightness(1.04);
  box-shadow:
    0 10px 20px -8px rgba(240, 126, 102, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}
.builder__run:active {
  transform: translateY(0) scale(0.98);
}

/* ===== 主区域 ===== */
.builder__main {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 400px;
  gap: 14px;
  padding: 14px 16px 16px;
}
.builder__wscol {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.builder__wsbox {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
}
.builder__ws {
  flex: 1;
  border: 1.5px solid var(--border);
  border-radius: 22px;
  overflow: hidden;
  background: var(--code-bg);
  box-shadow:
    var(--shadow),
    inset 0 1px 0 rgba(255, 255, 255, 0.45);
}
/* 冒泡排序分步练习任务条 */
.taskbar {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 16px;
  border-bottom: 1.5px solid var(--border);
  background:
    radial-gradient(360px 150px at 0% 0%, rgba(255, 205, 150, 0.22), transparent 70%),
    color-mix(in srgb, var(--panel) 88%, var(--accent-bg));
  z-index: 1;
}
.taskbar__tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.taskbar__tabsLabel {
  color: var(--muted);
  font-size: 11px;
  font-weight: 700;
  margin-right: 2px;
}
.tasktab {
  border: 1px solid var(--border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel) 80%, transparent);
  color: var(--text);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 650;
  line-height: 1.4;
  padding: 3px 10px;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease,
    transform 0.12s ease;
}
.tasktab:hover {
  border-color: var(--accent-border);
  transform: translateY(-1px);
}
.tasktab.is-on {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--text-h);
  font-weight: 750;
}
.taskbar__main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  flex-wrap: wrap;
}
.taskbar__left {
  flex: 1 1 340px;
  min-width: 0;
}
.taskbar__head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 8px;
  margin-bottom: 3px;
  font-size: 12px;
}
.taskbar__emoji {
  font-size: 18px;
  line-height: 1;
}
.taskbar__title {
  font-size: 13px;
  font-weight: 800;
  color: var(--text-h);
}
.taskbar__progress {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--accent-bg);
  border: 1px solid var(--accent-border);
  color: var(--text-h);
  font-weight: 700;
  font-size: 11px;
  white-space: nowrap;
}
.taskbar__new {
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel) 80%, transparent);
  border: 1px dashed var(--accent-border);
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}
.taskbar__steptitle {
  font-size: 14px;
  font-weight: 750;
  color: var(--text-h);
  line-height: 1.45;
}
.taskbar__tip {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text);
}
.taskbar__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.taskbtn {
  min-height: var(--control-h-sm);
  padding: 6px 12px;
  border: 1.5px solid var(--border);
  border-radius: 999px;
  background: var(--panel);
  color: var(--text-h);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 650;
  white-space: nowrap;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    border-color 0.15s ease,
    background 0.15s ease;
}
.taskbtn:hover {
  border-color: var(--accent);
  transform: translateY(-1px);
}
.taskbtn--primary {
  border-color: transparent;
  background: linear-gradient(135deg, #ffb38f 0%, #ef866d 100%);
  color: var(--accent-ink);
  font-weight: 750;
  box-shadow: 0 6px 12px -8px rgba(239, 134, 109, 0.7);
}
.taskbtn--ghost {
  border-style: dashed;
  background: transparent;
  color: var(--muted);
}
.taskbtn--small {
  min-height: 26px;
  padding: 3px 10px;
  font-size: 11.5px;
}
.taskbar__msg {
  padding: 6px 10px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.55;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
}
.taskbar__msg--ok {
  border-color: color-mix(in srgb, #22c55e 45%, var(--border));
  background: color-mix(in srgb, #22c55e 11%, var(--panel));
}
.taskbar__msg--warn {
  border-color: color-mix(in srgb, #f59e0b 48%, var(--border));
  background: color-mix(in srgb, #f59e0b 10%, var(--panel));
}
.taskbar__dots {
  display: flex;
  align-items: center;
  gap: 5px;
}
.taskbar__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--border);
  transition:
    background 0.15s ease,
    width 0.15s ease;
}
.taskbar__dot.is-done {
  background: #8fcf9f;
}
.taskbar__dot.is-now {
  width: 20px;
  border-radius: 999px;
  background: var(--accent);
}
.taskbar__done {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
}
.taskbar__doneTitle {
  font-size: 14px;
  font-weight: 800;
  color: var(--text-h);
}
.taskbar__doneSub {
  flex: 1 1 300px;
  font-size: 12px;
  color: var(--muted);
}
.taskbar__summary {
  flex: 1 1 100%;
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--muted);
}
.taskbar__summary summary {
  width: fit-content;
  cursor: pointer;
  font-weight: 700;
  color: var(--text);
  user-select: none;
}
.taskbar__summary p {
  margin: 5px 0 0;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px dashed var(--border);
  background: color-mix(in srgb, var(--panel) 70%, var(--code-bg));
  white-space: pre-wrap;
  user-select: text;
}
.builder__hint {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  padding: 8px 14px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: color-mix(in srgb, var(--panel) 72%, var(--code-bg));
  color: var(--text);
  font-size: 12.5px;
  line-height: 1.55;
  box-shadow: 0 4px 10px -8px rgba(170, 110, 80, 0.25);
}
.builder__hintText {
  flex: 1 1 160px;
  min-width: 0;
}
.tasklaunch {
  flex: 0 0 auto;
  margin-left: auto;
  min-height: 30px;
  padding: 4px 11px;
  border: 1.5px solid var(--accent-border);
  border-radius: 999px;
  background: var(--accent-bg);
  color: var(--text-h);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    background 0.15s ease;
}
.tasklaunch:hover {
  transform: translateY(-1px);
  background: color-mix(in srgb, var(--accent-bg) 70%, var(--panel));
}
.builder__hintIcon {
  flex: 0 0 auto;
  font-size: 13px;
}
/* 画布为空时的引导提示（pointer-events:none 不挡画布操作） */
.builder__emptyhint {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  /* 左边让出工具箱宽度，让提示卡正好居中在真正的画布上，也不会被工具箱盖住 */
  padding: 18px 18px 18px 112px;
  pointer-events: none;
}
.builder__emptyhintCard {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  box-sizing: border-box;
  padding: 18px 26px;
  border-radius: 22px;
  border: 1.5px dashed var(--accent-border);
  background: color-mix(in srgb, var(--panel) 86%, transparent);
  text-align: center;
  box-shadow: 0 12px 26px -20px rgba(170, 110, 80, 0.45);
}
.builder__emptyhintEmoji {
  font-size: 30px;
  line-height: 1.2;
}
.builder__emptyhintTitle {
  color: var(--text-h);
  font-size: 15px;
  font-weight: 750;
  line-height: 1.5;
}
.builder__emptyhintSub {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.55;
}
/* 画布右下角自带的缩放小工具条（替换 Blockly 默认灰控件） */
.builder__zoombar {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: color-mix(in srgb, var(--panel) 90%, transparent);
  box-shadow: 0 8px 18px -12px rgba(170, 110, 80, 0.45);
  backdrop-filter: blur(8px);
}
.zoombtn {
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--text-h);
  font-family: inherit;
  font-size: 17px;
  font-weight: 800;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    transform 0.15s ease;
}
.zoombtn:hover:not(:disabled) {
  background: var(--accent-bg);
  transform: translateY(-1px);
}
.zoombtn:active:not(:disabled) {
  transform: translateY(0) scale(0.94);
}
.zoombtn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.zoombtn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.zoombtn--fit {
  font-size: 14px;
}
/* 清空后的撤销小提示（8 秒后自动消失） */
.builder__undo {
  position: absolute;
  left: 116px;
  bottom: 14px;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px 7px 13px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: color-mix(in srgb, var(--panel) 94%, transparent);
  color: var(--text);
  font-size: 12.5px;
  box-shadow: 0 10px 22px -14px rgba(150, 95, 65, 0.5);
  backdrop-filter: blur(8px);
}
.builder__undobtn {
  border: none;
  border-radius: 999px;
  padding: 5px 11px;
  background: var(--accent-bg);
  color: var(--text-h);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 750;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    transform 0.15s ease;
}
.builder__undobtn:hover {
  background: var(--accent-border);
  transform: translateY(-1px);
}
.undo-enter-active,
.undo-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.undo-enter-from,
.undo-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

/* ===== 右侧面板 ===== */
.builder__panel {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-right: 2px;
}
.panelcard {
  border: 1.5px solid var(--border);
  background: var(--panel);
  border-radius: var(--radius-lg);
  padding: 13px 14px;
  box-shadow: var(--shadow);
}
.panelcard__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 750;
  letter-spacing: 0.3px;
  color: var(--text-h);
  margin-bottom: 9px;
}
.panelcard__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  flex-wrap: wrap;
  margin-bottom: 9px;
}
.panelcard__head .panelcard__title {
  margin-bottom: 0;
}
/* 积木 ↔ 代码双向高亮 / 遮挡小测 */
.codetools {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.codetool {
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text);
  border-radius: 999px;
  padding: 3px 8px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 650;
  line-height: 1.5;
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.codetool:hover {
  border-color: var(--accent-border);
}
.codetool.is-on {
  border-color: var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
}
.codehint {
  margin-bottom: 7px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--muted);
}
.codehint--warn {
  color: var(--text-h);
  background: var(--accent-bg);
  border: 1px dashed var(--accent-border);
  border-radius: 9px;
  padding: 4px 8px;
}
.codehint--readonly {
  color: var(--text-h);
  background: color-mix(in srgb, #7f9cff 10%, var(--panel));
  border: 1px dashed color-mix(in srgb, #7f9cff 42%, var(--border));
  border-radius: 9px;
  padding: 4px 8px;
}
.panelcard--inspect {
  border-color: color-mix(in srgb, #e6a23c 48%, var(--border));
  background: color-mix(in srgb, #f59e0b 7%, var(--panel));
  max-height: 200px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.panelcard--inspectOk {
  border-color: color-mix(in srgb, #22c55e 45%, var(--border));
  background: color-mix(in srgb, #22c55e 8%, var(--panel));
}
.inspect__count {
  padding: 1px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, #f59e0b 18%, var(--panel));
  border: 1px solid color-mix(in srgb, #f59e0b 42%, var(--border));
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-h);
}
.inspect__lead,
.inspect__pass {
  margin: 0 0 6px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--muted);
}
.inspect__pass {
  color: var(--text-h);
  font-weight: 650;
}
.inspectlist {
  display: flex;
  flex-direction: column;
  gap: 5px;
  overflow-y: auto;
  min-height: 0;
}
.inspectitem {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  width: 100%;
  text-align: left;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--panel);
  color: var(--text);
  font-family: inherit;
  font-size: 11.5px;
  line-height: 1.5;
  padding: 6px 8px;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.inspectitem:hover {
  border-color: var(--accent);
  background: var(--accent-bg);
}
.inspectitem__no {
  flex: 0 0 17px;
  height: 17px;
  border-radius: 50%;
  background: var(--accent-bg);
  color: var(--text-h);
  font-size: 10px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.inspectitem__msg {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}
.inspectitem__go {
  flex: 0 0 auto;
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
}
.codewrap {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.codemask,
.blockmask {
  position: absolute;
  inset: 0;
  z-index: 7;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--panel) 66%, transparent);
  backdrop-filter: blur(8px);
  text-align: center;
}
.codemask {
  flex-direction: column;
  gap: 5px;
}
.codemask__emoji,
.blockmask__emoji {
  font-size: 28px;
  line-height: 1.1;
}
.codemask__title,
.blockmask__title {
  font-size: 14px;
  font-weight: 800;
  color: var(--text-h);
}
.codemask__sub,
.blockmask__sub {
  font-size: 12px;
  line-height: 1.55;
  color: var(--muted);
  max-width: 230px;
}
.codemask .taskbtn,
.blockmask .taskbtn {
  margin-top: 4px;
}
.blockmask {
  z-index: 9;
  border-radius: 22px;
}
.blockmask__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 18px 22px;
  border-radius: 18px;
  border: 1.5px solid var(--accent-border);
  background: color-mix(in srgb, var(--panel) 92%, transparent);
  box-shadow: 0 14px 30px -18px rgba(150, 95, 65, 0.5);
}
.panelstale {
  font-size: 11px;
  line-height: 1.4;
  color: var(--muted);
  background: var(--accent-bg);
  border: 1px dashed var(--accent-border);
  border-radius: 999px;
  padding: 2px 8px;
  white-space: nowrap;
}
.panelcard--muted {
  background: color-mix(in srgb, var(--panel) 62%, var(--code-bg));
  box-shadow: none;
}
.panelcard--howto {
  padding: 0;
  flex: 0 0 auto;
}
.howto__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  cursor: pointer;
  list-style: none;
  font-size: 12.5px;
  font-weight: 750;
  color: var(--text-h);
  user-select: none;
}
.howto__summary::-webkit-details-marker {
  display: none;
}
.howto__summary::after {
  content: '▾';
  color: var(--muted);
  font-size: 11px;
  transition: transform 0.15s ease;
}
.panelcard--howto[open] .howto__summary::after {
  transform: rotate(180deg);
}
.howto__more {
  margin-left: auto;
  font-size: 11px;
  font-weight: 500;
  color: var(--muted);
}
.panelcard--howto .paneltips {
  padding: 0 14px 12px;
}
.panelcard--growth {
  flex: 0 0 auto;
  border-color: color-mix(in srgb, #8fcf9f 55%, var(--border));
  background:
    radial-gradient(180px 110px at 100% 0%, rgba(143, 207, 159, 0.16), transparent 72%), var(--panel);
}
.growth__done {
  font-size: 11px;
  line-height: 1.4;
  color: var(--text-h);
  background: color-mix(in srgb, #22c55e 14%, var(--panel));
  border: 1px solid color-mix(in srgb, #22c55e 45%, var(--border));
  border-radius: 999px;
  padding: 2px 8px;
  white-space: nowrap;
}
.growth__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.growth__badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 60%, var(--code-bg));
  color: var(--text-h);
  font-size: 12px;
  font-weight: 650;
  cursor: default;
}
.growth__say {
  margin: 0;
  color: var(--text);
  font-size: 12.5px;
  line-height: 1.65;
}

/* ===== 模式切换 / 自动保存 / 慢放 / 先猜弹窗 ===== */
.builder__saved {
  flex: 0 0 auto;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px dashed var(--border);
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}
.modeswitch {
  flex: 0 0 auto;
  margin-left: auto;
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: color-mix(in srgb, var(--panel) 75%, var(--code-bg));
}
.modeswitch__btn {
  border: none;
  border-radius: 999px;
  background: transparent;
  min-height: 30px;
  padding: 4px 10px;
  color: var(--muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}
.modeswitch__btn:hover {
  color: var(--text-h);
}
.modeswitch__btn.is-on {
  background: var(--accent-bg);
  color: var(--text-h);
  box-shadow: inset 0 0 0 1px var(--accent-border);
}
.resulttools {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 5px;
}
.codetool:disabled {
  opacity: 0.55;
  cursor: default;
}
.codetool--trace {
  border-color: var(--accent-border);
  background: color-mix(in srgb, #f59e0b 10%, var(--panel));
  color: var(--text-h);
  font-weight: 750;
}
.tracebox {
  margin-top: 9px;
  padding: 9px 10px;
  border-radius: 14px;
  border: 1.5px dashed var(--accent-border);
  background: color-mix(in srgb, #f59e0b 6%, var(--panel));
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tracebox__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
}
.tracebox__title {
  font-size: 12px;
  font-weight: 800;
  color: var(--text-h);
  white-space: nowrap;
}
.tracebox__btns {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.tracebtn {
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel);
  color: var(--text-h);
  padding: 3px 8px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 650;
  line-height: 1.5;
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.tracebtn:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-bg);
}
.tracebtn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.tracebtn--ghost {
  border-style: dashed;
  background: transparent;
  color: var(--muted);
}
.tracebox__now {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-h);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.45;
}
.tracebox__dot {
  width: 8px;
  height: 8px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-bg);
}
.tracebox__stack {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid var(--accent-border);
  background: color-mix(in srgb, var(--accent-bg) 50%, var(--panel));
}
.tracebox__stackTitle {
  color: var(--muted);
  font-size: 11px;
  font-weight: 700;
}
.tracesframeList {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.traceframe {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-family: var(--mono);
  font-size: 11px;
  line-height: 1.45;
}
.traceframe.is-top {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--text-h);
  font-weight: 700;
}
.traceframe__params {
  color: var(--muted);
  overflow-wrap: anywhere;
}
.traceframe.is-top .traceframe__params {
  color: inherit;
}
.tracebox__vars {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.tracevar {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--panel);
  font-size: 11.5px;
  line-height: 1.45;
}
.tracevar__name {
  color: var(--muted);
  font-weight: 700;
}
.tracevar__val {
  color: var(--text-h);
  font-weight: 650;
  overflow-wrap: anywhere;
}
.tracevar.is-changed {
  border-color: var(--accent-border);
  background: color-mix(in srgb, #f59e0b 14%, var(--panel));
}
.tracebox__tip {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}

/* 弹窗：预测 / 示例步骤 */
.guide {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(45, 30, 22, 0.34);
  backdrop-filter: blur(5px);
}
.guide__card {
  width: min(540px, 100%);
  max-height: calc(100svh - 36px);
  overflow-y: auto;
  box-sizing: border-box;
  padding: 20px 22px;
  border-radius: 24px;
  border: 1.5px solid var(--accent-border);
  background: var(--panel);
  color: var(--text);
  box-shadow: 0 28px 60px -30px rgba(60, 35, 20, 0.55);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.guide__card--demo {
  width: min(600px, 100%);
}
.guide__emoji {
  font-size: 30px;
  text-align: center;
  line-height: 1.1;
}
.guide__title {
  text-align: center;
  color: var(--text-h);
  font-size: 16px;
  font-weight: 800;
}
.guide__sub {
  text-align: center;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
}
.guide__q {
  margin: 0;
  color: var(--text-h);
  font-size: 14px;
  font-weight: 650;
  line-height: 1.7;
}
.guide__opts {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.guide__opt {
  text-align: left;
  padding: 9px 12px;
  border-radius: 13px;
  border: 1.5px solid var(--border);
  background: var(--code-bg);
  color: var(--text-h);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.guide__opt:hover:not(:disabled) {
  border-color: var(--accent-border);
  background: var(--accent-bg);
}
.guide__opt:disabled {
  cursor: default;
}
.guide__opt.is-picked {
  border-color: var(--accent-border);
}
.guide__opt.is-right {
  border-color: color-mix(in srgb, #22c55e 60%, var(--border));
  background: color-mix(in srgb, #22c55e 12%, var(--panel));
  font-weight: 650;
}
.guide__opt.is-wrong {
  border-color: color-mix(in srgb, #ef4444 50%, var(--border));
  background: color-mix(in srgb, #ef4444 9%, var(--panel));
}
.guide__result {
  padding: 9px 11px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, #f59e0b 9%, var(--panel));
  color: var(--text-h);
  font-size: 12.5px;
  line-height: 1.65;
}
.guide__result.is-ok {
  border-color: color-mix(in srgb, #22c55e 45%, var(--border));
  background: color-mix(in srgb, #22c55e 10%, var(--panel));
}
.guide__note {
  margin: 0;
  color: var(--text);
  font-size: 12.5px;
  line-height: 1.65;
}
.guide__actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 7px;
  padding-top: 2px;
}
.taskdemo {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 11px 12px;
  border-radius: 14px;
  border: 1.5px dashed var(--accent-border);
  background: color-mix(in srgb, var(--code-bg) 70%, var(--panel));
  overflow-x: auto;
}
.taskdemo__block {
  flex: 0 0 auto;
  width: fit-content;
  max-width: 100%;
  box-sizing: border-box;
  padding: 7px 11px;
  border-radius: 11px;
  border: 1.5px solid var(--border);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1.5;
  white-space: nowrap;
}
.taskdemo__block--main {
  border-color: var(--accent-border);
  background: color-mix(in srgb, var(--accent-bg) 80%, var(--panel));
  font-weight: 650;
}
.taskdemo__block--soft {
  border-style: dashed;
  background: color-mix(in srgb, var(--panel) 70%, var(--code-bg));
  color: var(--muted);
}

/* 桌面宽屏：右侧三张卡片正好占满一屏，代码区在卡片内部滚动，运行结果永远看得见 */
@media (min-width: 981px) {
  .builder__panel {
    overflow-y: hidden;
  }
  .panelcard--code {
    flex: 1 1 0;
    min-height: 200px;
    display: flex;
    flex-direction: column;
  }
  .panelcard--code :deep(.code) {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .panelcard--code :deep(.code__top) {
    flex: 0 0 auto;
  }
  .panelcard--code :deep(.code__pre) {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
  }
  .panelcard--result {
    flex: 0 0 auto;
    max-height: 235px;
    display: flex;
    flex-direction: column;
  }
  .panelcard--result.panelcard--traced {
    max-height: 400px;
  }
  .panelcard--result.panelcard--traced .panelout {
    flex: 0 0 auto;
    max-height: 110px;
  }
  .panelcard--result .panelout,
  .panelcard--result .panelerror {
    flex: 1 1 auto;
    min-height: 0;
    max-height: none;
    overflow-y: auto;
  }
  .panelcard--muted {
    flex: 0 0 auto;
  }
  .panelcard--howto[open] {
    max-height: 240px;
    overflow-y: auto;
  }
}
.panelhint {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
  padding: 2px 2px 4px;
}
.panelout {
  margin: 0;
  padding: 11px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: var(--code-bg);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.65;
  min-height: 56px;
  max-height: 240px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: anywhere;
}
.panelerror {
  border: 1.5px solid rgba(224, 122, 110, 0.55);
  background: rgba(224, 122, 110, 0.1);
  color: color-mix(in srgb, #d46a54 80%, var(--text-h));
  border-radius: 14px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.panelerror__text {
  width: 100%;
}
.panelerror__locate {
  color: var(--text-h);
  border-color: rgba(224, 122, 110, 0.55);
  background: color-mix(in srgb, var(--panel) 70%, transparent);
}
.paneltips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.65;
}
.paneltips li {
  position: relative;
  padding-left: 18px;
}
.paneltips li::before {
  content: '✿';
  position: absolute;
  left: 0;
  top: 0;
  color: var(--accent);
  font-size: 11px;
  line-height: 1.9;
}
.glossary {
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed var(--border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.glossary__title {
  color: var(--text-h);
  font-size: 12px;
  font-weight: 750;
}
.glossary__list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.glossary__row {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 3px 8px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 72%, var(--code-bg));
  font-size: 11.5px;
  line-height: 1.5;
}
.glossary__term {
  color: var(--text-h);
  font-weight: 750;
}
.glossary__kw {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 5px;
}
.glossary__kw code {
  padding: 1px 5px;
  border-radius: 6px;
  background: var(--code-bg);
  border: 1px solid var(--border);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 10.5px;
  overflow-wrap: anywhere;
}
.glossary__desc {
  grid-column: 1 / -1;
  color: var(--muted);
}

/* ===== Blockly 画布内部：浅色积木配暖棕文字、奶油输入框 ===== */
.builder :deep(.blocklyText) {
  fill: #5b4638;
}
.builder :deep(.blocklyNonEditableText > text),
.builder :deep(.blocklyEditableText > text),
.builder :deep(.blocklyNonEditableText > g > text),
.builder :deep(.blocklyEditableText > g > text) {
  fill: #5b4638;
}
.builder :deep(.blocklyDropdownText) {
  fill: #5b4638 !important;
  font-weight: 700;
}
.builder :deep(.blocklyFlyoutLabelText) {
  fill: #937a68;
}
.builder :deep(.blocklyFieldRect) {
  fill: #fffdf8;
  stroke: #e7d1bd;
}
.builder :deep(.blocklyEditableText:not(.editing):hover > rect) {
  stroke: var(--accent) !important;
}
.builder :deep(.blocklyHtmlInput) {
  color: #5b4638;
}
.builder :deep(.blocklyToolboxDiv) {
  padding-top: 8px;
}
.builder :deep(.blocklyDraggable.pb-trace-block) {
  filter: drop-shadow(0 0 5px rgba(238, 141, 115, 0.75));
}
.builder :deep(.blocklyDraggable.pb-trace-block > .blocklyPath) {
  stroke: var(--accent);
  stroke-width: 2.5px;
}
.builder :deep(.blocklyDraggable.pb-error-block) {
  filter: drop-shadow(0 0 6px rgba(224, 100, 84, 0.75));
}
.builder :deep(.blocklyDraggable.pb-error-block > .blocklyPath) {
  stroke: #d96854;
  stroke-width: 2.8px;
}
/* 分步练习模式：把当前步骤用不到的分类轻轻压暗，用到的那一类亮起来 */
.builder--task :deep(.blocklyTreeRow) {
  opacity: 0.5;
  transition:
    opacity 0.2s ease,
    background-color 0.2s ease;
}
.builder--task :deep(.blocklyTreeRow.pb-task-focus) {
  opacity: 1;
  background: color-mix(in srgb, var(--accent-bg) 72%, transparent);
}
.builder--task :deep(.blocklyTreeRow.pb-clue) {
  opacity: 1;
  background: var(--accent-bg);
  animation: pbCluePulse 0.75s ease 2;
}
@keyframes pbCluePulse {
  0%,
  100% {
    background-color: var(--accent-bg);
  }
  50% {
    background-color: color-mix(in srgb, var(--accent) 28%, var(--panel));
  }
}
.builder--task :deep(.blocklyToolboxCategory:not(:has(.blocklyTreeRow))) {
  opacity: 0.5;
  transition: opacity 0.2s ease;
}
.builder--task :deep(.blocklyToolboxCategory.pb-task-focus:not(:has(.blocklyTreeRow))) {
  opacity: 1;
  background: color-mix(in srgb, var(--accent-bg) 72%, transparent);
}
.builder--task :deep(.blocklyToolboxCategory.pb-clue:not(:has(.blocklyTreeRow))) {
  opacity: 1;
  background: var(--accent-bg);
}
.builder :deep(.blocklyTreeRow) {
  height: 30px;
  line-height: 30px;
  margin-bottom: 4px;
  border-radius: 0 999px 999px 0;
  transition: background-color 0.15s ease;
}
.builder :deep(.blocklyTreeLabel) {
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-h);
  padding: 0 2px 0 4px;
}
.builder :deep(.blocklyTreeRow:not(.blocklyTreeSelected):hover) {
  background-color: rgba(238, 141, 115, 0.12) !important;
}
.builder :deep(.blocklyTreeSelected .blocklyTreeLabel) {
  /* 分类选中时底色是浅马卡龙色，深浅色模式下都用暖棕字保证可读 */
  color: #43322a !important;
  font-weight: 750;
}
.builder :deep(.blocklyFlyoutBackground) {
  stroke: var(--border);
  stroke-width: 1.5px;
}
/* 代码卡片顶部工具条：窄屏别把「代码」两个字挤成竖排 */
.builder :deep(.code__label) {
  flex: 0 0 auto;
  white-space: nowrap;
}
.builder :deep(.code__meta) {
  flex: 1 1 0;
  min-width: 0;
  text-align: right;
}
.builder :deep(.code__btn) {
  flex: 0 0 auto;
  white-space: nowrap;
}
/* 兜底：万一旧缓存里还有 Blockly 默认控件，也不要露出来 */
.builder :deep(.blocklyZoom),
.builder :deep(.blocklyTrash) {
  display: none !important;
}

/* 宽屏才显示标题旁的小标语，避免顶栏拥挤 */
@media (max-width: 1180px) {
  .builder__sub {
    display: none;
  }
}

/* 移动端：单栏降级，画布给固定高度，面板在下 */
@media (max-width: 980px) {
  .builder {
    height: auto;
    min-height: 100vh;
    min-height: 100svh;
  }
  .builder__spacer {
    display: none;
  }
  .builder__brand {
    margin-right: auto;
  }
  .builder__examples {
    order: 10;
    flex: 1 1 100%;
    justify-content: center;
    border-radius: 16px;
    padding: 6px 8px;
  }
  .builder__main {
    flex: 0 0 auto;
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 12px;
  }
  .builder__wscol {
    height: auto;
  }
  .builder__wsbox {
    /* 窄屏单栏时画布给足高度（原来固定 340px 太矮，积木被缩得看不清） */
    flex: none;
    height: clamp(340px, 55svh, 540px);
  }
  .builder__panel {
    overflow-y: visible;
    padding-right: 0;
  }
  .panelcard--code :deep(.code__pre) {
    max-height: 300px;
  }
  .panelcard--result .panelout,
  .panelcard--result .panelerror {
    max-height: 240px;
  }
}
@media (max-width: 700px) {
  .builder__bar {
    padding: 10px 12px;
    gap: 8px;
  }
}
/* 手机窄屏：顶栏按钮压缩到一行，提示卡别被工具箱挡住 */
@media (max-width: 520px) {
  .builder__bar {
    padding: 8px 10px;
    gap: 5px;
  }
  .builder__back {
    width: 30px;
    height: 30px;
    font-size: 14px;
  }
  .builder__brand {
    gap: 4px;
  }
  .builder__title {
    font-size: 15px;
    letter-spacing: 0.2px;
  }
  .builder__bar .btn2 {
    padding: 6px 8px;
    font-size: 11.5px;
  }
  .builder__run {
    padding: 7px 12px;
    font-size: 12px;
  }
  .builder__examples {
    gap: 4px;
    padding: 4px 6px;
    border-radius: 14px;
  }
  .builder__examplesLabel {
    font-size: 11px;
  }
  .builder__examples .btn2 {
    padding: 4px 8px;
    font-size: 11px;
  }
  .builder__main {
    padding: 10px 8px 12px;
    gap: 10px;
  }
  .builder__hint {
    padding: 7px 11px;
    font-size: 12px;
  }
  .builder__saved {
    display: none;
  }
  .modeswitch {
    width: 100%;
    margin-left: 0;
  }
  .modeswitch__btn {
    flex: 1 1 0;
    min-height: 34px;
  }
  .guide {
    padding: 12px;
  }
  .guide__card {
    padding: 16px;
    border-radius: 20px;
  }
  .guide__actions .taskbtn {
    flex: 1 1 auto;
  }
  .panelcard--result.panelcard--traced {
    max-height: none;
  }
  .resulttools {
    justify-content: flex-start;
  }
  .taskbar {
    padding: 9px 10px;
    gap: 6px;
  }
  .taskbar__left {
    flex-basis: 100%;
  }
  .taskbar__actions {
    width: 100%;
  }
  .taskbtn {
    min-height: 36px;
    padding: 6px 10px;
    font-size: 12px;
  }
  .tasklaunch {
    min-height: 32px;
    padding: 4px 10px;
    font-size: 11.5px;
  }
  .builder__emptyhint {
    padding: 12px 12px 12px 102px;
  }
  .builder__emptyhintCard {
    padding: 14px 14px;
    gap: 4px;
    border-radius: 18px;
  }
  .builder__emptyhintEmoji {
    font-size: 26px;
  }
  .builder__emptyhintTitle {
    font-size: 13.5px;
  }
  .builder__emptyhintSub {
    font-size: 11px;
  }
  .builder__zoombar {
    right: 10px;
    bottom: 10px;
    padding: 4px;
    gap: 2px;
  }
  .zoombtn {
    width: 30px;
    height: 30px;
    font-size: 16px;
  }
  .builder__undo {
    left: 106px;
    bottom: 52px;
    font-size: 12px;
    padding: 6px 7px 6px 11px;
  }
}
</style>

<!-- Blockly 的下拉菜单挂在 body 上（不在 .builder 里），用全局样式把弹出菜单也改成奶油暖色 -->
<style>
.blocklyDropDownDiv {
  padding: 4px 0 !important;
  background-color: #fffdf8 !important;
  border: 1.5px solid #f1ddc9 !important;
  border-radius: 14px !important;
  box-shadow:
    0 16px 32px -16px rgba(150, 95, 65, 0.35),
    0 4px 10px -6px rgba(150, 95, 65, 0.2) !important;
}
.blocklyDropDownDiv .blocklyMenuItem {
  margin: 1px 6px;
  padding: 7px 28px 7px 24px;
  min-width: 110px;
  border-radius: 9px !important;
  transition: background-color 0.12s ease;
}
.blocklyDropDownDiv .blocklyMenuItem:hover,
.blocklyDropDownDiv .blocklyMenuItemSelected {
  background-color: rgba(238, 141, 115, 0.16) !important;
}
.blocklyDropDownDiv .blocklyMenuItemContent {
  color: #5b4638 !important;
  font-weight: 600 !important;
}
.blocklyDropDownDiv .blocklyMenuItem:hover .blocklyMenuItemContent,
.blocklyDropDownDiv .blocklyMenuItemSelected .blocklyMenuItemContent {
  color: #43322a !important;
}
.blocklyDropDownDiv .blocklyMenuItemDisabled .blocklyMenuItemContent {
  color: #bfae9f !important;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) .blocklyDropDownDiv {
    background-color: #352b27 !important;
    border-color: #4c3c34 !important;
    box-shadow: 0 16px 32px -16px rgba(0, 0, 0, 0.6) !important;
  }
  :root:not([data-theme='light']) .blocklyDropDownDiv .blocklyMenuItemContent {
    color: #f5e8db !important;
  }
  :root:not([data-theme='light']) .blocklyDropDownDiv .blocklyMenuItem:hover,
  :root:not([data-theme='light']) .blocklyDropDownDiv .blocklyMenuItemSelected {
    background-color: rgba(255, 167, 141, 0.18) !important;
  }
  :root:not([data-theme='light']) .blocklyDropDownDiv .blocklyMenuItem:hover .blocklyMenuItemContent,
  :root:not([data-theme='light']) .blocklyDropDownDiv .blocklyMenuItemSelected .blocklyMenuItemContent {
    color: #fff3e8 !important;
  }
}
:root[data-theme='dark'] .blocklyDropDownDiv {
  background-color: #352b27 !important;
  border-color: #4c3c34 !important;
  box-shadow: 0 16px 32px -16px rgba(0, 0, 0, 0.6) !important;
}
:root[data-theme='dark'] .blocklyDropDownDiv .blocklyMenuItemContent {
  color: #f5e8db !important;
}
:root[data-theme='dark'] .blocklyDropDownDiv .blocklyMenuItem:hover,
:root[data-theme='dark'] .blocklyDropDownDiv .blocklyMenuItemSelected {
  background-color: rgba(255, 167, 141, 0.18) !important;
}
:root[data-theme='dark'] .blocklyDropDownDiv .blocklyMenuItem:hover .blocklyMenuItemContent,
:root[data-theme='dark'] .blocklyDropDownDiv .blocklyMenuItemSelected .blocklyMenuItemContent {
  color: #fff3e8 !important;
}
.blocklyWidgetDiv .blocklyHtmlInput {
  color: #43322a !important;
  background-color: #fffdf8 !important;
  border-radius: 8px !important;
  box-shadow:
    0 0 0 2px rgba(238, 141, 115, 0.65),
    0 8px 16px -8px rgba(160, 100, 70, 0.35) !important;
  font-weight: 700 !important;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) .blocklyWidgetDiv .blocklyHtmlInput {
    color: #fff3e8 !important;
    background-color: #3a2f2a !important;
    box-shadow:
      0 0 0 2px rgba(255, 167, 141, 0.7),
      0 8px 16px -8px rgba(0, 0, 0, 0.5) !important;
  }
}
:root[data-theme='dark'] .blocklyWidgetDiv .blocklyHtmlInput {
  color: #fff3e8 !important;
  background-color: #3a2f2a !important;
  box-shadow:
    0 0 0 2px rgba(255, 167, 141, 0.7),
    0 8px 16px -8px rgba(0, 0, 0, 0.5) !important;
}
</style>
