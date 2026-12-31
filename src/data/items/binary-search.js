import { binarySearch } from '../../logic/algorithms.js'

export default {
  id: 'binary-search',
  aliases: ['二分', '二分查找', 'binary search', 'bisect'],
  title: '二分查找',
  category: '查找',
  summary: '在有序数组里，每次砍掉一半。',
  learn: {
    life: '猜数字 1~100：每次猜中间数，对方说大了还是小了，一次排除一半。',
    why: '在有序数据里找东西极快，10 亿个数最多约 30 次就能找到。',
    steps: [
      '设 left、right 为当前查找区间的两端',
      '每次取中间 mid，比较 arr[mid] 和 target',
      '相等就返回；大了让 right = mid - 1，小了让 left = mid + 1',
    ],
    pitfalls: [
      '数组必须先排好序，否则结论不成立',
      '循环条件写 l <= r（不是 <），否则只剩一个元素时会漏掉',
      'mid 写成 l + (r - l) // 2，比 (l+r)//2 更不容易溢出',
    ],
    memory: '有序才二分，中点比大小；一半一半砍，边界别写错。',
  },
  complexity: { time: 'O(log n)', space: 'O(1)' },
  inputHint: 'JSON 对象：{ "arr":[...], "target": 7 }',
  defaultInput: '{"arr":[1,3,4,6,7,9,11], "target": 7}',
  run: (obj) => binarySearch(obj.arr, obj.target),
  code: {
    js: binarySearch.code,
    python: `def binary_search(arr, target):
    l, r = 0, len(arr) - 1
    while l <= r:
        mid = l + (r - l) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            l = mid + 1
        else:
            r = mid - 1
    return -1`,
    cpp: `#include <vector>
using namespace std;

int binarySearch(const vector<int>& arr, int target) {
  int l = 0, r = (int)arr.size() - 1;
  while (l <= r) {
    int mid = l + (r - l) / 2;
    if (arr[mid] == target) return mid;
    if (arr[mid] < target) l = mid + 1;
    else r = mid - 1;
  }
  return -1;
}`,
    c: `int binary_search(const int *arr, int n, int target) {
  int l = 0, r = n - 1;
  while (l <= r) {
    int mid = l + (r - l) / 2;
    if (arr[mid] == target) return mid;
    if (arr[mid] < target) l = mid + 1;
    else r = mid - 1;
  }
  return -1;
}`,
    java: `public class BinarySearch {
  public static int binarySearch(int[] arr, int target) {
    int l = 0, r = arr.length - 1;
    while (l <= r) {
      int mid = l + (r - l) / 2;
      if (arr[mid] == target) return mid;
      if (arr[mid] < target) l = mid + 1;
      else r = mid - 1;
    }
    return -1;
  }
}`,
  },
  examples: [
    { input: '{"arr":[1,2,3,4], "target": 3}', output: '2' },
    { input: '{"arr":[1,2,3,4], "target": 5}', output: '-1' },
  ],
}
