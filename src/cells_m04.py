CELLS = {}
CELLS["py1a"] = r'''import numpy as np, time
rng = np.random.default_rng(42)
T, N = 1260, 200                              # 5 years of daily returns for 200 stocks
R = rng.normal(0.0004, 0.02, size=(T, N))
w = np.full(N, 1 / N)                         # equal weights

def port_loop(R, w):                          # what a C programmer would write, in Python
    out = []
    for t in range(R.shape[0]):
        s = 0.0
        for i in range(R.shape[1]):
            s += R[t, i] * w[i]
        out.append(s)
    return np.array(out)

def best_of(f, reps=3):                       # minimum of repeats: noise only ever adds time
    ts = []
    for _ in range(reps):
        t0 = time.perf_counter(); f(); ts.append(time.perf_counter() - t0)
    return min(ts)

t_loop = best_of(lambda: port_loop(R, w), 1)
t_vec = best_of(lambda: R @ w, 20)
print(f"portfolio returns, {T}x{N}: loop {t_loop*1e3:.1f} ms, R @ w {t_vec*1e3:.3f} ms, "
      f"speed-up about {t_loop/t_vec:,.0f}x")
print(f"largest difference between the two answers: {np.abs(port_loop(R, w) - R @ w).max():.1e}")

# Broadcasting: cross-sectional z-scores in one line. keepdims keeps shape (T,1) so it stretches across columns
Z = (R - R.mean(axis=1, keepdims=True)) / R.std(axis=1, keepdims=True)
print(f"\nz-scores: shape {Z.shape}, row means max |.| {np.abs(Z.mean(axis=1)).max():.1e}, "
      f"row sds between {Z.std(axis=1).min():.6f} and {Z.std(axis=1).max():.6f}")

# Time-series demeaning works without keepdims: (T,N) - (N,) lines up on the last axis
D = R - R.mean(axis=0)
print(f"per-stock demeaned: column means max |.| {np.abs(D.mean(axis=0)).max():.1e}")

# Trap 1: (T,N) - (T,) fails, because shapes are compared from the right (N vs T)
try:
    R - R.mean(axis=1)
except ValueError as e:
    print("\n(T,N) - (T,) raises:", str(e).split("\n")[0])

# Trap 2: a (5,) array minus a (5,1) array silently becomes (5,5)
stock = rng.normal(0, 0.01, 5)
bench = rng.normal(0, 0.01, (5, 1))          # e.g. a column pulled out of a DataFrame as 2-D
excess = stock - bench
print(f"(5,) - (5,1) gives shape {excess.shape}: 25 numbers where you wanted 5, and no error")
print(f"its sum {excess.sum():+.5f} vs the right answer {(stock - bench.ravel()).sum():+.5f}: every pair, five times over")'''
CELLS["py1b"] = r'''import numpy as np, math
print("0.1 + 0.2 == 0.3 ?", 0.1 + 0.2 == 0.3, "  0.1 + 0.2 =", repr(0.1 + 0.2))
print(f"machine epsilon: float64 {np.finfo(np.float64).eps:.3e}, float32 {np.finfo(np.float32).eps:.3e}")
print(f"0.1 is stored as {0.1:.25f}")

# Add 0.1 one million times. The stored numbers sum to exactly 100000.0000000000055..., i.e. 100000.0 to float64
n = 1_000_000
x = np.full(n, 0.1)
s = 0.0
for v in x.tolist():                         # recursive (left-to-right) summation, like a running P&L total
    s += v
def kahan(xs):
    s = c = 0.0
    for v in xs:
        y = v - c; t = s + y; c = (t - s) - y; s = t
    return s
print(f"\nfloat64 loop sum   error {s - 100000:+.3e}   (bound (n-1)u*sum = {(n-1)*2**-53*1e5:.1e})")
print(f"float64 np.sum     error {np.sum(x) - 100000:+.3e}   (pairwise summation)")
print(f"float64 Kahan      error {kahan(x.tolist()) - 100000:+.3e}")
print(f"math.fsum          error {math.fsum(x.tolist()) - 100000:+.3e}   (exactly rounded)")
x32 = x.astype(np.float32)
ref32 = n * float(np.float32(0.1))           # exact sum of the stored float32 values
print(f"float32 running sum error {float(np.cumsum(x32)[-1]) - ref32:+.3e}   (cumsum adds left to right)")
print(f"float32 np.sum      error {float(np.sum(x32)) - ref32:+.3e}")

# Catastrophic cancellation: var = E[x^2] - E[x]^2 on data far from zero
rng = np.random.default_rng(1)
z = rng.normal(0, 1, 100_000)
print("\nlevel     one-pass var   two-pass var   theory size of one-pass error u*(level/sd)^2")
for level in [0.0, 1e4, 1e6, 1e8]:
    y = level + z
    one = np.mean(y * y) - np.mean(y) ** 2
    two = np.mean((y - y.mean()) ** 2)
    print(f"{level:7.0e}   {one:12.6f}   {two:12.6f}   {2**-53 * (level)**2:.1e}")

# log1p for small returns
r = 1e-10
print(f"\nlog(1+r) for r=1e-10: np.log(1+r) = {np.log(1 + r):.15e}, np.log1p(r) = {np.log1p(r):.15e}")
print(f"relative error of the naive version: {abs(np.log(1 + r) - np.log1p(r)) / np.log1p(r):.1e}")'''
CELLS["py1c"] = r'''import numpy as np
# log-sum-exp: never exponentiate big numbers
def logsumexp(a):
    m = np.max(a)
    return m + np.log(np.sum(np.exp(a - m)))
for a in [np.array([1000.0, 1001.0, 1002.0]), np.array([-1000.0, -1001.0, -1002.0])]:
    with np.errstate(over="ignore", divide="ignore"):
        naive = np.log(np.sum(np.exp(a)))
    print(f"x = {a}:  naive {naive}   stable {logsumexp(a):.6f}")
print(f"check by hand: 1002 + log(1 + e^-1 + e^-2) = {1002 + np.log(1 + np.exp(-1) + np.exp(-2)):.6f}")

# Likelihoods: multiply 2,520 densities and you overflow; add log-densities instead
rng = np.random.default_rng(7)
r = rng.normal(0, 0.01, 2520)                    # daily returns, sd 1%
dens = np.exp(-r**2 / (2 * 0.01**2)) / (0.01 * np.sqrt(2 * np.pi))
with np.errstate(over="ignore"):
    print(f"\nproduct of densities: {np.prod(dens)}   (densities run up to 40, typically about 24; 24^2520 overflows)")
print(f"sum of log-densities: {np.sum(np.log(dens)):.2f}")

# Softmax of scores without overflow
scores = np.array([710.0, 712.0, 709.0])
p = np.exp(scores - logsumexp(scores))
print(f"softmax {np.round(p, 4)}, sums to {p.sum():.12f}")

# Random generators: seeded, independent, reproducible
g1, g2 = np.random.default_rng(2024), np.random.default_rng(2024)
print(f"\nsame seed, same draws: {np.array_equal(g1.normal(size=5), g2.normal(size=5))}")
children = np.random.SeedSequence(2024).spawn(4)  # one independent stream per worker
streams = [np.random.default_rng(s) for s in children]
draws = np.array([g.normal(size=100_000) for g in streams])
c = np.corrcoef(draws)
print(f"largest correlation between spawned streams: {np.abs(c[np.triu_indices(4, 1)]).max():.4f}"
      f"   (noise level 1/sqrt(n) = {1/np.sqrt(100_000):.4f})")

# The seed is part of the result: E[max(Z,0)] = 1/sqrt(2 pi) with n = 100,000 under five seeds
est = [np.maximum(np.random.default_rng(s).normal(size=100_000), 0).mean() for s in range(5)]
se = np.sqrt(0.5 - 1 / (2 * np.pi)) / np.sqrt(100_000)
print(f"estimates {np.round(est, 5)}, truth {1/np.sqrt(2*np.pi):.5f}")
print(f"spread across seeds {np.std(est, ddof=1):.5f} vs theoretical standard error {se:.5f}")'''
CELLS["py2a"] = r'''import numpy as np, pandas as pd
rng = np.random.default_rng(11)
dates = pd.bdate_range("2015-01-01", periods=2520)        # 10 years of business days
sig, mu = 0.012, 0.0004                                    # daily log-return sd and mean
lr_true = rng.normal(mu, sig, len(dates))
px = pd.Series(1000 * np.exp(np.cumsum(lr_true)), index=dates, name="index")

simple = px / px.shift(1) - 1                              # simple returns
logr = np.log(px).diff()                                   # log returns
print(f"log returns: {len(logr.dropna())} days, mean {logr.mean():.5f}, sd {logr.std():.5f}  (true {mu}, {sig})")
print(f"annualised vol {logr.std()*np.sqrt(252):.4f}   true sigma*sqrt(252) = {sig*np.sqrt(252):.4f}")

# Monthly: last price of each month, or sum of daily log returns. They agree (after the first month)
pm = px.resample("ME").last()
m_from_px = np.log(pm).diff()
m_from_sum = logr.resample("ME").sum()
gap = (m_from_px - m_from_sum).iloc[1:].abs().max()
print(f"\nmonthly log return two ways: largest gap {gap:.1e}  ({len(pm)} months)")
comp = (1 + simple).resample("ME").prod() - 1              # compounding simple returns is right
added = simple.resample("ME").sum()                        # adding simple returns is wrong
print(f"compounded vs exact simple monthly return: max gap {((pm/pm.shift(1)-1) - comp).iloc[1:].abs().max():.1e}")
print(f"added simple returns are off by up to {(added - comp).iloc[1:].abs().max():.4f} a month")

# Rolling and EWMA volatility. Both are trailing: the value at t uses data up to t
w = 20
roll = logr.rolling(w).std()
ewma = np.sqrt((logr**2).ewm(alpha=0.06, adjust=False).mean())   # RiskMetrics, lambda = 0.94
print(f"\n{w}-day rolling vol: sd / true sigma = {roll.std()/sig:.3f}   theory 1/sqrt(2(w-1)) = {1/np.sqrt(2*(w-1)):.3f}")
print(f"EWMA vol (lambda 0.94): sd / true sigma = {ewma.iloc[100:].std()/sig:.3f}"
      f"   theory 0.5*sqrt(2(1-l)/(1+l)) = {0.5*np.sqrt(2*0.06/1.94):.3f}")
print(f"first valid rolling value is on {roll.first_valid_index().date()}, the {w}th price change")
vol_for_sizing = roll.shift(1)                             # what you know before trading on day t
print("vol known before the open of", dates[25].date(), "=", round(vol_for_sizing.iloc[25], 5),
      "(computed from returns up to", dates[24].date(), ")")'''
