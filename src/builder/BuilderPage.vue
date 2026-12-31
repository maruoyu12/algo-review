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
  buildTaskStep,
  buildToolbox,
  initBlocks,
} from './blocks'
import { generateCodeWithMap } from './codeMap'
import { runGenerated } from './runner'
import { useTheme } from '../composables/useTheme'
import CodeBlock from '../components/CodeBlock.vue'

Blockly.setLocale(zhHans)
initBlocks()

const router = useRouter()
const { theme } = useTheme()

const wsDiv = ref(null)
const resultCard = ref(null)
const jsCode = ref('')
const runResult = ref(null) // { ok, logs, error }
const resultStale = ref(false) // 运行后画布又被改过，提醒重新运行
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

// 积木 ↔ 代码双向高亮 / 遮挡小测状态
const blockRanges = ref({}) // blockId -> { start, end }（0 基行号）
const lineToBlock = ref({}) // 行号 -> blockId
const selectedBlockId = ref('')
const hoverBlockId = ref('')
const hoverLine = ref(-1)
const hideCode = ref(false)
const hideBlocks = ref(false)
const codeNotice = ref('')

// 实时读取当前应使用的主题（'auto' 时每次现查系统设置，系统切换深浅色也能跟上）
const currentMode = () => {
  if (theme.value === 'auto') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return theme.value
}

// 根据画布上真实出现的积木推导「学会了什么」，空画布/清空/撤销后自动跟着变
const SKILL_RULES = [
  { key: 'order', emoji: '🧱', label: '顺序', tip: '积木一块接一块，从上往下按顺序做', types: [] },
  {
    key: 'loop',
    emoji: '🔁',
    label: '循环',
    tip: '让一段积木重复做好多遍',
    types: ['controls_repeat_ext', 'controls_for', 'controls_whileUntil', 'controls_forEach'],
  },
  {
    key: 'condition',
    emoji: '🤔',
    label: '条件',
    tip: '如果条件成立就做，不成立就走「不然」',
    types: ['controls_if'],
  },
  {
    key: 'variable',
    emoji: '📦',
    label: '变量',
    tip: '用变量盒记住数据，随时拿来用或换新值',
    types: ['variables_set', 'variables_get', 'math_change'],
  },
  {
    key: 'array',
    emoji: '🧺',
    label: '数组',
    tip: '把一串数字放进篮子，按位置取、换、交换',
    types: ['pb_array', 'lists_length', 'lists_getIndex', 'lists_setIndex', 'pb_swap', 'lists_create_with'],
  },
  {
    key: 'math',
    emoji: '🔢',
    label: '计算',
    tip: '用加减乘除和取整算数字',
    types: ['math_number', 'math_arithmetic', 'math_modulo', 'math_round'],
  },
  { key: 'output', emoji: '📢', label: '输出', tip: '把结果输出到右边，看看算得对不对', types: ['pb_print'] },
]

const regen = () => {
  if (!ws) return
  const generated = generateCodeWithMap(javascriptGenerator, ws)
  jsCode.value = generated.code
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
}

