import { lisLength } from '../../logic/algorithms.js'

export default {
  id: 'lis-length',
  aliases: ['最长递增子序列', '最长上升子序列', 'lis'],
  title: '最长递增子序列（LIS 长度）',
  category: '动态规划',
  summary: '维护 tails：长度为 i+1 的递增子序列的最小结尾，用二分更新。',
  complexity: { time: 'O(n log n)', space: 'O(n)' },
  inputHint: 'JSON 数组，例如 [10,9,2,5,3,7,101,18]',
  defaultInput: '[10,9,2,5,3,7,101,18]',
  run: (arr) => lisLength(arr),
  code: {
    js: lisLength.code,
    python: `import bisect

def lis_length(arr):
    tails = []
    for x in arr:
        i = bisect.bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)`,
    cpp: `#include <vector>
#include <algorithm>
using namespace std;

int lisLength(const vector<int>& arr) {
  vector<int> tails;
  for (int x : arr) {
    auto it = lower_bound(tails.begin(), tails.end(), x);
    if (it == tails.end()) tails.push_back(x);
    else *it = x;
  }
  return (int)tails.size();
}`,
    c: `/* C 版本：维护 tails[]，用二分找 lower_bound 位置并替换。 */`,
    java: `import java.util.*;

public class LISLength {
  public static int lisLength(int[] arr) {
    int[] tails = new int[arr.length];
    int size = 0;
    for (int x : arr) {
      int l = 0, r = size;
      while (l < r) {
        int mid = (l + r) >>> 1;
        if (tails[mid] < x) l = mid + 1;
        else r = mid;
      }
      tails[l] = x;
      if (l == size) size++;
    }
    return size;
  }
}`,
  },
  examples: [
    { input: '[10,9,2,5,3,7,101,18]', output: '4' },
    { input: '[7,7,7,7]', output: '1' },
  ],
}