CELLS["py2b"] = r'''import numpy as np, pandas as pd
rng = np.random.default_rng(3)
T = 2520
idx = pd.bdate_range("2016-01-01", periods=T)

# 1. Asynchronous closes. Each day's common news arrives in two halves, f1 then f2.
#    Market A closes mid-day (sees f2 of yesterday and f1 of today); market B closes at the end.
f1, f2 = rng.normal(0, np.sqrt(0.3), T), rng.normal(0, np.sqrt(0.3), T)
eA, eB = rng.normal(0, np.sqrt(0.4), T), rng.normal(0, np.sqrt(0.4), T)
A = pd.Series(np.r_[0, f2[:-1]] + f1 + eA, idx)
B = pd.Series(f1 + f2 + eB, idx)
df = pd.concat({"A": A, "B": B}, axis=1)
print("true correlation of the two markets over any common window: 0.60")
print(f"same-date daily correlation    {df.A.corr(df.B):.3f}   theory 0.30")
print(f"A today with B yesterday       {df.A.corr(df.B.shift(1)):.3f}   theory 0.30")
wk = df.resample("W-FRI").sum()
print(f"weekly correlation             {wk.A.corr(wk.B):.3f}   theory about 0.54 (4.5 of 5 days overlap)")

# 2. Stale prices. An illiquid stock trades on only 70% of days; pandas forward-fills its price
beta, p, T2 = 1.2, 0.7, 25_200                          # 100 years, so the betas are sharp
idx2 = pd.RangeIndex(T2)
m = rng.normal(0, 0.01, T2)                                # market returns
r = beta * m + rng.normal(0, 0.01, T2)                     # the stock's true returns
true_px = pd.Series(100 * np.exp(np.cumsum(r)), idx2)
traded = rng.random(T2) < p
obs_px = true_px.where(traded).ffill()                     # last traded price carried forward
obs = np.log(obs_px).diff()
mkt = pd.Series(m, idx2)
d = pd.concat({"s": obs, "m": mkt}, axis=1).dropna()
b0 = d.s.cov(d.m) / d.m.var()
lags = [d.s.cov(d.m.shift(k)) / d.m.var() for k in range(0, 6)]
print(f"\nstale-price beta on same-day market: {b0:.3f}   theory p*beta = {p*beta:.3f}")
print("beta on market lagged 0..5 days:", np.round(lags, 3))
print(f"Dimson sum of lagged betas: {sum(lags):.3f}   true beta {beta}")
print(f"vol of observed returns {obs.std()*np.sqrt(252):.3f} vs true {np.std(r)*np.sqrt(252):.3f}"
      "  (variance moves to the next trade day, so total vol barely changes)")
print(f"days with a zero return: {np.mean(obs.dropna() == 0):.1%}   (expected {1-p:.0%})")'''
CELLS["py2c"] = r'''import numpy as np, pandas as pd
from math import erf, sqrt, log
Phi = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
rng = np.random.default_rng(4)

# Survivorship: 2,000 stocks with zero expected log return. Delisted if they ever fall to half their start.
S, T, s = 2000, 2520, 0.02
X = np.cumsum(rng.normal(0, s, (T, S)), axis=0)           # log price paths
hit = X <= np.log(0.5)
alive = ~hit.any(axis=0)
x_end = np.where(alive, X[-1], X[hit.argmax(axis=0), np.arange(S)])   # value at delisting, or at the end
a = np.log(2) + 0.5826 * s                                # barrier, shifted for daily monitoring
p_hit = 2 * Phi(-a / (s * sqrt(T)))
theory = a * p_hit / (1 - p_hit)                           # E[X_T | survive], by optional stopping
print(f"delisted: {1-alive.mean():.1%}   (reflection principle: {p_hit:.1%})")
print(f"average 10-year log return, all stocks at their delisting or end: {x_end.mean():+.3f}   theory 0 (a martingale stopped)")
print(f"average 10-year log return, survivors only: {X[-1, alive].mean():+.3f}   theory {theory:+.3f}")
print(f"so a backtest on today's survivors earns {X[-1, alive].mean()/10:+.3f} a year in log return, from nothing")

# Look-ahead: trade the sign of a 20-day rolling mean of returns that are pure noise
n, w = 25_200, 20                                          # 100 years of daily data
r = pd.Series(rng.normal(0, 0.01, n))
sr = lambda pnl: pnl.mean() / pnl.std() * np.sqrt(252)
sig_trail = np.sign(r.rolling(w).mean())
sig_centre = np.sign(r.rolling(w + 1, center=True).mean())
rho = 1 / sqrt(w)
th = sqrt(252) * sqrt(2 / np.pi) * rho / sqrt(1 - 2 * rho**2 / np.pi)
rho_c = 1 / sqrt(w + 1)
th_c = sqrt(252) * sqrt(2 / np.pi) * rho_c / sqrt(1 - 2 * rho_c**2 / np.pi)
print(f"\nsign(r_t) times r_t:              Sharpe {sr(np.sign(r) * r):6.2f}   theory {sqrt(252)*sqrt(2/np.pi)/sqrt(1-2/np.pi):.2f}")
print(f"trailing window, no lag:           Sharpe {sr(sig_trail * r):6.2f}   theory {th:.2f}")
print(f"trailing window, lagged one day:   Sharpe {sr(sig_trail.shift(1) * r):6.2f}   theory 0 +/- {1/sqrt(n/252):.2f}")
print(f"centred window, lagged one day:    Sharpe {sr(sig_centre.shift(1) * r):6.2f}   theory {th_c:.2f}")
hit = (np.sign(sig_trail * r) > 0)[sig_trail.notna()].mean()
print(f"hit rate with no lag {hit:.3f}   theory 1/2 + arcsin(1/sqrt(w))/pi = {0.5 + np.arcsin(rho)/np.pi:.3f}")'''
CELLS["py3a"] = r'''import numpy as np, pandas as pd
rng = np.random.default_rng(5)

def backtest(signal, rets, cost_bps):
    """signal known at close t; position held over t+1; costs charged on every change of position"""
    pos = signal.shift(1)
    gross = pos * rets
    turnover = pos.diff().abs()
    net = gross - turnover * cost_bps / 1e4
    return gross.dropna(), net.dropna(), turnover.dropna()

sr = lambda x: x.mean() / x.std() * np.sqrt(252)
n, sa, se, c = 25_200, 0.0005, 0.01, 5.0                  # 100 years, edge 5 bp, vol 1%, cost 5 bp
print("half-life  turnover/day (theory)  gross SR (theory)  net SR (theory)  breakeven cost")
for h in [1, 5, 20]:
    phi = 0.5 ** (1 / h)
    a = np.empty(n); a[0] = rng.normal(0, sa)
    shocks = rng.normal(0, sa * np.sqrt(1 - phi**2), n)
    for t in range(1, n):
        a[t] = phi * a[t-1] + shocks[t]                   # the true expected return for tomorrow
    a = pd.Series(a)
    rets = a.shift(1) + pd.Series(rng.normal(0, se, n))   # r_{t+1} = a_t + noise
    signal = a / sa                                        # a position with sd 1
    g, nt, to = backtest(signal, rets, c)
    T_th = 2 * np.sqrt((1 - phi) / np.pi)
    vol = np.sqrt(se**2 + 2 * sa**2)
    g_th = sa / vol * np.sqrt(252)
    n_th = (sa - c / 1e4 * T_th) / vol * np.sqrt(252)
    print(f"{h:5d} d    {to.mean():.3f} ({T_th:.3f})          {sr(g):.2f} ({g_th:.2f})        "
          f"{sr(nt):5.2f} ({n_th:.2f})      {sa*1e4/T_th:5.1f} bp")
print("standard error of each Sharpe over 100 years: about 0.10")'''
CELLS["py3b"] = r'''import numpy as np
rng = np.random.default_rng(21)
years, d = 20, 252
L = np.arange(2, 102, 2)                       # 50 momentum lookbacks to choose from
markets = 60
ins, oos, wf = [], [], []

def pnl_matrix(r):
    """daily P&L of sign(trailing L-day sum), traded the next day, for every L at once"""
    cs = np.r_[0, np.cumsum(r)]
    P = np.full((len(L), len(r)), np.nan)
    for j, l in enumerate(L):
        sig = np.sign(cs[l:] - cs[:-l])[:-1]      # sum of r[t-l+1..t], known at close t
        P[j, l:] = sig * r[l:]                    # earns r[t+1]
    return P

sharpe = lambda P: np.nanmean(P, axis=-1) / np.nanstd(P, axis=-1) * np.sqrt(d)
for _ in range(markets):
    r = rng.normal(0, 0.01, years * d)            # no strategy has any edge
    P = pnl_matrix(r)
    half = 10 * d
    s_in = sharpe(P[:, :half])
    k = np.argmax(s_in)
    ins.append(s_in[k]); oos.append(sharpe(P[k, half:]))
    out = []                                      # walk-forward: refit each year on the past 5 years
    for y in range(5, years):
        k = np.argmax(sharpe(P[:, (y - 5) * d:y * d]))
        out.append(P[k, y * d:(y + 1) * d])
    wf.append(sharpe(np.concatenate(out)))

print(f"best in-sample Sharpe (10 years, 50 lookbacks): {np.mean(ins):.2f} on average")
print(f"same strategy, next 10 years:                   {np.mean(oos):+.2f}  (+/- {np.std(oos)/np.sqrt(markets):.2f})")
print(f"walk-forward, refit yearly, 15 years traded:    {np.mean(wf):+.2f}  (+/- {np.std(wf)/np.sqrt(markets):.2f})")
from statistics import NormalDist
g = 0.5772156649
emax = lambda N: (1 - g) * NormalDist().inv_cdf(1 - 1/N) + g * NormalDist().inv_cdf(1 - 1/(N*np.e))
print(f"\nexpected best of 50 independent noise Sharpes over 10 years: {emax(50)/np.sqrt(10):.2f}")
print(f"the lookbacks are correlated, so the effective number of trials is smaller;"
      f" {np.mean(ins):.2f} matches about {min(range(2,51), key=lambda N: abs(emax(N)/np.sqrt(10)-np.mean(ins)))} independent ones")'''
