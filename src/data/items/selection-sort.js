import { selectionSort } from '../../logic/algorithms.js'

export default {
  id: 'selection-sort',
  aliases: ['选择排序', 'selection'],
  limits: { maxArrayLen: 5000 },
  title: '选择排序',
  category: '排序',
  summary: '每轮找最小值，放到当前位置。',
  learn: {
    life: '从一堆苹果里每次挑出最小的放最前面，再在剩下的里挑最小的放第二位。',
    why: '交换次数少（最多 n-1 次），思路简单好实现。',
    steps: [
      '从当前位置到最后，找出最小值所在的下标',
      '把这个最小值和当前位置的数交换',
      '当前位置右移一格，继续找，直到末尾',
    ],
    pitfalls: [
      '记录的是最小值的下标 minIdx，不要拿值去交换',
      '内层从 i+1 开始，别把已排好的区间再比一遍',
      '只有 minIdx != i 才交换，减少无谓操作',
    ],
    memory: '每轮选最小，放到最前面；选完一轮，前进一步。',
  },
  complexity: { time: 'O(n^2)', space: 'O(1)' },
  inputHint: 'JSON 数组，例如 [5,3,8,2]',
  defaultInput: '[64,25,12,22,11]',
  run: (arr) => selectionSort(arr),
  code: {
    js: selectionSort.code,
    python: `def selection_sort(arr):
    a = list(arr)
    n = len(a)
    for i in range(n):
        m = i
        for j in range(i + 1, n):
            if a[j] < a[m]:
                m = j
        if m != i:
            a[i], a[m] = a[m], a[i]
    return a`,
    cpp: `#include <vector>
using namespace std;

vector<int> selectionSort(vector<int> a) {
  int n = (int)a.size();
  for (int i = 0; i < n; i++) {
    int m = i;
    for (int j = i + 1; j < n; j++) if (a[j] < a[m]) m = j;
    if (m != i) { int t = a[i]; a[i] = a[m]; a[m] = t; }
  }
  return a;
}`,
    c: `void selection_sort(int *a, int n) {
  if (!a || n <= 1) return;
  for (int i = 0; i < n; i++) {
    int m = i;
    for (int j = i + 1; j < n; j++) if (a[j] < a[m]) m = j;
    if (m != i) { int t = a[i]; a[i] = a[m]; a[m] = t; }
  }
}`,
    java: `import java.util.Arrays;

public class SelectionSort {
  public static int[] selectionSort(int[] arr) {
    int[] a = Arrays.copyOf(arr, arr.length);
    for (int i = 0; i < a.length; i++) {
      int m = i;
      for (int j = i + 1; j < a.length; j++) if (a[j] < a[m]) m = j;
      if (m != i) { int t = a[i]; a[i] = a[m]; a[m] = t; }
    }
    return a;
  }
}`,
  },
  examples: [{ input: '[29,10,14,37,13]', output: '[10,13,14,29,37]' }],
}
