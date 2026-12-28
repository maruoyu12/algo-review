import { twoSumSorted } from '../../logic/algorithms.js'

export default {
  id: 'two-sum-sorted',
  aliases: ['两数之和', 'two sum', '双指针'],
  title: '两数之和（有序数组·双指针）',
  category: '双指针',
  summary: '左右指针夹逼，根据和的大小移动指针。',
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
