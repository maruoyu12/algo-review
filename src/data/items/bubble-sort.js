import { bubbleSort } from '../../logic/algorithms.js'

export default {
  id: 'bubble-sort',
  aliases: ['冒泡', 'bubble', 'bubble sort'],
  limits: { maxArrayLen: 5000 },
  title: '冒泡排序',
  category: '排序',
  summary: '相邻交换，把最大的“冒”到最后。',
  complexity: { time: 'O(n^2)', space: 'O(1)' },
  inputHint: 'JSON 数组，例如 [5,3,8,2]',
  defaultInput: '[5,3,8,2,1]',
  run: (arr) => bubbleSort(arr),
  code: {
    js: bubbleSort.code,
    python: `def bubble_sort(arr):
    arr = list(arr)
    n = len(arr)
    for i in range(n):
        swapped = False
        for j in range(0, n - 1 - i):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break
    return arr`,
    cpp: `#include <vector>
using namespace std;

vector<int> bubbleSort(vector<int> a) {
  int n = (int)a.size();
  for (int i = 0; i < n; i++) {
    bool swapped = false;
    for (int j = 0; j < n - 1 - i; j++) {
      if (a[j] > a[j + 1]) {
        int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return a;
}`,
    c: `#include <stdbool.h>

void bubble_sort(int *a, int n) {
  for (int i = 0; i < n; i++) {
    bool swapped = false;
    for (int j = 0; j < n - 1 - i; j++) {
      if (a[j] > a[j + 1]) {
        int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
        swapped = true;
      }
    }
    if (!swapped) break;
  }
}`,
    java: `import java.util.Arrays;

public class BubbleSort {
  public static int[] bubbleSort(int[] arr) {
    int[] a = Arrays.copyOf(arr, arr.length);
    for (int i = 0; i < a.length; i++) {
      boolean swapped = false;
      for (int j = 0; j < a.length - 1 - i; j++) {
        if (a[j] > a[j + 1]) {
          int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
          swapped = true;
        }
      }
      if (!swapped) break;
    }
    return a;
  }
}`,
  },
  examples: [
    { input: '[3,2,1]', output: '[1,2,3]' },
    { input: '[1,1,0]', output: '[0,1,1]' },
  ],
}
