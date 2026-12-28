import { quickSort } from '../../logic/algorithms.js'

export default {
  id: 'quick-sort',
  aliases: ['快排', '快速排序', 'quick sort', 'quick'],
  limits: { maxArrayLen: 50000 },
  title: '快速排序',
  category: '排序',
  summary: '选一个基准，把小的放左边，大的放右边，递归处理。',
  complexity: { time: '平均 O(n log n)，最坏 O(n^2)', space: 'O(log n)' },
  inputHint: 'JSON 数组，例如 [5,3,8,2]',
  defaultInput: '[9,1,4,7,3,6,2,8,5]',
  run: (arr) => quickSort(arr),
  code: {
    js: quickSort.code,
    python: `def quick_sort(arr):
    a = list(arr)
    def sort(l, r):
        if l >= r:
            return
        pivot = a[(l + r) // 2]
        i, j = l, r
        while i <= j:
            while a[i] < pivot:
                i += 1
            while a[j] > pivot:
                j -= 1
            if i <= j:
                a[i], a[j] = a[j], a[i]
                i += 1
                j -= 1
        if l < j:
            sort(l, j)
        if i < r:
            sort(i, r)
    sort(0, len(a) - 1)
    return a`,
    cpp: `#include <vector>
using namespace std;

static void sortRange(vector<int>& a, int l, int r) {
  if (l >= r) return;
  int pivot = a[(l + r) / 2];
  int i = l, j = r;
  while (i <= j) {
    while (a[i] < pivot) i++;
    while (a[j] > pivot) j--;
    if (i <= j) {
      int t = a[i]; a[i] = a[j]; a[j] = t;
      i++; j--;
    }
  }
  if (l < j) sortRange(a, l, j);
  if (i < r) sortRange(a, i, r);
}

vector<int> quickSort(vector<int> arr) {
  if (!arr.empty()) sortRange(arr, 0, (int)arr.size() - 1);
  return arr;
}`,
    c: `static void sort_range(int *a, int l, int r) {
  if (l >= r) return;
  int pivot = a[(l + r) / 2];
  int i = l, j = r;
  while (i <= j) {
    while (a[i] < pivot) i++;
    while (a[j] > pivot) j--;
    if (i <= j) {
      int t = a[i]; a[i] = a[j]; a[j] = t;
      i++; j--;
    }
  }
  if (l < j) sort_range(a, l, j);
  if (i < r) sort_range(a, i, r);
}

void quick_sort(int *a, int n) {
  if (!a || n <= 1) return;
  sort_range(a, 0, n - 1);
}`,
    java: `import java.util.Arrays;

public class QuickSort {
  private static void sortRange(int[] a, int l, int r) {
    if (l >= r) return;
    int pivot = a[(l + r) / 2];
    int i = l, j = r;
    while (i <= j) {
      while (a[i] < pivot) i++;
      while (a[j] > pivot) j--;
      if (i <= j) {
        int t = a[i]; a[i] = a[j]; a[j] = t;
        i++; j--;
      }
    }
    if (l < j) sortRange(a, l, j);
    if (i < r) sortRange(a, i, r);
  }

  public static int[] quickSort(int[] arr) {
    int[] a = Arrays.copyOf(arr, arr.length);
    if (a.length > 1) sortRange(a, 0, a.length - 1);
    return a;
  }
}`,
  },
  examples: [{ input: '[4,1,3,2]', output: '[1,2,3,4]' }],
}
