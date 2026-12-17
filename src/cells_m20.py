CELLS = {}
CELLS["ds1a"] = r'''import time, random
random.seed(401)
# Big-O in practice: time three ways to answer "do any two numbers sum to the target?"
def brute(a, t):                       # O(n^2): try every pair
    n = len(a)
    for i in range(n):
        for j in range(i + 1, n):
            if a[i] + a[j] == t: return True
    return False
def sort_two_ptr(a, t):                # O(n log n): sort, then walk in from both ends
    b = sorted(a); i, j = 0, len(b) - 1
    while i < j:
        s = b[i] + b[j]
        if s == t: return True
        if s < t: i += 1
        else: j -= 1
    return False
def hashed(a, t):                      # O(n): remember what you have seen
    seen = set()
    for x in a:
        if t - x in seen: return True
        seen.add(x)
    return False
# correctness first: all three agree on 500 random small cases
for _ in range(500):
    a = [random.randint(-20, 20) for _ in range(random.randint(0, 12))]; t = random.randint(-30, 30)
    assert brute(a, t) == sort_two_ptr(a, t) == hashed(a, t)
print("all three agree on 500 random cases")
for n in [500, 1000, 2000, 4000]:
    a = random.sample(range(10 ** 9), n); t = -1      # no pair sums to -1: worst case
    row = []
    for f in [brute, sort_two_ptr, hashed]:
        t0 = time.perf_counter(); f(a, t); row.append(time.perf_counter() - t0)
    print(f"n = {n:5d}: brute {row[0]*1e3:8.1f} ms   sort + two pointers {row[1]*1e3:6.2f} ms   hash set {row[2]*1e3:6.2f} ms")
print("Doubling n roughly quadruples the brute force and doubles the others.")
'''
CELLS["ds1b"] = r'''import random
random.seed(402)
# Sliding window and prefix sums, with brute-force checks.
# 1) Longest substring without repeating characters: grow the right end, shrink the left when a repeat appears.
def longest_unique(s):
    last, left, best = {}, 0, 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left: left = last[ch] + 1
        last[ch] = right; best = max(best, right - left + 1)
    return best
def longest_unique_brute(s):
    return max([0] + [j - i for i in range(len(s)) for j in range(i + 1, len(s) + 1) if len(set(s[i:j])) == j - i])
# 2) Number of subarrays summing to k: prefix sums and a hash map of counts.
def subarray_sum(a, k):
    count, pre, seen = 0, 0, {0: 1}
    for x in a:
        pre += x; count += seen.get(pre - k, 0); seen[pre] = seen.get(pre, 0) + 1
    return count
def subarray_sum_brute(a, k):
    return sum(sum(a[i:j]) == k for i in range(len(a)) for j in range(i + 1, len(a) + 1))
# 3) Best single trade: buy once, sell later. Track the lowest price so far.
def max_profit(p):
    lo, best = float("inf"), 0
    for x in p: lo = min(lo, x); best = max(best, x - lo)
    return best
def max_profit_brute(p):
    return max([0] + [p[j] - p[i] for i in range(len(p)) for j in range(i + 1, len(p))])
for _ in range(400):
    s = "".join(random.choice("abcde") for _ in range(random.randint(0, 15)))
    a = [random.randint(-3, 3) for _ in range(random.randint(0, 15))]; k = random.randint(-3, 3)
    p = [random.randint(1, 20) for _ in range(random.randint(0, 15))]
    assert longest_unique(s) == longest_unique_brute(s)
    assert subarray_sum(a, k) == subarray_sum_brute(a, k)
    assert max_profit(p) == max_profit_brute(p)
print("sliding window, prefix-sum counting and best single trade all match brute force on 400 cases")
print(longest_unique("abcabcbb"), subarray_sum([1, 1, 1], 2), max_profit([7, 1, 5, 3, 6, 4]))
'''
CELLS["ds1c"] = r'''import numpy as np, time
rng = np.random.default_rng(403)
# Rolling statistics in O(1) per step: the workhorse of every backtest.
# A rolling mean and variance over window w, updated by adding the new value and removing the old one.
def rolling_naive(x, w):
    return np.array([x[i - w + 1:i + 1].mean() for i in range(w - 1, len(x))]), np.array([x[i - w + 1:i + 1].var(ddof=1) for i in range(w - 1, len(x))])
def rolling_fast(x, w):
    m = np.empty(len(x) - w + 1); v = np.empty_like(m)
    s = x[:w].sum(); ss = (x[:w] ** 2).sum()
    for i in range(w - 1, len(x)):
        if i >= w:
            s += x[i] - x[i - w]; ss += x[i] ** 2 - x[i - w] ** 2
        mean = s / w; m[i - w + 1] = mean; v[i - w + 1] = (ss - w * mean * mean) / (w - 1)
    return m, v
def rolling_welford(x, w):
    # Welford-style update: numerically stable even when values are large and close together
    m = np.empty(len(x) - w + 1); v = np.empty_like(m)
    mean = x[:w].mean(); M2 = ((x[:w] - mean) ** 2).sum()
    m[0] = mean; v[0] = M2 / (w - 1)
    for i in range(w, len(x)):
        old, new = x[i - w], x[i]
        newmean = mean + (new - old) / w
        M2 += (new - old) * (new - newmean + old - mean)
        mean = newmean; m[i - w + 1] = mean; v[i - w + 1] = M2 / (w - 1)
    return m, v
x = rng.standard_normal(20000); w = 250
t0 = time.perf_counter(); a = rolling_naive(x, w); t1 = time.perf_counter(); b = rolling_fast(x, w); t2 = time.perf_counter(); c = rolling_welford(x, w); t3 = time.perf_counter()
print(f"naive O(nw): {t1-t0:.3f}s   running sums O(n): {t2-t1:.3f}s   Welford O(n): {t3-t2:.3f}s")
print(f"max differences from naive: sums {np.abs(b[1]-a[1]).max():.2e}, Welford {np.abs(c[1]-a[1]).max():.2e}")
# The catch: running sums of squares lose precision when the mean is large relative to the spread
y = 1e8 + rng.standard_normal(5000)
a, b, c = rolling_naive(y, w), rolling_fast(y, w), rolling_welford(y, w)
print(f"prices near 1e8: true variance about 1; running sums give errors up to {np.abs(b[1]-a[1]).max():.1f}, Welford {np.abs(c[1]-a[1]).max():.2e}")
'''
CELLS["ds2a"] = r'''import random
random.seed(411)
# Stacks. 1) Valid brackets. 2) Monotonic stack: for each day, how many days until a warmer one
# (or: until the price exceeds today's). Each index is pushed and popped once, so O(n).
def valid(s):
    pair = {")": "(", "]": "[", "}": "{"}; st = []
    for ch in s:
        if ch in "([{": st.append(ch)
        elif not st or st.pop() != pair[ch]: return False
    return not st
def days_until_higher(p):
    ans = [0] * len(p); st = []                    # stack of indices with decreasing prices
    for i, x in enumerate(p):
        while st and p[st[-1]] < x:
            j = st.pop(); ans[j] = i - j
        st.append(i)
    return ans
def brute(p):
    return [next((j - i for j in range(i + 1, len(p)) if p[j] > p[i]), 0) for i in range(len(p))]
for _ in range(500):
    p = [random.randint(1, 9) for _ in range(random.randint(0, 14))]
    assert days_until_higher(p) == brute(p)
print(valid("([]{})"), valid("([)]"), days_until_higher([73, 74, 75, 71, 69, 72, 76, 73]))
# 3) Largest rectangle in a histogram, also with a monotonic stack (a classic hard question).
def largest_rect(h):
    st, best = [], 0
    for i, x in enumerate(h + [0]):
        start = i
        while st and st[-1][1] > x:
            j, y = st.pop(); best = max(best, y * (i - j)); start = j
        st.append((start, x))
    return best
def rect_brute(h):
    return max([0] + [min(h[i:j]) * (j - i) for i in range(len(h)) for j in range(i + 1, len(h) + 1)])
for _ in range(500):
    h = [random.randint(0, 9) for _ in range(random.randint(0, 12))]
    assert largest_rect(h) == rect_brute(h)
print("monotonic-stack answers match brute force on 1,000 cases;", largest_rect([2, 1, 5, 6, 2, 3]))
'''
CELLS["ds2b"] = r'''import heapq, random, statistics
random.seed(412)
# Heaps. 1) Top k of a stream in O(n log k) with a size-k min-heap.
def top_k(stream, k):
    h = []
    for x in stream:
        if len(h) < k: heapq.heappush(h, x)
        elif x > h[0]: heapq.heapreplace(h, x)
    return sorted(h, reverse=True)
xs = [random.random() for _ in range(100000)]
assert top_k(xs, 10) == sorted(xs, reverse=True)[:10]
print("top 10 of 100,000 matches a full sort")
# 2) Running median with two heaps: a max-heap for the lower half and a min-heap for the upper half.
class RunningMedian:
    def __init__(self): self.lo, self.hi = [], []          # lo stores negatives (a max-heap)
    def add(self, x):
        if not self.lo or x <= -self.lo[0]: heapq.heappush(self.lo, -x)
        else: heapq.heappush(self.hi, x)
        if len(self.lo) > len(self.hi) + 1: heapq.heappush(self.hi, -heapq.heappop(self.lo))
        elif len(self.hi) > len(self.lo): heapq.heappush(self.lo, -heapq.heappop(self.hi))
    def median(self):
        return -self.lo[0] if len(self.lo) > len(self.hi) else (-self.lo[0] + self.hi[0]) / 2
rm = RunningMedian(); seen = []
for _ in range(3000):
    x = random.gauss(0, 1); rm.add(x); seen.append(x)
    assert abs(rm.median() - statistics.median(seen)) < 1e-12
print("two-heap running median matches statistics.median at every one of 3,000 steps")
# 3) Merge k sorted lists (e.g. trade files from k exchanges by timestamp) with a heap.
streams = [sorted(random.sample(range(10 ** 6), 1000)) for _ in range(8)]
merged = list(heapq.merge(*streams))
assert merged == sorted(x for s in streams for x in s)
print(f"merged {len(streams)} sorted feeds of 1,000 timestamps each in O(N log k)")
'''
CELLS["ds2c"] = r'''from collections import deque, OrderedDict
import random
random.seed(413)
# 1) Sliding-window maximum with a monotonic deque: O(n) total (each index enters and leaves once).
def window_max(a, w):
    dq, out = deque(), []
    for i, x in enumerate(a):
        while dq and a[dq[-1]] <= x: dq.pop()
        dq.append(i)
        if dq[0] <= i - w: dq.popleft()
        if i >= w - 1: out.append(a[dq[0]])
    return out
for _ in range(400):
    a = [random.randint(0, 20) for _ in range(random.randint(1, 20))]; w = random.randint(1, len(a))
    assert window_max(a, w) == [max(a[i:i + w]) for i in range(len(a) - w + 1)]
print("sliding-window max matches brute force;", window_max([1, 3, -1, -3, 5, 3, 6, 7], 3))
# Use: a rolling maximum gives running drawdown, the drop from the recent peak.
# 2) An LRU cache: O(1) get and put with a hash map plus a doubly linked list (OrderedDict).
class LRU:
    def __init__(self, cap): self.cap, self.d = cap, OrderedDict()
    def get(self, k):
        if k not in self.d: return -1
        self.d.move_to_end(k); return self.d[k]
    def put(self, k, v):
        self.d[k] = v; self.d.move_to_end(k)
        if len(self.d) > self.cap: self.d.popitem(last=False)
c = LRU(2); c.put(1, 1); c.put(2, 2); r1 = c.get(1); c.put(3, 3); r2 = c.get(2); c.put(4, 4)
print("LRU:", r1, r2, c.get(1), c.get(3), c.get(4), "(expected 1 -1 -1 3 4)")
'''
CELLS["ds3a"] = r'''import bisect, random
random.seed(421)
# Binary search, written so it cannot go wrong: keep an invariant and shrink [lo, hi).
def lower_bound(a, x):                  # first index with a[i] >= x
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < x: lo = mid + 1
        else: hi = mid
    return lo
for _ in range(2000):
    a = sorted(random.randint(0, 30) for _ in range(random.randint(0, 20))); x = random.randint(-2, 32)
    assert lower_bound(a, x) == bisect.bisect_left(a, x)
print("lower_bound matches bisect_left on 2,000 cases")
# Search on the answer: the smallest capacity that ships all orders within D days (monotone feasibility).
def ship_days(w, cap):
    days, load = 1, 0
    for x in w:
        if load + x > cap: days += 1; load = 0
        load += x
    return days
def min_capacity(w, D):
    lo, hi = max(w), sum(w)
    while lo < hi:
        mid = (lo + hi) // 2
        if ship_days(w, mid) <= D: hi = mid
        else: lo = mid + 1
    return lo
w = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
print("min capacity for 5 days:", min_capacity(w, 5), "(brute:", next(c for c in range(max(w), sum(w) + 1) if ship_days(w, c) <= 5), ")")
# Search in a rotated sorted array
def search_rotated(a, x):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == x: return mid
        if a[lo] <= a[mid]:
            if a[lo] <= x < a[mid]: hi = mid - 1
            else: lo = mid + 1
        else:
            if a[mid] < x <= a[hi]: lo = mid + 1
            else: hi = mid - 1
    return -1
for _ in range(2000):
    b = sorted(random.sample(range(50), random.randint(1, 15))); r = random.randint(0, len(b) - 1); a = b[r:] + b[:r]; x = random.randint(0, 50)
    i = search_rotated(a, x); assert (i == -1 and x not in a) or a[i] == x
print("rotated-array search correct on 2,000 cases")
'''
CELLS["ds3b"] = r'''import random, time
random.seed(422)
# Implied volatility by bisection: binary search on a continuous answer. The call price is increasing in vol.
from math import log, sqrt, exp, erf
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
def bs_call(S, K, T, r, s):
    d1 = (log(S / K) + (r + s * s / 2) * T) / (s * sqrt(T)); return S * N(d1) - K * exp(-r * T) * N(d1 - s * sqrt(T))
def implied_vol(price, S, K, T, r, lo=1e-4, hi=5.0, tol=1e-10):
    it = 0
    while hi - lo > tol:
        mid = (lo + hi) / 2; it += 1
        if bs_call(S, K, T, r, mid) < price: lo = mid
        else: hi = mid
    return (lo + hi) / 2, it
for true in [0.1, 0.25, 0.6]:
    p = bs_call(100, 105, 0.5, 0.03, true); iv, it = implied_vol(p, 100, 105, 0.5, 0.03)
    print(f"true vol {true:.2f}: recovered {iv:.8f} in {it} halvings (log2(5/1e-10) = {log(5e10, 2):.1f})")
# Quickselect: the k-th smallest in O(n) on average, e.g. a 1% VaR from a million scenarios without sorting
def quickselect(a, k):
    a = list(a)
    while True:
        pivot = random.choice(a)
        lo = [x for x in a if x < pivot]; eq = [x for x in a if x == pivot]
        if k < len(lo): a = lo
        elif k < len(lo) + len(eq): return pivot
        else: k -= len(lo) + len(eq); a = [x for x in a if x > pivot]
pnl = [random.gauss(0, 1) for _ in range(1_000_000)]; k = 10_000
t0 = time.perf_counter(); q = quickselect(pnl, k); t1 = time.perf_counter(); s = sorted(pnl)[k]; t2 = time.perf_counter()
print(f"1% quantile: quickselect {q:.4f} in {t1-t0:.2f}s, full sort {s:.4f} in {t2-t1:.2f}s")
'''
CELLS["ds3c"] = r'''import random
random.seed(423)
# Sorting you should be able to write: merge sort (stable, O(n log n) always) and counting inversions,
# which measures how far a ranking is from another (Kendall's tau uses it).
def merge_count(a):
    if len(a) <= 1: return a, 0
    m = len(a) // 2; L, x = merge_count(a[:m]); R, y = merge_count(a[m:])
    out, i, j, inv = [], 0, 0, x + y
    while i < len(L) and j < len(R):
        if L[i] <= R[j]: out.append(L[i]); i += 1
        else: out.append(R[j]); j += 1; inv += len(L) - i      # every remaining left element beats R[j]
    out += L[i:] + R[j:]
    return out, inv
for _ in range(500):
    a = [random.randint(0, 20) for _ in range(random.randint(0, 25))]
    s, inv = merge_count(a)
    assert s == sorted(a) and inv == sum(a[i] > a[j] for i in range(len(a)) for j in range(i + 1, len(a)))
print("merge sort and inversion count match brute force on 500 cases")
# Kendall's tau between a signal's ranking and next-day returns' ranking, from the inversion count
n = 2000; sig = [random.gauss(0, 1) for _ in range(n)]; ret = [0.05 * s + random.gauss(0, 1) for s in sig]
order = sorted(range(n), key=lambda i: sig[i]); _, inv = merge_count([ret[i] for i in order])
tau = 1 - 4 * inv / (n * (n - 1))
print(f"Kendall tau from {inv:,} inversions: {tau:.4f} (O(n log n) instead of O(n^2) pair checks)")
'''
CELLS["ds4a"] = r'''from collections import deque
import random
random.seed(431)
# Trees: build a binary search tree, traverse it, and check classic properties recursively.
class Node:
    def __init__(s, v, l=None, r=None): s.v, s.l, s.r = v, l, r
def insert(t, v):
    if t is None: return Node(v)
    if v < t.v: t.l = insert(t.l, v)
    else: t.r = insert(t.r, v)
    return t
def inorder(t): return [] if t is None else inorder(t.l) + [t.v] + inorder(t.r)
def height(t): return 0 if t is None else 1 + max(height(t.l), height(t.r))
def is_bst(t, lo=float("-inf"), hi=float("inf")):
    return t is None or (lo <= t.v < hi and is_bst(t.l, lo, t.v) and is_bst(t.r, t.v, hi))
def level_order(t):
    out, q = [], deque([t] if t else [])
    while q:
        row = []
        for _ in range(len(q)):
            n = q.popleft(); row.append(n.v); q.extend(c for c in (n.l, n.r) if c)
        out.append(row)
    return out
def lca(t, a, b):                    # lowest common ancestor in a BST
    while t:
        if a < t.v and b < t.v: t = t.l
        elif a > t.v and b > t.v: t = t.r
        else: return t.v
for _ in range(300):
    xs = random.sample(range(100), random.randint(1, 30)); t = None
    for x in xs: t = insert(t, x)
    assert inorder(t) == sorted(xs) and is_bst(t)
print("in-order traversal of a BST is sorted on 300 random trees")
t = None
for x in [8, 3, 10, 1, 6, 14, 4, 7, 13]: t = insert(t, x)
print("levels:", level_order(t), " height:", height(t), " LCA(4, 7):", lca(t, 4, 7), " LCA(4, 13):", lca(t, 4, 13))
hs = []
for _ in range(200):
    t = None
    for x in random.sample(range(10 ** 6), 1023): t = insert(t, x)
    hs.append(height(t))
print(f"random insertion order, n = 1023: average height {sum(hs)/len(hs):.1f} (perfectly balanced: 10); sorted order would give 1023")
'''
CELLS["ds4b"] = r'''from collections import deque, defaultdict
import heapq, random
random.seed(432)
# Graphs: BFS shortest path on a grid, topological sort, and Dijkstra.
grid = ["S.#.....",
        ".##.###.",
        "....#...",
        "#.#...#E"]
R, C = len(grid), len(grid[0])
start = next((r, c) for r in range(R) for c in range(C) if grid[r][c] == "S")
end = next((r, c) for r in range(R) for c in range(C) if grid[r][c] == "E")
dist = {start: 0}; q = deque([start])
while q:
    r, c = q.popleft()
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != "#" and (nr, nc) not in dist:
            dist[(nr, nc)] = dist[(r, c)] + 1; q.append((nr, nc))
print("BFS shortest path S to E:", dist.get(end))
# Topological sort (Kahn): the order to compute a pipeline of dependent signals
deps = {"prices": [], "returns": ["prices"], "vol": ["returns"], "beta": ["returns", "index"], "index": ["prices"],
        "resid": ["returns", "beta"], "signal": ["resid", "vol"], "orders": ["signal"]}
indeg = {k: len(v) for k, v in deps.items()}; users = defaultdict(list)
for k, v in deps.items():
    for d in v: users[d].append(k)
q = deque(sorted(k for k, d in indeg.items() if d == 0)); order = []
while q:
    n = q.popleft(); order.append(n)
    for u in users[n]:
        indeg[u] -= 1
        if indeg[u] == 0: q.append(u)
print("compute order:", " -> ".join(order), "(a cycle would leave nodes out)")
# Dijkstra: cheapest route between currencies when each edge has a non-negative cost (e.g. spread in bp)
edges = {"USD": {"EUR": 1.0, "JPY": 1.2, "INR": 4.0}, "EUR": {"GBP": 0.8, "INR": 2.5}, "JPY": {"INR": 2.0},
         "GBP": {"INR": 1.0}, "INR": {}}
def dijkstra(g, s):
    d = {s: 0}; prev = {}; pq = [(0, s)]
    while pq:
        du, u = heapq.heappop(pq)
        if du > d[u]: continue
        for v, w in g[u].items():
            if du + w < d.get(v, float("inf")): d[v] = du + w; prev[v] = u; heapq.heappush(pq, (d[v], v))
    return d, prev
d, prev = dijkstra(edges, "USD"); path = ["INR"]
while path[-1] != "USD": path.append(prev[path[-1]])
print(f"cheapest USD to INR: {d['INR']} bp via {' -> '.join(reversed(path))}")
'''
CELLS["ds4c"] = r'''import math, random
random.seed(433)
# Two graph tools with a finance use each.
# 1) Bellman-Ford finds a currency arbitrage: a cycle whose rates multiply to more than 1 is a negative
#    cycle in -log(rate) weights.
rates = {("USD", "EUR"): 0.92, ("EUR", "GBP"): 0.86, ("GBP", "USD"): 1.27, ("USD", "JPY"): 150.0, ("JPY", "EUR"): 0.00612}
nodes = sorted({a for a, _ in rates} | {b for _, b in rates})
def find_arb(rates):
    d = {n: 0.0 for n in nodes}; prev = {n: None for n in nodes}
    for _ in range(len(nodes)):
        changed = None
        for (a, b), r in rates.items():
            w = -math.log(r)
            if d[a] + w < d[b] - 1e-12: d[b] = d[a] + w; prev[b] = a; changed = b
    if changed is None: return None
    for _ in range(len(nodes)): changed = prev[changed]        # step back into the cycle
    cyc, x = [changed], prev[changed]
    while x != changed: cyc.append(x); x = prev[x]             # walking predecessors goes backwards
    path = list(reversed(cyc)); path.append(path[0])
    return path
cyc = find_arb(rates)
gain = 1.0
for a, b in zip(cyc, cyc[1:]): gain *= rates[(a, b)]
print("arbitrage cycle:", " -> ".join(cyc), f"turns 1 into {gain:.4f}")
# 2) Union-find groups stocks into clusters: link any pair with correlation above a threshold.
class DSU:
    def __init__(s, n): s.p = list(range(n)); s.r = [0] * n
    def find(s, x):
        while s.p[x] != x: s.p[x] = s.p[s.p[x]]; x = s.p[x]
        return x
    def union(s, a, b):
        a, b = s.find(a), s.find(b)
        if a == b: return False
        if s.r[a] < s.r[b]: a, b = b, a
        s.p[b] = a; s.r[a] += s.r[a] == s.r[b]; return True
import numpy as np
rng = np.random.default_rng(434)
sector = rng.integers(0, 4, 40); F = rng.standard_normal((500, 4)); X = 0.8 * F[:, sector] + 0.6 * rng.standard_normal((500, 40))
Cm = np.corrcoef(X.T); dsu = DSU(40)
for i in range(40):
    for j in range(i + 1, 40):
        if Cm[i, j] > 0.5: dsu.union(i, j)
groups = {}
for i in range(40): groups.setdefault(dsu.find(i), set()).add(int(sector[i]))
print(f"{len(groups)} clusters found from correlations; sectors inside each: {sorted(map(sorted, groups.values()))}")
'''
CELLS["ds5a"] = r'''from functools import lru_cache
import random
random.seed(441)
# Dynamic programming = recursion + memory. Three 1-D classics.
# 1) Climbing stairs with 1 or 2 steps (Fibonacci), 2) coin change (fewest coins), 3) house robber.
def climb(n):
    a, b = 1, 1
    for _ in range(n): a, b = b, a + b
    return a
def coin_change(coins, amt):
    INF = float("inf"); dp = [0] + [INF] * amt
    for x in range(1, amt + 1):
        for c in coins:
            if c <= x and dp[x - c] + 1 < dp[x]: dp[x] = dp[x - c] + 1
    return dp[amt] if dp[amt] < INF else -1
def rob(a):
    take, skip = 0, 0
    for x in a: take, skip = skip + x, max(take, skip)
    return max(take, skip)
@lru_cache(None)
def coin_brute(coins, amt):
    if amt == 0: return 0
    best = min([coin_brute(coins, amt - c) for c in coins if c <= amt] + [10 ** 9])
    return best + 1
def rob_brute(a):
    from itertools import product
    return max(sum(x for x, t in zip(a, m) if t) for m in product([0, 1], repeat=len(a)) if not any(m[i] and m[i + 1] for i in range(len(a) - 1))) if a else 0
for _ in range(200):
    coins = tuple(sorted(random.sample(range(1, 12), random.randint(1, 4)))); amt = random.randint(0, 40)
    b = coin_brute(coins, amt); assert coin_change(list(coins), amt) == (b if b < 10 ** 9 else -1)
    a = [random.randint(0, 9) for _ in range(random.randint(0, 12))]; assert rob(a) == rob_brute(a)
print("coin change and house robber match brute force on 200 cases each")
print(f"climb(40) = {climb(40):,} (naive recursion would make about {2*climb(40):,} calls)")
print("greedy fails for coins (1, 3, 4) and 6:", "greedy 4+1+1 = 3 coins, DP", coin_change([1, 3, 4], 6), "coins (3+3)")
'''
CELLS["ds5b"] = r'''import random
random.seed(442)
# 2-D DP. 1) Edit distance (matching tickers or company names with typos). 2) Longest common subsequence.
# 3) Longest increasing subsequence in O(n log n) with patience sorting.
import bisect
def edit(a, b):
    m, n = len(a), len(b); dp = list(range(n + 1))
    for i in range(1, m + 1):
        prev, dp[0] = dp[0], i
        for j in range(1, n + 1):
            cur = dp[j]
            dp[j] = prev if a[i - 1] == b[j - 1] else 1 + min(prev, dp[j], dp[j - 1])
            prev = cur
    return dp[n]
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a)):
        for j in range(len(b)):
            dp[i + 1][j + 1] = dp[i][j] + 1 if a[i] == b[j] else max(dp[i][j + 1], dp[i + 1][j])
    return dp[-1][-1]
def lis(a):
    tails = []
    for x in a:
        k = bisect.bisect_left(tails, x)
        if k == len(tails): tails.append(x)
        else: tails[k] = x
    return len(tails)
def lis_brute(a):
    best = [1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i]: best[i] = max(best[i], best[j] + 1)
    return max(best, default=0)
for _ in range(500):
    a = [random.randint(0, 15) for _ in range(random.randint(0, 20))]; assert lis(a) == lis_brute(a)
print("O(n log n) LIS matches the O(n^2) DP on 500 cases")
names = ["GOLDMAN SACHS GROUP", "JPMORGAN CHASE & CO", "MORGAN STANLEY", "CITIGROUP INC"]
query = "GOLDMN SACHS GRP"
print("closest name to", repr(query), "->", min(names, key=lambda s: edit(query, s)), [edit(query, s) for s in names])
print("LCS('ABCBDAB', 'BDCABA') =", lcs("ABCBDAB", "BDCABA"))
'''
CELLS["ds5c"] = r'''import random
random.seed(443)
# DP for trading: best profit with at most k trades, and with a cooldown or a fee.
# State machine: hold[j] = best cash while holding after j buys; cash[j] = best cash flat after j sells.
def max_profit_k(p, k):
    hold = [float("-inf")] * (k + 1); cash = [0.0] * (k + 1)
    for x in p:
        for j in range(1, k + 1):
            hold[j] = max(hold[j], cash[j - 1] - x)
            cash[j] = max(cash[j], hold[j] + x)
    return max(cash)
def max_profit_fee(p, fee):
    cash, hold = 0.0, float("-inf")
    for x in p: cash, hold = max(cash, hold + x - fee), max(hold, cash - x)
    return cash
def brute_k(p, k):
    best = 0
    def go(i, k, holding, val):
        nonlocal best
        if i == len(p): best = max(best, val if not holding else best); return
        go(i + 1, k, holding, val)
        if holding: go(i + 1, k, False, val + p[i])
        elif k > 0: go(i + 1, k - 1, True, val - p[i])
    go(0, k, False, 0); return best
for _ in range(300):
    p = [random.randint(1, 10) for _ in range(random.randint(0, 9))]; k = random.randint(0, 3)
    assert max_profit_k(p, k) == brute_k(p, k)
print("k-trade DP matches exhaustive search on 300 cases")
rng = random.Random(7); p = [100.0]
for _ in range(250): p.append(p[-1] * (1 + rng.gauss(0, 0.01)))
for k in [1, 2, 5, 20, 1000]: print(f"perfect hindsight with at most {k:4d} round trips: {max_profit_k(p, k):6.2f}")
for fee in [0, 0.1, 0.5, 2]: print(f"unlimited trades with a fee of {fee}: {max_profit_fee(p, fee):6.2f}")
print("Costs make the hindsight-optimal strategy trade far less: the DP view of Module 18's turnover lesson.")
'''
CELLS["ds6a"] = r'''import heapq, itertools
# A limit order book with price-time priority, the most common 'build it' question at trading firms.
class Book:
    def __init__(self):
        self.bids, self.asks = [], []                 # heaps: bids store -price
        self.seq = itertools.count(); self.live = {}  # order id -> [side, price, qty]
    def add(self, oid, side, price, qty):
        trades = []
        book, other = (self.bids, self.asks) if side == "B" else (self.asks, self.bids)
        cross = (lambda p: p <= price) if side == "B" else (lambda p: p >= price)
        while qty and other:
            key, _, ooid = other[0]; op = key if side == "B" else -key
            if ooid not in self.live: heapq.heappop(other); continue      # lazily skip cancelled orders
            if not cross(op): break
            o = self.live[ooid]; q = min(qty, o[2])
            trades.append((oid, ooid, op, q)); qty -= q; o[2] -= q
            if o[2] == 0: heapq.heappop(other); del self.live[ooid]
        if qty:
            self.live[oid] = [side, price, qty]
            heapq.heappush(book, (-price if side == "B" else price, next(self.seq), oid))
        return trades
    def cancel(self, oid): self.live.pop(oid, None)
    def top(self):
        def best(h, sign):
            while h and h[0][2] not in self.live: heapq.heappop(h)
            return sign * h[0][0] if h else None
        return best(self.bids, -1), best(self.asks, 1)
b = Book()
b.add(1, "S", 101, 5); b.add(2, "S", 101, 3); b.add(3, "S", 102, 4); b.add(4, "B", 99, 6); b.add(5, "B", 100, 2)
print("top of book:", b.top())
print("buy 7 at 101 ->", b.add(6, "B", 101, 7), "(order 1 fills first: time priority)")
b.cancel(3); print("after cancelling 3, top:", b.top())
print("sell 10 at 99 ->", b.add(7, "S", 99, 10))
print("top now:", b.top(), " resting:", {k: v for k, v in b.live.items()})
'''
CELLS["ds6b"] = r'''import random, numpy as np
random.seed(461)
# Streaming tools for data you cannot hold in memory.
# 1) Reservoir sampling: a uniform sample of k items from a stream of unknown length, in one pass.
def reservoir(stream, k):
    r = []
    for i, x in enumerate(stream):
        if i < k: r.append(x)
        else:
            j = random.randint(0, i)
            if j < k: r[j] = x
    return r
counts = np.zeros(20)
for _ in range(20000):
    for x in reservoir(range(20), 5): counts[x] += 1
print("reservoir sampling: each of 20 items chosen", np.round(counts / 20000, 3).min(), "to", np.round(counts / 20000, 3).max(), "of the time (target 0.25)")
# 2) Exponentially weighted mean and variance in O(1) memory (RiskMetrics uses lambda = 0.94).
def ewm(xs, lam):
    m, v = xs[0], 0.0; out = []
    for x in xs:
        d = x - m; m += (1 - lam) * d; v = lam * (v + (1 - lam) * d * d); out.append((m, v))
    return out
x = np.concatenate([np.random.default_rng(1).normal(0, 0.01, 500), np.random.default_rng(2).normal(0, 0.03, 500)])
o = ewm(list(x), 0.94)
vol = np.sqrt([v for _, v in o])
print(f"EW volatility: average over days 100-499 {vol[100:500].mean():.4f} (true 0.01); 10 days after the change {vol[509]:.4f}; average over days 600-999 {vol[600:].mean():.4f} (true 0.03)")
# 3) Count-min sketch: approximate counts of ticker mentions in a huge stream with fixed memory.
class CountMin:
    def __init__(s, w=200, d=4): s.w, s.d = w, d; s.t = np.zeros((d, w), int); s.salt = [random.getrandbits(32) for _ in range(d)]
    def add(s, key):
        for i in range(s.d): s.t[i, hash((s.salt[i], key)) % s.w] += 1
    def query(s, key): return min(s.t[i, hash((s.salt[i], key)) % s.w] for i in range(s.d))
cm = CountMin(); true = {}
keys = [f"T{int(random.paretovariate(1.2))}" for _ in range(100000)]
for k in keys: cm.add(k); true[k] = true.get(k, 0) + 1
top = sorted(true, key=true.get, reverse=True)[:5]
print("count-min sketch (800 counters) on 100,000 mentions of", len(true), "tickers:", [(k, true[k], int(cm.query(k))) for k in top])
'''
CELLS["ds6c"] = r'''import numpy as np, time
rng = np.random.default_rng(463)
# Speed in Python: the same Monte Carlo option price three ways. Vectorise before you optimise.
S0, K, T, r, sig, n_paths, n_steps = 100, 105, 1.0, 0.03, 0.2, 20000, 50
dt = T / n_steps
def loops():
    tot = 0.0
    for _ in range(n_paths):
        s = S0; mx = s
        for _ in range(n_steps):
            s *= np.exp((r - sig * sig / 2) * dt + sig * np.sqrt(dt) * rng.standard_normal()); mx = max(mx, s)
        tot += max(mx - K, 0)
    return np.exp(-r * T) * tot / n_paths
def vectorised():
    z = rng.standard_normal((n_paths, n_steps))
    logs = np.cumsum((r - sig * sig / 2) * dt + sig * np.sqrt(dt) * z, axis=1)
    mx = np.maximum(S0 * np.exp(logs).max(axis=1), S0)
    return np.exp(-r * T) * np.maximum(mx - K, 0).mean()
def chunked(chunk=5000):
    tot = 0.0
    for _ in range(n_paths // chunk):
        z = rng.standard_normal((chunk, n_steps))
        mx = np.maximum(S0 * np.exp(np.cumsum((r - sig * sig / 2) * dt + sig * np.sqrt(dt) * z, axis=1)).max(axis=1), S0)
        tot += np.maximum(mx - K, 0).sum()
    return np.exp(-r * T) * tot / n_paths
for f in [loops, vectorised, chunked]:
    t0 = time.perf_counter(); v = f(); print(f"{f.__name__:10s}: lookback call {v:.3f} in {time.perf_counter() - t0:.3f}s")
print("Vectorising removes the Python interpreter from the inner loop; chunking keeps memory bounded.")
'''
