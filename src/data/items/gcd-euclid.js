import { gcdEuclid } from '../../logic/algorithms.js'

export default {
  id: 'gcd-euclid',
  aliases: ['最大公约数', 'gcd', '辗转相除'],
  limits: { maxNumber: 1000000000000000 },
  title: '最大公约数（欧几里得算法）',
  category: '数学',
  summary: 'gcd(a,b)=gcd(b,a%b)，直到余数为 0。',
  complexity: { time: 'O(log min(a,b))', space: 'O(1)' },
  inputHint: 'JSON 对象：{ "a": 48, "b": 18 }',
  defaultInput: '{"a": 48, "b": 18}',
  run: (obj) => gcdEuclid(obj.a, obj.b),
  code: {
    js: gcdEuclid.code,
    python: `def gcd_euclid(a, b):
    x = abs(int(a))
    y = abs(int(b))
    while y != 0:
        x, y = y, x % y
    return x`,
    cpp: `#include <cstdlib>
using namespace std;

int gcdEuclid(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) {
    int t = x % y;
    x = y;
    y = t;
  }
  return x;
}`,
    c: `#include <stdlib.h>

int gcd_euclid(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) {
    int t = x % y;
    x = y;
    y = t;
  }
  return x;
}`,
    java: `public class GcdEuclid {
  public static int gcd(int a, int b) {
    int x = Math.abs(a), y = Math.abs(b);
    while (y != 0) {
      int t = x % y;
      x = y;
      y = t;
    }
    return x;
  }
}`,
  },
  examples: [{ input: '{"a": 48, "b": 18}', output: '6' }],
}
