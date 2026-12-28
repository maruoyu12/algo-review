import { dijkstraShortestPath } from '../../logic/algorithms.js'

export default {
  id: 'dijkstra',
  aliases: ['最短路', '最短路径', 'dijkstra'],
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
  examples: [
    {
      input: '{"graph":{"A":[["B",2],["C",5]],"B":[["C",1]],"C":[]},"start":"A"}',
      output: '{"A":0,"B":2,"C":3}',
    },
  ],
}
