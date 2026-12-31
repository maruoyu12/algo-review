// E1 规则式苏格拉底提示：纯本地规则，只给反问或下一步线索，绝不直接说出答案
export const SOCRATIC_MAX = 3

const hasAny = (text, words) => words.some((w) => text.includes(w))

/**
 * 根据题干关键词、是否有代码片段、题型生成 3 条渐进提示。
 * 提示只引导思考方向（反问 / 检查方法），不会点出正确选项。
 */
export function buildSocraticHints(question, algo = null) {
  const prompt = String(question?.prompt ?? '')
  const hasSnippet = Boolean(question?.snippet)
  const isAiCheck = question?.kind === 'ai'
  const complexity = hasAny(prompt, ['复杂度', 'O(', '多少轮', '多快'])
  const codey =
    hasSnippet || hasAny(prompt, ['代码', 'while', 'for (', 'if (', 'return', '循环', '下标', '边界'])
  const stepwise = hasAny(prompt, ['第一步', '下一步', '接下来', '之后', '然后', '应该'])
  const calc = hasAny(prompt, ['输出', '结果', '返回', '得到', '会变成', '变成', '算'])
  const judge = hasAny(prompt, ['对吗', '对不对', '错在哪', '错误', '说法', '可靠', '判断'])

  let hints
  if (complexity) {
    hints = [
      '先问自己：这段代码大概要循环多少轮？每一轮又做了多少事？',
      '再找最坏情况：输入变成 n 时，循环轮数和每轮的工作量分别是多少？',
      '把这两个量合在一起对照选项，看看有没有漏掉 log 或把顺序写反？',
    ]
  } else if (codey) {
    hints = [
      '先当小老师，逐行读代码：循环从哪开始？什么时候停？有没有照顾到空数组或最后一个元素？',
      '把题目里的最小例子代进去，手动走 1 步，盯住变量（下标 / 指针 / 计数器）怎么变。',
      '再检查边界：把输入换成“空、只剩 1 个、全部相等”，这个说法还站得住吗？',
    ]
  } else if (stepwise) {
    hints = [
      '先看题目问的是哪一步：这一步会让哪个数或哪段范围发生变化？',
      '把最小例子代进去，只做题目问的这一步，看看哪个数或哪个位置先确定下来。',
      '拿你的结果对照选项，有没有哪一项和刚才手动走出来的不一样？',
    ]
  } else if (calc) {
    hints = [
      '先别急着下结论：挑题目里最小的例子，一步一步算出中间结果，再和选项对照。',
      '问自己：这一步操作之后，哪个位置 / 哪个数一定会先确定下来？',
      '把你的选择放回例子里验证一遍，最先出现的中间结果和选项对得上吗？',
    ]
  } else if (judge) {
    hints = [
      '先别急着同意：这个说法在什么情况下成立？有没有被它说漏的条件？',
      '举个小反例试试：换成空输入、只有 1 个数、或者有重复值，它还成立吗？',
      '把选项逐一当成“是真的会怎样”推一遍，哪一个能通过举反例这一关？',
    ]
  } else {
    hints = [
      '先读题，圈出关键词：它到底在问“怎么做 / 为什么 / 哪一个”？',
      '试着用自己的话把题目复述一遍，再说出下一步你会先检查什么。',
      '把选项逐一对照题目条件，先排除掉和条件明显冲突的那个。',
    ]
  }

  if (isAiCheck) {
    hints = hints.map((h, i) => (i === 0 ? `像小老师一样检查 AI：它有没有偷换条件或漏掉边界？${h}` : h))
  }
  if (algo?.title) {
    hints = hints.map((h, i) => (i === hints.length - 1 ? `${h}（想想「${algo.title}」的核心步骤）` : h))
  }
  return hints
}