const activeCodeLines = computed(() => {
  if (hideCode.value) return []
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
  selectedBlockId.value = ''
  hoverBlockId.value = ''
  hoverLine.value = -1
  codeNotice.value = ''
  clearTimeout(codeNoticeTimer)
  if (masks) {
    hideCode.value = false
    hideBlocks.value = false
  }
}

const onCodeHover = (line) => {
  hoverLine.value = typeof line === 'number' && line >= 0 ? line : -1
}

const onCodeClick = (line) => {
  if (typeof line !== 'number' || line < 0 || !hasBlocks.value) return
  if (!(jsCode.value.split('\n')[line] ?? '').trim()) return
  const id = lineToBlock.value[line]
  if (!id) {
    flashCodeNotice('这一行是自动生成的变量声明（对应左边「📦 变量盒」的积木），没有单独对应的一块积木。')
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
  if (keys.has('loop')) learned.push('用循环重复做事')
  if (keys.has('condition')) learned.push('用条件做判断')
  if (keys.has('array')) learned.push('用数组管理一串数字')
  else if (keys.has('variable')) learned.push('用变量记住中间结果')
  if (learned.length < 2 && keys.has('math')) learned.push('做加减乘除计算')
  if (!learned.length && keys.has('output')) learned.push('把结果输出出来')
  const sentence = learned.slice(0, 3).join('、') || '把积木按顺序拼起来'
  return runResult.value?.ok
    ? `运行成功！孩子学会了${sentence}，还能自己验证结果对不对，真棒！`
    : `已经学会了：${sentence}。点「运行」验证一下吧。`
})

// ===== 小熊排队任务：5 个生活化小步，每步只引入一个新积木 =====
const TASK_STEPS = [
  {
    key: 'array',
    newBlock: '🧺 数组篮',
    title: '把 5 个数字装进数组篮',
    tip: '点左边「🧺 数组篮」，把「数组 [ ]」拖到画布，放进「让 数组 变成 …」的格子里，数字改成 5,3,8,2,1。',
  },
  {
    key: 'length',
    newBlock: '🧺 数组篮 · 数一数',
    title: '数一数篮子里有几个数字',
    tip: '再点「🧺 数组篮」，把「…里有几项」拖出来，接在「让 n 变成 …」后面，让 n 记住数组的长度。',
  },
  {
    key: 'loop',
    newBlock: '🔁 重复做',
    title: '用两层「重复做」帮小熊一轮轮排队',
    tip: '点左边「🔁 重复做」，拖出「重复 … 次 就做」：外面一层管轮数（n-1），里面一层管两两比较（n-1-i）。',
  },
  {
    key: 'if',
    newBlock: '🤔 做选择 + 🧺 交换',
    title: '左边比右边大，就交换它们',
    tip: '在「🤔 做选择」拖出「如果 … 就做」，条件放「数组[j] > 数组[j+1]」；在「🧺 数组篮」找「交换 第…项 ↔ 第…项」放进「就做」里。',
  },
  {
    key: 'print',
    newBlock: '📢 输出',
    title: '把排好队的数组输出看看',
    tip: '点左边「📢 输出」，把「输出 …」接在最后，放入变量「数组」，再点「▶ 运行并检查」。',
  },
]

const taskActive = ref(false)
const taskStep = ref(0)
const taskDone = ref(false)
const taskMsg = ref('')
const taskMsgKind = ref('info')
const taskCurrent = computed(() => TASK_STEPS[taskStep.value] ?? TASK_STEPS[0])

const taskOutputOk = () => {
  const out = (runResult.value?.logs ?? []).join('\n').replace(/\s/g, '')
  return Boolean(runResult.value?.ok && out.includes('[1,2,3,5,8]'))
}

const validateTask = () => {
  if (!ws) return { ok: false, msg: '画布还没准备好，稍等一下再试。' }
  const blocks = ws.getAllBlocks(false)
  const types = new Set(blocks.map((b) => b.type))
  switch (taskStep.value) {
    case 0: {
      const arr = blocks.find((b) => b.type === 'pb_array')
      if (!arr) {
        return {
          ok: false,
          msg: '还没找到「数组篮」积木：点左边「🧺 数组篮」，把「数组 [ ]」拖到「让 数组 变成 …」的格子里。',
        }
      }
      const values = String(arr.getFieldValue('VALUES') ?? '').replace(/\s/g, '')
      if (values !== '5,3,8,2,1') {
        return { ok: false, msg: '数组篮找到啦！把里面的数字改成 5, 3, 8, 2, 1。' }
      }
      return { ok: true, msg: '数组篮放好啦！5、3、8、2、1 都装进去了。' }
    }
    case 1: {
      if (!types.has('lists_length')) {
        return {
          ok: false,
          msg: '还差「数一数」：点左边「🧺 数组篮」，把「…里有几项」拖到「让 n 变成 …」后面。',
        }
      }
      return { ok: true, msg: '数出来啦！数组里有 5 个数，后面循环就知道要比几轮。' }
    }
    case 2: {
      const count = blocks.filter((b) => b.type === 'controls_repeat_ext').length
      if (count < 1) {
        return { ok: false, msg: '还没看到「重复做」：点左边「🔁 重复做」，拖一块「重复 … 次 就做」。' }
      }
      if (count < 2) {
        return {
          ok: false,
          msg: '放了一块「重复做」！冒泡排序需要两层：外面管轮数，里面管比较。再放一块试试。',
        }
      }
      return { ok: true, msg: '两层「重复做」都放好啦！外面一轮轮扫，里面一对对比较。' }
    }
    case 3: {
      if (!types.has('controls_if') && !types.has('pb_swap')) {
        return {
          ok: false,
          msg: '还差「做选择」和「交换」：在「🤔 做选择」找「如果…就做」，在「🧺 数组篮」找「交换 第…项 ↔ 第…项」，放进循环里。',
        }
      }
      if (!types.has('controls_if')) {
        return {
          ok: false,
          msg: '交换积木找到啦！还差「如果…就做」：点左边「🤔 做选择」拖一块放进循环里。',
        }
      }
      if (!types.has('pb_swap')) {
        return {
          ok: false,
          msg: '条件积木找到啦！还差「交换 第…项 ↔ 第…项」：点左边「🧺 数组篮」找一找。',
        }
      }
      return { ok: true, msg: '条件 + 交换放好啦！左边比右边大，就交换它们。' }
    }
    default: {
      if (!types.has('pb_print')) {
        return {
          ok: false,
          msg: '最后一步：点左边「📢 输出」，把「输出 …」接在最后，把数组打出来。',
        }
      }
      if (!runResult.value?.ok) {
        return {
          ok: false,
          msg: runResult.value?.error
            ? `运行出错了：${runResult.value.error}`
            : '积木搭好啦！点「▶ 运行并检查」看看结果。',
        }
      }
      if (!taskOutputOk()) {
        return {
          ok: false,
          msg: '运行结果还不是 [1, 2, 3, 5, 8]，检查一下「比较」和「交换」的位置对不对。',
        }
      }
      return { ok: true, msg: '太棒了！输出正是 [1, 2, 3, 5, 8]，小熊的数字排好队啦！' }
    }
  }
}

const startTask = () => {
  taskActive.value = true
  taskStep.value = 0
  taskDone.value = false
  taskMsg.value = hasBlocks.value
    ? '画布上已经有积木：可以点「检查一下」接着做，也可以点「🪄 帮我摆这一步」按步骤重新摆好。'
    : '跟着 5 步走，帮小熊把 5 个数字从小到大排好队吧！'
  taskMsgKind.value = 'info'
  toolboxHint.value = '🐻 任务目标：把数组 [5, 3, 8, 2, 1] 按从小到大排好队'
}

const exitTask = () => {
  taskActive.value = false
  taskDone.value = false
  taskMsg.value = ''
  toolboxHint.value = '已退出小熊任务，可以自由搭积木啦！'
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
  taskMsg.value = '重新开始啦！先给数组篮装上 5, 3, 8, 2, 1。'
  taskMsgKind.value = 'info'
  toolboxHint.value = TASK_STEPS[0].tip
  scheduleFit()
}

const checkTaskStep = () => {
  if (!ws || taskDone.value) return
  // 最后一步自动帮孩子点一次运行并检查结果
  if (taskStep.value === TASK_STEPS.length - 1) {
    const hasPrint = ws.getAllBlocks(false).some((b) => b.type === 'pb_print')
    if (hasPrint && !taskOutputOk()) run()
  }
  const res = validateTask()
  taskMsg.value = res.msg
  taskMsgKind.value = res.ok ? 'ok' : 'warn'
  if (!res.ok) return
  if (taskStep.value >= TASK_STEPS.length - 1) {
    taskDone.value = true
    return
  }
  taskStep.value += 1
  taskMsg.value = `✅ ${res.msg} 进入第 ${taskStep.value + 1} 步。`
  toolboxHint.value = taskCurrent.value.tip
}

const autoTaskStep = () => {
  if (!ws || taskDone.value) return
  try {
    resetCodeFocus()
    ws.clear()
    buildTaskStep(ws, taskStep.value + 1)
    regen()
    runResult.value = null
    resultStale.value = false
    toolboxHint.value = taskCurrent.value.tip
    scheduleFit()
    checkTaskStep()
  } catch (e) {
    taskMsg.value = `自动摆放失败：${e?.message ?? e}，可以自己从左边拖积木试试。`
    taskMsgKind.value = 'warn'
  }
}

const onRegenSoon = () => {
  clearTimeout(regenTimer)
  regenTimer = setTimeout(regen, 250)
}

// 点开左边某个分类时，在画布下方显示这个分类“是干什么的”（孩子也能秒懂）
const onWorkspaceEvent = (e) => {
  if (e.type === Blockly.Events.TOOLBOX_ITEM_SELECT) {
    toolboxHint.value = TOOLBOX_HINTS[e.newItem] || DEFAULT_TOOLBOX_HINT
    return
  }
  // 移动画布、缩放、点选这些界面事件不改变积木代码，没必要反复重新生成
  if (e.isUiEvent) return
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
  ws.addChangeListener(onWorkspaceEvent)
  const el = wsDiv.value
  el.addEventListener('pointerover', onWsPointerOver, true)
  el.addEventListener('pointerout', onWsPointerOut, true)
  el.addEventListener('click', onWsClick, true)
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
  regen()
})

