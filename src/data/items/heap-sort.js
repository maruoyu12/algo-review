import { heapSort } from '../../logic/algorithms.js'

export default {
  id: 'heap-sort',
  aliases: ['堆排序', 'heap', '堆'],
  limits: { maxArrayLen: 50000 },
  title: '堆排序',
  category: '排序',
  summary: '先建大根堆，再把堆顶依次换到数组末尾并下沉恢复堆。',
  complexity: { time: 'O(n log n)', space: 'O(1)' },
  inputHint: 'JSON 数组，例如 [4,10,3,5,1]',
  defaultInput: '[4,10,3,5,1]',
  run: (arr) => heapSort(arr),
  code: {
    js: heapSort.code,
    python: `def heap_sort(arr):
    a = list(arr)
    n = len(a)
    def sift_down(i, size):
        while True:
            largest = i
            l = i * 2 + 1
            r = i * 2 + 2
            if l < size and a[l] > a[largest]:
                largest = l
            if r < size and a[r] > a[largest]:
                largest = r
            if largest == i:
                return
            a[i], a[largest] = a[largest], a[i]
            i = largest
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(0, end)
    return a`,
    cpp: `#include <vector>
using namespace std;

static void siftDown(vector<int>& a, int i, int size) {
  while (true) {
    int largest = i;
    int l = i * 2 + 1;
    int r = i * 2 + 2;
    if (l < size && a[l] > a[largest]) largest = l;
    if (r < size && a[r] > a[largest]) largest = r;
    if (largest == i) return;
    int t = a[i]; a[i] = a[largest]; a[largest] = t;
    i = largest;
  }
}

vector<int> heapSort(vector<int> arr) {
  int n = (int)arr.size();
  for (int i = n / 2 - 1; i >= 0; i--) siftDown(arr, i, n);
  for (int end = n - 1; end > 0; end--) {
    int t = arr[0]; arr[0] = arr[end]; arr[end] = t;
    siftDown(arr, 0, end);
  }
  return arr;
}`,
    c: `static void sift_down(int *a, int i, int size) {
  while (1) {
    int largest = i;
    int l = i * 2 + 1;
    int r = i * 2 + 2;
    if (l < size && a[l] > a[largest]) largest = l;
    if (r < size && a[r] > a[largest]) largest = r;
    if (largest == i) return;
    int t = a[i]; a[i] = a[largest]; a[largest] = t;
    i = largest;
  }
}

void heap_sort(int *a, int n) {
  for (int i = n / 2 - 1; i >= 0; i--) sift_down(a, i, n);
  for (int end = n - 1; end > 0; end--) {
    int t = a[0]; a[0] = a[end]; a[end] = t;
    sift_down(a, 0, end);
  }
}`,
    java: `import java.util.Arrays;

public class HeapSort {
  private static void siftDown(int[] a, int i, int size) {
    while (true) {
      int largest = i;
      int l = i * 2 + 1;
      int r = i * 2 + 2;
      if (l < size && a[l] > a[largest]) largest = l;
      if (r < size && a[r] > a[largest]) largest = r;
      if (largest == i) return;
      int t = a[i]; a[i] = a[largest]; a[largest] = t;
      i = largest;
    }
  }
  public static int[] heapSort(int[] arr) {
    int[] a = Arrays.copyOf(arr, arr.length);
    int n = a.length;
    for (int i = n / 2 - 1; i >= 0; i--) siftDown(a, i, n);
    for (int end = n - 1; end > 0; end--) {
      int t = a[0]; a[0] = a[end]; a[end] = t;
      siftDown(a, 0, end);
    }
    return a;
  }
}`,
  },
  examples: [
    { input: '[4,10,3,5,1]', output: '[1,3,4,5,10]' },
    { input: '[]', output: '[]' },
  ],
}