CELLS["py3c"] = r'''import numpy as np, pandas as pd
rng = np.random.default_rng(4)
n = 5040                                           # 20 years of pure-noise returns
r = pd.Series(rng.normal(0, 0.01, n))
sr = lambda x: x.mean() / x.std() * np.sqrt(252)

# Each function returns the position HELD over day t (earning r[t]); it may only use r up to t-1
def correct(r):     return np.sign(r.rolling(20).mean()).shift(1)
def no_lag(r):      return np.sign(r.rolling(20).mean())
def centred(r):     return np.sign(r.rolling(21, center=True).mean()).shift(1)
def full_sample(r):                                # mean-reversion to the price's full-sample average
    p = r.cumsum()
    return (-(p - p.mean()) / p.std()).shift(1)
traded = rng.random(n) < 0.8                        # 20% of days have no price
def bfilled(r):                                    # missing prices back-filled from the next trade
    p = r.cumsum()
    p_obs = p.where(traded[:len(p)]).bfill()
    return np.sign(p_obs.diff()).shift(1)

def future_test(f, r, cuts=range(100, 5000, 50)):
    """Change every return from day k on. Positions up to and including day k must not move."""
    base = f(r)
    for k in cuts:
        r2 = r.copy()
        r2.iloc[k:] = rng.normal(0, 0.01, len(r) - k)
        if not np.allclose(base.iloc[:k+1].fillna(0), f(r2).iloc[:k+1].fillna(0)):
            return "FAIL"
    return "pass"

print("version                Sharpe on noise   future-perturbation test")
for f in [correct, no_lag, centred, full_sample, bfilled]:
    pos = f(r)
    print(f"{f.__name__:<22} {sr((pos * r).dropna()):8.2f}          {future_test(f, r)}")
print("\nany Sharpe far from 0 here is a bug: the data has no edge (standard error about 0.22)")
avg = []
for _ in range(400):                               # is the full-sample bug's 0.2-ish real? average many histories
    rr = rng.normal(0, 0.01, n); p = np.cumsum(rr)
    pnl = (-(p - p.mean()) / p.std())[:-1] * rr[1:]
    avg.append(pnl.mean() / pnl.std() * np.sqrt(252))
print(f"full_sample bug, average Sharpe over 400 noise histories: {np.mean(avg):.2f} (+/- {np.std(avg)/20:.2f})"
      "  small, but real, and the test catches it")'''
