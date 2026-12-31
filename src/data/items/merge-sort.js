import { mergeSort } from '../../logic/algorithms.js'

export default {
  id: 'merge-sort',
  aliases: ['归并', '归并排序', 'merge sort', 'merge'],
  limits: { maxArrayLen: 50000 },
  title: '归并排序',
  category: '排序',
  summary: '分治：先分别排好，再“合并两个有序数组”。',
  learn: {
    life: '两队已经按身高排好的同学要合成一队：每次看两队排头谁矮，谁先站出来。',
    why: '稳定排序且时间复杂度稳定 O(n log n)，适合大数据；也是分治思想的代表。',
    steps: [
      '把数组不断对半劈开，直到每段只剩 1 个数（天然有序）',
      '把两个有序的小段用双指针合并成一段',
      '一层层往上合并，最后得到整体有序',
    ],
    pitfalls: [
      '递归要有终止条件：长度 ≤ 1 直接返回',
      '合并时先比两边取较小，再把剩余的一整段接上',
      '需要 O(n) 额外空间，原地修改的写法容易写错',
    ],
    memory: '先劈到单个，再两两合；合并有序数组，双指针最快。',
  },
  complexity: { time: 'O(n log n)', space: 'O(n)' },
  inputHint: 'JSON 数组，例如 [5,3,8,2]',
  defaultInput: '[10,9,8,7,6,5,4,3,2,1]',
  run: (arr) => mergeSort(arr),
  code: {
    js: mergeSort.code,
    python: `def merge_sort(arr):
    a = list(arr)
    def merge(x, y):
        res = []
        i = j = 0
        while i < len(x) and j < len(y):
            if x[i] <= y[j]:
                res.append(x[i]); i += 1
            else:
                res.append(y[j]); j += 1
        res.extend(x[i:])
        res.extend(y[j:])
        return res
    def sort(xs):
        if len(xs) <= 1:
            return xs
        mid = len(xs) // 2
        return merge(sort(xs[:mid]), sort(xs[mid:]))
    return sort(a)`,
    cpp: `#include <vector>
using namespace std;

static vector<int> mergeVec(const vector<int>& a, const vector<int>& b) {
  vector<int> res;
  res.reserve(a.size() + b.size());
  size_t i = 0, j = 0;
  while (i < a.size() && j < b.size()) {
    if (a[i] <= b[j]) res.push_back(a[i++]);
    else res.push_back(b[j++]);
  }
  while (i < a.size()) res.push_back(a[i++]);
  while (j < b.size()) res.push_back(b[j++]);
  return res;
}

static vector<int> sortVec(const vector<int>& xs) {
  if (xs.size() <= 1) return xs;
  size_t mid = xs.size() / 2;
  vector<int> left(xs.begin(), xs.begin() + mid);
  vector<int> right(xs.begin() + mid, xs.end());
  return mergeVec(sortVec(left), sortVec(right));
}

vector<int> mergeSort(const vector<int>& arr) {
  return sortVec(arr);
}`,
    c: `#include <stdlib.h>

static void merge(int *a, int l, int mid, int r, int *tmp) {
  int i = l, j = mid, k = l;
  while (i < mid && j < r) {
    if (a[i] <= a[j]) tmp[k++] = a[i++];
    else tmp[k++] = a[j++];
  }
  while (i < mid) tmp[k++] = a[i++];
  while (j < r) tmp[k++] = a[j++];
  for (int t = l; t < r; t++) a[t] = tmp[t];
}

static void sort_range(int *a, int l, int r, int *tmp) {
  if (r - l <= 1) return;
  int mid = l + (r - l) / 2;
  sort_range(a, l, mid, tmp);
  sort_range(a, mid, r, tmp);
  merge(a, l, mid, r, tmp);
}

void merge_sort(int *a, int n) {
  if (!a || n <= 1) return;
  int *tmp = (int*)malloc(sizeof(int) * n);
  if (!tmp) return;
  sort_range(a, 0, n, tmp);
  free(tmp);
}`,
    java: `import java.util.Arrays;

public class MergeSort {
  private static int[] merge(int[] a, int[] b) {
    int[] res = new int[a.length + b.length];
    int i = 0, j = 0, k = 0;
    while (i < a.length && j < b.length) {
      if (a[i] <= b[j]) res[k++] = a[i++];
      else res[k++] = b[j++];
    }
    while (i < a.length) res[k++] = a[i++];
    while (j < b.length) res[k++] = b[j++];
    return res;
  }

  private static int[] sort(int[] xs) {
    if (xs.length <= 1) return xs;
    int mid = xs.length / 2;
    return merge(sort(Arrays.copyOfRange(xs, 0, mid)),
                 sort(Arrays.copyOfRange(xs, mid, xs.length)));
  }

  public static int[] mergeSort(int[] arr) {
    return sort(Arrays.copyOf(arr, arr.length));
  }
}`,
  },
  examples: [{ input: '[5,2,4,6,1,3]', output: '[1,2,3,4,5,6]' }],
}
