import { kmpSearch } from '../../logic/algorithms.js'

export default {
  id: 'kmp-search',
  aliases: ['kmp', '字符串匹配'],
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
}
