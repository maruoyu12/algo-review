import { sievePrimes } from '../../logic/algorithms.js'

export default {
  id: 'sieve-primes',
  aliases: ['素数', '质数', '埃氏筛', '筛法'],
  limits: { maxNumber: 10000000 },
  title: '素数筛（埃氏筛）',
  category: '数学',
  summary: '从 2 开始，把它的倍数都标记掉，剩下的是素数。',
  complexity: { time: 'O(n log log n)', space: 'O(n)' },
  inputHint: 'JSON 数字 n，输出 [2..n] 的所有素数列表',
  defaultInput: '30',
  run: (n) => sievePrimes(n),
  code: {
    js: sievePrimes.code,
    python: `def sieve_primes(n):
    n = int(n)
    if n < 2:
        return []
    is_prime = [True] * (n + 1)
    is_prime[0] = is_prime[1] = False
    p = 2
    while p * p <= n:
        if is_prime[p]:
            x = p * p
            while x <= n:
                is_prime[x] = False
                x += p
        p += 1
    return [i for i in range(2, n + 1) if is_prime[i]]`,
    cpp: `#include <vector>
using namespace std;

vector<int> sievePrimes(int n) {
  if (n < 2) return {};
  vector<bool> isPrime(n + 1, true);
  isPrime[0] = isPrime[1] = false;
  for (int p = 2; p * p <= n; p++) {
    if (!isPrime[p]) continue;
    for (int x = p * p; x <= n; x += p) isPrime[x] = false;
  }
  vector<int> res;
  for (int i = 2; i <= n; i++) if (isPrime[i]) res.push_back(i);
  return res;
}`,
    c: `#include <stdlib.h>
#include <stdbool.h>

int* sieve_primes(int n, int *outCount) {
  *outCount = 0;
  if (n < 2) return NULL;
  bool *isPrime = (bool*)malloc((n + 1) * sizeof(bool));
  for (int i = 0; i <= n; i++) isPrime[i] = true;
  isPrime[0] = isPrime[1] = false;
  for (int p = 2; p * p <= n; p++) {
    if (!isPrime[p]) continue;
    for (int x = p * p; x <= n; x += p) isPrime[x] = false;
  }
  for (int i = 2; i <= n; i++) if (isPrime[i]) (*outCount)++;
  int *res = (int*)malloc((*outCount) * sizeof(int));
  int k = 0;
  for (int i = 2; i <= n; i++) if (isPrime[i]) res[k++] = i;
  free(isPrime);
  return res;
}`,
    java: `import java.util.*;

public class SievePrimes {
  public static List<Integer> sieve(int n) {
    if (n < 2) return List.of();
    boolean[] isPrime = new boolean[n + 1];
    Arrays.fill(isPrime, true);
    isPrime[0] = isPrime[1] = false;
    for (int p = 2; p * p <= n; p++) {
      if (!isPrime[p]) continue;
      for (int x = p * p; x <= n; x += p) isPrime[x] = false;
    }
    ArrayList<Integer> res = new ArrayList<>();
    for (int i = 2; i <= n; i++) if (isPrime[i]) res.add(i);
    return res;
  }
}`,
  },
  examples: [
    { input: '10', output: '[2,3,5,7]' },
    { input: '1', output: '[]' },
  ],
}
