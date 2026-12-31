import { insertionSort } from '../../logic/algorithms.js'

export default {
  id: 'insertion-sort',
  aliases: ['插排', '插入排序', 'insertion'],
  limits: { maxArrayLen: 5000 },
  title: '插入排序',
  category: '排序',
  summary: '像整理扑克牌：把当前数插到前面合适的位置。',
  learn: {
    life: '打扑克摸牌：左手牌已经排好，摸到新牌就从右往左找位置插进去。',
    why: '小数组或几乎排好序的数据很快，也是理解“局部已排序”的好例子。',
    steps: [
      '把第 1 个数看作已经排好',
      '取出下一个数，从右往左把比它大的数往后挪',
      '空出位置把新数插进去，重复到最后一个',
    ],
    pitfalls: [
      '挪动时要从后往前，不能一开始就覆盖掉还要用的数据',
      '循环条件要写 j >= 0，防止下标越界',
      '先用变量 x 保存当前值，别被覆盖后丢了',
    ],
    memory: '摸牌插牌：前面排好，新牌往左找位置。',
  },
  complexity: { time: 'O(n^2)', space: 'O(1)' },
  inputHint: 'JSON 数组，例如 [5,3,8,2]',
  defaultInput: '[5,1,4,2,8]',
  run: (arr) => insertionSort(arr),
  code: {
    js: insertionSort.code,
    python: `def insertion_sort(arr):
    a = list(arr)
    for i in range(1, len(a)):
        x = a[i]
        j = i - 1
        while j >= 0 and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a`,
    cpp: `#include <vector>
using namespace std;

vector<int> insertionSort(vector<int> a) {
  for (int i = 1; i < (int)a.size(); i++) {
    int x = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > x) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = x;
  }
  return a;
}`,
    c: `void insertion_sort(int *a, int n) {
  if (!a || n <= 1) return;
  for (int i = 1; i < n; i++) {
    int x = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > x) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = x;
  }
}`,
    java: `import java.util.Arrays;

public class InsertionSort {
  public static int[] insertionSort(int[] arr) {
    int[] a = Arrays.copyOf(arr, arr.length);
    for (int i = 1; i < a.length; i++) {
      int x = a[i];
      int j = i - 1;
      while (j >= 0 && a[j] > x) {
        a[j + 1] = a[j];
        j--;
      }
      a[j + 1] = x;
    }
    return a;
  }
}`,
  },
  examples: [{ input: '[3,1,2]', output: '[1,2,3]' }],
}