CELLS["py4a"] = r'''import numpy as np, pandas as pd, time, bisect
rng = np.random.default_rng(0)
x = 100 + np.cumsum(rng.normal(0, 1, 10_000))

def best(f, reps=3):
    ts = []
    for _ in range(reps):
        t0 = time.perf_counter(); out = f(); ts.append(time.perf_counter() - t0)
    return min(ts), out

def roll_naive(x, w):                      # O(n w): re-add every window, one element at a time
    xs, out = x.tolist(), []
    for i in range(w - 1, len(xs)):
        s = 0.0
        for j in range(i - w + 1, i + 1):
            s += xs[j]
        out.append(s / w)
    return np.array(out)
def roll_cumsum(x, w):                     # O(n): difference of running sums
    c = np.cumsum(np.r_[0.0, x])
    return (c[w:] - c[:-w]) / w

print("window   naive (ms)   cumsum (ms)   pandas (ms)")
times = []
for w in [25, 100, 400]:
    tn, a = best(lambda: roll_naive(x, w), 1)
    tc, b = best(lambda: roll_cumsum(x, w))
    tp, c = best(lambda: pd.Series(x).rolling(w).mean().to_numpy()[w - 1:])
    assert np.allclose(a, b) and np.allclose(a, c)
    times.append(tn)
    print(f"{w:5d}   {tn*1e3:10.1f}   {tc*1e3:11.3f}   {tp*1e3:11.3f}")
print(f"naive time ratio per 4x window: {times[1]/times[0]:.1f}, {times[2]/times[1]:.1f}"
      "  (O(nw) predicts 4 when the window dominates)")

# Rolling median: re-sort each window O(n w log w) vs a sorted window updated in place
def med_sort(x, w):
    return np.array([np.median(x[i - w + 1:i + 1]) for i in range(w - 1, len(x))])
def med_insort(x, w):
    win = sorted(x[:w].tolist()); out = [win[w // 2] if w % 2 else 0.5 * (win[w//2 - 1] + win[w//2])]
    for i in range(w, len(x)):
        del win[bisect.bisect_left(win, x[i - w])]   # remove the oldest value
        bisect.insort(win, x[i])                     # insert the newest
        out.append(win[w // 2] if w % 2 else 0.5 * (win[w//2 - 1] + win[w//2]))
    return np.array(out)
w = 201
ts, m1 = best(lambda: med_sort(x, w), 1)
ti, m2 = best(lambda: med_insort(x, w), 1)
print(f"\nrolling median, w={w}: np.median per window {ts*1e3:.0f} ms, sorted window {ti*1e3:.0f} ms,"
      f" same answer: {np.allclose(m1, m2)}")

# Memory: what big arrays cost, and views versus copies
print(f"\n5,000 stocks x 2,520 days: float64 {5000*2520*8/1e6:.1f} MB, float32 {5000*2520*4/1e6:.1f} MB")
A = rng.normal(size=(2520, 500))
print("A[:, :100] shares memory with A:", np.shares_memory(A, A[:, :100]), "(a view, free)")
print("A[:, [0, 5, 9]] shares memory:  ", np.shares_memory(A, A[:, [0, 5, 9]]), "(fancy indexing copies)")
B = A[:, :100]; B[0, 0] = 999.0
print("writing into the view changed A too:", A[0, 0] == 999.0)'''
CELLS["py4b"] = r'''import numpy as np
rng = np.random.default_rng(2)

# 1. Rolling mean by differences of a cumulative sum drifts when the level is large
n, w = 200_000, 50
for dtype, level in [(np.float32, 1e2), (np.float32, 1e4), (np.float64, 1e8)]:
    x = (level + rng.normal(0, 1, n)).astype(dtype)
    exact = np.convolve(x.astype(np.float64), np.ones(w) / w, mode="valid")   # each window summed afresh
    c = np.cumsum(np.r_[dtype(0), x], dtype=dtype)
    fast = ((c[w:] - c[:-w]) / dtype(w)).astype(np.float64)
    err = np.abs(fast - exact)
    xc = (x - x[0]).astype(dtype)                                            # fix: centre the data first
    cc = np.cumsum(np.r_[dtype(0), xc], dtype=dtype)
    fixed = ((cc[w:] - cc[:-w]) / dtype(w)).astype(np.float64) + float(x[0])
    u = np.finfo(dtype).eps / 2
    print(f"{np.dtype(dtype).name} level {level:.0e}: error/sd early {err[:2000].mean():.1e}, late {err[-2000:].mean():.1e}"
          f"  (random-rounding estimate 0.4*u*level*t/sqrt(w) = {0.4*u*level*n/np.sqrt(w):.1e});  centred version late {np.abs(fixed-exact)[-2000:].mean():.1e}")

# 2. Streaming variance: naive sums of squares vs Welford's update
x = 1e9 + rng.normal(0, 1, 100_000)                  # e.g. nanosecond timestamps, or prices in paise
s1 = s2 = 0.0; mean = M2 = 0.0
for k, v in enumerate(x.tolist(), 1):
    s1 += v; s2 += v * v
    d = v - mean; mean += d / k; M2 += d * (v - mean)
naive = (s2 - s1 * s1 / len(x)) / (len(x) - 1)
print(f"\nvariance of 1e9 + N(0,1): naive one-pass {naive:.4g}, Welford {M2/(len(x)-1):.6f}, two-pass {x.var(ddof=1):.6f}")

# 3. Conditioning: minimum-variance weights for two highly correlated assets
for rho in [0.5, 0.99, 0.9999]:
    S = np.array([[0.04, 0.04 * rho], [0.04 * rho, 0.04]]) * np.array([[1, 1.05], [1.05, 1.05**2]])
    one = np.ones(2)
    wts = np.linalg.solve(S, one); wts /= wts.sum()
    E = 1e-6 * S * rng.normal(size=(2, 2)); E = (E + E.T) / 2          # a 1-in-a-million estimation error
    w2 = np.linalg.solve(S + E, one); w2 /= w2.sum()
    k = np.linalg.cond(S)
    print(f"rho {rho}: condition number {k:9.0f}, weights {np.round(wts, 3)}, "
          f"relative change after 1e-6 noise {np.linalg.norm(w2 - wts)/np.linalg.norm(wts):.1e}  (bound ~ kappa*1e-6 = {k*1e-6:.1e})")'''
