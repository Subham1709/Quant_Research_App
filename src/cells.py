CELLS = {}
CELLS["p1a"] = r'''import numpy as np
from math import prod
rng = np.random.default_rng(0)

# Birthday problem: exact formula vs simulation
for n in [10, 23, 50]:
    exact = 1 - prod((365 - i) / 365 for i in range(n))
    days = np.sort(rng.integers(0, 365, size=(100_000, n)), axis=1)
    sim = (np.diff(days, axis=1) == 0).any(axis=1).mean()
    print(f"{n:>3} people   exact {exact:.3f}   simulated {sim:.3f}")

# Monty Hall: stick vs switch
trials = 100_000
car = rng.integers(0, 3, trials)
pick = rng.integers(0, 3, trials)
print(f"\nstick wins  {np.mean(pick == car):.3f}")
print(f"switch wins {np.mean(pick != car):.3f}   (you switch to the car whenever your first pick was wrong)")'''
CELLS["p1b"] = r'''import numpy as np
# Bayes in odds form. Is this coin fair (p=0.5) or biased (p=0.6)?
# Prior: 1 in 10 coins is biased. Watch the belief move flip by flip.
rng = np.random.default_rng(5)
p_biased, prior = 0.6, 0.10
flips = rng.random(200) < p_biased          # the coin really is biased
log_odds = np.log(prior / (1 - prior))
for i, h in enumerate(flips, 1):
    # each flip multiplies the odds by its likelihood ratio, so log-odds just add
    lr = (0.6 / 0.5) if h else (0.4 / 0.5)
    log_odds += np.log(lr)
    if i in (10, 25, 50, 100, 200):
        p = 1 / (1 + np.exp(-log_odds))
        print(f"after {i:>3} flips ({flips[:i].sum():>3} heads): P(biased) = {p:.3f}")'''
