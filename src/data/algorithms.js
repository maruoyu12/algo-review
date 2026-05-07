import {
  binarySearch,
  bubbleSort,
  bfsQueue,
  dijkstraShortestPath,
  dsuComponentsCount,
  dfsStack,
  fastPow,
  fibDP,
  gcdEuclid,
  heapSort,
  insertionSort,
  knapsack01,
  lcmEuclid,
  linearSearch,
  lisLength,
  maxSubarrayKadane,
  mergeIntervals,
  mergeSort,
  nextGreaterElements,
  quickSort,
  rangeSumQueries,
  reverseString,
  selectionSort,
  sievePrimes,
  slidingWindowMax,
  topoSortKahn,
  twoSumSorted,
  twoSumUnsorted,
  kmpSearch,
  isPalindrome,
  validParentheses,
} from '../logic/algorithms'

/**
 * 约定：
 * - input 用 JSON 字符串（方便复制/保存）
 * - run(inputObj) 返回任意可 JSON 化的结果
 */
export const ALGORITHMS = [
  {
    id: 'bubble-sort',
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
  },
  {
    id: 'quick-sort',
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
  },
  {
    id: 'merge-sort',
    title: '归并排序',
    category: '排序',
    summary: '分治：先分别排好，再“合并两个有序数组”。',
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
  },
  {
    id: 'insertion-sort',
    title: '插入排序',
    category: '排序',
    summary: '像整理扑克牌：把当前数插到前面合适的位置。',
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
  },
  {
    id: 'selection-sort',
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
  },
  {
    id: 'binary-search',
    title: '二分查找',
    category: '查找',
    summary: '在有序数组里，每次砍掉一半。',
    complexity: { time: 'O(log n)', space: 'O(1)' },
    inputHint: 'JSON 对象：{ "arr":[...], "target": 7 }',
    defaultInput: '{"arr":[1,3,4,6,7,9,11], "target": 7}',
    run: (obj) => binarySearch(obj.arr, obj.target),
    code: {
      js: binarySearch.code,
      python: `def binary_search(arr, target):
    l, r = 0, len(arr) - 1
    while l <= r:
        mid = l + (r - l) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            l = mid + 1
        else:
            r = mid - 1
    return -1`,
      cpp: `#include <vector>
using namespace std;

int binarySearch(const vector<int>& arr, int target) {
  int l = 0, r = (int)arr.size() - 1;
  while (l <= r) {
    int mid = l + (r - l) / 2;
    if (arr[mid] == target) return mid;
    if (arr[mid] < target) l = mid + 1;
    else r = mid - 1;
  }
  return -1;
}`,
      c: `int binary_search(const int *arr, int n, int target) {
  int l = 0, r = n - 1;
  while (l <= r) {
    int mid = l + (r - l) / 2;
    if (arr[mid] == target) return mid;
    if (arr[mid] < target) l = mid + 1;
    else r = mid - 1;
  }
  return -1;
}`,
      java: `public class BinarySearch {
  public static int binarySearch(int[] arr, int target) {
    int l = 0, r = arr.length - 1;
    while (l <= r) {
      int mid = l + (r - l) / 2;
      if (arr[mid] == target) return mid;
      if (arr[mid] < target) l = mid + 1;
      else r = mid - 1;
    }
    return -1;
  }
}`,
    },
    examples: [
      { input: '{"arr":[1,2,3,4], "target": 3}', output: '2' },
      { input: '{"arr":[1,2,3,4], "target": 5}', output: '-1' },
    ],
  },
  {
    id: 'linear-search',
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
  },
  {
    id: 'gcd-euclid',
    title: '最大公约数（欧几里得算法）',
    category: '数学',
    summary: 'gcd(a,b)=gcd(b,a%b)，直到余数为 0。',
    complexity: { time: 'O(log min(a,b))', space: 'O(1)' },
    inputHint: 'JSON 对象：{ "a": 48, "b": 18 }',
    defaultInput: '{"a": 48, "b": 18}',
    run: (obj) => gcdEuclid(obj.a, obj.b),
    code: {
      js: gcdEuclid.code,
      python: `def gcd_euclid(a, b):
    x = abs(int(a))
    y = abs(int(b))
    while y != 0:
        x, y = y, x % y
    return x`,
      cpp: `#include <cstdlib>
using namespace std;

int gcdEuclid(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) {
    int t = x % y;
    x = y;
    y = t;
  }
  return x;
}`,
      c: `#include <stdlib.h>

int gcd_euclid(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) {
    int t = x % y;
    x = y;
    y = t;
  }
  return x;
}`,
      java: `public class GcdEuclid {
  public static int gcd(int a, int b) {
    int x = Math.abs(a), y = Math.abs(b);
    while (y != 0) {
      int t = x % y;
      x = y;
      y = t;
    }
    return x;
  }
}`,
    },
    examples: [{ input: '{"a": 48, "b": 18}', output: '6' }],
  },
  {
    id: 'two-sum-sorted',
    title: '两数之和（有序数组·双指针）',
    category: '双指针',
    summary: '左右指针夹逼，根据和的大小移动指针。',
    complexity: { time: 'O(n)', space: 'O(1)' },
    inputHint: 'JSON 对象：{ "arr":[...], "target": 9 }',
    defaultInput: '{"arr":[1,2,3,4,6,7,8], "target": 10}',
    run: (obj) => twoSumSorted(obj.arr, obj.target),
    code: {
      js: twoSumSorted.code,
      python: `def two_sum_sorted(arr, target):
    i, j = 0, len(arr) - 1
    while i < j:
        s = arr[i] + arr[j]
        if s == target:
            return [i, j]
        if s < target:
            i += 1
        else:
            j -= 1
    return [-1, -1]`,
      cpp: `#include <vector>
using namespace std;

vector<int> twoSumSorted(const vector<int>& arr, int target) {
  int i = 0, j = (int)arr.size() - 1;
  while (i < j) {
    int s = arr[i] + arr[j];
    if (s == target) return {i, j};
    if (s < target) i++;
    else j--;
  }
  return {-1, -1};
}`,
      c: `void two_sum_sorted(const int *arr, int n, int target, int out[2]) {
  int i = 0, j = n - 1;
  while (i < j) {
    int s = arr[i] + arr[j];
    if (s == target) { out[0] = i; out[1] = j; return; }
    if (s < target) i++;
    else j--;
  }
  out[0] = -1; out[1] = -1;
}`,
      java: `public class TwoSumSorted {
  public static int[] twoSumSorted(int[] arr, int target) {
    int i = 0, j = arr.length - 1;
    while (i < j) {
      int s = arr[i] + arr[j];
      if (s == target) return new int[]{i, j};
      if (s < target) i++;
      else j--;
    }
    return new int[]{-1, -1};
  }
}`,
    },
    examples: [{ input: '{"arr":[2,7,11,15],"target":9}', output: '[0,1]' }],
  },
  {
    id: 'valid-parentheses',
    title: '有效括号（栈）',
    category: '栈 / 队列',
    summary: '遇到左括号入栈，遇到右括号就匹配栈顶。',
    complexity: { time: 'O(n)', space: 'O(n)' },
    inputHint: 'JSON 字符串，例如 \"()[]{}\"',
    defaultInput: '"([]){}"',
    run: (s) => validParentheses(s),
    code: {
      js: validParentheses.code,
      python: `def valid_parentheses(s):
    if not isinstance(s, str):
        return False
    mp = {')': '(', ']': '[', '}': '{'}
    st = []
    for ch in s:
        if ch in '([{':
            st.append(ch)
        elif ch in mp:
            if not st or st.pop() != mp[ch]:
                return False
        else:
            return False
    return len(st) == 0`,
      cpp: `#include <string>
#include <vector>
using namespace std;

bool validParentheses(const string& s) {
  vector<char> st;
  for (char ch : s) {
    if (ch == '(' || ch == '[' || ch == '{') st.push_back(ch);
    else if (ch == ')' || ch == ']' || ch == '}') {
      if (st.empty()) return false;
      char want = (ch == ')') ? '(' : (ch == ']') ? '[' : '{';
      if (st.back() != want) return false;
      st.pop_back();
    } else return false;
  }
  return st.empty();
}`,
      c: `#include <stdbool.h>
#include <string.h>

bool valid_parentheses(const char *s) {
  if (!s) return false;
  int n = (int)strlen(s);
  char *st = (char*)malloc(n);
  if (!st) return false;
  int top = 0;
  for (int i = 0; i < n; i++) {
    char ch = s[i];
    if (ch == '(' || ch == '[' || ch == '{') st[top++] = ch;
    else if (ch == ')' || ch == ']' || ch == '}') {
      if (top == 0) { free(st); return false; }
      char want = (ch == ')') ? '(' : (ch == ']') ? '[' : '{';
      if (st[top - 1] != want) { free(st); return false; }
      top--;
    } else { free(st); return false; }
  }
  bool ok = (top == 0);
  free(st);
  return ok;
}`,
      java: `import java.util.ArrayDeque;

public class ValidParentheses {
  public static boolean validParentheses(String s) {
    if (s == null) return false;
    ArrayDeque<Character> st = new ArrayDeque<>();
    for (int i = 0; i < s.length(); i++) {
      char ch = s.charAt(i);
      if (ch == '(' || ch == '[' || ch == '{') st.push(ch);
      else if (ch == ')' || ch == ']' || ch == '}') {
        if (st.isEmpty()) return false;
        char want = (ch == ')') ? '(' : (ch == ']') ? '[' : '{';
        if (st.pop() != want) return false;
      } else return false;
    }
    return st.isEmpty();
  }
}`,
    },
    examples: [
      { input: '"()[]{}"', output: 'true' },
      { input: '"(]"', output: 'false' },
    ],
  },
  {
    id: 'max-subarray',
    title: '最大子数组和（Kadane）',
    category: '动态规划',
    summary: '每一步只关心“以当前位置结尾的最好结果”。',
    complexity: { time: 'O(n)', space: 'O(1)' },
    inputHint: 'JSON 数组，例如 [-2,1,-3,4,-1,2,1,-5,4]',
    defaultInput: '[-2,1,-3,4,-1,2,1,-5,4]',
    run: (arr) => maxSubarrayKadane(arr),
    code: {
      js: maxSubarrayKadane.code,
      python: `def max_subarray_kadane(nums):
    if not nums:
        raise ValueError('需要非空数组')
    best = cur = float(nums[0])
    for x in nums[1:]:
        x = float(x)
        cur = max(x, cur + x)
        best = max(best, cur)
    return best`,
      cpp: `#include <vector>
#include <algorithm>
using namespace std;

int maxSubarrayKadane(const vector<int>& nums) {
  int best = nums[0], cur = nums[0];
  for (int i = 1; i < (int)nums.size(); i++) {
    int x = nums[i];
    cur = max(x, cur + x);
    best = max(best, cur);
  }
  return best;
}`,
      c: `int max_subarray_kadane(const int *a, int n) {
  int best = a[0], cur = a[0];
  for (int i = 1; i < n; i++) {
    int x = a[i];
    cur = (cur + x > x) ? (cur + x) : x;
    best = (best > cur) ? best : cur;
  }
  return best;
}`,
      java: `public class MaxSubarrayKadane {
  public static int maxSubarray(int[] nums) {
    int best = nums[0], cur = nums[0];
    for (int i = 1; i < nums.length; i++) {
      int x = nums[i];
      cur = Math.max(x, cur + x);
      best = Math.max(best, cur);
    }
    return best;
  }
}`,
    },
    examples: [{ input: '[-2,1,-3,4,-1,2,1,-5,4]', output: '6' }],
  },
  {
    id: 'fib-dp',
    title: '斐波那契（动态规划）',
    category: '动态规划',
    summary: '把重复子问题的结果存下来，避免重复算。',
    complexity: { time: 'O(n)', space: 'O(1)' },
    inputHint: 'JSON 数字，例如 10',
    defaultInput: '10',
    run: (n) => fibDP(n),
    code: {
      js: fibDP.code,
      python: `def fib_dp(n):
    n = int(n)
    if n < 0:
        raise ValueError('n 必须是非负整数')
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b`,
      cpp: `#include <stdexcept>
using namespace std;

long long fibDP(int n) {
  if (n < 0) throw invalid_argument("n must be non-negative");
  if (n <= 1) return n;
  long long a = 0, b = 1;
  for (int i = 2; i <= n; i++) {
    long long c = a + b;
    a = b;
    b = c;
  }
  return b;
}`,
      c: `long long fib_dp(int n) {
  if (n < 0) return -1; /* demo: 负数返回 -1 */
  if (n <= 1) return n;
  long long a = 0, b = 1;
  for (int i = 2; i <= n; i++) {
    long long c = a + b;
    a = b;
    b = c;
  }
  return b;
}`,
      java: `public class FibDP {
  public static long fib(int n) {
    if (n < 0) throw new IllegalArgumentException("n 必须是非负整数");
    if (n <= 1) return n;
    long a = 0, b = 1;
    for (int i = 2; i <= n; i++) {
      long c = a + b;
      a = b;
      b = c;
    }
    return b;
  }
}`,
    },
    examples: [{ input: '10', output: '55' }],
  },
  {
    id: 'knapsack-01',
    title: '0/1 背包（动态规划）',
    category: '动态规划',
    summary: '每个物品只能选或不选，最大化价值。',
    complexity: { time: 'O(nW)', space: 'O(W)' },
    inputHint:
      'JSON 对象：{ "weights":[...], "values":[...], "capacity": 7 }',
    defaultInput:
      '{"weights":[2,3,4,5], "values":[3,4,5,8], "capacity": 7}',
    run: (obj) => knapsack01(obj.weights, obj.values, obj.capacity),
    code: {
      js: knapsack01.code,
      python: `def knapsack_01(weights, values, capacity):
    if len(weights) != len(values):
        raise ValueError('weights 和 values 长度必须一致')
    W = int(capacity)
    dp = [0] * (W + 1)
    for w, v in zip(weights, values):
        w, v = int(w), int(v)
        for c in range(W, w - 1, -1):
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[W]`,
      cpp: `#include <vector>
#include <algorithm>
using namespace std;

int knapsack01(const vector<int>& weights, const vector<int>& values, int capacity) {
  vector<int> dp(capacity + 1, 0);
  for (int i = 0; i < (int)weights.size(); i++) {
    int w = weights[i], v = values[i];
    for (int c = capacity; c >= w; c--) {
      dp[c] = max(dp[c], dp[c - w] + v);
    }
  }
  return dp[capacity];
}`,
      c: `#include <stdlib.h>

int knapsack_01(const int *w, const int *v, int n, int cap) {
  int *dp = (int*)calloc(cap + 1, sizeof(int));
  if (!dp) return 0;
  for (int i = 0; i < n; i++) {
    for (int c = cap; c >= w[i]; c--) {
      int cand = dp[c - w[i]] + v[i];
      if (cand > dp[c]) dp[c] = cand;
    }
  }
  int ans = dp[cap];
  free(dp);
  return ans;
}`,
      java: `public class Knapsack01 {
  public static int knapsack01(int[] weights, int[] values, int capacity) {
    int[] dp = new int[capacity + 1];
    for (int i = 0; i < weights.length; i++) {
      int w = weights[i], v = values[i];
      for (int c = capacity; c >= w; c--) {
        dp[c] = Math.max(dp[c], dp[c - w] + v);
      }
    }
    return dp[capacity];
  }
}`,
    },
    examples: [
      {
        input: '{"weights":[1,3,4], "values":[15,20,30], "capacity": 4}',
        output: '35',
      },
    ],
  },
  {
    id: 'dfs-stack',
    title: 'DFS（栈实现·图遍历）',
    category: '图',
    summary: '用栈模拟深度优先遍历，适合避免递归栈溢出。',
    complexity: { time: 'O(V+E)', space: 'O(V)' },
    inputHint:
      'JSON 对象：{ "graph": { "A":["B","C"], ... }, "start": "A" }',
    defaultInput:
      '{"graph":{"A":["B","C"],"B":["D"],"C":["E"],"D":[],"E":[]},"start":"A"}',
    run: (obj) => dfsStack(obj.graph, obj.start),
    code: {
      js: dfsStack.code,
      python: `def dfs_stack(graph, start):
    start = str(start)
    visited = set()
    order = []
    stack = [start]
    while stack:
        node = stack.pop()
        if node in visited:
            continue
        visited.add(node)
        order.append(node)
        nxt = graph.get(node, [])
        for x in reversed(nxt):
            stack.append(str(x))
    return order`,
      cpp: `#include <unordered_map>
#include <vector>
#include <string>
using namespace std;

vector<string> dfsStack(const unordered_map<string, vector<string>>& graph, const string& start) {
  unordered_map<string, bool> visited;
  vector<string> order;
  vector<string> st{start};
  while (!st.empty()) {
    string node = st.back();
    st.pop_back();
    if (visited[node]) continue;
    visited[node] = true;
    order.push_back(node);
    auto it = graph.find(node);
    if (it != graph.end()) {
      const auto& nxt = it->second;
      for (int i = (int)nxt.size() - 1; i >= 0; i--) st.push_back(nxt[i]);
    }
  }
  return order;
}`,
      c: `/* C 版本通常需要你自定义图结构，这里给一个思路：
 - stack 存节点字符串
 - visited 用哈希表
 - 邻接表用 map<string, vector<string>>
 实现细节依赖你的哈希/容器库（如 uthash）。 */`,
      java: `import java.util.*;

public class DfsStack {
  public static List<String> dfsStack(Map<String, List<String>> graph, String start) {
    Set<String> visited = new HashSet<>();
    List<String> order = new ArrayList<>();
    ArrayDeque<String> st = new ArrayDeque<>();
    st.push(String.valueOf(start));
    while (!st.isEmpty()) {
      String node = st.pop();
      if (visited.contains(node)) continue;
      visited.add(node);
      order.add(node);
      List<String> nxt = graph.getOrDefault(node, List.of());
      for (int i = nxt.size() - 1; i >= 0; i--) st.push(String.valueOf(nxt.get(i)));
    }
    return order;
  }
}`,
    },
    examples: [{ input: '{"graph":{"A":["B"],"B":[]},"start":"A"}', output: '["A","B"]' }],
  },
  {
    id: 'bfs-queue',
    title: 'BFS（队列·图遍历）',
    category: '图',
    summary: '一层一层扩展，常用于求“最短步数”。',
    complexity: { time: 'O(V+E)', space: 'O(V)' },
    inputHint:
      'JSON 对象：{ "graph": { "A":["B","C"], ... }, "start": "A" }',
    defaultInput:
      '{"graph":{"A":["B","C"],"B":["D"],"C":["E"],"D":[],"E":[]},"start":"A"}',
    run: (obj) => bfsQueue(obj.graph, obj.start),
    code: {
      js: bfsQueue.code,
      python: `from collections import deque

def bfs_queue(graph, start):
    start = str(start)
    visited = set([start])
    order = []
    q = deque([start])
    while q:
        node = q.popleft()
        order.append(node)
        for nb in graph.get(node, []):
            k = str(nb)
            if k not in visited:
                visited.add(k)
                q.append(k)
    return order`,
      cpp: `#include <unordered_map>
#include <vector>
#include <string>
#include <queue>
#include <unordered_set>
using namespace std;

vector<string> bfsQueue(const unordered_map<string, vector<string>>& graph, const string& start) {
  unordered_set<string> visited;
  vector<string> order;
  queue<string> q;
  visited.insert(start);
  q.push(start);
  while (!q.empty()) {
    string node = q.front();
    q.pop();
    order.push_back(node);
    auto it = graph.find(node);
    if (it == graph.end()) continue;
    for (const auto& nb : it->second) {
      if (!visited.count(nb)) {
        visited.insert(nb);
        q.push(nb);
      }
    }
  }
  return order;
}`,
      c: `/* C 版本同 DFS：需要你自定义图/队列/哈希集合。
 思路：visited 集合 + 队列按层推进，邻接表按给定顺序入队。 */`,
      java: `import java.util.*;

public class BfsQueue {
  public static List<String> bfsQueue(Map<String, List<String>> graph, String start) {
    String s = String.valueOf(start);
    Set<String> visited = new HashSet<>();
    List<String> order = new ArrayList<>();
    ArrayDeque<String> q = new ArrayDeque<>();
    visited.add(s);
    q.add(s);
    while (!q.isEmpty()) {
      String node = q.removeFirst();
      order.add(node);
      for (String nb : graph.getOrDefault(node, List.of())) {
        String k = String.valueOf(nb);
        if (!visited.contains(k)) {
          visited.add(k);
          q.addLast(k);
        }
      }
    }
    return order;
  }
}`,
    },
    examples: [{ input: '{"graph":{"A":["B","C"],"B":[],"C":[]},"start":"A"}', output: '["A","B","C"]' }],
  },
  {
    id: 'two-sum-unsorted',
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
  },
  {
    id: 'lcm-euclid',
    title: '最小公倍数（LCM）',
    category: '数学',
    summary: '用 gcd：lcm(a,b)=|a*b|/gcd(a,b)。',
    complexity: { time: 'O(log min(a,b))', space: 'O(1)' },
    inputHint: 'JSON 对象：{ "a": 12, "b": 18 }',
    defaultInput: '{"a": 12, "b": 18}',
    run: (obj) => lcmEuclid(obj.a, obj.b),
    code: {
      js: lcmEuclid.code,
      python: `def gcd(a, b):
    a, b = abs(int(a)), abs(int(b))
    while b != 0:
        a, b = b, a % b
    return a

def lcm(a, b):
    a, b = abs(int(a)), abs(int(b))
    if a == 0 or b == 0:
        return 0
    return (a // gcd(a, b)) * b`,
      cpp: `#include <cstdlib>
using namespace std;

static int gcdInt(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) { int t = x % y; x = y; y = t; }
  return x;
}

long long lcmInt(int a, int b) {
  long long x = llabs((long long)a), y = llabs((long long)b);
  if (x == 0 || y == 0) return 0;
  long long g = gcdInt((int)x, (int)y);
  return (x / g) * y;
}`,
      c: `#include <stdlib.h>

static int gcd_int(int a, int b) {
  int x = abs(a), y = abs(b);
  while (y != 0) { int t = x % y; x = y; y = t; }
  return x;
}

long long lcm_int(int a, int b) {
  long long x = llabs((long long)a), y = llabs((long long)b);
  if (x == 0 || y == 0) return 0;
  long long g = gcd_int((int)x, (int)y);
  return (x / g) * y;
}`,
      java: `public class LcmEuclid {
  private static int gcd(int a, int b) {
    int x = Math.abs(a), y = Math.abs(b);
    while (y != 0) { int t = x % y; x = y; y = t; }
    return x;
  }
  public static long lcm(int a, int b) {
    long x = Math.abs((long)a), y = Math.abs((long)b);
    if (x == 0 || y == 0) return 0;
    long g = gcd((int)x, (int)y);
    return (x / g) * y;
  }
}`,
    },
    examples: [
      { input: '{"a": 12, "b": 18}', output: '36' },
      { input: '{"a": 0, "b": 5}', output: '0' },
    ],
  },
  {
    id: 'fast-pow',
    title: '快速幂（幂的二分）',
    category: '数学',
    summary: '把指数拆成二进制，平方累乘，复杂度从 O(n) 变 O(log n)。',
    complexity: { time: 'O(log n)', space: 'O(1)' },
    inputHint: 'JSON 对象：{ "base": 2, "exp": 10 }（exp 为非负整数）',
    defaultInput: '{"base": 2, "exp": 10}',
    run: (obj) => fastPow(obj.base, obj.exp),
    code: {
      js: fastPow.code,
      python: `def fast_pow(base, exp):
    exp = int(exp)
    if exp < 0:
        raise ValueError('exp 必须是非负整数')
    ans = 1
    x = base
    n = exp
    while n > 0:
        if n & 1:
            ans *= x
        x *= x
        n >>= 1
    return ans`,
      cpp: `double fastPow(double base, long long exp) {
  double ans = 1.0, x = base;
  long long n = exp;
  while (n > 0) {
    if (n & 1) ans *= x;
    x *= x;
    n >>= 1;
  }
  return ans;
}`,
      c: `double fast_pow(double base, long long exp) {
  double ans = 1.0, x = base;
  long long n = exp;
  while (n > 0) {
    if (n & 1) ans *= x;
    x *= x;
    n >>= 1;
  }
  return ans;
}`,
      java: `public class FastPow {
  public static double fastPow(double base, long exp) {
    double ans = 1.0, x = base;
    long n = exp;
    while (n > 0) {
      if ((n & 1L) == 1L) ans *= x;
      x *= x;
      n >>= 1;
    }
    return ans;
  }
}`,
    },
    examples: [
      { input: '{"base": 2, "exp": 10}', output: '1024' },
      { input: '{"base": 3, "exp": 0}', output: '1' },
    ],
  },
  {
    id: 'sieve-primes',
    title: '素数筛（埃氏筛）',
    category: '数学',
    summary: '从 2 开始，把它的倍数都标记掉，剩下的是素数。',
    complexity: { time: 'O(n log log n)', space: 'O(n)' },
    inputHint: 'JSON 数字 n，输出 [2..n] 的所有素数列表',
    defaultInput: '30',
    run: (n) => sievePrimes(n),
    code: {
      js: sievePrimes.code,
      python: `def sieve_primes(n):
    n = int(n)
    if n < 2:
        return []
    is_prime = [True] * (n + 1)
    is_prime[0] = is_prime[1] = False
    p = 2
    while p * p <= n:
        if is_prime[p]:
            x = p * p
            while x <= n:
                is_prime[x] = False
                x += p
        p += 1
    return [i for i in range(2, n + 1) if is_prime[i]]`,
      cpp: `#include <vector>
using namespace std;

vector<int> sievePrimes(int n) {
  if (n < 2) return {};
  vector<bool> isPrime(n + 1, true);
  isPrime[0] = isPrime[1] = false;
  for (int p = 2; p * p <= n; p++) {
    if (!isPrime[p]) continue;
    for (int x = p * p; x <= n; x += p) isPrime[x] = false;
  }
  vector<int> res;
  for (int i = 2; i <= n; i++) if (isPrime[i]) res.push_back(i);
  return res;
}`,
      c: `#include <stdlib.h>
#include <stdbool.h>

int* sieve_primes(int n, int *outCount) {
  *outCount = 0;
  if (n < 2) return NULL;
  bool *isPrime = (bool*)malloc((n + 1) * sizeof(bool));
  for (int i = 0; i <= n; i++) isPrime[i] = true;
  isPrime[0] = isPrime[1] = false;
  for (int p = 2; p * p <= n; p++) {
    if (!isPrime[p]) continue;
    for (int x = p * p; x <= n; x += p) isPrime[x] = false;
  }
  for (int i = 2; i <= n; i++) if (isPrime[i]) (*outCount)++;
  int *res = (int*)malloc((*outCount) * sizeof(int));
  int k = 0;
  for (int i = 2; i <= n; i++) if (isPrime[i]) res[k++] = i;
  free(isPrime);
  return res;
}`,
      java: `import java.util.*;

public class SievePrimes {
  public static List<Integer> sieve(int n) {
    if (n < 2) return List.of();
    boolean[] isPrime = new boolean[n + 1];
    Arrays.fill(isPrime, true);
    isPrime[0] = isPrime[1] = false;
    for (int p = 2; p * p <= n; p++) {
      if (!isPrime[p]) continue;
      for (int x = p * p; x <= n; x += p) isPrime[x] = false;
    }
    ArrayList<Integer> res = new ArrayList<>();
    for (int i = 2; i <= n; i++) if (isPrime[i]) res.add(i);
    return res;
  }
}`,
    },
    examples: [
      { input: '10', output: '[2,3,5,7]' },
      { input: '1', output: '[]' },
    ],
  },
  {
    id: 'range-sum-queries',
    title: '区间和查询（前缀和）',
    category: '数组',
    summary: '先算前缀和 pre，任意区间和用 pre[r+1]-pre[l] O(1) 得到。',
    complexity: { time: '预处理 O(n) + 查询 O(q)', space: 'O(n)' },
    inputHint: 'JSON 对象：{ "arr":[...], "queries":[[l,r], ...] }',
    defaultInput: '{"arr":[1,2,3,4,5], "queries":[[0,2],[1,3],[2,4]]}',
    run: (obj) => rangeSumQueries(obj.arr, obj.queries),
    code: {
      js: rangeSumQueries.code,
      python: `def range_sum_queries(arr, queries):
    pre = [0]
    for x in arr:
        pre.append(pre[-1] + x)
    return [pre[r + 1] - pre[l] for (l, r) in queries]`,
      cpp: `#include <vector>
using namespace std;

vector<long long> rangeSumQueries(const vector<int>& arr, const vector<vector<int>>& queries) {
  vector<long long> pre(arr.size() + 1, 0);
  for (int i = 0; i < (int)arr.size(); i++) pre[i + 1] = pre[i] + arr[i];
  vector<long long> res;
  res.reserve(queries.size());
  for (const auto& q : queries) {
    int l = q[0], r = q[1];
    res.push_back(pre[r + 1] - pre[l]);
  }
  return res;
}`,
      c: `void build_prefix(const int *a, int n, long long *pre) {
  pre[0] = 0;
  for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i];
}

long long range_sum(const long long *pre, int l, int r) {
  return pre[r + 1] - pre[l];
}`,
      java: `public class RangeSumQueries {
  public static long[] rangeSum(int[] arr, int[][] queries) {
    long[] pre = new long[arr.length + 1];
    for (int i = 0; i < arr.length; i++) pre[i + 1] = pre[i] + arr[i];
    long[] res = new long[queries.length];
    for (int i = 0; i < queries.length; i++) {
      int l = queries[i][0], r = queries[i][1];
      res[i] = pre[r + 1] - pre[l];
    }
    return res;
  }
}`,
    },
    examples: [{ input: '{"arr":[1,2,3,4,5], "queries":[[0,2],[1,3],[2,4]]}', output: '[6,9,12]' }],
  },
  {
    id: 'reverse-string',
    title: '字符串反转',
    category: '字符串',
    summary: '从两端交换/或直接构造新字符串。',
    complexity: { time: 'O(n)', space: 'O(n)' },
    inputHint: 'JSON 字符串，例如 "hello"',
    defaultInput: '"hello"',
    run: (s) => reverseString(s),
    code: {
      js: reverseString.code,
      python: `def reverse_string(s):
    return s[::-1]`,
      cpp: `#include <string>
#include <algorithm>
using namespace std;

string reverseString(string s) {
  reverse(s.begin(), s.end());
  return s;
}`,
      c: `#include <string.h>

void reverse_string(char *s) {
  int n = (int)strlen(s);
  for (int i = 0, j = n - 1; i < j; i++, j--) {
    char t = s[i]; s[i] = s[j]; s[j] = t;
  }
}`,
      java: `public class ReverseString {
  public static String reverse(String s) {
    return new StringBuilder(s).reverse().toString();
  }
}`,
    },
    examples: [
      { input: '"hello"', output: '"olleh"' },
      { input: '""', output: '""' },
    ],
  },
  {
    id: 'is-palindrome',
    title: '回文判断',
    category: '字符串',
    summary: '左右指针向中间收缩，逐个字符比较。',
    complexity: { time: 'O(n)', space: 'O(1)' },
    inputHint: 'JSON 字符串，例如 "abba"',
    defaultInput: '"abba"',
    run: (s) => isPalindrome(s),
    code: {
      js: isPalindrome.code,
      python: `def is_palindrome(s):
    i, j = 0, len(s) - 1
    while i < j:
        if s[i] != s[j]:
            return False
        i += 1
        j -= 1
    return True`,
      cpp: `#include <string>
using namespace std;

bool isPalindrome(const string& s) {
  int i = 0, j = (int)s.size() - 1;
  while (i < j) {
    if (s[i] != s[j]) return false;
    i++; j--;
  }
  return true;
}`,
      c: `#include <stdbool.h>
#include <string.h>

bool is_palindrome(const char *s) {
  int i = 0, j = (int)strlen(s) - 1;
  while (i < j) {
    if (s[i] != s[j]) return false;
    i++; j--;
  }
  return true;
}`,
      java: `public class IsPalindrome {
  public static boolean isPalindrome(String s) {
    int i = 0, j = s.length() - 1;
    while (i < j) {
      if (s.charAt(i) != s.charAt(j)) return false;
      i++; j--;
    }
    return true;
  }
}`,
    },
    examples: [
      { input: '"abba"', output: 'true' },
      { input: '"abc"', output: 'false' },
    ],
  },
  {
    id: 'kmp-search',
    title: 'KMP 字符串匹配',
    category: '字符串',
    summary: '先算模式串的“前后缀表”，匹配失败时不回退文本指针。',
    complexity: { time: 'O(n+m)', space: 'O(m)' },
    inputHint: 'JSON 对象：{ "text":"ababc", "pattern":"abc" }',
    defaultInput: '{"text":"ababc", "pattern":"abc"}',
    run: (obj) => kmpSearch(obj.text, obj.pattern),
    code: {
      js: kmpSearch.code,
      python: `def kmp_search(text, pattern):
    if pattern == "":
        return 0
    m = len(pattern)
    lps = [0] * m
    i, length = 1, 0
    while i < m:
        if pattern[i] == pattern[length]:
            length += 1
            lps[i] = length
            i += 1
        elif length > 0:
            length = lps[length - 1]
        else:
            lps[i] = 0
            i += 1
    i = j = 0
    while i < len(text):
        if text[i] == pattern[j]:
            i += 1; j += 1
            if j == m:
                return i - j
        elif j > 0:
            j = lps[j - 1]
        else:
            i += 1
    return -1`,
      cpp: `#include <string>
#include <vector>
using namespace std;

int kmpSearch(const string& text, const string& pattern) {
  if (pattern.empty()) return 0;
  int m = (int)pattern.size();
  vector<int> lps(m, 0);
  for (int i = 1, len = 0; i < m; ) {
    if (pattern[i] == pattern[len]) lps[i++] = ++len;
    else if (len) len = lps[len - 1];
    else lps[i++] = 0;
  }
  for (int i = 0, j = 0; i < (int)text.size(); ) {
    if (text[i] == pattern[j]) {
      i++; j++;
      if (j == m) return i - j;
    } else if (j) j = lps[j - 1];
    else i++;
  }
  return -1;
}`,
      c: `/* C 版本同理：先构造 lps[]，再双指针匹配。
为简洁起见这里不给出完整实现。 */`,
      java: `public class KMPSearch {
  public static int kmpSearch(String text, String pattern) {
    if (pattern.isEmpty()) return 0;
    int m = pattern.length();
    int[] lps = new int[m];
    for (int i = 1, len = 0; i < m; ) {
      if (pattern.charAt(i) == pattern.charAt(len)) lps[i++] = ++len;
      else if (len > 0) len = lps[len - 1];
      else lps[i++] = 0;
    }
    for (int i = 0, j = 0; i < text.length(); ) {
      if (text.charAt(i) == pattern.charAt(j)) {
        i++; j++;
        if (j == m) return i - j;
      } else if (j > 0) j = lps[j - 1];
      else i++;
    }
    return -1;
  }
}`,
    },
    examples: [
      { input: '{"text":"ababc", "pattern":"abc"}', output: '2' },
      { input: '{"text":"aaaaa", "pattern":"bba"}', output: '-1' },
    ],
  },
  {
    id: 'next-greater-elements',
    title: '下一个更大元素（单调栈）',
    category: '栈 / 队列',
    summary: '栈里存“还没找到更大元素”的下标，遇到更大值就回填答案。',
    complexity: { time: 'O(n)', space: 'O(n)' },
    inputHint: 'JSON 数组，例如 [2,1,2,4,3]（返回每个位置右侧第一个更大值）',
    defaultInput: '[2,1,2,4,3]',
    run: (arr) => nextGreaterElements(arr),
    code: {
      js: nextGreaterElements.code,
      python: `def next_greater_elements(arr):
    res = [-1] * len(arr)
    st = []
    for i, x in enumerate(arr):
        while st and arr[st[-1]] < x:
            res[st.pop()] = x
        st.append(i)
    return res`,
      cpp: `#include <vector>
using namespace std;

vector<int> nextGreaterElements(const vector<int>& arr) {
  vector<int> res(arr.size(), -1);
  vector<int> st;
  for (int i = 0; i < (int)arr.size(); i++) {
    while (!st.empty() && arr[st.back()] < arr[i]) {
      res[st.back()] = arr[i];
      st.pop_back();
    }
    st.push_back(i);
  }
  return res;
}`,
      c: `/* C 版本：用数组当栈存下标，遇到更大值就回填 res。 */`,
      java: `import java.util.*;

public class NextGreaterElements {
  public static int[] nextGreaterElements(int[] arr) {
    int[] res = new int[arr.length];
    Arrays.fill(res, -1);
    int[] st = new int[arr.length];
    int top = 0;
    for (int i = 0; i < arr.length; i++) {
      while (top > 0 && arr[st[top - 1]] < arr[i]) {
        res[st[--top]] = arr[i];
      }
      st[top++] = i;
    }
    return res;
  }
}`,
    },
    examples: [
      { input: '[2,1,2,4,3]', output: '[4,2,4,-1,-1]' },
      { input: '[5,4,3]', output: '[-1,-1,-1]' },
    ],
  },
  {
    id: 'sliding-window-max',
    title: '滑动窗口最大值（单调队列）',
    category: '栈 / 队列',
    summary: '队列里存下标，保持对应值递减；队头永远是当前窗口最大。',
    complexity: { time: 'O(n)', space: 'O(n)' },
    inputHint: 'JSON 对象：{ "arr":[...], "k": 3 }',
    defaultInput: '{"arr":[1,3,-1,-3,5,3,6,7], "k": 3}',
    run: (obj) => slidingWindowMax(obj.arr, obj.k),
    code: {
      js: slidingWindowMax.code,
      python: `from collections import deque

def sliding_window_max(arr, k):
    q = deque()
    res = []
    for i, x in enumerate(arr):
        while q and q[0] <= i - k:
            q.popleft()
        while q and arr[q[-1]] <= x:
            q.pop()
        q.append(i)
        if i >= k - 1:
            res.append(arr[q[0]])
    return res`,
      cpp: `#include <vector>
#include <deque>
using namespace std;

vector<int> slidingWindowMax(const vector<int>& arr, int k) {
  deque<int> q;
  vector<int> res;
  for (int i = 0; i < (int)arr.size(); i++) {
    while (!q.empty() && q.front() <= i - k) q.pop_front();
    while (!q.empty() && arr[q.back()] <= arr[i]) q.pop_back();
    q.push_back(i);
    if (i >= k - 1) res.push_back(arr[q.front()]);
  }
  return res;
}`,
      c: `/* C 版本：用循环数组实现 deque，存下标并维护递减。 */`,
      java: `import java.util.*;

public class SlidingWindowMax {
  public static int[] slidingWindowMax(int[] arr, int k) {
    ArrayDeque<Integer> q = new ArrayDeque<>();
    int[] res = new int[Math.max(0, arr.length - k + 1)];
    int idx = 0;
    for (int i = 0; i < arr.length; i++) {
      while (!q.isEmpty() && q.peekFirst() <= i - k) q.removeFirst();
      while (!q.isEmpty() && arr[q.peekLast()] <= arr[i]) q.removeLast();
      q.addLast(i);
      if (i >= k - 1) res[idx++] = arr[q.peekFirst()];
    }
    return res;
  }
}`,
    },
    examples: [
      { input: '{"arr":[1,3,-1,-3,5,3,6,7], "k": 3}', output: '[3,3,5,5,6,7]' },
      { input: '{"arr":[9,8,7], "k": 1}', output: '[9,8,7]' },
    ],
  },
  {
    id: 'topo-sort-kahn',
    title: '拓扑排序（Kahn）',
    category: '图',
    summary: '统计入度，先放入度为 0 的点；每出队一个点就减少其邻居入度。',
    complexity: { time: 'O(V+E)', space: 'O(V)' },
    inputHint: 'JSON 对象 graph：{ "A":["B","C"], "B":["D"], "C":["D"], "D":[] }',
    defaultInput: '{"A":["B","C"],"B":["D"],"C":["D"],"D":[]}',
    run: (graph) => topoSortKahn(graph),
    code: {
      js: topoSortKahn.code,
      python: `from collections import deque

def topo_sort_kahn(graph):
    nodes = set(graph.keys())
    for u, vs in graph.items():
        for v in vs:
            nodes.add(v)
    indeg = {n: 0 for n in nodes}
    for u, vs in graph.items():
        for v in vs:
            indeg[v] += 1
    q = deque([n for n in nodes if indeg[n] == 0])
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in graph.get(u, []):
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    if len(order) != len(nodes):
        raise ValueError('图中存在环')
    return order`,
      cpp: `#include <unordered_map>
#include <vector>
#include <string>
#include <queue>
#include <unordered_set>
using namespace std;

vector<string> topoSortKahn(const unordered_map<string, vector<string>>& graph) {
  unordered_set<string> nodes;
  for (auto &kv : graph) {
    nodes.insert(kv.first);
    for (auto &v : kv.second) nodes.insert(v);
  }
  unordered_map<string, int> indeg;
  for (auto &n : nodes) indeg[n] = 0;
  for (auto &kv : graph) for (auto &v : kv.second) indeg[v]++;
  queue<string> q;
  for (auto &kv : indeg) if (kv.second == 0) q.push(kv.first);
  vector<string> order;
  while (!q.empty()) {
    string u = q.front(); q.pop();
    order.push_back(u);
    auto it = graph.find(u);
    if (it == graph.end()) continue;
    for (auto &v : it->second) {
      if (--indeg[v] == 0) q.push(v);
    }
  }
  if ((int)order.size() != (int)nodes.size()) throw runtime_error("cycle");
  return order;
}`,
      c: `/* C 版本：需要自己实现 map<string,int> 与队列，这里略。 */`,
      java: `import java.util.*;

public class TopoSortKahn {
  public static List<String> topoSort(Map<String, List<String>> graph) {
    HashSet<String> nodes = new HashSet<>();
    for (var e : graph.entrySet()) {
      nodes.add(e.getKey());
      for (String v : e.getValue()) nodes.add(v);
    }
    HashMap<String, Integer> indeg = new HashMap<>();
    for (String n : nodes) indeg.put(n, 0);
    for (var e : graph.entrySet()) for (String v : e.getValue()) indeg.put(v, indeg.get(v) + 1);
    ArrayDeque<String> q = new ArrayDeque<>();
    for (var e : indeg.entrySet()) if (e.getValue() == 0) q.addLast(e.getKey());
    ArrayList<String> order = new ArrayList<>();
    while (!q.isEmpty()) {
      String u = q.removeFirst();
      order.add(u);
      for (String v : graph.getOrDefault(u, List.of())) {
        indeg.put(v, indeg.get(v) - 1);
        if (indeg.get(v) == 0) q.addLast(v);
      }
    }
    if (order.size() != nodes.size()) throw new IllegalArgumentException("图中存在环");
    return order;
  }
}`,
    },
    examples: [{ input: '{"A":["B","C"],"B":["D"],"C":["D"],"D":[]}', output: '["A", ...]' }],
  },
  {
    id: 'dijkstra',
    title: 'Dijkstra 最短路（非负权）',
    category: '图',
    summary: '每次取当前距离最小的点，尝试用它松弛邻边。',
    complexity: { time: 'O((V+E) log V)', space: 'O(V)' },
    inputHint: 'JSON 对象：{ "graph": { "A":[["B",2],["C",5]], "B":[["C",1]], "C":[] }, "start":"A" }',
    defaultInput: '{"graph":{"A":[["B",2],["C",5]],"B":[["C",1]],"C":[]},"start":"A"}',
    run: (obj) => dijkstraShortestPath(obj.graph, obj.start),
    code: {
      js: dijkstraShortestPath.code,
      python: `import heapq

def dijkstra(graph, start):
    start = str(start)
    dist = {}
    dist[start] = 0
    pq = [(0, start)]
    while pq:
        d, u = heapq.heappop(pq)
        if dist.get(u, float('inf')) != d:
            continue
        for v, w in graph.get(u, []):
            if w < 0:
                raise ValueError('需要非负权重')
            nd = d + w
            if nd < dist.get(v, float('inf')):
                dist[v] = nd
                heapq.heappush(pq, (nd, v))
    return dist`,
      cpp: `#include <unordered_map>
#include <vector>
#include <string>
#include <queue>
#include <limits>
using namespace std;

unordered_map<string, long long> dijkstra(
  const unordered_map<string, vector<pair<string,int>>>& graph,
  const string& start
) {
  const long long INF = (1LL<<60);
  unordered_map<string, long long> dist;
  dist[start] = 0;
  using P = pair<long long, string>;
  priority_queue<P, vector<P>, greater<P>> pq;
  pq.push({0, start});
  while (!pq.empty()) {
    auto [d, u] = pq.top(); pq.pop();
    if (dist.count(u) && dist[u] != d) continue;
    auto it = graph.find(u);
    if (it == graph.end()) continue;
    for (auto &e : it->second) {
      const string& v = e.first;
      int w = e.second;
      long long nd = d + (long long)w;
      if (!dist.count(v) || nd < dist[v]) {
        dist[v] = nd;
        pq.push({nd, v});
      }
    }
  }
  return dist;
}`,
      c: `/* C 版本：建议用二叉堆 + 邻接表（结构体数组）实现，这里略。 */`,
      java: `import java.util.*;

public class Dijkstra {
  public static Map<String, Long> dijkstra(Map<String, List<Object[]>> graph, String start) {
    Map<String, Long> dist = new HashMap<>();
    PriorityQueue<Object[]> pq = new PriorityQueue<>(Comparator.comparingLong(a -> (long)a[0]));
    dist.put(start, 0L);
    pq.add(new Object[]{0L, start});
    while (!pq.isEmpty()) {
      Object[] cur = pq.poll();
      long d = (long)cur[0];
      String u = (String)cur[1];
      if (!dist.get(u).equals(d)) continue;
      for (Object[] e : graph.getOrDefault(u, List.of())) {
        String v = String.valueOf(e[0]);
        long w = ((Number)e[1]).longValue();
        if (w < 0) throw new IllegalArgumentException("需要非负权重");
        long nd = d + w;
        if (!dist.containsKey(v) || nd < dist.get(v)) {
          dist.put(v, nd);
          pq.add(new Object[]{nd, v});
        }
      }
    }
    return dist;
  }
}`,
    },
    examples: [{ input: '{"graph":{"A":[["B",2],["C",5]],"B":[["C",1]],"C":[]},"start":"A"}', output: '{"A":0,"B":2,"C":3}' }],
  },
  {
    id: 'dsu-components',
    title: '并查集：连通分量个数',
    category: '数据结构',
    summary: '把边两端 union，最后数有多少个不同的根。',
    complexity: { time: '近似 O((n+m) α(n))', space: 'O(n)' },
    inputHint: 'JSON 对象：{ "n": 5, "edges": [[0,1],[1,2],[3,4]] }',
    defaultInput: '{"n": 5, "edges": [[0,1],[1,2],[3,4]]}',
    run: (obj) => dsuComponentsCount(obj.n, obj.edges),
    code: {
      js: dsuComponentsCount.code,
      python: `def components_count(n, edges):
    parent = list(range(n))
    rank = [0] * n
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    def union(a, b):
        ra, rb = find(a), find(b)
        if ra == rb: return
        if rank[ra] < rank[rb]:
            ra, rb = rb, ra
        parent[rb] = ra
        if rank[ra] == rank[rb]:
            rank[ra] += 1
    for u, v in edges:
        union(u, v)
    return len({find(i) for i in range(n)})`,
      cpp: `#include <vector>
using namespace std;

struct DSU {
  vector<int> p, r;
  DSU(int n): p(n), r(n, 0) { for (int i = 0; i < n; i++) p[i] = i; }
  int find(int x){ return p[x] == x ? x : (p[x] = find(p[x])); }
  void uni(int a, int b){
    a = find(a); b = find(b);
    if (a == b) return;
    if (r[a] < r[b]) swap(a, b);
    p[b] = a;
    if (r[a] == r[b]) r[a]++;
  }
};

int componentsCount(int n, const vector<vector<int>>& edges) {
  DSU d(n);
  for (auto &e : edges) d.uni(e[0], e[1]);
  int cnt = 0;
  for (int i = 0; i < n; i++) if (d.find(i) == i) cnt++;
  return cnt;
}`,
      c: `/* C 版本：parent[] + rank[]，find 路径压缩，union 按秩合并。 */`,
      java: `public class DSUComponents {
  static class DSU {
    int[] p, r;
    DSU(int n){ p = new int[n]; r = new int[n]; for (int i=0;i<n;i++) p[i]=i; }
    int find(int x){ return p[x]==x ? x : (p[x]=find(p[x])); }
    void uni(int a,int b){
      a=find(a); b=find(b);
      if (a==b) return;
      if (r[a]<r[b]) { int t=a; a=b; b=t; }
      p[b]=a;
      if (r[a]==r[b]) r[a]++;
    }
  }
  public static int componentsCount(int n, int[][] edges){
    DSU d = new DSU(n);
    for (int[] e: edges) d.uni(e[0], e[1]);
    int cnt=0;
    for (int i=0;i<n;i++) if (d.find(i)==i) cnt++;
    return cnt;
  }
}`,
    },
    examples: [
      { input: '{"n": 5, "edges": [[0,1],[1,2],[3,4]]}', output: '2' },
      { input: '{"n": 3, "edges": []}', output: '3' },
    ],
  },
  {
    id: 'heap-sort',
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
  },
  {
    id: 'merge-intervals',
    title: '合并区间',
    category: '数组',
    summary: '先按左端点排序，再顺序合并与当前区间有交集的部分。',
    complexity: { time: 'O(n log n)', space: 'O(n)' },
    inputHint: 'JSON 数组，例如 [[1,3],[2,6],[8,10],[15,18]]',
    defaultInput: '[[1,3],[2,6],[8,10],[15,18]]',
    run: (intervals) => mergeIntervals(intervals),
    code: {
      js: mergeIntervals.code,
      python: `def merge_intervals(intervals):
    a = sorted([list(x) for x in intervals], key=lambda x: (x[0], x[1]))
    res = []
    for l, r in a:
        if not res or l > res[-1][1]:
            res.append([l, r])
        else:
            res[-1][1] = max(res[-1][1], r)
    return res`,
      cpp: `#include <vector>
#include <algorithm>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>> intervals) {
  sort(intervals.begin(), intervals.end());
  vector<vector<int>> res;
  for (auto &it : intervals) {
    int l = it[0], r = it[1];
    if (res.empty() || l > res.back()[1]) res.push_back({l, r});
    else res.back()[1] = max(res.back()[1], r);
  }
  return res;
}`,
      c: `/* C 版本：先按 l 排序（qsort），再线性合并写入 res。 */`,
      java: `import java.util.*;

public class MergeIntervals {
  public static int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    ArrayList<int[]> res = new ArrayList<>();
    for (int[] it : intervals) {
      int l = it[0], r = it[1];
      if (res.isEmpty() || l > res.get(res.size() - 1)[1]) res.add(new int[]{l, r});
      else res.get(res.size() - 1)[1] = Math.max(res.get(res.size() - 1)[1], r);
    }
    return res.toArray(new int[0][]);
  }
}`,
    },
    examples: [
      { input: '[[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
      { input: '[[1,4],[4,5]]', output: '[[1,5]]' },
    ],
  },
  {
    id: 'lis-length',
    title: '最长递增子序列（LIS 长度）',
    category: '动态规划',
    summary: '维护 tails：长度为 i+1 的递增子序列的最小结尾，用二分更新。',
    complexity: { time: 'O(n log n)', space: 'O(n)' },
    inputHint: 'JSON 数组，例如 [10,9,2,5,3,7,101,18]',
    defaultInput: '[10,9,2,5,3,7,101,18]',
    run: (arr) => lisLength(arr),
    code: {
      js: lisLength.code,
      python: `import bisect

def lis_length(arr):
    tails = []
    for x in arr:
        i = bisect.bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)`,
      cpp: `#include <vector>
#include <algorithm>
using namespace std;

int lisLength(const vector<int>& arr) {
  vector<int> tails;
  for (int x : arr) {
    auto it = lower_bound(tails.begin(), tails.end(), x);
    if (it == tails.end()) tails.push_back(x);
    else *it = x;
  }
  return (int)tails.size();
}`,
      c: `/* C 版本：维护 tails[]，用二分找 lower_bound 位置并替换。 */`,
      java: `import java.util.*;

public class LISLength {
  public static int lisLength(int[] arr) {
    int[] tails = new int[arr.length];
    int size = 0;
    for (int x : arr) {
      int l = 0, r = size;
      while (l < r) {
        int mid = (l + r) >>> 1;
        if (tails[mid] < x) l = mid + 1;
        else r = mid;
      }
      tails[l] = x;
      if (l == size) size++;
    }
    return size;
  }
}`,
    },
    examples: [
      { input: '[10,9,2,5,3,7,101,18]', output: '4' },
      { input: '[7,7,7,7]', output: '1' },
    ],
  },
]

