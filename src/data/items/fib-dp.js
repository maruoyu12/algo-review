import { fibDP } from '../../logic/algorithms.js'

export default {
  id: 'fib-dp',
  aliases: ['斐波那契', 'fibonacci', 'fib', '动态规划'],
  limits: { maxNumber: 1000000 },
  title: '斐波那契（动态规划）',
  category: '动态规划',
  summary: '把重复子问题的结果存下来，避免重复算。',
  complexity: { time: 'O(n)', space: 'O(1)' },
  inputHint: 'JSON 数字，例如 10',
  defaultInput: '10',
  run: (n) => fibDP(n),
  code: {
    js: fibDP.code,
    python: `def fib_dp(n):
    n = int(n)
    if n < 0:
        raise ValueError('n 必须是非负整数')
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b`,
    cpp: `#include <stdexcept>
using namespace std;

long long fibDP(int n) {
  if (n < 0) throw invalid_argument("n must be non-negative");
  if (n <= 1) return n;
  long long a = 0, b = 1;
  for (int i = 2; i <= n; i++) {
    long long c = a + b;
    a = b;
    b = c;
  }
  return b;
}`,
    c: `long long fib_dp(int n) {
  if (n < 0) return -1; /* demo: 负数返回 -1 */
  if (n <= 1) return n;
  long long a = 0, b = 1;
  for (int i = 2; i <= n; i++) {
    long long c = a + b;
    a = b;
    b = c;
  }
  return b;
}`,
    java: `public class FibDP {
  public static long fib(int n) {
    if (n < 0) throw new IllegalArgumentException("n 必须是非负整数");
    if (n <= 1) return n;
    long a = 0, b = 1;
    for (int i = 2; i <= n; i++) {
      long c = a + b;
      a = b;
      b = c;
    }
    return b;
  }
}`,
  },
  examples: [{ input: '10', output: '55' }],
}
