import { validParentheses } from '../../logic/algorithms.js'

export default {
  id: 'valid-parentheses',
  aliases: ['括号匹配', '有效括号', '栈'],
  title: '有效括号（栈）',
  category: '栈 / 队列',
  summary: '遇到左括号入栈，遇到右括号就匹配栈顶。',
  complexity: { time: 'O(n)', space: 'O(n)' },
  inputHint: 'JSON 字符串，例如 "()[]{}"',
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
}
