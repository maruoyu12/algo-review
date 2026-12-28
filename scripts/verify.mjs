// 算法自测：跑全部条目的 examples 断言 + 结构校验。
// 数据里每条算法自带 examples（输入/预期输出），这里逐一运行比对，
// 保证“演示结果”和“文档示例”永远一致。
// 运行：npm test
import { readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const itemsDir = join(root, 'src/data/items')

const REQUIRED_FIELDS = ['id', 'title', 'category', 'summary', 'inputHint', 'defaultInput', 'run', 'code']
const LANGS = ['js', 'python', 'c', 'cpp', 'java']

let passed = 0
const failures = []
const warnings = []
let itemCount = 0

for (const file of readdirSync(itemsDir)
  .filter((f) => f.endsWith('.js'))
  .sort()) {
  const { default: item } = await import(pathToFileURL(join(itemsDir, file)).href)
  const problems = []
  itemCount++

  if (!item || typeof item !== 'object') {
    failures.push(`${file}: 缺少 default 导出`)
    continue
  }

  for (const field of REQUIRED_FIELDS) {
    if (item[field] === undefined) problems.push(`缺字段 ${field}`)
  }
  if (!Array.isArray(item.aliases) || item.aliases.length === 0) {
    problems.push('缺 aliases（搜索别名），会导致按常用叫法搜不到')
  }

  const langs = LANGS.filter((l) => typeof item.code?.[l] === 'string' && item.code[l].trim())
  if (langs.length === 0) problems.push('code 中没有任何语言实现')
  else if (langs.length < LANGS.length) {
    warnings.push(`${item.id}: 缺少语言 ${LANGS.filter((l) => !langs.includes(l)).join('/')}`)
  }

  if (!Array.isArray(item.examples) || item.examples.length === 0) {
    warnings.push(`${item.id}: 无 examples，无法自动验证输出`)
  } else {
    for (const [k, ex] of item.examples.entries()) {
      const norm = (v) => JSON.stringify(v === undefined ? null : v)
      try {
        const got = item.run(JSON.parse(ex.input))
        const want = JSON.parse(ex.output)
        if (norm(got) !== norm(want)) {
          problems.push(`example[${k}] 输出不符：期望 ${norm(want)}，实际 ${norm(got)}`)
        } else {
          passed++
        }
      } catch (e) {
        problems.push(`example[${k}] 运行报错：${e instanceof Error ? e.message : String(e)}`)
      }
    }
  }

  if (problems.length > 0) {
    failures.push(`${item.id ?? file}: ${problems.join('；')}`)
  }
}

console.log(`— 共 ${itemCount} 个条目，示例断言通过 ${passed} 个 —`)
for (const w of warnings) console.log(`⚠ ${w}`)
if (failures.length > 0) {
  console.error('\n失败项：')
  for (const f of failures) console.error(`✗ ${f}`)
  process.exit(1)
}
console.log('全部通过 ✓')
