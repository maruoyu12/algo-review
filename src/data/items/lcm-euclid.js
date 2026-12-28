import { lcmEuclid } from '../../logic/algorithms.js'

export default {
  id: 'lcm-euclid',
  aliases: ['最小公倍数', 'lcm'],
  limits: { maxNumber: 1000000000000000 },
  title: '最小公倍数（LCM）',
  category: '数学',
  summary: '用 gcd：lcm(a,b)=|a*b|/gcd(a,b)。',
  complexity: { time: 'O(log min(a,b))', space: 'O(1)' },
  inputHint: 'JSON 对象：{ "a": 12, "b": 18 }',
  defaultInput: '{"a": 12, "b": 18}',
  run: (obj) => lcmEuclid(obj.a, obj.b),
  code: {
    js: lcmEuclid.code,
    python: `def gcd(a, b):
    a, b = abs(int(a)), abs(int(b))
    while b != 0:
        a, b = b, a % b
    return a

def lcm(a, b):
    a, b = abs(int(a)), abs(int(b))
    if a == 0 or b == 0:
        return 0
    return (a // gcd(a, b)) * b`,
    cpp: `#include <cstdlib>
using namespace std;

static int gcdInt(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) { int t = x % y; x = y; y = t; }
  return x;
}

long long lcmInt(int a, int b) {
  long long x = llabs((long long)a), y = llabs((long long)b);
  if (x == 0 || y == 0) return 0;
  long long g = gcdInt((int)x, (int)y);
  return (x / g) * y;
}`,
    c: `#include <stdlib.h>

static int gcd_int(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) { int t = x % y; x = y; y = t; }
  return x;
}

long long lcm_int(int a, int b) {
  long long x = llabs((long long)a), y = llabs((long long)b);
  if (x == 0 || y == 0) return 0;
  long long g = gcd_int((int)x, (int)y);
  return (x / g) * y;
}`,
    java: `public class LcmEuclid {
  private static int gcd(int a, int b) {
    int x = Math.abs(a), y = Math.abs(b);
    while (y != 0) { int t = x % y; x = y; y = t; }
    return x;
  }
  public static long lcm(int a, int b) {
    long x = Math.abs((long)a), y = Math.abs((long)b);
    if (x == 0 || y == 0) return 0;
    long g = gcd((int)x, (int)y);
    return (x / g) * y;
  }
}`,
  },
  examples: [
    { input: '{"a": 12, "b": 18}', output: '36' },
    { input: '{"a": 0, "b": 5}', output: '0' },
  ],
}
