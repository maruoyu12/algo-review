import { dfsStack } from '../../logic/algorithms.js'

export default {
  id: 'dfs-stack',
  aliases: ['深度优先', 'dfs'],
  title: 'DFS（栈实现·图遍历）',
  category: '图',
  summary: '用栈模拟深度优先遍历，适合避免递归栈溢出。',
  complexity: { time: 'O(V+E)', space: 'O(V)' },
  inputHint: 'JSON 对象：{ "graph": { "A":["B","C"], ... }, "start": "A" }',
  defaultInput: '{"graph":{"A":["B","C"],"B":["D"],"C":["E"],"D":[],"E":[]},"start":"A"}',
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
}