CELLS["py4c"] = r'''import numpy as np, hashlib
from math import erf, exp, log, sqrt
rng = np.random.default_rng(99)
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

def returns(p):  p = np.asarray(p, float); return p[1:] / p[:-1] - 1
def max_drawdown(p):
    p = np.asarray(p, float); peak = np.maximum.accumulate(p)
    return np.max(1 - p / peak)
def max_drawdown_buggy(p):          # a common slip: ignores that the trough must come after the peak
    p = np.asarray(p, float); return 1 - p.min() / p.max()
def bs(S, K, T, r, s, kind="call"):
    d1 = (log(S / K) + (r + s * s / 2) * T) / (s * sqrt(T)); d2 = d1 - s * sqrt(T)
    if kind == "call": return S * N(d1) - K * exp(-r * T) * N(d2)
    return K * exp(-r * T) * N(-d2) - S * N(-d1)

# Unit tests: small cases you can check by hand
assert np.allclose(returns([100, 110, 99]), [0.10, -0.10])
assert np.isclose(max_drawdown([100, 120, 90, 130]), 0.25)
assert abs(bs(100, 100, 1, 0, 0.2) - 7.9656) < 1e-4          # ATM call, the textbook number
print("unit tests passed")
print("0.1*3 == 0.3:", 0.1 * 3 == 0.3, "  np.isclose(0.1*3, 0.3):", np.isclose(0.1 * 3, 0.3))

# Property tests: random inputs, invariants that must always hold
n_cases = 500
for _ in range(n_cases):
    p = 100 * np.exp(np.cumsum(rng.normal(0, 0.02, 50)))
    k = rng.uniform(0.1, 1e4)
    assert np.allclose(returns(k * p), returns(p))                       # units don't matter
    assert np.isclose(np.sum(np.log1p(returns(p))), np.log(p[-1] / p[0]))   # log returns telescope
    assert 0 <= max_drawdown(p) < 1 and np.isclose(max_drawdown(k * p), max_drawdown(p))
    S, K = rng.uniform(50, 150), rng.uniform(50, 150)
    T, r, s = rng.uniform(0.05, 3), rng.uniform(0, 0.1), rng.uniform(0.05, 0.8)
    C, P = bs(S, K, T, r, s), bs(S, K, T, r, s, "put")
    assert abs((C - P) - (S - K * exp(-r * T))) < 1e-9                  # put-call parity
    assert max(S - K * exp(-r * T), 0) - 1e-9 <= C <= S                  # no-arbitrage bounds
    assert bs(S * 1.01, K, T, r, s) >= C                                 # never falls as spot rises
print(f"property tests passed on {n_cases} random cases")

# The same properties catch the buggy drawdown
for i in range(1000):
    p = 100 * np.exp(np.cumsum(rng.normal(0, 0.02, 50)))
    if not np.isclose(max_drawdown_buggy(p), max_drawdown(p)):
        print(f"buggy drawdown fails on random case {i}: buggy {max_drawdown_buggy(p):.3f} vs true {max_drawdown(p):.3f}")
        q = [100, 80, 120]                                               # shrink to a tiny counterexample
        print(f"smallest counterexample [100, 80, 120]: buggy {max_drawdown_buggy(q):.3f}, true {max_drawdown(q):.3f}")
        break

# Reproducibility: same seed, same bytes; different summation order, different last digits
h = lambda a: hashlib.sha256(a.tobytes()).hexdigest()[:16]
a1, a2 = np.random.default_rng(5).normal(size=10**5), np.random.default_rng(5).normal(size=10**5)
print(f"\nseeded runs identical: {h(a1) == h(a2)}  (hash {h(a1)})")
x = np.random.default_rng(6).normal(size=10**6)
s_fwd, s_rev = np.cumsum(x)[-1], np.cumsum(x[::-1])[-1]   # left-to-right sums in two orders
# (Python 3.12+ built-in sum() of floats is compensated, which hides this)
print(f"sum forwards {float(s_fwd)!r}, backwards {float(s_rev)!r}, gap {abs(s_fwd - s_rev):.1e}")
print("so compare floats with a tolerance, and pin the order of reductions if results must match bit for bit")'''
