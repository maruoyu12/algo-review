import { twoSumUnsorted } from '../../logic/algorithms.js'

export default {
  id: 'two-sum-unsorted',
  aliases: ['两数之和', 'two sum', '哈希表'],
  title: '两数之和（无序数组·哈希）',
  category: '哈希表',
  summary: '边扫边记“我需要的另一个数”，用哈希表 O(1) 查。',
  complexity: { time: 'O(n)', space: 'O(n)' },
  inputHint: 'JSON 对象：{ "arr":[...], "target": 9 }',
  defaultInput: '{"arr":[2,7,11,15], "target": 9}',
  run: (obj) => twoSumUnsorted(obj.arr, obj.target),
  code: {
    js: twoSumUnsorted.code,
    python: `def two_sum_unsorted(arr, target):
    seen = {}
    for i, x in enumerate(arr):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i
    return [-1, -1]`,
    cpp: `#include <vector>
#include <unordered_map>
using namespace std;

vector<int> twoSumUnsorted(const vector<int>& arr, int target) {
  unordered_map<int,int> seen;
  for (int i = 0; i < (int)arr.size(); i++) {
    int x = arr[i];
    int need = target - x;
    auto it = seen.find(need);
    if (it != seen.end()) return {it->second, i};
    seen[x] = i;
  }
  return {-1, -1};
}`,
    c: `/* C 版本通常用哈希表实现（如 uthash）：
 - key: 数值
 - value: 下标 */`,
    java: `import java.util.HashMap;

public class TwoSumUnsorted {
  public static int[] twoSum(int[] arr, int target) {
    HashMap<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < arr.length; i++) {
      int x = arr[i];
      int need = target - x;
      if (seen.containsKey(need)) return new int[]{seen.get(need), i};
      seen.put(x, i);
    }
    return new int[]{-1, -1};
  }
}`,
  },
  examples: [
    { input: '{"arr":[2,7,11,15], "target": 9}', output: '[0,1]' },
    { input: '{"arr":[3,2,4], "target": 6}', output: '[1,2]' },
  ],
}
