import { isPalindrome } from '../../logic/algorithms.js'

export default {
  id: 'is-palindrome',
  aliases: ['回文', 'palindrome'],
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
}
