import { reverseString } from '../../logic/algorithms.js'

export default {
  id: 'reverse-string',
  aliases: ['反转字符串', '字符串翻转'],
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
}
