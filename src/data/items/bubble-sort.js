import { bubbleSort } from '../../logic/algorithms.js'

export default {
  id: 'bubble-sort',
  aliases: ['冒泡', 'bubble', 'bubble sort'],
  limits: { maxArrayLen: 5000 },
  title: '冒泡排序',
  category: '排序',
  summary: '相邻交换，把最大的“冒”到最后。',
  learn: {
    life: '一群人按身高站成一排，从左到右两两比一下，高的往右挪一格；一轮下来最高的就站到最右边。',
    why: '最直观的排序入门：不用额外空间，还能提前发现“已经排好”从而停下。',
    steps: [
      '从左到右比较相邻两个数，左边比右边大就交换',
      '每轮结束，最大的数已经“冒”到右边正确位置',
      '重复到没有交换发生，或只剩最后一个数',
    ],
    pitfalls: [
      '内层循环要减去已经排好的 i 个，否则会越界或白比',
      '相等时不要交换，排序才稳定',
      '输入已经有序时加 swapped 提前结束，最好情况是 O(n)',
    ],
    memory: '两两比较，大的右冒；一轮一个，冒到最后。',
  },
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