CELLS["p2a"] = r'''import numpy as np
rng = np.random.default_rng(1)
lam, T = 3.0, 10_000                       # 3 trades a second, 10,000 seconds
gaps = rng.exponential(1 / lam, size=int(lam * T * 1.2))
times = np.cumsum(gaps)
times = times[times < T]
counts = np.bincount(times.astype(int), minlength=T)   # trades in each 1-second bucket
print(f"mean count {counts.mean():.3f}   variance {counts.var():.3f}   (Poisson: both equal lambda = {lam})")
print(f"P(no trade in a second): simulated {np.mean(counts == 0):.4f}   exact e^-3 = {np.exp(-3):.4f}")

# Thinning: each trade is a buy with prob 0.4. Buys alone form a Poisson process of rate 1.2
buys = rng.random(len(times)) < 0.4
bc = np.bincount(times[buys].astype(int), minlength=T)
print(f"buys per second: mean {bc.mean():.3f}  variance {bc.var():.3f}   (expected 1.2)")'''
CELLS["p2b"] = r'''import numpy as np
from math import comb, exp, factorial
# Binomial(n, lambda/n) approaches Poisson(lambda) as n grows
lam = 2.0
for n in [5, 20, 100, 1000]:
    p = lam / n
    tv = 0.5 * sum(abs(comb(n, k) * p**k * (1 - p)**(n - k) - exp(-lam) * lam**k / factorial(k))
                   for k in range(0, 40))
    print(f"n={n:>5}   total variation distance to Poisson(2) = {tv:.4f}")

# Universality of the uniform: F^-1(U) has distribution F
U = np.random.default_rng(2).random(1_000_000)
X = -np.log(U)                              # Exp(1) from a uniform
print(f"\n-ln(U): mean {X.mean():.3f}  var {X.var():.3f}  (Exp(1) has 1 and 1)")'''
CELLS["p3a"] = r'''import numpy as np
rng = np.random.default_rng(3)

def wait_for(pattern, trials=100_000):
    out = np.empty(trials)
    for t in range(trials):
        last, n = "", 0
        while not last.endswith(pattern):
            last = (last + ("H" if rng.random() < 0.5 else "T"))[-len(pattern):]
            n += 1
        out[t] = n
    return out

for pat in ["HT", "HH", "HHH"]:
    w = wait_for(pat, 40_000)
    print(f"{pat:>4}: average wait {w.mean():5.2f} flips")
print("theory: HT 4, HH 6, HHH 14. Overlap with itself makes a pattern slower.")

# Coupon collector: rolls of a die to see all six faces
rolls = []
for _ in range(50_000):
    seen, n = set(), 0
    while len(seen) < 6:
        seen.add(int(rng.integers(1, 7))); n += 1
    rolls.append(n)
print(f"\nall six faces: {np.mean(rolls):.2f} rolls   theory 6*(1+1/2+...+1/6) = {6*sum(1/k for k in range(1,7)):.2f}")'''
CELLS["p3b"] = r'''import numpy as np
# Law of total variance on a day's P&L: N trades ~ Poisson(lam), each P&L X_i with mean mu, sd s
rng = np.random.default_rng(4)
lam, mu, s, days = 50, 0.2, 3.0, 200_000
N = rng.poisson(lam, days)
pnl = np.array([rng.normal(mu, s, n).sum() for n in N])
print(f"mean daily P&L  {pnl.mean():7.3f}   Wald: E[N]E[X] = {lam*mu:.3f}")
print(f"var daily P&L   {pnl.var():7.2f}   E[Var(S|N)] + Var(E[S|N]) = {lam*s**2:.1f} + {lam*mu**2:.1f} = {lam*(s**2+mu**2):.2f}")'''
CELLS["p4a"] = r'''import numpy as np
rng = np.random.default_rng(6)
vol = np.array([0.20, 0.25, 0.30])
C = np.array([[1.0, 0.6, 0.3],
              [0.6, 1.0, 0.5],
              [0.3, 0.5, 1.0]])
Sigma = np.outer(vol, vol) * C
L = np.linalg.cholesky(Sigma)              # Sigma = L L^T
Z = rng.standard_normal((3, 500_000))
R = L @ Z                                    # correlated annual returns
print("sample correlation:\n", np.round(np.corrcoef(R), 3))
w = np.array([0.5, 0.3, 0.2])
print(f"\nportfolio vol: simulated {np.std(w @ R):.4f}   formula sqrt(w'Sigma w) = {np.sqrt(w @ Sigma @ w):.4f}")

# Is a correlation matrix possible? It must be positive semidefinite.
bad = np.array([[1, -0.6, -0.6], [-0.6, 1, -0.6], [-0.6, -0.6, 1]])
print("eigenvalues with all pairs at -0.6:", np.round(np.linalg.eigvalsh(bad), 2), "-> impossible")'''
CELLS["p4b"] = r'''import numpy as np
# Conditioning a bivariate normal is linear regression
rng = np.random.default_rng(8)
rho, sx, sy, n = 0.8, 1.0, 2.0, 1_000_000
X = rng.standard_normal(n) * sx
Y = rho * sy / sx * X + np.sqrt(1 - rho**2) * sy * rng.standard_normal(n)
slope = np.cov(X, Y)[0, 1] / X.var()
near = np.abs(X - 1.5) < 0.02
print(f"OLS slope {slope:.3f}   theory rho*sy/sx = {rho*sy/sx:.3f}")
print(f"E[Y | X=1.5]   simulated {Y[near].mean():.3f}   theory {rho*sy/sx*1.5:.3f}")
print(f"Var(Y | X=1.5) simulated {Y[near].var():.3f}   theory {sy**2*(1-rho**2):.3f}")
print(f"P(X>0, Y>0) simulated {np.mean((X>0)&(Y>0)):.4f}   theory 1/4 + arcsin(rho)/(2 pi) = {0.25+np.arcsin(rho)/(2*np.pi):.4f}")'''
CELLS["p6a"] = r'''import numpy as np
rng = np.random.default_rng(9)
# Expected maximum of n standard normals. It grows like sqrt(2 ln n), slowly,
# and the leading term overshoots for small n.
for n in [10, 100, 1000, 10_000]:
    m = rng.standard_normal((2000, n)).max(axis=1).mean()
    print(f"n={n:>6}   E[max] {m:.3f}   leading term sqrt(2 ln n) {np.sqrt(2*np.log(n)):.3f}")

# Hill estimator of the tail index alpha, using the top k losses
def hill(x, k):
    x = np.sort(np.abs(x))[::-1]
    return 1 / np.mean(np.log(x[:k] / x[k]))

t3 = rng.standard_t(3, 200_000)
nrm = rng.standard_normal(200_000)
print(f"\nHill alpha, t(3) data:   {hill(t3, 2000):.2f}   (true tail index 3)")
print(f"Hill alpha, normal data: {hill(nrm, 2000):.2f}   (keeps rising as k shrinks: thin tail)")'''
CELLS["p6b"] = r'''import numpy as np
from math import erf, sqrt, exp, pi
# 99% one-day VaR and expected shortfall: normal vs fat-tailed, same volatility
rng = np.random.default_rng(10)
vol = 0.01
normal = rng.standard_normal(2_000_000) * vol
t4 = rng.standard_t(4, 2_000_000) / np.sqrt(2) * vol      # t(4) has variance 2, rescaled
for name, r in [("normal", normal), ("t(4)  ", t4)]:
    var99 = -np.quantile(r, 0.01)
    es99 = -r[r <= -var99].mean()
    print(f"{name}  VaR99 {var99:.4%}   ES99 {es99:.4%}   worst of 2m days {-r.min():.2%}")
z = 2.3263
print(f"\nnormal formulas: VaR = 2.326 sigma = {z*vol:.4%},  ES = phi(z)/0.01 sigma = {exp(-z*z/2)/sqrt(2*pi)/0.01*vol:.4%}")'''
CELLS["p7a"] = r'''import numpy as np
# Absorbing Markov chain: expected steps = (I - Q)^-1 1
# States = length of the current run of heads (0, 1, 2); HHH absorbs.
Q = np.array([[0.5, 0.5, 0.0],
              [0.5, 0.0, 0.5],
              [0.5, 0.0, 0.0]])
t = np.linalg.solve(np.eye(3) - Q, np.ones(3))
print(f"expected flips to HHH from scratch: {t[0]:.1f}")

# Gambler's ruin with a small edge against you: formula vs simulation
def ruin_formula(k, N, p):
    if p == 0.5: return k / N
    r = (1 - p) / p
    return (1 - r**k) / (1 - r**N)

rng = np.random.default_rng(11)
k, N, p, trials = 10, 20, 0.49, 20_000
wins, steps = 0, []
for _ in range(trials):
    x, n = k, 0
    while 0 < x < N:
        x += 1 if rng.random() < p else -1; n += 1
    wins += x == N; steps.append(n)
print(f"P(reach {N} before 0) simulated {wins/trials:.3f}   formula {ruin_formula(k, N, p):.3f}")
print(f"average length {np.mean(steps):.1f} bets   (fair game would be k(N-k) = {k*(N-k)})")'''
CELLS["p7b"] = r'''import numpy as np
# Reflection principle: P(max of a walk >= a) is about 2 P(end >= a)
rng = np.random.default_rng(12)
n, a, trials = 1000, 40, 20_000
steps = rng.choice([-1, 1], size=(trials, n)).astype(np.int8)
paths = np.cumsum(steps, axis=1, dtype=np.int32)
p_max = np.mean(paths.max(axis=1) >= a)
p_end = np.mean(paths[:, -1] >= a)
print(f"P(max >= {a}) {p_max:.4f}    2*P(end >= {a}) {2*p_end:.4f}")
print("This is why a barrier option is cheaper than you'd guess from the end price alone.")

# Optional stopping: stop a fair game whenever you like, the average stays 0
stop_at = np.argmax(paths >= 10, axis=1)          # first time you are up 10...
hit = paths.max(axis=1) >= 10
final = np.where(hit, 10, paths[:, -1])           # ...or quit at the end
print(f"\n'quit when up 10' strategy: P(win) {hit.mean():.3f}, average result {final.mean():+.3f} +/- {2*final.std()/np.sqrt(trials):.3f}")
print("You win most of the time, but the rare big losses cancel it out exactly.")'''
CELLS["p8a"] = r'''import numpy as np
from math import erf, sqrt, exp
# Coin flips: how big can the deviation of the average be? Bounds vs reality
n, eps = 1000, 0.05
rng = np.random.default_rng(13)
xbar = rng.binomial(n, 0.5, 1_000_000) / n
actual = np.mean(np.abs(xbar - 0.5) >= eps)
cheb = 0.25 / (n * eps**2)
hoeff = 2 * exp(-2 * n * eps**2)
clt = 2 * (1 - 0.5 * (1 + erf(eps / (0.5 / sqrt(n)) / sqrt(2))))
print(f"P(|mean - 0.5| >= {eps}) with n={n}")
print(f"  actual {actual:.5f}   CLT {clt:.5f}   Hoeffding <= {hoeff:.5f}   Chebyshev <= {cheb:.5f}")

# How many trades until a 51% win rate is distinguishable from 50%?
for edge in [0.01, 0.02, 0.05]:
    need = (1.645 * 0.5 / edge) ** 2
    print(f"win rate {0.5+edge:.2f}: about {need:,.0f} trades for one-sided 95% confidence")'''
