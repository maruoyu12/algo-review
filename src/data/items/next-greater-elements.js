import { nextGreaterElements } from '../../logic/algorithms.js'

export default {
  id: 'next-greater-elements',
  aliases: ['下一个更大元素', '单调栈'],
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
}
