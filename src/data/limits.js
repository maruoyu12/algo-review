// 输入规模防护的默认上限：避免大输入在主线程长时间阻塞页面。
// 各条目可在自己的文件里用 limits 字段覆盖（见 items/*.js）。
export const ALGO_LIMIT_DEFAULTS = {
  maxArrayLen: 20000,
  maxNumber: 1e9,
  maxStringLength: 100000,
}
