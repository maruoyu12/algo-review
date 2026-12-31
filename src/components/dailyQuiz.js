// 今日 5 题推荐：纯本地计算，综合「错题 + 没掌握 + 最久没看」打分
import { buildQuizQuestions } from './quizQuestions'
import { buildAiCheckQuestions } from './aiCheckQuestions'

export const DAILY_COUNT = 5
const DAY_MS = 24 * 60 * 60 * 1000

/** 把全部算法的随堂小题 + AI 审题摊平成题库 */
export function buildQuestionPool(algos) {
  const list = algos ?? []
  return list.flatMap((algo) => {
    const meta = { algoId: algo.id, algoTitle: algo.title, algoCategory: algo.category }
    return [
      ...buildQuizQuestions(algo, list).map((q) => ({ ...q, ...meta })),
      ...buildAiCheckQuestions(algo).map((q) => ({ ...q, ...meta })),
    ]
  })
}

function buildReason({ rec, prog, ageDays, lastAt }) {
  const parts = []
  if (rec && rec.wrong > 0) {
    parts.push(rec.right >= rec.wrong && rec.right > 0 ? '错题 · 已纠正' : `错过 ${rec.wrong} 次`)
  } else if (rec && (rec.reveals ?? 0) > 0 && (rec.right ?? 0) === 0) {
    parts.push('看过解析还没答对')
  }
  const m = prog?.mastery
  if (m === 0) parts.push('标记为不会')
  else if (m === 1) parts.push('标记为模糊')
  else if (m === 2) parts.push('已掌握')
  else if (!rec) parts.push('还没学过')
  if (!lastAt) parts.push('还没看过')
  else if (ageDays >= 1) parts.push(`${Math.floor(ageDays)} 天没看`)
  if (!parts.length) parts.push('巩固一下')
  return parts.join(' · ')
}

/**
 * 推荐今日题目
 * 打分因素：
 * - 错题：错过次数越多分数越高；最近一次答错还没纠正额外加分
 * - 掌握度：进度里标记「不会 / 模糊」优先，没记录次之，已掌握最低（仍可能因错题入选）
 * - 最久没看：距离上次看（做题或打开详情）越久分越高
 * 每个算法最多先取 2 题，保证 5 题来自多个算法；不够再补满
 */
export function recommendDailyQuestions(
  pool,
  { getProgress, getRecord, now = Date.now(), count = DAILY_COUNT } = {},
) {
  const scored = (pool ?? []).map((q) => {
    const rec = getRecord?.(q.id) ?? null
    const prog = getProgress?.(q.algoId) ?? null
    const mastery = prog?.mastery ?? null
    const lastAt = Math.max(rec?.lastAt ?? 0, prog?.lastAt ?? 0)
    const ageDays = lastAt ? Math.max(0, (now - lastAt) / DAY_MS) : 99
    const wrongScore = rec ? Math.min(rec.wrong ?? 0, 3) * 18 : 0
    const unresolvedWrong =
      rec && (rec.wrong ?? 0) > 0 && (rec.lastWrongAt ?? 0) >= (rec.lastCorrectAt ?? 0) ? 12 : 0
    const masteryScore = mastery === 0 ? 24 : mastery === 1 ? 15 : mastery === 2 ? 0 : 10
    const neverSeenScore = lastAt ? 0 : 8
    const revealScore = rec && (rec.reveals ?? 0) > 0 && (rec.right ?? 0) === 0 ? 5 : 0
    const ageScore = Math.min(ageDays, 14) * 1.1
    const score = wrongScore + unresolvedWrong + masteryScore + neverSeenScore + revealScore + ageScore
    return { q, score, rec, prog, ageDays, lastAt }
  })
  scored.sort((a, b) => b.score - a.score || String(a.q.id).localeCompare(String(b.q.id)))

  const picked = []
  const pickedIds = new Set()
  const perAlgo = new Map()
  for (const item of scored) {
    if ((perAlgo.get(item.q.algoId) ?? 0) >= 2) continue
    picked.push(item)
    pickedIds.add(item.q.id)
    perAlgo.set(item.q.algoId, (perAlgo.get(item.q.algoId) ?? 0) + 1)
    if (picked.length >= count) break
  }
  if (picked.length < count) {
    for (const item of scored) {
      if (pickedIds.has(item.q.id)) continue
      picked.push(item)
      pickedIds.add(item.q.id)
      if (picked.length >= count) break
    }
  }
  return picked.slice(0, count).map((item) => ({
    ...item.q,
    score: Math.round(item.score * 10) / 10,
    reason: buildReason(item),
  }))
}

/** 单题推荐理由（错题本 / 今日题目卡片展示用） */
export function reasonForQuestion(q, { getProgress, getRecord, now = Date.now() } = {}) {
  const rec = getRecord?.(q.id) ?? null
  const prog = getProgress?.(q.algoId) ?? null
  const lastAt = Math.max(rec?.lastAt ?? 0, prog?.lastAt ?? 0)
  const ageDays = lastAt ? Math.max(0, (now - lastAt) / DAY_MS) : 99
  return buildReason({ rec, prog, ageDays, lastAt })
}

/** 本地日期字符串 YYYY-MM-DD（用于每天固定一组“今日 5 题”） */
export function localDateKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
