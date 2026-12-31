# 算法复习（纯前端）

一个**不需要后端**的算法复习小软件：左侧算法目录（支持按掌握度筛选），右侧包含**一句话理解 / 复杂度 / 可运行示例 / 五语言代码（高亮可复制）/ 动态演示**。支持收藏、掌握度标记、随机抽题、自测模式和今日复习，全部数据存在浏览器本地。已接入 **PWA**：首次访问自动预缓存全部页面与积木资源，可安装到桌面/主屏，断网也能继续使用。

## 运行

```bash
npm install
npm run dev       # 开发
npm test          # 算法示例断言 + 可视化 trace 语义校验
npm run lint      # ESLint
npm run format:check  # Prettier 格式检查
npm run build     # 生产构建（同时生成 dist/sw.js 与 manifest.webmanifest）
npm run preview   # 预览生产构建，可验证 PWA 离线与安装
```

## 功能一览

- **31 个算法条目**：排序 / 查找 / 双指针 / 栈队列 / 哈希 / 数学 / 动态规划 / 图 / 数据结构
- **可运行示例**：输入 JSON（带规模防护与大输入友好报错），前端直接运行输出
- **五语言代码**：JS / Python / C / C++ / Java，语法高亮 + 一键复制
- **动态演示（31 个·全覆盖）**：六种排序、二分/线性查找、双指针两数之和（有序+哈希）、栈/队列/哈希/单调栈/单调队列、KMP、Dijkstra/拓扑/DFS/BFS、并查集、数学（gcd/lcm/快速幂/筛法）、动态规划（背包/LIS/Kadane/fib/前缀和）、字符串（反转/回文）、合并区间。支持进度拖动条、←/→/空格快捷键、变化单元格闪烁高亮
- **学习进度**（localStorage）：收藏 ⭐、掌握度三档（不会/模糊/已掌握）、侧栏筛选与统计
- **复习模式**：🎲 随机抽题（优先没掌握的）、🎯 今日复习（最久未看且未掌握）、🧠 自测模式（隐藏答案）
- **积木编程**（`/#/builder`）：Blockly 拼图积木拖拽编程，按编程概念分为「循环 / 条件判断 / 变量 / 数组 / 算术运算 / 比较与逻辑 / 函数 / 输出」8 类标准积木；内置冒泡排序、二分查找、函数示例与「冒泡排序（5 步）/ 函数（4 步）」分步练习；支持函数定义/调用/返回值、慢放查看调用栈与局部变量、运行前静态检查、报错定位积木并高亮、JS / Python 只读对照以及术语卡
- **其他**：hash 路由深链接（`/#/quick-sort` 可直接分享）、三态主题（跟随系统/浅色/深色）、移动端适配
- **PWA 离线安装**：`vite-plugin-pwa`（Workbox）预缓存页面、Blockly/Python 懒加载 chunk 与音效精灵图（构建后约 1.5MB）；首次缓存完成提示「离线内容已就绪」，可在 Chrome/Edge 地址栏安装到桌面或添加到主屏；检测到新版本时底部弹出更新条，点击「立即更新」后再切换 Service Worker（避免旧页面懒加载资源失效），断网打开 `/#/builder`、运行积木示例和 31 个算法详情都可用

## 结构

```
src/
  App.vue                  # 布局 + 顶栏工具（搜索/抽题/复习/主题）+ 路由状态
  router/index.js          # hash 路由（入口 / 积木 / 算法深链接）
  data/
    items/<id>.js          # 每个算法一个文件（标题/分类/复杂度/输入/运行函数/五语言代码/别名/限额）
    index.js               # import.meta.glob 自动注册 + 固定排序
    limits.js              # 输入规模防护默认值
  logic/
    algorithms.js          # 31 个算法实现
    input-guard.js         # 输入规模防护 + JSON 报错人性化
    visualizers/           # 动态演示 trace（注册表式：index.js 注册，sorting/searching/graphs/dp 分族）
  composables/
    useProgress.js         # 学习进度（收藏/掌握度/随机抽题/今日复习）
    useTheme.js            # 三态主题
    useEntryChoice.js      # 记住上次选择的入口（复习 / 积木）
  components/
    EntryChooser.vue       # 双入口引导页（复习面试 / 零基础积木编程）
    PwaNotice.vue          # PWA 离线就绪提示 + 新版本更新条（prompt 模式）
    AlgoSidebar.vue        # 侧栏：搜索过滤 + 进度筛选 + 分组列表
    AlgoDetail.vue         # 详情：进度操作区 + 自测模式 + 输入运行 + 演示 + 代码 + 示例
    AlgoVisualizer.vue     # 通用演示播放器（按 trace.view 选择渲染器）
    predictions.js         # 先猜一猜：冒泡 / 二分 / BFS 的预测点生成
    CodeBlock.vue          # 代码高亮 + 复制
  builder/
    BuilderPage.vue        # 积木编程页（Blockly 画布 + 分步任务 + 代码对照 + 运行/慢放/检查）
    blocks.js              # 原子积木定义 / 8 类工具箱 / 主题 / 内置示例 / 分步任务
    codeMap.js             # 代码生成与积木↔代码行映射（展示版净化 __out/__loopLimit__）
    trace.js               # 慢放追踪代码生成（调用栈、参数、返回值、报错积木标记）
    runner.js              # 生成 JS 的沙箱运行器（循环保险丝 + 打印捕获 + 错误定位）
    check.js               # 运行前静态检查（空输入格/未定义调用/参数不匹配/死循环等）
    python.js              # Python 只读对照代码生成（按需加载 blockly/python）
```

## 文档

- [全局优化方案](docs/优化方案.md)
- [拖拽式积木编程页面方案](docs/拖拽编程方案.md)

## 加一个算法

1. `src/logic/algorithms.js` 里写实现（`attachCode(fn, code)` 附上五语言代码）
2. `src/data/items/` 下新建 `<id>.js`，`export default { id, title, category, summary, aliases, limits?, inputHint, defaultInput, run, code, examples }`
3. `src/data/index.js` 的 `ORDER` 里加一个 id（不加会自动追加到末尾）
4. `npm test` —— examples 断言会自动验证你的实现与示例输出一致

想加动态演示：写一个 trace 函数（参考 `src/logic/visualizers/` 下的模块），在 `visualizers/index.js` 的 `VISUALIZERS` 注册即可，UI 自动支持播放。

## 测试怎么工作

- `scripts/verify.mjs`：跑每条算法的 `examples`（输入 → `run()` → 与预期输出比对），并校验条目结构（必填字段、aliases、五语言代码齐全）
- `scripts/verify-traces.mjs`：对 31 个动态演示用默认输入跑一遍，校验步骤结构 + **最终状态必须与 `run()` 真实输出一致**
- CI（`.github/workflows/deploy.yml`）在每次 push 时先跑测试和 lint，再构建部署到 GitHub Pages
