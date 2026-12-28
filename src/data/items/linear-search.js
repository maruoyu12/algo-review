import { linearSearch } from '../../logic/algorithms.js'

export default {
  id: 'linear-search',
  aliases: ['线性查找', '顺序查找', 'linear search'],
  title: '线性查找',
  category: '查找',
  summary: '从头到尾扫一遍，找到就返回下标。',
  complexity: { time: 'O(n)', space: 'O(1)' },
  inputHint: 'JSON 对象：{ "arr":[...], "target": 7 }',
  defaultInput: '{"arr":[4,2,7,9], "target": 7}',
  run: (obj) => linearSearch(obj.arr, obj.target),
  code: {
    js: linearSearch.code,
    python: `def linear_search(arr, target):
    for i, x in enumerate(arr):
        if x == target:
            return i
    return -1`,
    cpp: `#include <vector>
using namespace std;

int linearSearch(const vector<int>& arr, int target) {
  for (int i = 0; i < (int)arr.size(); i++) if (arr[i] == target) return i;
  return -1;
}`,
    c: `int linear_search(const int *arr, int n, int target) {
  for (int i = 0; i < n; i++) if (arr[i] == target) return i;
  return -1;
}`,
    java: `public class LinearSearch {
  public static int linearSearch(int[] arr, int target) {
    for (int i = 0; i < arr.length; i++) if (arr[i] == target) return i;
    return -1;
  }
}`,
  },
  examples: [
    { input: '{"arr":[4,2,7,9], "target": 7}', output: '2' },
    { input: '{"arr":[4,2,7,9], "target": 3}', output: '-1' },
  ],
}
