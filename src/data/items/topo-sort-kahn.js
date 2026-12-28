import { topoSortKahn } from '../../logic/algorithms.js'

export default {
  id: 'topo-sort-kahn',
  aliases: ['拓扑排序', 'topo', 'kahn', '入度'],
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
  examples: [{ input: '{"A":["B","C"],"B":["D"],"C":["D"],"D":[]}', output: '["A","B","C","D"]' }],
}
