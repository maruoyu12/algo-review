import { dsuComponentsCount } from '../../logic/algorithms.js'

export default {
  id: 'dsu-components',
  aliases: ['并查集', '连通分量', 'union find', 'dsu'],
  limits: { maxArrayLen: 100000, maxNumber: 1000000 },
  title: '并查集：连通分量个数',
  category: '数据结构',
  summary: '把边两端 union，最后数有多少个不同的根。',
  complexity: { time: '近似 O((n+m) α(n))', space: 'O(n)' },
  inputHint: 'JSON 对象：{ "n": 5, "edges": [[0,1],[1,2],[3,4]] }',
  defaultInput: '{"n": 5, "edges": [[0,1],[1,2],[3,4]]}',
  run: (obj) => dsuComponentsCount(obj.n, obj.edges),
  code: {
    js: dsuComponentsCount.code,
    python: `def components_count(n, edges):
    parent = list(range(n))
    rank = [0] * n
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    def union(a, b):
        ra, rb = find(a), find(b)
        if ra == rb: return
        if rank[ra] < rank[rb]:
            ra, rb = rb, ra
        parent[rb] = ra
        if rank[ra] == rank[rb]:
            rank[ra] += 1
    for u, v in edges:
        union(u, v)
    return len({find(i) for i in range(n)})`,
    cpp: `#include <vector>
using namespace std;

struct DSU {
  vector<int> p, r;
  DSU(int n): p(n), r(n, 0) { for (int i = 0; i < n; i++) p[i] = i; }
  int find(int x){ return p[x] == x ? x : (p[x] = find(p[x])); }
  void uni(int a, int b){
    a = find(a); b = find(b);
    if (a == b) return;
    if (r[a] < r[b]) swap(a, b);
    p[b] = a;
    if (r[a] == r[b]) r[a]++;
  }
};

int componentsCount(int n, const vector<vector<int>>& edges) {
  DSU d(n);
  for (auto &e : edges) d.uni(e[0], e[1]);
  int cnt = 0;
  for (int i = 0; i < n; i++) if (d.find(i) == i) cnt++;
  return cnt;
}`,
    c: `/* C 版本：parent[] + rank[]，find 路径压缩，union 按秩合并。 */`,
    java: `public class DSUComponents {
  static class DSU {
    int[] p, r;
    DSU(int n){ p = new int[n]; r = new int[n]; for (int i=0;i<n;i++) p[i]=i; }
    int find(int x){ return p[x]==x ? x : (p[x]=find(p[x])); }
    void uni(int a,int b){
      a=find(a); b=find(b);
      if (a==b) return;
      if (r[a]<r[b]) { int t=a; a=b; b=t; }
      p[b]=a;
      if (r[a]==r[b]) r[a]++;
    }
  }
  public static int componentsCount(int n, int[][] edges){
    DSU d = new DSU(n);
    for (int[] e: edges) d.uni(e[0], e[1]);
    int cnt=0;
    for (int i=0;i<n;i++) if (d.find(i)==i) cnt++;
    return cnt;
  }
}`,
  },
  examples: [
    { input: '{"n": 5, "edges": [[0,1],[1,2],[3,4]]}', output: '2' },
    { input: '{"n": 3, "edges": []}', output: '3' },
  ],
}
