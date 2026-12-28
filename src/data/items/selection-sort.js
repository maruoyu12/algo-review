import { selectionSort } from '../../logic/algorithms.js'

export default {
  id: 'selection-sort',
  aliases: ['选择排序', 'selection'],
  limits: { maxArrayLen: 5000 },
  title: '选择排序',
  category: '排序',
  summary: '每轮找最小值，放到当前位置。',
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
