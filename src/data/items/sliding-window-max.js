import { slidingWindowMax } from '../../logic/algorithms.js'

export default {
  id: 'sliding-window-max',
  aliases: ['滑动窗口', '单调队列'],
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
}
