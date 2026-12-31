import { twoSumSorted } from '../../logic/algorithms.js'

export default {
  id: 'two-sum-sorted',
  aliases: ['两数之和', 'two sum', '双指针'],
  title: '两数之和（有序数组·双指针）',
  category: '双指针',
  summary: '左右指针夹逼，根据和的大小移动指针。',
  learn: {
    life: '在从小到大排好的价格牌里，左右各拿一张；和大了就换小一点的右边，和小了就换大一点的左边。',
    why: '把两重循环 O(n²) 降到 O(n)，而且不用额外空间。',
    steps: [
      'i 指向最左，j 指向最右',
      '算 arr[i] + arr[j]：等于 target 就返回 [i, j]',
      '和 < target 说明左边太小，i++；和 > target 说明右边太大，j--',
    ],
    pitfalls: [
      '必须先排序，题目给的是有序数组才能直接夹逼',
      '要先判断和相等再移动指针，别漏解',
      '循环条件是 i < j，同一个数不能用两次',
    ],
    memory: '有序两数之和：左小右大，和小左移，和大右移。',
  },
  complexity: { time: 'O(n)', space: 'O(1)' },
  inputHint: 'JSON 对象：{ "arr":[...], "target": 9 }',
  defaultInput: '{"arr":[1,2,3,4,6,7,8], "target": 10}',
  run: (obj) => twoSumSorted(obj.arr, obj.target),
  code: {
    js: twoSumSorted.code,
    python: `def two_sum_sorted(arr, target):
    i, j = 0, len(arr) - 1
    while i < j:
        s = arr[i] + arr[j]
        if s == target:
            return [i, j]
        if s < target:
            i += 1
        else:
            j -= 1
    return [-1, -1]`,
    cpp: `#include <vector>
using namespace std;

vector<int> twoSumSorted(const vector<int>& arr, int target) {
  int i = 0, j = (int)arr.size() - 1;
  while (i < j) {
    int s = arr[i] + arr[j];
    if (s == target) return {i, j};
    if (s < target) i++;
    else j--;
  }
  return {-1, -1};
}`,
    c: `void two_sum_sorted(const int *arr, int n, int target, int out[2]) {
  int i = 0, j = n - 1;
  while (i < j) {
    int s = arr[i] + arr[j];
    if (s == target) { out[0] = i; out[1] = j; return; }
    if (s < target) i++;
    else j--;
  }
  out[0] = -1; out[1] = -1;
}`,
    java: `public class TwoSumSorted {
  public static int[] twoSumSorted(int[] arr, int target) {
    int i = 0, j = arr.length - 1;
    while (i < j) {
      int s = arr[i] + arr[j];
      if (s == target) return new int[]{i, j};
      if (s < target) i++;
      else j--;
    }
    return new int[]{-1, -1};
  }
}`,
  },
  examples: [{ input: '{"arr":[2,7,11,15],"target":9}', output: '[0,1]' }],
}
