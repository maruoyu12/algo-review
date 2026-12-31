<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ALGORITHMS } from '../data'
import { useProgress } from '../composables/useProgress'
import { useQuizBook } from '../composables/useQuizBook'
import { buildQuestionPool } from './dailyQuiz'
import { buildLearningReport } from './learningReport'

const emit = defineEmits(['close'])

const { get: getProgress } = useProgress()
const { recordEntries } = useQuizBook()

const progressEntries = computed(() =>
  ALGORITHMS.map((a) => ({ id: a.id, ...(getProgress(a.id) ?? { mastery: null, lastAt: 0 }) })),
)
const questionPool = computed(() => buildQuestionPool(ALGORITHMS))
const report = computed(() =>
  buildLearningReport({
    algos: ALGORITHMS,
    questionPool: questionPool.value,
    progressEntries: progressEntries.value,
    quizEntries: recordEntries.value,
    now: Date.now(),
  }),
)

const copyState = ref('')
const exportState = ref('')
let feedbackTimer = null
const flash = (target, text) => {
  copyState.value = ''
  exportState.value = ''
  if (target === 'copy') copyState.value = text
  else exportState.value = text
  clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => {
    copyState.value = ''
    exportState.value = ''
  }, 1800)
}

const copyBrief = async () => {
  const text = report.value.text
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
  flash('copy', ok ? '已复制 ✓' : '复制失败')
}

