# 算法复习（纯前端）

一个**不需要后端**的算法复习小软件：左侧算法目录，右侧包含**一句话理解 / 复杂度 / 可运行示例 / 代码可复制**。

## 运行

```bash
npm install
npm run dev
```

## 设计思路（说人话版）

- **数据源**：所有算法条目都在 `src/data/algorithms.js`（标题、分类、复杂度、默认输入、运行函数、代码字符串）。
- **运行方式**：输入框里填 JSON，点击运行后，前端 `JSON.parse` -> 调用算法 `run()` -> `JSON.stringify` 输出结果。
- **不依赖后端**：所有内容都打包进前端静态资源，离线可用。

## 结构图

```mermaid
flowchart LR
  classDef card fill:#1f2937,stroke:#7c3aed,color:#e5e7eb
  classDef soft fill:#111827,stroke:#334155,color:#e5e7eb

  A[AlgoSidebar<br/>算法目录/搜索]:::card -->|select(id)| B[App<br/>activeId/query]:::soft
  B --> C[AlgoDetail<br/>算法详情+运行]:::card

  D[src/data/algorithms.js<br/>算法清单]:::soft --> B
  E[src/logic/algorithms.js<br/>算法实现]:::soft --> D
```

## 你可以怎么扩展

在 `src/logic/algorithms.js` 增加一个函数，再到 `src/data/algorithms.js` 里加一个条目（`id/title/category/defaultInput/run/code`）就能在 UI 里自动出现。
