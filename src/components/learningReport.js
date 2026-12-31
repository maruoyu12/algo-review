// 学习报告 / 家长简报：全部根据本地进度 + 错题本计算，不联网、不登录
import { questionMastery } from '../composables/useQuizBook'
import { localDateKey } from './dailyQuiz'

export function buildLearningReport({
  algos = [],
  questionPool = [],
  progressEntries = [],
  quizEntries = [],
  now = Date.now(),
} = {}) {
  const date = localDateKey(new Date(now))
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const todayStart = start.getTime()

  const algoById = new Map(algos.map((a) => [a.id, a]))
  const progressById = new Map(progressEntries.map((p) => [p.id, p]))
  const poolById = new Map(questionPool.map((q) => [q.id, q]))

  const reviewedToday = []
  for (const a of algos) {
    const p = progressById.get(a.id)
    if (p?.lastAt && p.lastAt >= todayStart) reviewedToday.push(a)
  }

  let questionsToday = 0
  let rightToday = 0
  let wrongToday = 0
  const questionAlgoToday = new Set()
  const questionRecords = []
  for (const rec of quizEntries) {
    const q = poolById.get(rec.questionId)
    const algoId = rec.algoId || q?.algoId || ''
    const algo = algoById.get(algoId)
    const wrongT = (rec.lastWrongAt ?? 0) >= todayStart
    const rightT = (rec.lastCorrectAt ?? 0) >= todayStart
    const activeToday = wrongT || rightT || (rec.lastAt ?? 0) >= todayStart
    if (activeToday) {
      questionsToday += 1
      if (wrongT) wrongToday += 1
      if (rightT) rightToday += 1
      if (algoId) questionAlgoToday.add(algoId)
    }
    questionRecords.push({ rec, q, algo })
  }

  // 今天弄懂了什么：今天打开过的算法 + 今天做过的题所属算法
  const learnedMap = new Map()
  for (const a of reviewedToday) learnedMap.set(a.id, a)
  for (const id of questionAlgoToday) {
    const a = algoById.get(id)
    if (a) learnedMap.set(a.id, a)
  }
  const learned = [...learnedMap.values()]
  const learnedTitles = learned.map((a) => a.title)

  // 薄弱算法 & 薄弱类别
  const weakAlgoMap = new Map()
  const addWeak = (algo, weight, reason) => {
    if (!algo) return
    const cur = weakAlgoMap.get(algo.id) ?? { algo, weight: 0, reasons: [] }
    cur.weight += weight
    if (reason && !cur.reasons.includes(reason)) cur.reasons.push(reason)
    weakAlgoMap.set(algo.id, cur)
  }
  for (const a of algos) {
    const p = progressById.get(a.id)
    if (p?.mastery === 0) addWeak(a, 3, '标记为不会')
    else if (p?.mastery === 1) addWeak(a, 2, '标记为模糊')
  }
  let wrongBookCount = 0
  let weakQuestions = 0
  for (const { rec, algo } of questionRecords) {
    const m = questionMastery(rec)
    const inBook = (rec.wrong ?? 0) > 0 || ((rec.reveals ?? 0) > 0 && (rec.right ?? 0) === 0)
    if (inBook) wrongBookCount += 1
    if (inBook && m < 2) {
      weakQuestions += 1
      addWeak(algo, 1, `错题本里 ${rec.wrong > 0 ? `错过 ${rec.wrong} 次` : '看过解析还没答对'}`)
    }
  }

  const categoryCount = new Map()
  for (const { algo, weight } of weakAlgoMap.values()) {
    const cat = algo?.category || '其他'
    categoryCount.set(cat, (categoryCount.get(cat) ?? 0) + weight)
  }
  const weakCategories = [...categoryCount.entries()]
    .map(([category, weight]) => ({ category, weight }))
    .sort((a, b) => b.weight - a.weight)
  const weakAlgos = [...weakAlgoMap.values()]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5)
    .map(({ algo, reasons }) => ({
      id: algo.id,
      title: algo.title,
      category: algo.category,
      reason: reasons.join('、'),
    }))

  // 下次建议：按当前情况给 2–3 条大白话建议
  const suggestions = []
  if (weakQuestions > 0) {
    suggestions.push(
      `错题本里还有 ${weakQuestions} 道题没弄懂，先点「错题本 → 练一遍错题」，把不会的题再试一次。`,
    )
  }
  if (weakCategories.length) {
    const top = weakCategories[0].category
    suggestions.push(`「${top}」这一类有点薄弱，挑 1 个算法看「看演示」再点「自测模式」。`)
  }
  if (reviewedToday.length === 0 && questionsToday === 0) {
    suggestions.push('今天还没开始，先花 5 分钟做「今日 5 题」热热身。')
  }
  if (!suggestions.length) {
    suggestions.push('目前没有明显薄弱项，可以挑收藏 ⭐ 的算法，试着自己不看代码讲一遍思路。')
  }
  if (suggestions.length < 3) {
    suggestions.push('一次不用学太多，把 1 道题彻底弄懂，比匆匆刷 10 道题更有用。')
  }

  // 家长能读懂的大白话简报
  const hasToday = learned.length > 0 || questionsToday > 0
  const parentLines = []
  if (hasToday) {
    parentLines.push(
      `今天${learned.length ? `看了 ${learned.length} 个算法（${learnedTitles.slice(0, 4).join('、')}${learnedTitles.length > 4 ? ' 等' : ''}）` : ''}${learned.length && questionsToday ? '，' : ''}${questionsToday ? `做了 ${questionsToday} 道小题，其中 ${rightToday} 道答对` : ''}。`,
    )
  } else {
    parentLines.push('今天还没有打开复习页，暂时没有新的学习记录。')
  }
  if (weakCategories.length) {
    const names = weakCategories
      .slice(0, 2)
      .map((c) => c.category)
      .join('、')
    parentLines.push(
      `目前在「${names}」这类内容上还不够稳，错题本里有 ${wrongBookCount} 道题，其中 ${weakQuestions} 道还没弄懂。`,
    )
  } else if (wrongBookCount > 0) {
    parentLines.push(`错题本里记了 ${wrongBookCount} 道题，不过都已经纠正过来，再巩固一下就好。`)
  } else {
    parentLines.push('目前没有明显薄弱的地方，错题本也是空的。')
  }
  parentLines.push(`下次可以这样做：${suggestions[0]}`)

  const stats = {
    reviewedToday: reviewedToday.length,
    questionsToday,
    rightToday,
    wrongToday,
    wrongBookCount,
    weakQuestions,
  }

  const text = [
    `学习报告 · ${date}`,
    '',
    '【今天弄懂了什么】',
    hasToday
      ? `复习了 ${learned.length} 个算法：${learnedTitles.join('、') || '暂无'}；做了 ${questionsToday} 道题，答对 ${rightToday} 道。`
      : '今天还没有学习记录，先做 5 道今日 5 题热热身吧。',
    '',
    '【哪类还薄弱】',
    weakAlgos.length
      ? weakAlgos.map((w) => `${w.title}（${w.category}）：${w.reason}`).join('\n')
      : '目前没有明显薄弱项。',
    wrongBookCount ? `错题本共 ${wrongBookCount} 道题，其中 ${weakQuestions} 道还没掌握。` : '错题本是空的。',
    '',
    '【下次建议】',
    suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n'),
  ].join('\n')

  return {
    date,
    stats,
    learnedTitles,
    weakCategories,
    weakAlgos,
    suggestions,
    parentLines,
    text,
    hasToday,
  }
}