onBeforeUnmount(() => {
  clearTimeout(regenTimer)
  clearTimeout(fitTimer)
  clearTimeout(undoTimer)
  clearTimeout(codeNoticeTimer)
  const el = wsDiv.value
  el?.removeEventListener('pointerover', onWsPointerOver, true)
  el?.removeEventListener('pointerout', onWsPointerOut, true)
  el?.removeEventListener('click', onWsClick, true)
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
    // 先记住清空前的积木，孩子手滑点「清空」还能一键撤销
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
  toolboxHint.value = DEFAULT_TOOLBOX_HINT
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
    runResult.value = { ok: false, logs: [], error: '画布是空的：从左侧积木盒拖几块积木，或先加载一个示例。' }
    resultStale.value = false
    revealResultOnNarrow()
    return
  }
  runResult.value = runGenerated(jsCode.value)
  resultStale.value = false
  revealResultOnNarrow()
}

// 窄屏单栏时结果在画布和代码下面，运行后自动滚过去让孩子看到结果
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
</script>

<template>
  <div class="builder">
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
        <div class="builder__sub">拖一拖、拼一拼，把算法搭出来 ✨</div>
      </div>
      <div class="builder__spacer"></div>
      <div class="builder__examples">
        <span class="builder__examplesLabel">🍬 示例</span>
        <button v-for="(ex, i) in EXAMPLES" :key="ex.name" class="btn2" type="button" @click="loadExample(i)">
          {{ ex.name.replace(/^示例：/, '') }}
        </button>
      </div>
      <button class="btn2" type="button" :disabled="!hasBlocks" @click="fitView">✨ 适应画布</button>
      <button class="btn2" type="button" @click="clearCanvas">🧹 清空</button>
      <button class="builder__run" type="button" @click="run">▶ 运行</button>
    </header>

    <!-- 小熊排队任务：一步步引入新积木，可随时退出回自由搭建 -->
    <section v-if="taskActive" class="taskbar" aria-label="小熊排队任务">
      <template v-if="!taskDone">
        <div class="taskbar__main">
          <div class="taskbar__left">
            <div class="taskbar__head">
              <span class="taskbar__emoji" aria-hidden="true">🐻</span>
              <span class="taskbar__title">小熊排队任务</span>
              <span class="taskbar__progress">第 {{ taskStep + 1 }} / {{ TASK_STEPS.length }} 步</span>
              <span class="taskbar__new">新积木：{{ taskCurrent.newBlock }}</span>
            </div>
            <div class="taskbar__steptitle">{{ taskCurrent.title }}</div>
            <div class="taskbar__tip">{{ taskCurrent.tip }}</div>
          </div>
          <div class="taskbar__actions">
            <button class="taskbtn taskbtn--primary" type="button" @click="checkTaskStep">
              {{ taskStep === TASK_STEPS.length - 1 ? '▶ 运行并检查' : '✅ 检查一下' }}
            </button>
            <button
              class="taskbtn"
              type="button"
              title="按当前步骤自动摆好积木（会重新摆放画布）"
              @click="autoTaskStep"
            >
              🪄 帮我摆这一步
            </button>
            <button class="taskbtn taskbtn--ghost" type="button" @click="exitTask">退出任务</button>
          </div>
        </div>
        <div v-if="taskMsg" class="taskbar__msg" :class="`taskbar__msg--${taskMsgKind}`" role="status">
          {{ taskMsg }}
        </div>
        <div class="taskbar__dots" aria-hidden="true">
          <span
            v-for="(s, i) in TASK_STEPS"
            :key="s.key"
            class="taskbar__dot"
            :class="{ 'is-done': i < taskStep, 'is-now': i === taskStep }"
          ></span>
        </div>
      </template>
      <div v-else class="taskbar__done">
        <div class="taskbar__doneTitle">🎉 通关啦！小熊的数字排好队：[1, 2, 3, 5, 8]</div>
        <div class="taskbar__doneSub">你学会了：数组篮 → 数长度 → 重复做 → 条件交换 → 输出。</div>
        <div class="taskbar__actions">
          <button class="taskbtn taskbtn--primary" type="button" @click="restartTask">🔄 再走一遍</button>
          <button class="taskbtn" type="button" @click="exitTask">去自由搭建 →</button>
        </div>
      </div>
    </section>

    <div class="builder__main">
      <div class="builder__wscol">
        <div class="builder__wsbox">
          <div ref="wsDiv" class="builder__ws"></div>
          <div v-if="!hasBlocks" class="builder__emptyhint">
            <div class="builder__emptyhintCard">
              <div class="builder__emptyhintEmoji">🧸</div>
              <div class="builder__emptyhintTitle">从左侧「积木盒」拖积木到这里</div>
              <div class="builder__emptyhintSub">或点上方「🍬 示例」一键载入一个搭好的算法</div>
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
              <div class="blockmask__title">积木被遮住啦</div>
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
          <button class="tasklaunch" type="button" @click="startTask">🐻 小熊排队任务</button>
        </div>
      </div>

      <aside class="builder__panel">
        <section class="panelcard panelcard--code">
          <div class="panelcard__head panelcard__head--code">
            <div class="panelcard__title">📝 生成的 JavaScript</div>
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
          <div v-else-if="hasBlocks && !hideCode" class="codehint">
            🔗 点一行代码或一个积木，两边互相对应高亮
          </div>
          <div class="codewrap">
            <CodeBlock
              :code="jsCode || '// 从左侧拖积木到这里，代码会实时生成'"
              interactive
              :highlight-lines="activeCodeLines"
              @line-click="onCodeClick"
              @line-hover="onCodeHover"
            />
            <div v-if="hideCode" class="codemask">
              <div class="codemask__emoji" aria-hidden="true">🙈</div>
              <div class="codemask__title">代码被遮住啦</div>
              <div class="codemask__sub">看着左边积木，说说这段代码在做什么？</div>
              <button class="taskbtn taskbtn--primary" type="button" @click="hideCode = false">
                👀 揭晓代码
              </button>
            </div>
          </div>
        </section>

        <section ref="resultCard" class="panelcard panelcard--result">
          <div class="panelcard__head">
            <div class="panelcard__title">🍭 运行结果</div>
            <span v-if="runResult && resultStale" class="panelstale">🔄 积木改过啦，再点运行刷新</span>
          </div>
          <div v-if="!runResult" class="panelhint">🌱 还没运行哦～点右上角「▶ 运行」看看结果吧</div>
          <div v-else-if="runResult.error" class="panelerror">{{ runResult.error }}</div>
          <pre
            v-else
            class="panelout"
          ><code>{{ runResult.logs.length ? runResult.logs.join('\n') : '（✨ 运行成功，没有输出内容）' }}</code></pre>
        </section>

        <section v-if="activeSkills.length" class="panelcard panelcard--growth">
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

        <details class="panelcard panelcard--muted panelcard--howto">
          <summary class="howto__summary">
            <span>💡 怎么玩</span>
            <span class="howto__more">点开看小提示</span>
          </summary>
          <ul class="paneltips">
            <li>
              左边已经按「重复做 / 做选择 / 变量盒 / 数组篮 / 算一算 / 比一比 /
              输出」分好类，点开就能看到它是干什么的
            </li>
            <li>这里没有现成的算法块——用这些基础积木自己把算法一步步搭出来，搭的过程就是理解算法的过程</li>
            <li>先载入一个示例（如冒泡排序：双重循环 + 比较 + 交换），看懂每块的作用再改它</li>
            <li>搭完接上「📢 输出」积木，点「▶ 运行」验证你搭的算法对不对</li>
            <li>画布可拖空白处平移、滚轮缩放；积木跑偏了点「✨ 适应画布」拉回来</li>
          </ul>
        </details>
      </aside>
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
/* 小熊排队任务条 */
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