CELLS["p8b"] = r'''import numpy as np
# Delta method vs bootstrap for the standard error of a Sharpe ratio
rng = np.random.default_rng(14)
T = 10                                  # years of monthly data
r = rng.normal(0.01, 0.04, 12 * T)      # monthly returns, true monthly SR 0.25
sr = r.mean() / r.std(ddof=1)
se_delta = np.sqrt((1 + sr**2 / 2) / len(r))
boot = []
for _ in range(5000):
    s = rng.choice(r, len(r), replace=True)
    boot.append(s.mean() / s.std(ddof=1))
print(f"monthly Sharpe {sr:.3f}   annualised {sr*np.sqrt(12):.2f}")
print(f"SE delta method {se_delta:.3f}   SE bootstrap {np.std(boot):.3f}")
lo, hi = np.percentile(boot, [2.5, 97.5]) * np.sqrt(12)
print(f"95% interval for the annual Sharpe: {lo:.2f} to {hi:.2f}")'''
CELLS["p9a"] = r'''import numpy as np
rng = np.random.default_rng(15)
# Acceptance-rejection: normal draws from an exponential proposal
# Target: |Z| (half-normal). Proposal: Exp(1). c = sqrt(2e/pi) ~ 1.315
c = np.sqrt(2 * np.e / np.pi)
n = 1_000_000
Y = rng.exponential(1.0, n)
f = np.sqrt(2 / np.pi) * np.exp(-Y**2 / 2)
g = np.exp(-Y)
keep = rng.random(n) <= f / (c * g)
Z = Y[keep] * rng.choice([-1, 1], keep.sum())      # random sign gives a full normal
print(f"acceptance rate {keep.mean():.3f}   theory 1/c = {1/c:.3f}")
print(f"mean {Z.mean():.4f}   var {Z.var():.4f}   kurtosis {np.mean(Z**4)/Z.var()**2:.3f}  (normal: 0, 1, 3)")

# Importance sampling for a rare event: P(Z > 4)
plain = np.mean(rng.standard_normal(n) > 4)
X = rng.standard_normal(n) + 4                     # sample where the action is
w = np.exp(-4 * X + 8)                             # likelihood ratio phi(x)/phi(x-4)
print(f"\nP(Z>4): plain MC {plain:.2e}   importance sampling {np.mean((X>4)*w):.3e}   exact 3.167e-05")'''
CELLS["p9b"] = r'''import numpy as np
from math import log, sqrt, exp, erf
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
S0, K, r, sig, T, n = 100, 105, 0.03, 0.2, 1.0, 100_000
d1 = (log(S0/K) + (r + sig**2/2)*T) / (sig*sqrt(T)); exact = S0*N(d1) - K*exp(-r*T)*N(d1 - sig*sqrt(T))
rng = np.random.default_rng(16)
Z = rng.standard_normal(n)
ST = lambda z: S0 * np.exp((r - sig**2/2)*T + sig*sqrt(T)*z)
pay = lambda z: exp(-r*T) * np.maximum(ST(z) - K, 0)

plain = pay(Z)
anti = 0.5 * (pay(Z) + pay(-Z))                    # antithetic pairs
ctrl = exp(-r*T) * ST(Z)                           # control: discounted S_T, mean S0
beta = np.cov(plain, ctrl)[0, 1] / ctrl.var()
cv = plain - beta * (ctrl - S0)
for name, x in [("plain", plain), ("antithetic", anti), ("control variate", cv)]:
    print(f"{name:16s} {x.mean():.4f} +/- {1.96*x.std()/sqrt(n):.4f}")
print(f"{'exact':16s} {exact:.4f}")'''
CELLS["p10a"] = r'''import numpy as np
# Kelly: even-money bets that win with p = 0.55. Full Kelly f* = 2p - 1 = 0.10
rng = np.random.default_rng(17)
p, bets, paths = 0.55, 1000, 5000
wins = rng.random((paths, bets)) < p
for f in [0.05, 0.10, 0.20, 0.30]:
    logw = np.where(wins, np.log1p(f), np.log1p(-f)).sum(axis=1)
    g = p*np.log1p(f) + (1-p)*np.log1p(-f)
    print(f"f={f:.2f}  growth/bet {g:+.4f}  median wealth x{np.exp(np.median(logw)):9.2f}"
          f"  P(lose 50% at the end) {np.mean(logw < np.log(0.5)):.3f}")
print("Half Kelly keeps about 3/4 of the growth with far smaller drawdowns. 3x Kelly loses money.")'''
CELLS["p10b"] = r'''import numpy as np
# Market making against informed and noise traders (a Glosten-Milgrom toy)
# The asset is worth 30 or 70 with equal chance. You quote bid/ask around 50.
rng = np.random.default_rng(18)
def pnl(spread, informed_share, trades=200_000):
    V = rng.choice([30, 70], trades)
    informed = rng.random(trades) < informed_share
    buy = np.where(informed, V == 70, rng.random(trades) < 0.5)
    bid, ask = 50 - spread/2, 50 + spread/2
    return np.mean(np.where(buy, ask - V, V - bid))     # your P&L per trade

for share in [0.0, 0.25, 0.5]:
    row = "  ".join(f"spread {s:>2}: {pnl(s, share):+6.2f}" for s in [4, 10, 20])
    print(f"informed {share:.0%}:  {row}")
print("Break-even half-spread = informed share x 20, the cost of adverse selection.")'''
