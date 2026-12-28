import { fastPow } from '../../logic/algorithms.js'

export default {
  id: 'fast-pow',
  aliases: ['快速幂', '幂运算', 'pow'],
  limits: { maxNumber: 1000000000000000000 },
  title: '快速幂（幂的二分）',
  category: '数学',
  summary: '把指数拆成二进制，平方累乘，复杂度从 O(n) 变 O(log n)。',
  complexity: { time: 'O(log n)', space: 'O(1)' },
  inputHint: 'JSON 对象：{ "base": 2, "exp": 10 }（exp 为非负整数）',
  defaultInput: '{"base": 2, "exp": 10}',
  run: (obj) => fastPow(obj.base, obj.exp),
  code: {
    js: fastPow.code,
    python: `def fast_pow(base, exp):
    exp = int(exp)
    if exp < 0:
        raise ValueError('exp 必须是非负整数')
    ans = 1
    x = base
    n = exp
    while n > 0:
        if n & 1:
            ans *= x
        x *= x
        n >>= 1
    return ans`,
    cpp: `double fastPow(double base, long long exp) {
  double ans = 1.0, x = base;
  long long n = exp;
  while (n > 0) {
    if (n & 1) ans *= x;
    x *= x;
    n >>= 1;
  }
  return ans;
}`,
    c: `double fast_pow(double base, long long exp) {
  double ans = 1.0, x = base;
  long long n = exp;
  while (n > 0) {
    if (n & 1) ans *= x;
    x *= x;
    n >>= 1;
  }
  return ans;
}`,
    java: `public class FastPow {
  public static double fastPow(double base, long exp) {
    double ans = 1.0, x = base;
    long n = exp;
    while (n > 0) {
      if ((n & 1L) == 1L) ans *= x;
      x *= x;
      n >>= 1;
    }
    return ans;
  }
}`,
  },
  examples: [
    { input: '{"base": 2, "exp": 10}', output: '1024' },
    { input: '{"base": 3, "exp": 0}', output: '1' },
  ],
}