const downloadText = () => {
  const blob = new Blob([report.value.text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `学习报告-${report.value.date}.txt`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  flash('export', '已下载文字 ✓')
}

// 不依赖第三方库：用 canvas 画一张学习报告卡片并导出 PNG
const wrapCanvasText = (ctx, text, maxWidth) => {
  const lines = []
  for (const rawLine of String(text).split('\n')) {
    if (!rawLine) {
      lines.push('')
      continue
    }
    let cur = ''
    for (const ch of rawLine) {
      const test = cur + ch
      if (cur && ctx.measureText(test).width > maxWidth) {
        lines.push(cur)
        cur = ch
      } else {
        cur = test
      }
    }
    if (cur) lines.push(cur)
  }
  return lines
}

const savePng = () => {
  try {
    const r = report.value
    const W = 760
    const PAD = 36
    const innerW = W - PAD * 2
    const scale = 2
    const blocks = []
    const push = (kind, text) => blocks.push({ kind, text })

    push('title', `学习报告 · ${r.date}`)
    push('sub', '本地生成 · 不上传、不登录，可放心给家长看')
    push('gap', '')
    push(
      'summary',
      `今日：复习 ${r.stats.reviewedToday} 个算法 · 做题 ${r.stats.questionsToday} 道 · 答对 ${r.stats.rightToday} 道 · 错题待练 ${r.stats.weakQuestions} 道`,
    )
    push('gap', '')
    push('h', '今天弄懂了什么')
    push(
      'p',
      r.hasToday
        ? `${r.learnedTitles.length ? `看过：${r.learnedTitles.join('、')}。` : ''}${
            r.stats.questionsToday
              ? `做了 ${r.stats.questionsToday} 道题，答对 ${r.stats.rightToday} 道。`
              : ''
          }`
        : '今天还没有打开复习页，先从今日 5 题热热身吧。',
    )
    push('gap', '')
    push('h', '哪类还薄弱')
    if (r.weakAlgos.length) {
      for (const w of r.weakAlgos) {
        push('li', `${w.title}${w.title.includes(w.category) ? '' : `（${w.category}）`}：${w.reason}`)
      }
    } else {
      push('p', '目前没有明显薄弱项，错题本也是空的，继续保持。')
    }
    if (r.stats.wrongBookCount) {
      push('p', `错题本共 ${r.stats.wrongBookCount} 道题，其中 ${r.stats.weakQuestions} 道还没弄懂。`)
    }
    push('gap', '')
    push('h', '家长简报')
    for (const line of r.parentLines) push('p', line)
    push('gap', '')
    push('h', '下次建议')
    r.suggestions.forEach((s, i) => push('li', `${i + 1}. ${s}`))

    const measure = document.createElement('canvas').getContext('2d')
    const styles = {
      title: { font: '800 30px "PingFang SC","Microsoft YaHei",sans-serif', lh: 42, gap: 6 },
      sub: { font: '400 14px "PingFang SC","Microsoft YaHei",sans-serif', lh: 22, gap: 4 },
      summary: { font: '600 15px "PingFang SC","Microsoft YaHei",sans-serif', lh: 25, gap: 4 },
      h: { font: '800 19px "PingFang SC","Microsoft YaHei",sans-serif', lh: 30, gap: 4 },
      p: { font: '400 15px "PingFang SC","Microsoft YaHei",sans-serif', lh: 25, gap: 2 },
      li: { font: '400 15px "PingFang SC","Microsoft YaHei",sans-serif', lh: 25, gap: 2 },
      gap: { font: '400 12px sans-serif', lh: 10, gap: 0 },
    }
    const layout = []
    let contentH = 0
    for (const b of blocks) {
      const st = styles[b.kind] || styles.p
      measure.font = st.font
      const wrapped =
        b.kind === 'gap' ? [''] : wrapCanvasText(measure, b.text, b.kind === 'li' ? innerW - 16 : innerW)
      layout.push({ ...b, lines: wrapped, st, indent: b.kind === 'li' ? 16 : 0 })
      contentH += wrapped.length * st.lh + st.gap
    }
    const H = Math.max(520, contentH + PAD * 2 + 46)
    const canvas = document.createElement('canvas')
    canvas.width = W * scale
    canvas.height = H * scale
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)

    // 背景卡片
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#fffdfb')
    bg.addColorStop(1, '#faf5ff')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    // 顶部装饰条
    const top = ctx.createLinearGradient(0, 0, W, 0)
    top.addColorStop(0, '#a78bfa')
    top.addColorStop(1, '#f0abfc')
    ctx.fillStyle = top
    ctx.fillRect(0, 0, W, 10)

    let y = PAD + 26
    for (const item of layout) {
      const { kind, lines, st, indent } = item
      for (const line of lines) {
        if (line) {
          ctx.font = st.font
          if (kind === 'title') ctx.fillStyle = '#3b2f52'
          else if (kind === 'h') ctx.fillStyle = '#7c3aed'
          else if (kind === 'sub') ctx.fillStyle = '#8b7d9c'
          else if (kind === 'summary') ctx.fillStyle = '#4c3a63'
          else ctx.fillStyle = '#4b4358'
          ctx.fillText(line, PAD + indent, y)
        }
        y += st.lh
      }
      y += st.gap
    }
    // 分隔装饰线
    ctx.strokeStyle = '#eadcff'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(PAD, H - 38)
    ctx.lineTo(W - PAD, H - 38)
    ctx.stroke()
    ctx.font = '400 12px "PingFang SC","Microsoft YaHei",sans-serif'
    ctx.fillStyle = '#a394b5'
    ctx.fillText('算法复习 · 学习报告 · 保存在本机', PAD, H - 18)

    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `学习报告-${r.date}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
    flash('export', '已保存图片 ✓')
  } catch {
    flash('export', '保存失败，请重试')
  }
}

let prevOverflow = ''
const onKeydown = (e) => {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => {
  prevOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  clearTimeout(feedbackTimer)
  document.body.style.overflow = prevOverflow
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="lr" role="dialog" aria-modal="true" aria-label="学习报告与家长简报" @click.self="emit('close')">
    <div class="lr__card">
      <header class="lr__head">
        <div>
          <div class="lr__title">📊 学习报告 · 家长简报</div>
          <div class="lr__sub">
            完全本地生成，不上传、不登录；可导出图片或文字{{ report.date ? ` · ${report.date}` : '' }}
          </div>
        </div>
        <button class="lr__close" type="button" aria-label="关闭" @click="emit('close')">✕</button>
      </header>

      <div class="lr__body">
        <div class="lr__stats">
          <div class="lr__stat">
            <div class="lr__statnum">{{ report.stats.reviewedToday }}</div>
            <div class="lr__statlabel">今日复习算法</div>
          </div>
          <div class="lr__stat">
            <div class="lr__statnum">{{ report.stats.questionsToday }}</div>
            <div class="lr__statlabel">今日做题</div>
          </div>
          <div class="lr__stat">
            <div class="lr__statnum">{{ report.stats.rightToday }}</div>
            <div class="lr__statlabel">今日答对</div>
          </div>
          <div class="lr__stat">
            <div class="lr__statnum">{{ report.stats.weakQuestions }}</div>
            <div class="lr__statlabel">错题待弄懂</div>
          </div>
        </div>

        <section class="lr__sec">
          <h3 class="lr__h">🌱 今天弄懂了什么</h3>
          <div v-if="report.hasToday" class="lr__cardbox">
            <div v-if="report.learnedTitles.length" class="lr__chips">
              <span v-for="t in report.learnedTitles" :key="t" class="lr__chip">✓ {{ t }}</span>
            </div>
            <p v-if="report.stats.questionsToday" class="lr__p">
              今天做了 {{ report.stats.questionsToday }} 道小题，答对 {{ report.stats.rightToday }} 道{{
                report.stats.wrongToday ? '，有做错的题也改对啦，真棒！' : '，继续保持！'
              }}
            </p>
            <p v-else class="lr__p">今天看过的算法已经记在上面的小标签里啦。</p>
          </div>
          <div v-else class="lr__emptybox">今天还没有打开复习页，先花 5 分钟做「今日 5 题」热热身吧。</div>
        </section>

        <section class="lr__sec">
          <h3 class="lr__h">🧐 哪类还薄弱</h3>
          <div v-if="report.weakAlgos.length" class="lr__cardbox">
            <div v-if="report.weakCategories.length" class="lr__chips">
              <span v-for="c in report.weakCategories" :key="c.category" class="lr__chip lr__chip--weak">
                {{ c.category }} · 需巩固
              </span>
            </div>
            <ul class="lr__weaklist">
              <li v-for="w in report.weakAlgos" :key="w.id">
                <strong>{{ w.title }}</strong>
                <span class="lr__wmeta">{{ w.category }} · {{ w.reason }}</span>
              </li>
            </ul>
            <p v-if="report.stats.wrongBookCount" class="lr__p lr__psmall">
              错题本一共 {{ report.stats.wrongBookCount }} 道题，其中 {{ report.stats.weakQuestions }}
              道还没弄懂。
            </p>
          </div>
          <div v-else class="lr__goodbox">🌟 目前没有明显薄弱项，错题本也是空的，保持住呀！</div>
        </section>

        <section class="lr__sec">
          <h3 class="lr__h">🗣 家长简报（照着念就行）</h3>
          <div class="lr__brief">
            <p v-for="(line, i) in report.parentLines" :key="i">{{ line }}</p>
          </div>
        </section>

        <section class="lr__sec">
          <h3 class="lr__h">🎯 下次建议</h3>
          <ol class="lr__suggest">
            <li v-for="(s, i) in report.suggestions" :key="i">{{ s }}</li>
          </ol>
        </section>
      </div>

      <footer class="lr__foot">
        <span v-if="exportState || copyState" class="lr__feedback" role="status">
          {{ exportState || copyState }}
        </span>
        <button class="lr__btn lr__btn--primary" type="button" @click="savePng">🖼 保存为图片</button>
        <button class="lr__btn" type="button" @click="copyBrief">
          {{ copyState === '已复制 ✓' ? '✅ 已复制' : '📋 复制简报文字' }}
        </button>
        <button class="lr__btn" type="button" @click="downloadText">⬇️ 下载文字</button>
        <button class="lr__btn lr__btn--ghost" type="button" @click="emit('close')">关闭</button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.lr {
  position: fixed;
  inset: 0;
  z-index: 85;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(42, 30, 48, 0.42);
  backdrop-filter: blur(5px);
}
.lr__card {
  width: min(760px, 100%);
  max-height: min(90vh, 860px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 24px;
  border: 1px solid var(--accent-border);
  background:
    radial-gradient(
      460px 220px at 100% 0%,
      color-mix(in srgb, var(--accent-bg) 80%, transparent),
      transparent 70%
    ),
    var(--panel);
  box-shadow: 0 28px 60px -24px rgba(50, 28, 70, 0.45);
  color: var(--text);
}
.lr__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px 11px;
  border-bottom: 1px solid var(--border);
}
.lr__title {
  font-size: 18px;
  font-weight: 800;
  color: var(--text-h);
}
.lr__sub {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
}
.lr__close {
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  font-size: 14px;
  cursor: pointer;
}
.lr__close:hover {
  border-color: var(--accent-border);
}
.lr__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 20px 16px;
}
.lr__stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.lr__stat {
  padding: 10px 8px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: color-mix(in srgb, var(--panel) 78%, var(--code-bg));
  text-align: center;
}
.lr__statnum {
  font-size: 21px;
  font-weight: 800;
  color: var(--text-h);
  line-height: 1.2;
}
.lr__statlabel {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--muted);
}
.lr__sec {
  margin-top: 14px;
}
.lr__h {
  margin: 0 0 7px;
  font-size: 14px;
  font-weight: 800;
  color: var(--text-h);
}
.lr__cardbox,
.lr__brief,
.lr__emptybox,
.lr__goodbox {
  padding: 11px 13px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: var(--panel);
}
.lr__emptybox {
  border-style: dashed;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
}
.lr__goodbox {
  border-color: color-mix(in srgb, #22c55e 42%, var(--border));
  background: color-mix(in srgb, #22c55e 9%, var(--panel));
  color: var(--text-h);
  font-size: 13px;
  line-height: 1.6;
}
.lr__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.lr__chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, #22c55e 42%, var(--border));
  background: color-mix(in srgb, #22c55e 9%, var(--panel));
  color: var(--text-h);
  font-size: 12px;
  font-weight: 650;
}
.lr__chip--weak {
  border-color: color-mix(in srgb, #f59e0b 46%, var(--border));
  background: color-mix(in srgb, #f59e0b 10%, var(--panel));
}
.lr__p {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--text);
}
.lr__psmall {
  font-size: 12px;
  color: var(--muted);
}
.lr__weaklist {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.lr__weaklist li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  font-size: 13px;
  color: var(--text-h);
}
.lr__wmeta {
  font-size: 12px;
  color: var(--muted);
}
.lr__brief p {
  margin: 0 0 6px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--text-h);
}
.lr__brief p:last-child {
  margin-bottom: 0;
}
.lr__suggest {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--text);
}
.lr__foot {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 7px;
  padding: 11px 20px 14px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 88%, var(--code-bg));
}
.lr__feedback {
  margin-right: auto;
  font-size: 12px;
  font-weight: 650;
  color: #3d8b58;
}
.lr__btn {
  min-height: var(--control-h-sm, 34px);
  padding: 6px 12px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text-h);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 650;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    border-color 0.15s ease;
}
.lr__btn:hover {
  border-color: var(--accent-border);
  transform: translateY(-1px);
}
.lr__btn--primary {
  border-color: transparent;
  background: linear-gradient(135deg, var(--accent) 0%, color-mix(in srgb, var(--accent) 78%, #7c3aed) 100%);
  color: var(--accent-ink);
  font-weight: 750;
  box-shadow: 0 8px 16px -10px color-mix(in srgb, var(--accent) 70%, transparent);
}
.lr__btn--ghost {
  border-style: dashed;
  background: transparent;
  color: var(--muted);
}
@media (max-width: 560px) {
  .lr {
    padding: 8px;
  }
  .lr__card {
    max-height: 94vh;
    border-radius: 18px;
  }
  .lr__head {
    padding: 13px 14px 9px;
  }
  .lr__body {
    padding: 12px 14px 14px;
  }
  .lr__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .lr__foot {
    padding: 10px 14px 12px;
  }
  .lr__feedback {
    flex-basis: 100%;
  }
  .lr__btn {
    flex: 1 1 auto;
    text-align: center;
  }
}
</style>
