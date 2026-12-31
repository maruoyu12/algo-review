// 自测 2.0 随堂小题：每个算法 2–3 道单选题
// 高频 10 个算法配专门题目（排序步骤 / 选下一步 / 找错），其余算法自动生成思路题 + 复杂度题

const QUESTION_BANK = {
  'bubble-sort': [
    {
      prompt: '冒泡排序比较相邻的 5 和 3（5 在左），下一步应该？',
      options: ['交换它们，让 5 往右“冒”', '不交换，继续比下一对', '把 3 放到数组末尾'],
      answer: 0,
      explain: '左边 5 > 右边 3，大的往右冒，所以交换。',
    },
    {
      prompt: '冒泡排序某一轮结束后，哪一部分一定已经排好？',
      options: ['最左边的几个数', '最右边的 1 个数（本轮最大值）', '中间位置的数'],
      answer: 1,
      explain: '每一轮都会把剩下元素里最大的“冒”到当前最右边。',
    },
    {
      prompt: '下面哪个写法能体现冒泡排序的优化？',
      options: ['每轮都重新比较全部元素', '如果某一轮没有发生交换，就提前结束', '把每个数直接和第一个数比较'],
      answer: 1,
      explain: '没有交换说明已经有序，可以提前 break，最好情况是 O(n)。',
    },
  ],
  'insertion-sort': [
    {
      prompt: '插入排序中，当前要插入的数 x 应该怎么处理前面已经排好的部分？',
      options: ['从右往左，把比 x 大的数依次往后挪', '从左往右，把比 x 小的数依次往后挪', '直接放到数组最后'],
      answer: 0,
      explain: '前面已经排好序，从右往左找位置，大的往后挪，空出来的位置给 x。',
    },
    {
      prompt: '对 [5,1,4,2,8] 做插入排序，取出 1 后第一步会发生什么？',
      options: ['1 和 5 比较，5 往后挪一格', '1 直接放到末尾', '4 和 5 交换'],
      answer: 0,
      explain: '1 < 5，所以 5 往后挪一格，1 准备插到最前面。',
    },
    {
      prompt: '插入排序在什么情况下特别快？',
      options: ['数据完全逆序时', '数据已经基本有序时', '数据里全是重复值时'],
      answer: 1,
      explain: '基本有序时每个数只需要挪很少几次，最好情况接近 O(n)。',
    },
  ],
  'selection-sort': [
    {
      prompt: '对 [64,25,12,22,11] 做第一轮选择排序，找到的最小值是多少？',
      options: ['11', '64', '12'],
      answer: 0,
      explain: '第一轮扫描整个数组，最小值是 11，并和第一个位置的 64 交换。',
    },
    {
      prompt: '选择排序每一轮最多交换几次？',
      options: ['每个数都交换一次', '最多 1 次（把找到的最小值换到当前位置）', '和数组长度一样多次'],
      answer: 1,
      explain: '每轮只把找到的最小值和当前位置交换一次（也可能 0 次）。',
    },
    {
      prompt: '下面哪段描述是选择排序的核心？',
      options: [
        '相邻两个数比较，左边大就交换',
        '固定当前位置 i，在 i 后面找最小值的下标 minIdx，再交换',
        '把第一个数当基准，把小的放左边',
      ],
      answer: 1,
      explain: '选最小、记下标、再交换，是选择排序的固定套路。',
    },
  ],
  'merge-sort': [
    {
      prompt: '归并排序的“分治”是先做什么？',
      options: [
        '先选一个基准把数组分成左右两边',
        '把数组不断对半劈开，直到每段只剩 1 个数',
        '先找出最大值放到最后',
      ],
      answer: 1,
      explain: '归并先对半拆分到单元素，再一层层合并有序段。',
    },
    {
      prompt: '合并两个有序数组 [1,4] 和 [2,3] 时，第一步选谁？',
      options: ['先放 1（两边排头较小）', '先放 4（左边最后一个）', '先放 3（右边最后一个）'],
      answer: 0,
      explain: '双指针比较两边排头 1 和 2，较小的 1 先放。',
    },
    {
      prompt: '归并排序一般需要多少额外空间？',
      options: ['O(1)', 'O(log n)', 'O(n)'],
      answer: 2,
      explain: '合并时需要临时数组，额外空间是 O(n)。',
    },
  ],
  'quick-sort': [
    {
      prompt: '快排选好基准 pivot 后，一次划分的目标是？',
      options: [
        '让基准左边的数都不大于它，右边的数都不小于它',
        '让整个数组直接变成完全有序',
        '把最大的数放到最右边',
      ],
      answer: 0,
      explain: '一次划分只保证基准归位、左小右大，左右两边还要递归。',
    },
    {
      prompt: '使用双指针划分时，i <= j 条件下交换后应该？',
      options: ['只移动 i', 'i++ 和 j-- 同时移动', '什么都不动，继续比较'],
      answer: 1,
      explain: '交换后两边都已经满足要求，i 往右、j 往左继续向中间靠拢。',
    },
    {
      prompt: '快排什么时候会退化到 O(n²)？',
      options: [
        '每次刚好选到中间数做基准',
        '数组已经有序，却总选最左或最右做基准',
        '数组元素全部相等时一定退化',
      ],
      answer: 1,
      explain: '有序数组加端点基准会让划分极不均匀；选中间基准更稳。',
    },
  ],
  'binary-search': [
    {
      prompt: '在有序数组 [1,3,4,6,7,9,11] 中找 7，第一步比较中间数 6 后应该？',
      options: ['丢掉右半边，往左找', '丢掉左半边，往右找', '从第一个数重新找'],
      answer: 1,
      explain: '6 < 7，目标只可能在右半边，让 left = mid + 1。',
    },
    {
      prompt: '二分查找的循环条件为什么写成 l <= r 而不是 l < r？',
      options: ['写成 < 也可以，没区别', '防止只剩一个元素时被提前跳过', '为了跑得更快'],
      answer: 1,
      explain: 'l == r 时还剩一个候选数，必须检查；写成 < 会漏掉它。',
    },
    {
      prompt: '下面哪种情况不能直接用二分查找？',
      options: ['数组已经从小到大排好', '数组乱序，没有排序', '数组里有重复元素'],
      answer: 1,
      explain: '二分的“每次砍一半”依赖有序；乱序数组不能直接二分。',
    },
  ],
  'two-sum-sorted': [
    {
      prompt: '有序数组 [1,2,3,4,6,7,8] 找两数之和 10，初始 i=0（1），j=6（8），和是 9，下一步？',
      options: ['j--，换小一点的右边', 'i++，换大一点的左边', '直接返回 [0,6]'],
      answer: 1,
      explain: '9 < 10，左边太小了，i 往右移变大一点。',
    },
    {
      prompt: '为什么双指针能保证不漏掉答案？',
      options: ['因为每次都能排除掉不可能的那一端', '因为只检查了 i=j 的情况', '因为数组刚好没有重复元素'],
      answer: 0,
      explain: '有序性保证：和太小则包含 arr[i] 的组合都达不到 target，可以放心 i++。',
    },
    {
      prompt: '两数之和（有序）要求 i < j 而不是 i <= j，原因是？',
      options: ['同一个元素不能用两次', '因为 i=j 时数组会越界', '没有原因，写 <= 也可以'],
      answer: 0,
      explain: '题目要求两个不同的数，i=j 会把同一个数用两次。',
    },
  ],
  'two-sum-unsorted': [
    {
      prompt: '无序数组 [2,7,11,15] 找 target=9，扫到 7 时应该先做什么？',
      options: ['先算 need = 9 - 7 = 2，查 seen 里有没有 2', '先把 7 放进 seen，再去查 2', '跳过 7'],
      answer: 0,
      explain: '先查 need 再存当前数，避免同一个元素被用两次。',
    },
    {
      prompt: '哈希表 seen 里应该存什么？',
      options: ['只存数值，不需要下标', '存“数值 → 下标”，返回时才能给出两个位置', '存数字出现的次数'],
      answer: 1,
      explain: '需要返回两个下标，所以要把数值映射到下标。',
    },
    {
      prompt: '两数之和（哈希）的时间、空间复杂度是？',
      options: ['时间 O(n)，空间 O(n)', '时间 O(n log n)，空间 O(1)', '时间 O(n²)，空间 O(n)'],
      answer: 0,
      explain: '扫一遍数组 O(n)，哈希表最多存 n 个数 O(n)。',
    },
  ],
  'valid-parentheses': [
    {
      prompt: '扫描 "([]){}" 到字符 "]" 时，栈顶应该是？',
      options: ['"("', '"["', '"{"'],
      answer: 1,
      explain: '"]" 要和最近压入的 "[" 配对，栈顶是 "["。',
    },
    {
      prompt: '字符串 "(()" 扫描结束后，为什么是无效的？',
      options: ['因为右括号太少了', '因为栈里还剩一个 "(" 没有匹配', '因为不能出现嵌套括号'],
      answer: 1,
      explain: '最后必须检查栈空；栈里剩 "(" 说明左括号没有配对。',
    },
    {
      prompt: '遇到右括号时如果栈是空的，应该？',
      options: ['继续扫描', '返回 false（右括号多了）', '把右括号压入栈'],
      answer: 1,
      explain: '例如 ")"：没有左括号可以和它配对，直接返回 false。',
    },
  ],
  'bfs-queue': [
    {
      prompt: 'BFS 用队列而不用栈，是因为队列？',
      options: ['先进先出：先入队的先访问', '后进先出：最后入队的先访问', '可以随机取元素'],
      answer: 0,
      explain: '先进先出保证同一层先访问完，再进入下一层。',
    },
    {
      prompt: '访问起点 A 时，发现未访问邻居 B、C，应该？',
      options: ['立刻递归访问 B 和 C', '把 B、C 标为已访问并依次放到队尾', '只把 B 入队，C 不管'],
      answer: 1,
      explain: '入队时就标记 visited，防止重复入队；B、C 排队等待。',
    },
    {
      prompt: 'BFS 第一次遇到目标节点时，得到的路径有什么特点？',
      options: ['一定是最短步数（无权图）', '一定不是最短路径', '长度和队列长度相同'],
      answer: 0,
      explain: 'BFS 按层扩展，第一次遇到目标时走的就是最少步数。',
    },
  ],
}

