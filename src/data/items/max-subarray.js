import { maxSubarrayKadane } from '../../logic/algorithms.js'

export default {
  id: 'max-subarray',
  aliases: ['最大子数组', '最大子序和', 'kadane'],
  title: '最大子数组和（Kadane）',
  category: '动态规划',
  summary: '每一步只关心“以当前位置结尾的最好结果”。',
  complexity: { time: 'O(n)', space: 'O(1)' },
  inputHint: 'JSON 数组，例如 [-2,1,-3,4,-1,2,1,-5,4]',
  defaultInput: '[-2,1,-3,4,-1,2,1,-5,4]',
  run: (arr) => maxSubarrayKadane(arr),
  code: {
    js: maxSubarrayKadane.code,
    python: `def max_subarray_kadane(nums):
    if not nums:
        raise ValueError('需要非空数组')
    best = cur = float(nums[0])
    for x in nums[1:]:
        x = float(x)
        cur = max(x, cur + x)
        best = max(best, cur)
    return best`,
    cpp: `#include <vector>
#include <algorithm>
using namespace std;

int maxSubarrayKadane(const vector<int>& nums) {
  int best = nums[0], cur = nums[0];
  for (int i = 1; i < (int)nums.size(); i++) {
    int x = nums[i];
    cur = max(x, cur + x);
    best = max(best, cur);
  }
  return best;
}`,
    c: `int max_subarray_kadane(const int *a, int n) {
  int best = a[0], cur = a[0];
  for (int i = 1; i < n; i++) {
    int x = a[i];
    cur = (cur + x > x) ? (cur + x) : x;
    best = (best > cur) ? best : cur;
  }
  return best;
}`,
    java: `public class MaxSubarrayKadane {
  public static int maxSubarray(int[] nums) {
    int best = nums[0], cur = nums[0];
    for (int i = 1; i < nums.length; i++) {
      int x = nums[i];
      cur = Math.max(x, cur + x);
      best = Math.max(best, cur);
    }
    return best;
  }
}`,
  },
  examples: [{ input: '[-2,1,-3,4,-1,2,1,-5,4]', output: '6' }],
}
