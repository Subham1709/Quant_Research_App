CELLS = {}
CELLS["pz1a"] = r'''import numpy as np, time
rng = np.random.default_rng(301)
# Mental-maths tricks, each checked against exact arithmetic on many random cases.
def near_square(a, b):            # a*b = m^2 - d^2 when a = m - d, b = m + d
    m, d = (a + b) / 2, (b - a) / 2
    return m * m - d * d
def times_11(n):                  # 11n = 10n + n
    return 10 * n + n
def square_ending_5(n):           # (10k+5)^2 = 100 k(k+1) + 25
    k = n // 10
    return 100 * k * (k + 1) + 25
def pct_swap(x, y):               # x% of y = y% of x
    return y * x / 100
def round_and_fix(a, b):          # 49 x 37 = 50 x 37 - 37
    r = round(a, -1); return r * b - (r - a) * b
ok = 0; n = 2000
for _ in range(n):
    a, b = rng.integers(11, 99, 2); m = rng.integers(1, 20)
    a2 = 2 * m + rng.integers(10, 40); b2 = a2 + 2 * rng.integers(1, 9)
    ok += sum(int(x) for x in [near_square(a2, b2) == a2 * b2, times_11(a) == 11 * a,
              square_ending_5(10 * m + 5) == (10 * m + 5) ** 2, pct_swap(a, b) == a * b / 100, round_and_fix(a, b) == a * b])
print(f"tricks checked on {5*n} random cases: {ok} correct")
print("examples: 43 x 37 =", near_square(37, 43), "| 65^2 =", square_ending_5(65), "| 8% of 25 = 25% of 8 =", pct_swap(8, 25), "| 49 x 37 =", round_and_fix(49, 37))
# Fractions every trader knows, as decimals and percentages
for d in [3, 6, 7, 8, 9, 11, 12, 16]:
    print(f"   1/{d:<2d} = {1/d:.4f}   ({100/d:.2f}%)")
# Logs for quick compounding: ln 2 = 0.693, the rule of 72, and e^x for small x
for r in [0.03, 0.06, 0.08, 0.12, 0.24]:
    exact = np.log(2) / np.log(1 + r)
    print(f"doubling time at {100*r:4.0f}%: exact {exact:5.2f} years, rule of 72 {72/(100*r):5.2f}, rule of 69.3 {69.3/(100*r):5.2f}")
'''
CELLS["pz1b"] = r'''import numpy as np
rng = np.random.default_rng(302)
# A timed drill you can run every day. It prints a question, times your answer, and keeps score.
# In this notebook it answers itself with a deliberately noisy "student" so the cell runs end to end;
# set INTERACTIVE = True to answer with input().
INTERACTIVE = False
def question(kind):
    if kind == "mul":  a, b = rng.integers(12, 99, 2); return f"{a} x {b}", a * b, 0
    if kind == "div":  b = rng.integers(3, 19); a = b * rng.integers(7, 60); return f"{a} / {b}", a // b, 0
    if kind == "pct":  a = rng.choice([5, 12.5, 15, 20, 35, 45, 60]); b = rng.integers(20, 900); return f"{a}% of {b}", a * b / 100, 0.01
    if kind == "frac": n, d = rng.integers(1, 12), rng.choice([7, 8, 9, 11, 12, 16]); return f"{n}/{d} as a decimal (3 dp)", round(n / d, 3), 0.0015
    if kind == "sq":   a = rng.integers(21, 99); return f"{a}^2", a * a, 0
kinds = ["mul", "div", "pct", "frac", "sq"]
score, times = 0, []
for i in range(20):
    q, ans, tol = question(kinds[i % 5])
    if INTERACTIVE:
        import time; t0 = time.time(); got = float(input(q + " = ")); dt = time.time() - t0
    else:
        dt = rng.gamma(4, 1.5); got = ans if rng.random() < 0.85 else ans * (1 + rng.choice([-0.1, 0.1]))
    right = abs(got - ans) <= tol + 1e-9; score += right; times.append(dt)
    if i < 5: print(f"{q:28s} answer {ans:<9} {'right' if right else 'wrong'} in {dt:4.1f}s")
print(f"score {score}/20, median time {np.median(times):.1f}s. Timed arithmetic tests at trading firms are often reported as about 80 questions in 8 minutes: 6s each.")
'''
CELLS["pz1c"] = r'''import numpy as np
rng = np.random.default_rng(303)
# Fermi estimation: break a big unknown into factors you can guess within a factor of 2 or 3.
# If each factor's log error is independent with sd s_i, the product's log error has sd sqrt(sum s_i^2),
# so errors partly cancel. Example: how many piano tuners work in Mumbai?
factors = {                                   # (best guess, 1-sd error as a multiplicative factor)
    "people in Mumbai":                (2.0e7, 1.2),
    "people per household":            (4.5,   1.2),
    "share of households with a piano": (0.002, 3.0),
    "tunings per piano per year":      (1.0,   1.7),
    "tunings one tuner does per year": (4 * 5 * 48, 1.5),   # 4 a day, 5 days, 48 weeks
}
v = {k: a for k, (a, b) in factors.items()}
pianos = v["people in Mumbai"] / v["people per household"] * v["share of households with a piano"]
point = pianos * v["tunings per piano per year"] / v["tunings one tuner does per year"]
s = np.array([np.log(b) for a, b in factors.values()])
sd = np.sqrt((s ** 2).sum())
print(f"pianos about {pianos:,.0f}; tuners about {point:.0f}")
print(f"68% range if errors are independent: x/÷ {np.exp(sd):.2f}, so {point/np.exp(sd):.0f} to {point*np.exp(sd):.0f}")
# Monte Carlo check of the error formula
n = 200000; draws = np.ones(n)
signs = {"people in Mumbai": 1, "people per household": -1, "share of households with a piano": 1,
         "tunings per piano per year": 1, "tunings one tuner does per year": -1}
for k, (a, b) in factors.items():
    draws *= (a * np.exp(np.log(b) * rng.standard_normal(n))) ** signs[k]
q = np.quantile(draws, [0.16, 0.5, 0.84])
print(f"simulated 16/50/84%: {q[0]:.0f}, {q[1]:.0f}, {q[2]:.0f}")
print(f"if every factor erred the same way: x/÷ {np.exp(s.sum()):.1f}. The biggest single error dominates:"
      f" the piano share alone is x/÷ {factors['share of households with a piano'][1]}, so spend your thinking there.")
'''
CELLS["pz2a"] = r'''import numpy as np
from fractions import Fraction as F
rng = np.random.default_rng(311)
# Roll a die, get paid the face; you may re-roll up to k times and must keep the last roll.
# Backward induction: with one roll left the value is 3.5; with more, keep a face only if it beats
# the value of rolling again.
v = [F(0)]
for k in range(1, 7):
    cont = v[-1] if k > 1 else None
    if k == 1: v.append(F(7, 2)); continue
    v.append(sum(max(F(f), v[-1]) for f in range(1, 7)) / 6)
for k in range(1, 7):
    keep = [f for f in range(1, 7) if k > 1 and f >= v[k-1]]
    print(f"rolls allowed {k}: value {str(v[k]):>10s} = {float(v[k]):.4f}; " + (f"keep a first roll of {keep[0]} or more" if k > 1 else "just take it"))
# Monte Carlo check for 3 rolls
def play(k):
    for left in range(k, 0, -1):
        f = rng.integers(1, 7)
        if left == 1 or f >= v[left - 1]: return f
print(f"simulated value with 3 rolls: {np.mean([play(3) for _ in range(200000)]):.4f}")
'''
CELLS["pz2b"] = r'''import numpy as np
from functools import lru_cache
rng = np.random.default_rng(312)
# The red-black card game: a shuffled deck of 26 red and 26 black. Cards turn over one by one;
# at any moment you may stop and win $1 if the NEXT card is red. What is the best strategy worth?
# Dynamic programming over (red left, black left):
@lru_cache(None)
def V(r, b):
    if r == 0: return 0.0
    if b == 0: return 1.0
    stop = r / (r + b)
    go = r / (r + b) * V(r - 1, b) + b / (r + b) * V(r, b - 1)
    return max(stop, go)
print(f"value with the best strategy: {V(26, 26):.6f}  (exactly 1/2: every strategy is worth the same)")
# Why: the share of reds left is a martingale, so by optional stopping its expected value at any
# stopping time equals its starting value, 1/2. Check one 'clever' rule by simulation:
wins = 0; n = 100000
for _ in range(n):
    deck = rng.permutation([1] * 26 + [0] * 26); r, b = 26, 26
    nxt = deck[-1]                               # if we never stop, we bet on the last card
    for i, c in enumerate(deck[:-1]):
        if r > b: nxt = c; break                 # stop as soon as more reds than blacks remain
        r -= c; b -= 1 - c
    wins += nxt
print(f"'stop when reds lead' rule wins {wins/n:.4f}")
# The secretary problem: n candidates in random order, accept or reject each at once. Reject the first
# n/e, then take the first one better than all so far. P(best) -> 1/e.
for n_ in [10, 100, 1000]:
    k = int(round(n_ / np.e)); hits = 0
    for _ in range(20000):
        x = rng.permutation(n_); best_seen = x[:k].max() if k else -1
        pick = next((v for v in x[k:] if v > best_seen), x[-1])
        hits += pick == n_ - 1
    print(f"secretary, n={n_:4d}: skip {k:3d}, P(pick the best) = {hits/20000:.3f}  (1/e = {1/np.e:.3f})")
'''
CELLS["pz2c"] = r'''import numpy as np
rng = np.random.default_rng(313)
# Expected value with indicators: linearity of expectation works even when the events are dependent.
# 1) Expected fixed points of a random permutation of n: sum of n indicators each 1/n -> 1.
# 2) Expected number of runs in n fair coin flips: 1 + (n-1)/2.
# 3) Expected rolls of a die to see all six faces (coupon collector): 6 (1 + 1/2 + ... + 1/6) = 14.7.
# 4) Expected flips until HH (6) versus HT (4): first-step analysis.
n = 52
fp = np.mean([(rng.permutation(n) == np.arange(n)).sum() for _ in range(50000)])
x = rng.integers(0, 2, (50000, 20)); runs = 1 + (np.diff(x, axis=1) != 0).sum(1)
def collect():
    seen = set(); t = 0
    while len(seen) < 6: seen.add(rng.integers(6)); t += 1
    return t
def wait(pat):
    last = ""; t = 0
    while not last.endswith(pat): last += "HT"[rng.integers(2)]; t += 1
    return t
print(f"fixed points of a 52-card shuffle: {fp:.3f}  (theory 1)")
print(f"runs in 20 flips: {runs.mean():.3f}  (theory {1 + 19/2})")
print(f"rolls to see every face: {np.mean([collect() for _ in range(50000)]):.3f}  (theory {6*sum(1/k for k in range(1,7)):.3f})")
print(f"flips until HH: {np.mean([wait('HH') for _ in range(50000)]):.3f}  (theory 6);  until HT: {np.mean([wait('HT') for _ in range(50000)]):.3f}  (theory 4)")
'''
CELLS["pz3a"] = r'''import numpy as np
rng = np.random.default_rng(321)
# Kelly: a coin wins with probability p and pays b to 1. Betting a fraction f of wealth each time,
# log-growth per bet is g(f) = p log(1 + b f) + (1 - p) log(1 - f), maximised at f* = p - (1 - p)/b.
p, b = 0.6, 1.0
fstar = p - (1 - p) / b
g = lambda f: p * np.log1p(b * f) + (1 - p) * np.log1p(-f)
print(f"Kelly fraction f* = {fstar:.2f}; growth per bet {g(fstar):.4f} (theory (p-q)^2/2 approx {(2*p-1)**2/2:.4f})")
for f in [0.05, 0.1, 0.2, 0.3, 0.4, 0.5]:
    print(f"   f = {f:.2f}: growth {g(f):+.4f} per bet" + ("   <- Kelly" if abs(f - fstar) < 1e-9 else "") + ("   <- double Kelly: zero growth" if abs(f - 2 * fstar) < 1e-9 else ""))
# 1,000 gamblers, 500 bets each
T, n = 500, 1000
wins = rng.random((n, T)) < p
for f in [0.1, 0.2, 0.4]:
    w = np.where(wins, 1 + b * f, 1 - f).prod(1)
    print(f"f = {f:.1f}: median wealth x{np.median(w):10.2f}, mean x{w.mean():12.1f}, share who lost money {np.mean(w < 1):.0%}")
'''
CELLS["pz3b"] = r'''import numpy as np
rng = np.random.default_rng(322)
# Kelly for a continuous bet: excess return mean mu, volatility sigma. Growth g(f) = f mu - f^2 sigma^2 / 2,
# so f* = mu / sigma^2 and the best growth is (Sharpe^2)/2. Fractional Kelly gives up a little growth
# for much less risk: at half Kelly, 75% of the growth with half the volatility.
mu, sigma = 0.06, 0.16                       # a strategy with Sharpe 0.375
fk = mu / sigma ** 2
print(f"Kelly leverage {fk:.2f}x, growth {(mu/sigma)**2/2:.2%} a year")
for c in [0.25, 0.5, 1.0, 1.5, 2.0]:
    f = c * fk; gr = f * mu - f * f * sigma ** 2 / 2
    # probability of ever losing half the starting wealth for GBM: (1/2)^(2 gr / (f sigma)^2) when gr > 0
    ph = 0.5 ** (2 * gr / (f * sigma) ** 2) if gr > 0 else 1.0
    print(f"   {c:4.2f} Kelly: leverage {f:4.2f}x, growth {gr:6.2%}, volatility {f*sigma:5.1%}, P(ever down 50%) {ph:5.1%}")
# Simulate 20 years of monthly returns at full and half Kelly, using an estimated mu that is 50% too high
months = 240; true_mu = mu; est_mu = 1.5 * mu
for name, lev in [("full Kelly on the true mean", fk), ("half Kelly on the true mean", fk / 2), ("full Kelly on a mean 50% too high", est_mu / sigma ** 2)]:
    r = true_mu / 12 + sigma / np.sqrt(12) * rng.standard_normal((5000, months))
    logw = np.log1p(np.clip(lev * r, -0.99, None)).sum(1)
    print(f"{name:36s}: median growth {np.median(logw)/20:6.2%} a year, P(final wealth < start) {np.mean(logw < 0):5.1%}")
'''
CELLS["pz3c"] = r'''import numpy as np
from itertools import product
# Several simultaneous bets: Kelly fractions are not just added up. Three independent even-money bets,
# each won with probability 0.6. Maximise E[log wealth] over all 8 outcomes by a simple grid search.
p = 0.6
outs = list(product([1, -1], repeat=3))
probs = np.array([np.prod([p if o == 1 else 1 - p for o in out]) for out in outs])
best, bf = -1, None
grid = np.linspace(0, 0.33, 34)
for f in grid:                                   # symmetric: same fraction on each
    w = np.array([1 + f * sum(out) for out in outs])
    if (w <= 0).any(): continue
    g = (probs * np.log(w)).sum()
    if g > best: best, bf = g, f
print(f"one bet alone: Kelly fraction {2*p-1:.2f}; three at once: {bf:.2f} each, {3*bf:.2f} in total, growth {best:.4f}")
print("You bet less on each because the bets can all lose together (probability 0.064).")
'''
CELLS["pz4a"] = r'''import numpy as np
rng = np.random.default_rng(331)
# The classic market-making game: "make me a market on the sum of 3 dice". Your quote is bid/ask around
# your fair value; the interviewer trades against you when your quote is wrong, and reveals one die at a time.
def dist(k):                                    # distribution of the sum of k dice
    d = np.array([1.0])
    for _ in range(k): d = np.convolve(d, np.ones(6) / 6)
    return d                                    # index i is the value i + k
for seen in range(4):
    left = 3 - seen; d = dist(left); vals = np.arange(left, 6 * left + 1)
    m = (vals * d).sum(); sd = np.sqrt(((vals - m) ** 2 * d).sum())
    print(f"after {seen} dice shown: fair value = shown sum + {m:.1f}, sd {sd:.2f}  -> quote about +/- {sd:.1f}")
# What width to quote? Each customer is informed (knows the total) with some probability, else a noise
# trader who trades less the wider you quote: P(trade) = exp(-h / 2). You earn h from noise traders and
# lose (|true - mid| - h) whenever an informed trader finds your quote wrong.
truth = rng.integers(1, 7, (200000, 3)).sum(1); mid = 10.5
widths = [0.5, 1, 1.5, 2, 3, 4, 5]
for share_inf in [0.0, 0.1, 0.3, 0.5]:
    out = []
    for h in widths:
        pnl_inf = -np.maximum(np.abs(truth - mid) - h, 0).mean()
        pnl_noise = np.exp(-h / 2) * h
        out.append(share_inf * pnl_inf + (1 - share_inf) * pnl_noise)
    best = widths[int(np.argmax(out))]
    print(f"informed share {share_inf:.0%}: profit per customer by half-width " + " ".join(f"{x:+.2f}" for x in out) + f"   best {best}")
print("More informed flow pushes the best quote wider: the spread pays for adverse selection.")
'''
CELLS["pz4b"] = r'''import numpy as np
rng = np.random.default_rng(332)
# Glosten-Milgrom: the asset is worth 100 or 0 with equal chance. A share mu of traders know the value;
# the rest buy or sell at random. Competitive dealers set ask = E[V | a buy], bid = E[V | a sell].
# Each trade moves beliefs, so prices learn the true value and the spread shrinks as uncertainty falls.
def path(mu, v, n=60):
    p = 0.5; asks, bids, mids = [], [], []
    for _ in range(n):
        pb_hi = mu + (1 - mu) / 2; pb_lo = (1 - mu) / 2        # P(buy | V=100), P(buy | V=0)
        ask = 100 * p * pb_hi / (p * pb_hi + (1 - p) * pb_lo)
        bid = 100 * p * (1 - pb_hi) / (p * (1 - pb_hi) + (1 - p) * (1 - pb_lo))
        asks.append(ask); bids.append(bid)
        informed = rng.random() < mu
        buy = (v == 100) if informed else rng.random() < 0.5
        p = ask / 100 if buy else bid / 100
        mids.append(100 * p)
    return np.array(asks), np.array(bids), np.array(mids)
for mu in [0.1, 0.3, 0.5]:
    runs = [path(mu, 100, 100) for _ in range(400)]
    sp = np.mean([r[0] - r[1] for r in runs], 0); px = np.mean([r[2] for r in runs], 0)
    print(f"informed share {mu:.0%}: average spread at trade 1 / 10 / 40 / 100: {sp[0]:4.1f} / {sp[9]:4.1f} / {sp[39]:4.1f} / {sp[99]:4.1f}; average price after 40 trades {px[39]:5.1f} (true 100)")
print("Opening spread = 100 x mu: the spread is the price of trading against people who know more.")
'''
CELLS["pz4c"] = r'''import numpy as np
rng = np.random.default_rng(333)
# Inventory: a market maker who fills both sides at random ends up holding a random-walk position.
# Skewing quotes against inventory (Avellaneda-Stoikov style: reservation price = mid - gamma * sigma^2 * q * T)
# keeps the position near zero at a small cost in spread income.
T, n = 2000, 400
sigma, half = 0.1, 0.05
def run(skew):
    pnl = np.zeros(n); q = np.zeros(n); maxq = np.zeros(n)
    mid = np.zeros(n)
    for t in range(T):
        r = mid - skew * q                                  # reservation price
        # chance of a fill falls as the quote moves away from mid
        pb = 0.5 * np.exp(-4 * np.maximum(mid - (r - half), 0) / sigma)   # someone sells to our bid
        pa = 0.5 * np.exp(-4 * np.maximum((r + half) - mid, 0) / sigma)   # someone buys from our ask
        fb = rng.random(n) < pb; fa = rng.random(n) < pa
        pnl += fb * (mid - (r - half)) + fa * ((r + half) - mid)
        q += fb.astype(float) - fa
        dm = sigma * rng.standard_normal(n); mid += dm; pnl += q * dm
        maxq = np.maximum(maxq, np.abs(q))
    return pnl, q, maxq
for skew in [0.0, 0.002, 0.01]:
    pnl, q, mq = run(skew)
    print(f"skew {skew:.3f} per unit: mean P&L {pnl.mean():7.2f}, sd {pnl.std():6.2f}, Sharpe-like {pnl.mean()/pnl.std():5.2f}, typical max inventory {np.median(mq):5.1f}")
'''
CELLS["pz5a"] = r'''import numpy as np
from fractions import Fraction as F
rng = np.random.default_rng(341)
# First-step analysis. A drunk stands one step from a cliff and steps away with probability p, toward
# it with 1 - p. P(fall) satisfies P = (1 - p) + p P^2, so P = min(1, (1 - p) / p).
for p in [0.4, 0.5, 2/3, 0.75]:
    theory = min(1.0, (1 - p) / p)
    fell = 0
    for _ in range(4000):
        x = 1
        for _ in range(2000):
            x += 1 if rng.random() < p else -1
            if x == 0: fell += 1; break
    print(f"p(away) = {p:.3f}: P(fall) theory {theory:.3f}, simulated {fell/4000:.3f} (walks cut at 2000 steps)")
# Gambler's ruin: start with i, stop at 0 or N, fair coin: P(reach N) = i / N; expected time i (N - i).
i, N = 3, 10
hit = []; dur = []
for _ in range(20000):
    x = i; t = 0
    while 0 < x < N: x += rng.choice([-1, 1]); t += 1
    hit.append(x == N); dur.append(t)
print(f"gambler's ruin from {i} to {N}: P(win) {np.mean(hit):.3f} (theory {i/N}), mean length {np.mean(dur):.2f} (theory {i*(N-i)})")
'''
CELLS["pz5b"] = r'''import numpy as np
from itertools import product
rng = np.random.default_rng(342)
# Waiting times for coin patterns, and Penney's game. Expected wait for a pattern = sum of 2^k over every k
# where the first k letters equal the last k (the 'overlap' or Conway correlation).
def wait_theory(pat):
    return sum(2 ** k for k in range(1, len(pat) + 1) if pat[:k] == pat[-k:])
def conway(a, b):
    return sum(2 ** (k - 1) for k in range(1, len(a) + 1) if a[-k:] == b[:k])   # suffix of a = prefix of b
def p_b_beats_a(a, b):
    num = conway(a, a) - conway(a, b); den = conway(b, b) - conway(b, a)
    return num / (num + den)
pats = ["".join(x) for x in product("HT", repeat=3)]
for p in pats: print(f"{p}: expected wait {wait_theory(p)}")
best = {"HHH": "THH", "HHT": "THH", "HTH": "HHT", "HTT": "HHT", "THH": "TTH", "THT": "TTH", "TTH": "HTT", "TTT": "HTT"}
print("Penney's game, second player's best reply and its win chance:")
for a in pats:
    b = best[a]
    sim = 0
    for _ in range(4000):
        s = ""
        while True:
            s += "HT"[rng.integers(2)]
            if s.endswith(a): break
            if s.endswith(b): sim += 1; break
    print(f"   you pick {a}, I pick {b}: I win {p_b_beats_a(a, b):.3f} (simulated {sim/4000:.3f})")
'''
CELLS["pz5c"] = r'''import numpy as np
rng = np.random.default_rng(343)
# Symmetry and invariants. Three quick checks of classic answers.
# 1) Break a stick at two uniform points: P(the 3 pieces make a triangle) = 1/4.
u = np.sort(rng.random((400000, 2)), 1); a, b, c = u[:, 0], u[:, 1] - u[:, 0], 1 - u[:, 1]
print(f"stick triangle: {np.mean((a < 0.5) & (b < 0.5) & (c < 0.5)):.4f}  (1/4)")
# 2) 100 passengers, the first sits at random, the rest take their own seat or a random free one:
#    P(the last passenger gets their own seat) = 1/2.
def plane(n=100):
    free = set(range(n)); s = rng.integers(n); free.remove(s)
    for p in range(1, n - 1):
        if p in free: free.remove(p)
        else: s = rng.choice(list(free)); free.remove(s)
    return (n - 1) in free
print(f"last passenger in own seat: {np.mean([plane() for _ in range(20000)]):.4f}  (1/2)")
# 3) Expected number of the 4 ace positions... simpler: expected cards turned until the first ace in a
#    shuffled deck = 48/5 + 1 = 10.6 by symmetry (the 4 aces cut the 48 others into 5 equal gaps on average).
d = np.array([rng.permutation(52) for _ in range(100000)]) < 4
print(f"cards turned to reach the first ace: {(d.argmax(1) + 1).mean():.3f}  (53/5 = 10.6)")
'''
CELLS["pz6a"] = r'''import numpy as np
# Mixed-strategy equilibrium of a 2x2 game: each player mixes so the OTHER is indifferent.
# Example: a market maker either quotes Tight or Wide; a trader either Trades or Waits.
# Payoffs (row = maker, col = trader). The maker loses if tight and the trader is informed and trades.
A = np.array([[-1.0, 2.0],    # maker payoff: Tight vs (Trade, Wait)
              [ 1.0, 0.0]])   #               Wide  vs (Trade, Wait)
B = np.array([[ 1.0, -0.5],   # trader payoff
              [-1.0,  0.0]])
# Trader's mix q on Trade makes the maker indifferent: q A00 + (1-q) A01 = q A10 + (1-q) A11
q = (A[1, 1] - A[0, 1]) / (A[0, 0] - A[0, 1] - A[1, 0] + A[1, 1])
p = (B[1, 1] - B[1, 0]) / (B[0, 0] - B[1, 0] - B[0, 1] + B[1, 1])
print(f"maker quotes tight with probability {p:.3f}; trader trades with probability {q:.3f}")
print(f"maker's value {q*A[0,0]+(1-q)*A[0,1]:.3f}, trader's value {p*B[0,0]+(1-p)*B[1,0]:.3f}")
# Check by fictitious play: each side best-responds to the other's average past play.
cp, cq = np.array([1.0, 1.0]), np.array([1.0, 1.0])
for t in range(20000):
    qh = cq / cq.sum(); ph = cp / cp.sum()
    cp[np.argmax(A @ qh)] += 1; cq[np.argmax(ph @ B)] += 1
print(f"fictitious play after 20,000 rounds: tight {cp[0]/cp.sum():.3f}, trade {cq[0]/cq.sum():.3f}")
'''
CELLS["pz6b"] = r'''import numpy as np
rng = np.random.default_rng(352)
# Auctions with n bidders whose private values are uniform on [0, 1].
# Second price: bid your value (truthful is dominant). First price: equilibrium bid (n-1)/n x value.
# Revenue equivalence: both give the seller (n-1)/(n+1) on average.
for n in [2, 3, 5, 10]:
    v = rng.random((200000, n)); s = np.sort(v, 1)
    rev2 = s[:, -2].mean()
    rev1 = ((n - 1) / n * s[:, -1]).mean()
    print(f"n = {n:2d}: second-price revenue {rev2:.4f}, first-price revenue {rev1:.4f}, theory {(n-1)/(n+1):.4f}")
# Is shading by (n-1)/n really best in a first-price auction? Bid b = k x value against 2 rivals who shade.
n = 3; v = rng.random(200000); rivals = (n - 1) / n * rng.random((200000, n - 1))
for k in [0.5, 0.6, 2/3, 0.75, 0.9, 1.0]:
    win = k * v > rivals.max(1)
    print(f"   bid {k:.3f} x value: expected profit {np.mean(win * (v - k * v)):.4f}")
'''
CELLS["pz6c"] = r'''import numpy as np
rng = np.random.default_rng(353)
# The winner's curse: a common-value item worth V; each of n bidders sees V + noise and bids their signal.
# The winner is the one with the most optimistic error, so they overpay on average by E[max noise].
V = 100; sd = 10
for n in [2, 5, 10, 20]:
    sig = V + sd * rng.standard_normal((100000, n))
    naive = sig.max(1) - V
    print(f"n = {n:2d}: winner overpays {naive.mean():5.2f} on average if bidding the signal; shading by E[max error] = {np.sort(sd*rng.standard_normal((100000,n)),1)[:,-1].mean():5.2f} fixes it")
# Guess two thirds of the average (0..100). Iterated elimination drives the guess to 0, but
# real crowds stop after one or two steps: level-k thinking.
level0 = 50
for k in range(6): print(f"level-{k} guess: {level0 * (2/3) ** k:5.1f}")
crowd = np.concatenate([rng.uniform(0, 100, 300), np.full(300, 33.3), np.full(250, 22.2), np.full(100, 14.8), np.zeros(50)])
crowd = np.clip(crowd + rng.normal(0, 3, crowd.size), 0, 100)
print(f"a mixed crowd averages {crowd.mean():.1f}; the winning guess is about {2/3*crowd.mean():.1f}, not 0")
'''