function buildFallbackQuestions(algo, allAlgos) {
  const others = (allAlgos ?? []).filter((a) => a.id !== algo.id)
  const wrongSummaries = []
  for (
    let i = 0;
    i < others.length && wrongSummaries.length < 2;
    i += Math.max(1, Math.floor(others.length / 2))
  ) {
    if (others[i]?.summary) wrongSummaries.push(others[i].summary)
  }
  const ideaOptions = [
    wrongSummaries[0] ?? '把所有数两两比较',
    algo.summary,
    wrongSummaries[1] ?? '逐一枚举所有可能',
  ]
  const time = algo.complexity?.time ?? 'O(n)'
  const pool = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)'].filter((x) => x !== time)
  const pos = (algo.id?.length ?? 0) % 4
  const timeOptions = []
  let pi = 0
  for (let i = 0; i < 4; i++) {
    if (i === pos) timeOptions.push(time)
    else timeOptions.push(pool[pi++ % pool.length])
  }
  return [
    {
      prompt: `「${algo.title}」的核心思路更接近下面哪一句？`,
      options: ideaOptions,
      answer: 1,
      explain: `「${algo.title}」的核心思路是：${algo.summary}`,
    },
    {
      prompt: `「${algo.title}」的时间复杂度通常是？`,
      options: timeOptions,
      answer: pos,
      explain: `「${algo.title}」的时间复杂度是 ${time}。`,
    },
  ]
}

export function buildQuizQuestions(algo, allAlgos = []) {
  const custom = QUESTION_BANK[algo.id]
  const list = custom ? custom : buildFallbackQuestions(algo, allAlgos)
  return list.map((q, i) => ({
    id: `${algo.id}-q${i}`,
    prompt: q.prompt,
    options: [...q.options],
    answer: q.answer,
    explain: q.explain,
  }))
}
