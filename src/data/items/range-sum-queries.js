import { rangeSumQueries } from '../../logic/algorithms.js'

export default {
  id: 'range-sum-queries',
  aliases: ['前缀和', '区间和', 'prefix sum'],
  limits: { maxArrayLen: 100000 },
  title: '区间和查询（前缀和）',
  category: '数组',
  summary: '先算前缀和 pre，任意区间和用 pre[r+1]-pre[l] O(1) 得到。',
  complexity: { time: '预处理 O(n) + 查询 O(q)', space: 'O(n)' },
  inputHint: 'JSON 对象：{ "arr":[...], "queries":[[l,r], ...] }',
  defaultInput: '{"arr":[1,2,3,4,5], "queries":[[0,2],[1,3],[2,4]]}',
  run: (obj) => rangeSumQueries(obj.arr, obj.queries),
  code: {
    js: rangeSumQueries.code,
    python: `def range_sum_queries(arr, queries):
    pre = [0]
    for x in arr:
        pre.append(pre[-1] + x)
    return [pre[r + 1] - pre[l] for (l, r) in queries]`,
    cpp: `#include <vector>
using namespace std;

vector<long long> rangeSumQueries(const vector<int>& arr, const vector<vector<int>>& queries) {
  vector<long long> pre(arr.size() + 1, 0);
  for (int i = 0; i < (int)arr.size(); i++) pre[i + 1] = pre[i] + arr[i];
  vector<long long> res;
  res.reserve(queries.size());
  for (const auto& q : queries) {
    int l = q[0], r = q[1];
    res.push_back(pre[r + 1] - pre[l]);
  }
  return res;
}`,
    c: `void build_prefix(const int *a, int n, long long *pre) {
  pre[0] = 0;
  for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i];
}

long long range_sum(const long long *pre, int l, int r) {
  return pre[r + 1] - pre[l];
}`,
    java: `public class RangeSumQueries {
  public static long[] rangeSum(int[] arr, int[][] queries) {
    long[] pre = new long[arr.length + 1];
    for (int i = 0; i < arr.length; i++) pre[i + 1] = pre[i] + arr[i];
    long[] res = new long[queries.length];
    for (int i = 0; i < queries.length; i++) {
      int l = queries[i][0], r = queries[i][1];
      res[i] = pre[r + 1] - pre[l];
    }
    return res;
  }
}`,
  },
  examples: [{ input: '{"arr":[1,2,3,4,5], "queries":[[0,2],[1,3],[2,4]]}', output: '[6,9,12]' }],
}
