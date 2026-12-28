import { knapsack01 } from '../../logic/algorithms.js'

export default {
  id: 'knapsack-01',
  aliases: ['背包', '01背包', '01 背包', 'dp'],
  limits: { maxArrayLen: 500, maxNumber: 100000 },
  title: '0/1 背包（动态规划）',
  category: '动态规划',
  summary: '每个物品只能选或不选，最大化价值。',
  complexity: { time: 'O(nW)', space: 'O(W)' },
  inputHint: 'JSON 对象：{ "weights":[...], "values":[...], "capacity": 7 }',
  defaultInput: '{"weights":[2,3,4,5], "values":[3,4,5,8], "capacity": 7}',
  run: (obj) => knapsack01(obj.weights, obj.values, obj.capacity),
  code: {
    js: knapsack01.code,
    python: `def knapsack_01(weights, values, capacity):
    if len(weights) != len(values):
        raise ValueError('weights 和 values 长度必须一致')
    W = int(capacity)
    dp = [0] * (W + 1)
    for w, v in zip(weights, values):
        w, v = int(w), int(v)
        for c in range(W, w - 1, -1):
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[W]`,
    cpp: `#include <vector>
#include <algorithm>
using namespace std;

int knapsack01(const vector<int>& weights, const vector<int>& values, int capacity) {
  vector<int> dp(capacity + 1, 0);
  for (int i = 0; i < (int)weights.size(); i++) {
    int w = weights[i], v = values[i];
    for (int c = capacity; c >= w; c--) {
      dp[c] = max(dp[c], dp[c - w] + v);
    }
  }
  return dp[capacity];
}`,
    c: `#include <stdlib.h>

int knapsack_01(const int *w, const int *v, int n, int cap) {
  int *dp = (int*)calloc(cap + 1, sizeof(int));
  if (!dp) return 0;
  for (int i = 0; i < n; i++) {
    for (int c = cap; c >= w[i]; c--) {
      int cand = dp[c - w[i]] + v[i];
      if (cand > dp[c]) dp[c] = cand;
    }
  }
  int ans = dp[cap];
  free(dp);
  return ans;
}`,
    java: `public class Knapsack01 {
  public static int knapsack01(int[] weights, int[] values, int capacity) {
    int[] dp = new int[capacity + 1];
    for (int i = 0; i < weights.length; i++) {
      int w = weights[i], v = values[i];
      for (int c = capacity; c >= w; c--) {
        dp[c] = Math.max(dp[c], dp[c - w] + v);
      }
    }
    return dp[capacity];
  }
}`,
  },
  examples: [
    {
      input: '{"weights":[1,3,4], "values":[15,20,30], "capacity": 4}',
      output: '35',
    },
  ],
}
