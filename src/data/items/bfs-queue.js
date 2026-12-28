import { bfsQueue } from '../../logic/algorithms.js'

export default {
  id: 'bfs-queue',
  aliases: ['广度优先', 'bfs', '最短步数'],
  title: 'BFS（队列·图遍历）',
  category: '图',
  summary: '一层一层扩展，常用于求“最短步数”。',
  complexity: { time: 'O(V+E)', space: 'O(V)' },
  inputHint: 'JSON 对象：{ "graph": { "A":["B","C"], ... }, "start": "A" }',
  defaultInput: '{"graph":{"A":["B","C"],"B":["D"],"C":["E"],"D":[],"E":[]},"start":"A"}',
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
}
