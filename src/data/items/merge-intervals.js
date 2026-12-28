import { mergeIntervals } from '../../logic/algorithms.js'

export default {
  id: 'merge-intervals',
  aliases: ['合并区间', 'intervals'],
  title: '合并区间',
  category: '数组',
  summary: '先按左端点排序，再顺序合并与当前区间有交集的部分。',
  complexity: { time: 'O(n log n)', space: 'O(n)' },
  inputHint: 'JSON 数组，例如 [[1,3],[2,6],[8,10],[15,18]]',
  defaultInput: '[[1,3],[2,6],[8,10],[15,18]]',
  run: (intervals) => mergeIntervals(intervals),
  code: {
    js: mergeIntervals.code,
    python: `def merge_intervals(intervals):
    a = sorted([list(x) for x in intervals], key=lambda x: (x[0], x[1]))
    res = []
    for l, r in a:
        if not res or l > res[-1][1]:
            res.append([l, r])
        else:
            res[-1][1] = max(res[-1][1], r)
    return res`,
    cpp: `#include <vector>
#include <algorithm>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>> intervals) {
  sort(intervals.begin(), intervals.end());
  vector<vector<int>> res;
  for (auto &it : intervals) {
    int l = it[0], r = it[1];
    if (res.empty() || l > res.back()[1]) res.push_back({l, r});
    else res.back()[1] = max(res.back()[1], r);
  }
  return res;
}`,
    c: `/* C 版本：先按 l 排序（qsort），再线性合并写入 res。 */`,
    java: `import java.util.*;

public class MergeIntervals {
  public static int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    ArrayList<int[]> res = new ArrayList<>();
    for (int[] it : intervals) {
      int l = it[0], r = it[1];
      if (res.isEmpty() || l > res.get(res.size() - 1)[1]) res.add(new int[]{l, r});
      else res.get(res.size() - 1)[1] = Math.max(res.get(res.size() - 1)[1], r);
    }
    return res.toArray(new int[0][]);
  }
}`,
  },
  examples: [
    { input: '[[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
    { input: '[[1,4],[4,5]]', output: '[[1,5]]' },
  ],
}
