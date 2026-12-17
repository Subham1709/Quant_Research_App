CELLS = {}
CELLS["rk1a"] = r'''import numpy as np
from math import lgamma, exp, log, sqrt, pi
from statistics import NormalDist
N01 = NormalDist()

# --- Student t helpers from scratch (no scipy): CDF via the incomplete beta, quantile by bisection
def betacf(a, b, x):
    qab, qap, qam = a + b, a + 1, a - 1
    c, d = 1.0, 1 - qab * x / qap
    d = 1 / d; h = d
    for m in range(1, 300):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1 / (1 + aa * d); c = 1 + aa / c; h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1 / (1 + aa * d); c = 1 + aa / c; de = d * c; h *= de
        if abs(de - 1) < 1e-14: break
    return h
def betai(a, b, x):
    if x <= 0: return 0.0
    if x >= 1: return 1.0
    bt = exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * log(x) + b * log(1 - x))
    return bt * betacf(a, b, x) / a if x < (a + 1) / (a + b + 2) else 1 - bt * betacf(b, a, 1 - x) / b
def t_cdf(x, nu):
    tail = 0.5 * betai(nu / 2, 0.5, nu / (nu + x * x))
    return 1 - tail if x > 0 else tail
def t_ppf(p, nu):
    lo, hi = -1e3, 1e3
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if t_cdf(mid, nu) < p else (lo, mid)
    return (lo + hi) / 2
def t_pdf(x, nu):
    return exp(lgamma((nu + 1) / 2) - lgamma(nu / 2)) / sqrt(nu * pi) * (1 + x * x / nu) ** (-(nu + 1) / 2)
def t_var_es(q, nu):
    """VaR and ES of a standard t (unit scale, not unit variance) at confidence q, loss side."""
    tq = t_ppf(q, nu)
    return tq, t_pdf(tq, nu) / (1 - q) * (nu + tq * tq) / (nu - 1)

# --- the 'true' world: daily returns are Student t with 4 degrees of freedom, 1.2% daily vol
rng = np.random.default_rng(11)
V, mu, sig, nu = 1e7, 0.0003, 0.012, 4.0          # a Rs 1 crore position
k = sig * sqrt((nu - 2) / nu)                       # scale that gives variance sig^2
T = 1000
r = mu + k * rng.standard_t(nu, T)                  # four years of history
print(f"sample: mean {r.mean():.5f}, sd {r.std(ddof=1):.5f}, excess kurtosis {((r-r.mean())**4).mean()/r.var()**2-3:.2f}")

# --- 1. Historical simulation: the empirical quantile of losses
def hist_var_es(r, q):
    L = np.sort(-r)                                 # losses, ascending
    var = np.quantile(L, q)
    return var, L[L >= var].mean()

# --- 2a. Parametric normal (delta-normal)
def normal_var_es(m, s, q):
    z = N01.inv_cdf(q)
    return -m + s * z, -m + s * N01.pdf(z) / (1 - q)

# --- 2b. Parametric Student t, fitted by maximum likelihood (EM for location and scale, grid over nu)
def fit_t(x):
    best = None
    for nu_ in np.arange(2.2, 30.01, 0.1):
        m, s2 = np.median(x), x.var()
        for _ in range(200):
            w = (nu_ + 1) / (nu_ + (x - m) ** 2 / s2)
            m = (w * x).sum() / w.sum()
            s2 = (w * (x - m) ** 2).mean()
        ll = (lgamma((nu_ + 1) / 2) - lgamma(nu_ / 2) - 0.5 * log(nu_ * pi * s2)) * len(x) \
             - (nu_ + 1) / 2 * np.log1p((x - m) ** 2 / (nu_ * s2)).sum()
        if best is None or ll > best[0]:
            best = (ll, nu_, m, sqrt(s2))
    return best[1:]
nu_hat, m_hat, s_hat = fit_t(r)
print(f"t fit by MLE: nu {nu_hat:.1f}, location {m_hat:.5f}, scale {s_hat:.5f}  (true 4.0, {mu}, {k:.5f})")

def t_param_var_es(q):
    v, e = t_var_es(q, nu_hat)
    return -m_hat + s_hat * v, -m_hat + s_hat * e

# --- 3. Monte Carlo: simulate a million days from the fitted t and read off the tail
def mc_var_es(q, n=1_000_000):
    sims = m_hat + s_hat * np.random.default_rng(3).standard_t(nu_hat, n)
    L = np.sort(-sims)
    var = np.quantile(L, q)
    return var, L[L >= var].mean()

def truth(q):
    v, e = t_var_es(q, nu)
    return -mu + k * v, -mu + k * e

print("\nOne-day VaR and ES on a Rs 1 crore position, in Rs lakh (1 lakh = 1e5)")
print(f"{'conf':>6} {'method':>14} {'VaR':>7} {'ES':>7}  ES/VaR")
for q in (0.95, 0.975, 0.99):
    rows = {"historical": hist_var_es(r, q), "normal": normal_var_es(r.mean(), r.std(ddof=1), q),
            "Student t": t_param_var_es(q), "Monte Carlo": mc_var_es(q), "TRUE (t, nu=4)": truth(q)}
    for name, (v, e) in rows.items():
        assert e >= v, (q, name)                    # ES is never below VaR
        print(f"{q:>6} {name:>14} {V*v/1e5:7.2f} {V*e/1e5:7.2f}  {e/v:5.2f}")
    print()
print("check: ES >= VaR for every method and level  OK")
z99 = N01.inv_cdf(0.99); z975 = N01.inv_cdf(0.975)
print(f"normal: 99% VaR = {z99:.3f} sd, 97.5% ES = {N01.pdf(z975)/0.025:.3f} sd  (why Basel swapped one for the other)")

# --- how noisy is historical VaR? bootstrap the 1,000 days
boot = [np.quantile(-rng.choice(r, T), 0.99) for _ in range(2000)]
f_at = t_pdf((truth(0.99)[0] + mu) / k, nu) / k     # true density of losses at the VaR
se_formula = sqrt(0.99 * 0.01 / T) / f_at
print(f"\n99% historical VaR standard error: bootstrap Rs {V*np.std(boot)/1e5:.2f} lakh, "
      f"order-statistic formula sqrt(q(1-q)/n)/f(VaR) Rs {V*se_formula/1e5:.2f} lakh")'''

CELLS["rk1b"] = r'''import numpy as np
from math import comb
from statistics import NormalDist
N01 = NormalDist()
# Two independent bonds, Rs 100 each. Each defaults with probability 4% and then loses everything.
p, loss, q = 0.04, 100.0, 0.95

def var_es_discrete(values, probs, q):
    """VaR = smallest x with P(L <= x) >= q. ES = average of the worst (1-q) of the distribution,
    splitting an atom when it straddles the VaR (the coherent definition, Acerbi and Tasche 2002)."""
    order = np.argsort(values)[::-1]               # worst first
    v, pr = np.asarray(values)[order], np.asarray(probs)[order]
    asc, cdf = v[::-1], np.cumsum(pr[::-1])         # ascending values and P(L <= x)
    var = asc[np.argmax(cdf >= q - 1e-12)]
    tail, es = 1 - q, 0.0
    for x, w in zip(v, pr):                         # walk down from the worst outcome
        take = min(w, tail)
        es += take * x; tail -= take
        if tail <= 1e-15: break
    return var, es / (1 - q)

one = var_es_discrete([0, loss], [1 - p, p], q)
both = var_es_discrete([0, loss, 2 * loss], [(1 - p) ** 2, 2 * p * (1 - p), p * p], q)
print(f"one bond:   P(loss) = {p:.4f}                 95% VaR = {one[0]:6.1f}   95% ES = {one[1]:6.1f}")
print(f"two bonds:  P(at least one default) = {1-(1-p)**2:.4f}  95% VaR = {both[0]:6.1f}   95% ES = {both[1]:6.1f}")
print(f"VaR: portfolio {both[0]:.0f}  vs  sum of parts {2*one[0]:.0f}  -> subadditivity FAILS")
print(f"ES:  portfolio {both[1]:.1f} vs  sum of parts {2*one[1]:.1f} -> subadditive")
assert both[0] > 2 * one[0] and both[1] <= 2 * one[1]

# Check by simulation
rng = np.random.default_rng(7)
D = rng.random((2_000_000, 2)) < p
L1, Lp = loss * D[:, 0], loss * D.sum(1)
def sim_var_es(L, q):
    s = np.sort(L)[::-1]; m = int(round(len(L) * (1 - q)))
    return np.quantile(L, q, method="inverted_cdf"), s[:m].mean()
print(f"simulated: one bond VaR {sim_var_es(L1,q)[0]:.0f} ES {sim_var_es(L1,q)[1]:.1f};  "
      f"two bonds VaR {sim_var_es(Lp,q)[0]:.0f} ES {sim_var_es(Lp,q)[1]:.1f}")

# Diversification across 100 such bonds (Rs 2 each, same Rs 200 total): VaR says concentration is safer
for n in (1, 2, 10, 100):
    size = 200 / n
    probs = [comb(n, kk) * p ** kk * (1 - p) ** (n - kk) for kk in range(n + 1)]
    v, e = var_es_discrete([kk * size for kk in range(n + 1)], probs, q)
    print(f"  {n:>3} bonds of Rs {size:6.1f}: 95% VaR {v:6.1f}   95% ES {e:6.1f}")

# Euler allocation: for a normal book, component VaRs add up exactly to the total
w = np.array([4e6, 3e6, 3e6])                       # Rs in three stocks
vol = np.array([0.018, 0.012, 0.015]); C = np.array([[1, .6, .3], [.6, 1, .4], [.3, .4, 1]])
S = np.outer(vol, vol) * C
sp = np.sqrt(w @ S @ w); z = N01.inv_cdf(0.99)
comp = z * w * (S @ w) / sp                         # w_i * dVaR/dw_i
print(f"\nportfolio 99% VaR Rs {z*sp:,.0f};  stand-alone VaRs add to Rs {z*np.sum(w*vol):,.0f}")
print("component VaR by stock:", np.round(comp).astype(int), " sum", f"{comp.sum():,.0f}")
eps = 1.0; num = [(z * np.sqrt((w + eps * np.eye(3)[i]) @ S @ (w + eps * np.eye(3)[i])) - z * sp) / eps * w[i] for i in range(3)]
print("finite-difference check of w_i dVaR/dw_i:", np.round(num).astype(int))'''

CELLS["rk1c"] = r'''import numpy as np
from statistics import NormalDist
N01 = NormalDist()
rng = np.random.default_rng(5)
q, h, n = 0.99, 10, 200_000

def var(x, q=q):                                     # VaR of a return sample (loss = -return)
    return np.quantile(-x, q)

# 1. i.i.d. normal: the square-root-of-time rule is exact (with zero mean)
z = rng.standard_normal((n, h)) * 0.01
print(f"iid normal:        10-day VaR {var(z.sum(1)):.4f}   sqrt(10) x 1-day {np.sqrt(h)*var(z[:,0]):.4f}")

# 2. i.i.d. Student t (nu = 3), same 1% daily vol: sums become more normal, so the rule OVERSTATES at 99%
nu = 3; t = rng.standard_t(nu, (n, h)) * 0.01 * np.sqrt((nu - 2) / nu)
print(f"iid t(3):          10-day VaR {var(t.sum(1)):.4f}   sqrt(10) x 1-day {np.sqrt(h)*var(t[:,0]):.4f}")
big = rng.standard_t(nu, 4_000_000) * 0.01 * np.sqrt((nu - 2) / nu)   # many single days, for far quantiles
for qq in (0.999, 0.9999):
    print(f"   at {qq}:       10-day VaR {var(t.sum(1), qq):.4f}   sqrt(10) x 1-day {np.sqrt(h)*var(big, qq):.4f}"
          f"   one-big-jump rule: 1-day VaR at 1-(1-q)/10 = {var(big, 1-(1-qq)/h):.4f}")

# 3. Positive autocorrelation (momentum, stale prices): variance of the sum grows faster than h
phi = 0.2; e = rng.standard_normal((n, h)) * 0.01; x = np.zeros_like(e); x[:, 0] = e[:, 0] / np.sqrt(1 - phi**2)
for j in range(1, h): x[:, j] = phi * x[:, j - 1] + e[:, j]
x *= np.sqrt(1 - phi**2)                            # unconditional daily vol back to 1%
vr = (h + 2 * sum((h - j) * phi**j for j in range(1, h))) / h
print(f"AR(1), phi = 0.2:  10-day VaR {var(x.sum(1)):.4f}   sqrt(10) x 1-day {np.sqrt(h)*var(x[:,0]):.4f}"
      f"   theory: multiply by sqrt(variance ratio {vr:.2f})")

# 4. GARCH(1,1) starting in a calm and in a stormy state: vol mean-reverts over the 10 days
om, a, b = 5e-6, 0.10, 0.85; vbar = om / (1 - a - b)
for label, s0 in (("calm (half of long-run vol)", 0.5), ("storm (3x long-run vol)", 3.0)):
    s2 = np.full(n, (s0 ** 2) * vbar); tot = np.zeros(n); first = None
    for j in range(h):
        rj = np.sqrt(s2) * rng.standard_normal(n); tot += rj
        if first is None: first = rj
        s2 = om + a * rj**2 + b * s2
    exact_var = sum(vbar + (a + b) ** j * (s0**2 * vbar - vbar) for j in range(h))
    print(f"GARCH, {label:28s}: 10-day VaR {var(tot):.4f}   sqrt(10) x 1-day {np.sqrt(h)*var(first):.4f}"
          f"   normal with the GARCH 10-day variance {N01.inv_cdf(q)*np.sqrt(exact_var):.4f}")

# 5. Options: a short put book. Delta-normal VaR misses the gamma, full revaluation does not.
def bs_put(S, K, T, r, s):
    from math import erf
    Phi = np.vectorize(lambda x: 0.5 * (1 + erf(x / np.sqrt(2))))
    d1 = (np.log(S / K) + (r + s * s / 2) * T) / (s * np.sqrt(T)); d2 = d1 - s * np.sqrt(T)
    return K * np.exp(-r * T) * Phi(-d2) - S * Phi(-d1), Phi(d1) - 1
S0, K, Tm, rr, iv, units = 100.0, 100.0, 30 / 365, 0.06, 0.20, -10_000   # short 10,000 one-month ATM puts
p0, delta = bs_put(S0, K, Tm, rr, iv)
dS = S0 * 0.20 / np.sqrt(252) * rng.standard_normal(20_000)
p1, _ = bs_put(S0 + dS, K, Tm - 1 / 365, rr, iv)
pnl_full = units * (p1 - p0)
pnl_delta = units * delta * dS
print(f"\nshort puts, 1-day 99% VaR: delta-normal Rs {np.quantile(-pnl_delta, q):,.0f}, "
      f"full revaluation Rs {np.quantile(-pnl_full, q):,.0f}")
print("the short-gamma book loses more than its delta says on big moves (and theta helps a little on quiet days)")'''
CELLS["rk2a"] = r'''import numpy as np
from math import log, erfc, sqrt, exp, comb

def chi2_sf(x, df):
    """Upper tail of a chi-square with 1 or 2 degrees of freedom, exact."""
    return erfc(sqrt(x / 2)) if df == 1 else exp(-x / 2)

def xlogy(x, y):
    return 0.0 if x == 0 else x * log(y)

def kupiec(hits, p):
    """Proportion-of-failures test (Kupiec 1995): LR_uc = -2 log[L(p) / L(pi_hat)], chi-square(1)."""
    T, x = len(hits), int(hits.sum()); ph = x / T
    lr = -2 * (xlogy(T - x, 1 - p) + xlogy(x, p) - xlogy(T - x, 1 - ph) - xlogy(x, ph))
    return lr, chi2_sf(lr, 1)

def christoffersen(hits, p):
    """Independence test (Christoffersen 1998): first-order Markov chain of hits against i.i.d. hits.
    Returns LR_ind, its p-value, LR_cc = LR_uc + LR_ind and its p-value (chi-square with 2 df)."""
    h0, h1 = hits[:-1], hits[1:]
    n00 = int(((h0 == 0) & (h1 == 0)).sum()); n01 = int(((h0 == 0) & (h1 == 1)).sum())
    n10 = int(((h0 == 1) & (h1 == 0)).sum()); n11 = int(((h0 == 1) & (h1 == 1)).sum())
    p01, p11 = n01 / (n00 + n01), n11 / (n10 + n11) if n10 + n11 else 0.0
    p1 = (n01 + n11) / (n00 + n01 + n10 + n11)
    l_null = xlogy(n00 + n10, 1 - p1) + xlogy(n01 + n11, p1)
    l_alt = xlogy(n00, 1 - p01) + xlogy(n01, p01) + xlogy(n10, 1 - p11) + xlogy(n11, p11)
    lr_ind = -2 * (l_null - l_alt)
    lr_cc = kupiec(hits, p)[0] + lr_ind
    return (n00, n01, n10, n11), lr_ind, chi2_sf(lr_ind, 1), lr_cc, chi2_sf(lr_cc, 2)

p, T = 0.01, 1000           # a 99% VaR backtested over four years: 10 exceedances expected

# Three hit series with known exceedances
spread_out = np.zeros(T, int); spread_out[np.arange(40, T, 80)] = 1                    # 13 hits, evenly spaced
clustered = np.zeros(T, int); clustered[[100, 101, 102, 400, 401, 402, 403, 700, 701, 702, 703, 704, 900]] = 1  # 13 hits in three bursts
too_many = np.zeros(T, int); too_many[np.arange(5, T, 50)] = 1                         # 20 hits, evenly spaced

for name, h in (("13 hits, spread out", spread_out), ("13 hits, in bursts", clustered), ("20 hits, spread out", too_many)):
    lr_uc, p_uc = kupiec(h, p)
    n, lr_ind, p_ind, lr_cc, p_cc = christoffersen(h, p)
    print(f"{name:22s} Kupiec LR {lr_uc:6.2f} (p {p_uc:.3f}) | n00,n01,n10,n11 = {n} | "
          f"independence LR {lr_ind:6.2f} (p {p_ind:.4f}) | conditional coverage LR {lr_cc:6.2f} (p {p_cc:.4f})")

# Hand check of the first Kupiec statistic
x = 13; ph = x / T
hand = -2 * ((T - x) * log(1 - p) + x * log(p) - (T - x) * log(1 - ph) - x * log(ph))
print(f"\nhand calculation for 13 hits in 1,000: LR = {hand:.4f}; chi-square(1) 5% critical value 3.841")
print(f"Kupiec 95% acceptance region for T = 1000, p = 1%: "
      f"{[k for k in range(40) if kupiec(np.r_[np.ones(k), np.zeros(T-k)], p)[0] < 3.841][0]} to "
      f"{[k for k in range(40) if kupiec(np.r_[np.ones(k), np.zeros(T-k)], p)[0] < 3.841][-1]} exceedances")

# Size and power by simulation: how often does each test reject at 5%?
rng = np.random.default_rng(1)
def reject_rates(make_hits, reps=4000):
    r_uc = r_cc = 0
    for _ in range(reps):
        h = make_hits()
        r_uc += kupiec(h, p)[1] < 0.05
        r_cc += christoffersen(h, p)[4] < 0.05
    return r_uc / reps, r_cc / reps
print("\nrejection rates at the 5% level (4,000 simulated 1,000-day backtests)")
print("  correct model, i.i.d. hits with p = 1%%:     Kupiec %.3f, conditional coverage %.3f" % reject_rates(lambda: (rng.random(T) < 0.01).astype(int)))
print("  model too low, true hit rate 2%%:            Kupiec %.3f, conditional coverage %.3f" % reject_rates(lambda: (rng.random(T) < 0.02).astype(int)))
def markov_hits(stay=0.15):       # right average rate (about 1%), but a hit makes the next one 15 times likelier
    q01 = 0.01 * (1 - stay) / 0.99
    h = np.zeros(T, int)
    for t in range(1, T):
        h[t] = rng.random() < (stay if h[t - 1] else q01)
    return h
print("  right rate, clustered hits (P(hit | hit) 15%%): Kupiec %.3f, conditional coverage %.3f" % reject_rates(markov_hits, 2000))

# Basel traffic light: 250 days of a 99% VaR
print("\nBasel traffic light, 250 days at 99%:")
add = {5: 0.40, 6: 0.50, 7: 0.65, 8: 0.75, 9: 0.85}
cum = 0
for k in range(0, 12):
    pk = comb(250, k) * 0.01**k * 0.99**(250 - k); cum += pk
    zone = "green" if k <= 4 else "yellow" if k <= 9 else "red"
    mult = 3 + add.get(k, 0 if k <= 4 else 1.0)
    print(f"  {k:2d} exceptions: P(X <= k) = {cum:.4f}   zone {zone:6s}  capital multiplier {mult:.2f}")'''

CELLS["rk2b"] = r'''import numpy as np
from math import log, erfc, sqrt, exp
from statistics import NormalDist
N01 = NormalDist()
def chi2_sf(x, df): return erfc(sqrt(x / 2)) if df == 1 else exp(-x / 2)
def xlogy(x, y): return 0.0 if x == 0 else x * log(y)
def kupiec(h, p):
    T, x = len(h), int(h.sum()); ph = x / T
    lr = -2 * (xlogy(T - x, 1 - p) + xlogy(x, p) - xlogy(T - x, 1 - ph) - xlogy(x, ph)); return lr, chi2_sf(lr, 1)
def christoffersen_cc(h, p):
    a, b = h[:-1], h[1:]
    n00, n01 = int(((a == 0) & (b == 0)).sum()), int(((a == 0) & (b == 1)).sum())
    n10, n11 = int(((a == 1) & (b == 0)).sum()), int(((a == 1) & (b == 1)).sum())
    p01, p11, p1 = n01 / (n00 + n01), (n11 / (n10 + n11) if n10 + n11 else 0), (n01 + n11) / (len(h) - 1)
    lr_ind = -2 * (xlogy(n00 + n10, 1 - p1) + xlogy(n01 + n11, p1)
                   - xlogy(n00, 1 - p01) - xlogy(n01, p01) - xlogy(n10, 1 - p11) - xlogy(n11, p11))
    lr_cc = kupiec(h, p)[0] + lr_ind
    return lr_ind, lr_cc, chi2_sf(lr_cc, 2)

# A market with volatility clustering and fat tails: GARCH(1,1) with Student t(5) shocks
rng = np.random.default_rng(1)
n, burn = 4500, 500
om, a, b, nu = 2e-6, 0.09, 0.89, 5
z = rng.standard_t(nu, n + burn) * sqrt((nu - 2) / nu)        # unit-variance shocks
r = np.empty(n + burn); s2 = om / (1 - a - b)
for t in range(n + burn):
    r[t] = sqrt(s2) * z[t]; s2 = om + a * r[t] ** 2 + b * s2
r = r[burn:]
print(f"long-run daily vol {sqrt(om/(1-a-b)):.4f}; sample vol {r.std():.4f}; sample excess kurtosis {((r-r.mean())**4).mean()/r.var()**2-3:.1f}")

q, W, lam = 0.99, 500, 0.94
# EWMA (RiskMetrics) variance, using information up to t-1 only
ew = np.empty(n); ew[0] = r[:250].var()
for t in range(1, n): ew[t] = lam * ew[t - 1] + (1 - lam) * r[t - 1] ** 2
sig = np.sqrt(ew)
zq = N01.inv_cdf(q)

test = range(W, n)
var_hs, var_ewn, var_fhs = [], [], []
for t in test:
    past = r[t - W:t]
    var_hs.append(np.quantile(-past, q))                       # plain historical simulation, 500 days
    var_ewn.append(zq * sig[t])                                # normal with EWMA volatility
    std_res = r[:t] / sig[:t]                                  # filtered historical simulation: every past
    var_fhs.append(np.quantile(-std_res, q) * sig[t])          # standardised residual, rescaled to today's vol
rt = r[W:]
print(f"\nbacktest of 99% one-day VaR over {len(rt)} days: {0.01*len(rt):.0f} exceedances expected")
print(f"{'model':38s} {'hits':>5} {'rate':>6} {'Kupiec p':>9} {'LR_ind':>7} {'cond. cov. p':>12} {'mean VaR':>9}")
for name, v in (("historical simulation, 500 days", var_hs), ("normal with EWMA vol", var_ewn), ("filtered historical simulation (EWMA)", var_fhs)):
    v = np.array(v); h = (-rt > v).astype(int)
    lr_ind, lr_cc, p_cc = christoffersen_cc(h, 0.01)
    print(f"{name:38s} {h.sum():5d} {h.mean():6.3%} {kupiec(h,0.01)[1]:9.3f} {lr_ind:7.2f} {p_cc:12.4f} {v.mean():9.4f}")

# Where the plain historical VaR goes wrong: hits bunch in the high-vol periods
v = np.array(var_hs); h = (-rt > v)
hi = sig[W:] > np.quantile(sig[W:], 0.8)
print(f"\nshare of historical-simulation hits that fall on the 20% most volatile days: {h[hi].sum()/h.sum():.0%}"
      f" (would be 20% if hits were unrelated to volatility)")
h2 = (-rt > np.array(var_fhs))
print(f"same share for filtered historical simulation: {h2[hi].sum()/h2.sum():.0%}")'''

CELLS["rk2c"] = r'''import numpy as np
from statistics import NormalDist
N01 = NormalDist()
# A multi-asset book described by its sensitivities (Rs crore of P&L per unit move of each factor)
factors = ["Nifty (per 1%)", "credit spreads (per 1 bp)", "10y yield (per 1 bp)", "USD/INR (per 1%, rupee weaker)", "implied vol (per 1 vol pt)"]
sens = np.array([0.80, -0.06, -0.04, -0.30, -0.25])           # long equities, credit, duration and the rupee; short vol
vol = np.array([1.2, 4.0, 6.0, 0.5, 1.5])                     # daily standard deviation of each factor move
C = np.array([[1, -.6, .3, -.4, -.7], [-.6, 1, -.2, .3, .6], [.3, -.2, 1, .1, -.2], [-.4, .3, .1, 1, .3], [-.7, .6, -.2, .3, 1]])
S = np.outer(vol, vol) * C
assert np.all(np.linalg.eigvalsh(C) > 0)
sp = np.sqrt(sens @ S @ sens)
print(f"one-day P&L sd Rs {sp:.2f} crore; normal 99% VaR Rs {N01.inv_cdf(.99)*sp:.2f} crore")

# 1. Historical-style scenarios (stylised multi-week moves, not exact history): P&L = sens . move
scen = {"2008 (Sep to Nov)": [-35, 350, -150, 15, 30],
        "2020 (Feb 19 to Mar 23)": [-38, 250, -100, 6, 45],
        "Rates shock (+200 bp, flat equity)": [0, 50, 200, 3, 5]}
for k, m in scen.items():
    print(f"scenario {k:36s} P&L Rs {sens @ np.array(m, float):8.2f} crore"
          f"   (= {-(sens @ np.array(m, float))/sp:5.1f} daily sd of loss)")

# 2. Correlation stress: push every correlation towards the 2008 pattern and recompute VaR
sgn = np.sign(C - np.eye(5)); C2 = np.eye(5) + sgn * 0.9 * (1 - np.eye(5))
w_, V_ = np.linalg.eigh(C2); C2 = V_ @ np.diag(np.maximum(w_, 1e-3)) @ V_.T; d = np.sqrt(np.diag(C2)); C2 = C2 / np.outer(d, d)
sp2 = np.sqrt(sens @ (np.outer(vol, vol) * C2) @ sens)
print(f"\ncorrelation stress (|rho| -> 0.9, repaired to a valid matrix): 99% VaR Rs {N01.inv_cdf(.99)*sp:.2f} -> {N01.inv_cdf(.99)*sp2:.2f} crore")

# 3. Reverse stress test: the MOST LIKELY factor move that produces a given loss
#    maximise the normal density (minimise x' S^-1 x) subject to -sens . x = Lstar  ->  x* = -Lstar S sens / (sens' S sens)
Lstar = 10.0
xstar = -Lstar * (S @ sens) / sp**2
print(f"\nreverse stress test, loss of Rs {Lstar:.0f} crore in a day. Most likely move:")
for f, x, s in zip(factors, xstar, vol):
    print(f"   {f:30s} {x:8.2f}   ({x/s:5.2f} sd)")
print(f"   check: loss = {-(sens @ xstar):.2f}; Mahalanobis distance {np.sqrt(xstar @ np.linalg.solve(S, xstar)):.3f} = Lstar / sd = {Lstar/sp:.3f}")
print(f"   probability of a loss at least this big under the normal model: {1-N01.cdf(Lstar/sp):.2e}")

# Check by simulation: the average factor move among days whose loss is close to Lstar equals x*
rng = np.random.default_rng(3)
L = np.linalg.cholesky(S); x = rng.standard_normal((2_000_000, 5)) @ L.T
loss = -(x @ sens)
band = np.abs(loss - Lstar / 2) < 0.10                       # use half the loss so the band is not empty
print(f"   simulation at loss Rs {Lstar/2:.0f} crore ({band.sum()} days in the band): average move "
      f"{np.round(x[band].mean(0), 2)} vs formula {np.round(xstar/2, 2)}")
print(f"   standard errors of those averages {np.round(x[band].std(0)/np.sqrt(band.sum()), 2)}")'''
CELLS["rk3a"] = r'''import numpy as np
from statistics import NormalDist
N = NormalDist(); Phi, phi = N.cdf, N.pdf
# Merton (1974): the firm's assets follow GBM; debt is one zero-coupon bond with face D due at T.
V0, D, T, mu, sV, r = 100.0, 70.0, 1.0, 0.07, 0.25, 0.04

def merton(V0, D, T, sV, r, mu):
    d1 = (np.log(V0 / D) + (r + sV**2 / 2) * T) / (sV * np.sqrt(T)); d2 = d1 - sV * np.sqrt(T)
    E = V0 * Phi(d1) - D * np.exp(-r * T) * Phi(d2)              # equity = call on the assets
    B = V0 - E                                                    # debt = assets - equity = riskless bond - put
    DD = (np.log(V0 / D) + (mu - sV**2 / 2) * T) / (sV * np.sqrt(T))
    return E, B, d1, d2, DD

E, B, d1, d2, DD = merton(V0, D, T, sV, r, mu)
put = D * np.exp(-r * T) * Phi(-d2) - V0 * Phi(-d1)
print(f"equity {E:.4f}; debt {B:.4f}; riskless bond minus put {D*np.exp(-r*T) - put:.4f}  (should equal the debt)")
print(f"distance to default (real-world drift {mu:.0%}) {DD:.4f};  PD = Phi(-DD) = {Phi(-DD):.4%}")
print(f"risk-neutral PD = Phi(-d2) = {Phi(-d2):.4%}   (higher: the drift is r = {r:.0%}, not mu)")

# Monte Carlo of the asset value at T
rng = np.random.default_rng(12)
Z = rng.standard_normal(2_000_000)
VT = V0 * np.exp((mu - sV**2 / 2) * T + sV * np.sqrt(T) * Z)
pd_mc = (VT < D).mean(); se = np.sqrt(pd_mc * (1 - pd_mc) / len(Z))
print(f"Monte Carlo P(V_T < D) = {pd_mc:.4%} +/- {se:.4%}   vs formula {Phi(-DD):.4%}")
VTq = V0 * np.exp((r - sV**2 / 2) * T + sV * np.sqrt(T) * Z)
payoff = np.minimum(VTq, D)                                      # bondholders get D or the whole firm
print(f"Monte Carlo debt value E_Q[min(V_T, D)] e^(-rT) = {np.exp(-r*T)*payoff.mean():.4f}   vs formula {B:.4f}")
LGD_mc = (1 - VTq[VTq < D] / D).mean()
print(f"loss given default is not fixed in Merton: average {LGD_mc:.1%} of face, conditional on default (risk-neutral)")

# Credit spread and its term structure
ys = -np.log(B / D) / T
print(f"\nyield on the debt {ys:.4%}; credit spread {1e4*(ys - r):.1f} bp")
print("Merton spread term structure (same firm, varying maturity, face D):")
for TT in (0.05, 0.25, 0.5, 1, 2, 5, 10):
    _, BB, _, _, _ = merton(V0, D, TT, sV, r, mu)
    print(f"   T = {TT:5.2f} y: spread {1e4*(-np.log(BB/D)/TT - r):7.1f} bp")
print("   short-dated spreads go to zero: a diffusion cannot jump to default overnight (real short spreads don't)")

# First-passage (Black-Cox style): default the first time assets touch D, not only at T
nu, b = mu - sV**2 / 2, np.log(D / V0)
fp = Phi((b - nu * T) / (sV * np.sqrt(T))) + np.exp(2 * nu * b / sV**2) * Phi((b + nu * T) / (sV * np.sqrt(T)))
steps, paths = 252, 40_000
inc = (mu - sV**2 / 2) / steps + sV / np.sqrt(steps) * rng.standard_normal((paths, steps))
hit = (np.cumsum(inc, axis=1).min(axis=1) < b).mean()
print(f"\nfirst-passage PD (barrier D, continuous) {fp:.4%}; daily-monitored simulation {hit:.4%}"
      f" (a little lower: daily checks miss intraday crossings); terminal-only PD {Phi(-DD):.4%}")'''

CELLS["rk3b"] = r'''import numpy as np
from statistics import NormalDist
N = NormalDist(); Phi, phi = N.cdf, N.pdf
# KMV-style calibration: you see the equity value E and equity volatility sE, not the assets.
# Solve the two Merton equations for the asset value V and asset volatility sV:
#   E = V Phi(d1) - D e^{-rT} Phi(d2)        and        sE E = Phi(d1) sV V   (Ito's lemma: dE/dV = Phi(d1))
def call(V, D, T, s, r):
    d1 = (np.log(V / D) + (r + s * s / 2) * T) / (s * np.sqrt(T)); d2 = d1 - s * np.sqrt(T)
    return V * Phi(d1) - D * np.exp(-r * T) * Phi(d2), d1, d2

D, T, r = 70.0, 1.0, 0.04
V_true, s_true = 100.0, 0.25                                   # the unobserved truth
E_obs, d1, _ = call(V_true, D, T, s_true, r)
sE_obs = Phi(d1) * s_true * V_true / E_obs
print(f"observed: equity {E_obs:.4f}, equity vol {sE_obs:.4%}  (assets 100, asset vol 25%)")
print(f"leverage multiplies volatility: sE / sV = Phi(d1) V / E = {sE_obs/s_true:.3f}")

# Newton's method in two unknowns (Numerical methods lesson 5), Jacobian by finite differences
def F(x):
    V, s = x; E, d1, _ = call(V, D, T, s, r)
    return np.array([E - E_obs, Phi(d1) * s * V - sE_obs * E_obs])
x = np.array([E_obs + D * np.exp(-r * T), sE_obs * E_obs / (E_obs + D)])   # naive start: V = E + debt, sV = sE E / V
for it in range(30):
    f = F(x); J = np.empty((2, 2)); h = np.array([1e-6 * x[0], 1e-7])
    for j in range(2):
        e = np.zeros(2); e[j] = h[j]; J[:, j] = (F(x + e) - f) / h[j]
    step = np.linalg.solve(J, -f); x = x + step
    if np.abs(step).max() < 1e-12: break
print(f"Newton recovers V = {x[0]:.6f}, sV = {x[1]:.6%} in {it+1} iterations; residual {np.abs(F(x)).max():.1e}")
DD_q = (np.log(x[0] / D) + (r - x[1]**2 / 2) * T) / (x[1] * np.sqrt(T))
print(f"risk-neutral distance to default {DD_q:.4f}, PD {Phi(-DD_q):.4%}")

# A shock: equity falls 30% and equity vol rises to 1.5x. What happens to the distance to default?
E2, sE2 = 0.7 * E_obs, 1.5 * sE_obs
def F2(x):
    V, s = x; E, d1, _ = call(V, D, T, s, r)
    return np.array([E - E2, Phi(d1) * s * V - sE2 * E2])
y = x.copy()
for it in range(50):
    f = F2(y); J = np.empty((2, 2)); h = np.array([1e-6 * y[0], 1e-7])
    for j in range(2):
        e = np.zeros(2); e[j] = h[j]; J[:, j] = (F2(y + e) - f) / h[j]
    y = y + np.linalg.solve(J, -f)
DD2 = (np.log(y[0] / D) + (r - y[1]**2 / 2) * T) / (y[1] * np.sqrt(T))
print(f"after the shock: V = {y[0]:.3f}, sV = {y[1]:.2%}, DD {DD_q:.2f} -> {DD2:.2f}, PD {Phi(-DD_q):.3%} -> {Phi(-DD2):.3%}")
print("a 30% equity fall with higher vol multiplies the default probability many times: the PD is convex in DD")

# Real-world vs risk-neutral PD: the gap is the market price of asset risk
lam = 0.3                                                       # Sharpe ratio of the assets
mu = r + lam * x[1]
DD_p = (np.log(x[0] / D) + (mu - x[1]**2 / 2) * T) / (x[1] * np.sqrt(T))
print(f"\nwith an asset Sharpe ratio of {lam}: real-world PD {Phi(-DD_p):.4%} vs risk-neutral {Phi(-DD_q):.4%}; "
      f"identity Phi^-1(PD_Q) = Phi^-1(PD_P) + Sharpe*sqrt(T): {N.inv_cdf(Phi(-DD_q)):.4f} = {N.inv_cdf(Phi(-DD_p)) + lam*np.sqrt(T):.4f}")'''

CELLS["rk3c"] = r'''import numpy as np
# Reduced-form credit: default is the first jump of a Poisson process with hazard rate lambda(t).
# Survival Q(t) = exp(-int_0^t lambda). A CDS buyer pays a spread s quarterly until default or maturity,
# and receives (1 - R) at default.
r, R = 0.04, 0.40
dt = 1 / 1460                                                   # four steps a day for the integrals
def legs(haz_fn, T, freq=4):
    t = np.arange(dt, T + dt / 2, dt)
    lam = haz_fn(t)
    Q = np.exp(-np.cumsum(lam) * dt); Qprev = np.r_[1.0, Q[:-1]]
    Dfac = np.exp(-r * t)
    dPD = Qprev - Q                                             # probability of default in each small step
    protection = (1 - R) * np.sum(Dfac * dPD)
    pay = np.arange(1, int(round(T * freq)) + 1) / freq
    Qp = np.exp(-np.interp(pay, t, np.cumsum(lam) * dt))
    annuity = np.sum(np.exp(-r * pay) * Qp / freq)              # premiums paid on schedule
    accrued = np.sum(Dfac * dPD * (t - np.floor(t * freq - 1e-9) / freq))   # premium accrued up to the default time
    return protection, annuity + accrued, Q, t

lam0 = 0.02
for T in (1, 5, 10):
    prot, rpv01, _, _ = legs(lambda t: np.full_like(t, lam0), T)
    print(f"flat hazard {lam0:.0%}, R = {R:.0%}, {T:2d}y CDS: par spread {1e4*prot/rpv01:7.2f} bp;  "
          f"credit triangle lambda(1-R) = {1e4*lam0*(1-R):.0f} bp;  risky annuity {rpv01:.4f}")
print("about 0.5% above the triangle: quarterly premiums arrive up to a quarter late, so the annuity is discounted a little more."
      "\nwith a continuously paid premium the triangle is exact: both legs are multiples of the integral of D(t) Q(t)")

# Monte Carlo check of the 5y legs: draw default times
rng = np.random.default_rng(5); T = 5
tau = rng.exponential(1 / lam0, 1_000_000)
prot_mc = ((1 - R) * np.exp(-r * tau) * (tau < T)).mean()
pay = np.arange(1, 21) / 4
prem_mc = (np.exp(-r * pay)[None, :] * 0.25 * (tau[:, None] > pay[None, :])).sum(1)
last = np.floor(np.minimum(tau, T) * 4) / 4
prem_mc = (prem_mc + np.where(tau < T, np.exp(-r * tau) * (tau - last), 0)).mean()
prot, rpv01, _, _ = legs(lambda t: np.full_like(t, lam0), T)
print(f"\nMonte Carlo, 1,000,000 default times: protection {prot_mc:.5f} (formula {prot:.5f}), "
      f"risky annuity {prem_mc:.4f} (formula {rpv01:.4f}), spread {1e4*prot_mc/prem_mc:.2f} bp")
print(f"standard error of the protection estimate {((1 - R) * np.exp(-r * tau) * (tau < T)).std()/1000:.5f}")
print(f"5y survival {np.exp(-lam0*5):.4f}; simulated {(tau > 5).mean():.4f}")

# Bootstrapping a piecewise-constant hazard curve from a term structure of par spreads
mats = np.array([1, 3, 5, 7, 10]); spreads = np.array([100, 150, 200, 220, 240]) / 1e4
hz = []
def curve(h):
    knots = mats[:len(h)]
    return lambda t: np.array(h)[np.minimum(np.searchsorted(knots, t, side="left"), len(h) - 1)]
for k, (Tm, s) in enumerate(zip(mats, spreads)):
    lo, hi = 1e-6, 1.0
    for _ in range(60):                                         # bisection: the par spread rises with the hazard
        mid = (lo + hi) / 2
        prot, rpv01, _, _ = legs(curve(hz + [mid]), Tm)
        lo, hi = (mid, hi) if prot / rpv01 < s else (lo, mid)
    hz.append((lo + hi) / 2)
print("\nbootstrapped hazards (piecewise constant between maturities):")
prev = 0
for Tm, s, h in zip(mats, spreads, hz):
    prot, rpv01, Q, t = legs(curve(hz), Tm)
    print(f"   {prev:2d}y to {Tm:2d}y: lambda {h:.4%}  (s/(1-R) for this tenor {s/(1-R):.4%});  "
          f"reprices {1e4*s:.0f} bp as {1e4*prot/rpv01:.3f} bp;  survival to {Tm}y {Q[-1]:.4f}")
    prev = Tm
print("later hazards exceed s/(1-R): the 10y spread is an average, so the forward hazard must be higher")

# Standard contracts trade with a fixed coupon and an upfront payment
c = 0.01; prot, rpv01, _, _ = legs(curve(hz), 5)
print(f"\n5y CDS with a standard 100 bp coupon: upfront = protection - coupon x annuity = {prot - c*rpv01:.4%} of notional"
      f" (approximately (s - c) x annuity = {(0.02-c)*rpv01:.4%})")'''
CELLS["rk4a"] = r'''import numpy as np
from math import lgamma, exp, log, sqrt, pi, asin
# Same correlation, different copulas: Gaussian vs Student t (nu = 4), rho = 0.5.
rng = np.random.default_rng(21)
n, rho, nu = 2_000_000, 0.5, 4
Z = rng.standard_normal((n, 2)); Z[:, 1] = rho * Z[:, 0] + sqrt(1 - rho**2) * Z[:, 1]
W = rng.chisquare(nu, n) / nu
T = Z / np.sqrt(W)[:, None]                                    # one shared chi-square: that is what makes the t copula

# Tail dependence lambda(q) = P(U2 > q | U1 > q). Copulas are invariant to monotone transforms of the margins,
# so use empirical quantiles of the raw draws instead of converting to uniforms.
def upper_tail_dep(X, q):
    a, b = np.quantile(X[:, 0], q), np.quantile(X[:, 1], q)
    big = X[:, 0] > a
    return (X[big, 1] > b).mean()

# t-copula limit: lambda = 2 t_{nu+1}( -sqrt((nu+1)(1-rho)/(1+rho)) ), t CDF via the incomplete beta
def betacf(a, b, x):
    qab, qap, qam = a + b, a + 1, a - 1; c, d = 1.0, 1 - qab * x / qap; d = 1 / d; h = d
    for m in range(1, 300):
        m2 = 2 * m; aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 / (1 + aa * d); c = 1 + aa / c; h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 / (1 + aa * d); c = 1 + aa / c; de = d * c; h *= de
        if abs(de - 1) < 1e-14: break
    return h
def betai(a, b, x):
    bt = exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * log(x) + b * log(1 - x))
    return bt * betacf(a, b, x) / a if x < (a + 1) / (a + b + 2) else 1 - bt * betacf(b, a, 1 - x) / b
def t_cdf(x, v):
    tail = 0.5 * betai(v / 2, 0.5, v / (v + x * x)); return 1 - tail if x > 0 else tail
lam_t = 2 * t_cdf(-sqrt((nu + 1) * (1 - rho) / (1 + rho)), nu + 1)

print(f"{'q':>7} {'Gaussian':>10} {'t, nu=4':>10}   P(both beyond q) Gaussian vs t")
for q in (0.9, 0.99, 0.999, 0.9999):
    g, t = upper_tail_dep(Z, q), upper_tail_dep(T, q)
    print(f"{q:7.4f} {g:10.4f} {t:10.4f}   ratio of joint-extreme probabilities t/Gaussian = {t/g:5.2f}")
print(f"limits as q -> 1: Gaussian 0 (for any rho < 1); t copula 2 t_5(-sqrt(5 x 0.5 / 1.5)) = {lam_t:.4f}")

# Same rank correlation: Kendall's tau is (2/pi) arcsin(rho) for every elliptical copula
def kendall(X, m=4000):
    x, y = X[:m, 0], X[:m, 1]
    s = np.sign(x[:, None] - x[None, :]) * np.sign(y[:, None] - y[None, :])
    return s[np.triu_indices(m, 1)].mean()
print(f"\nKendall's tau from 4,000 pairs (sampling error about 0.01): Gaussian {kendall(Z):.3f}, t {kendall(T):.3f}, "
      f"theory (2/pi) arcsin(0.5) = {2/pi*asin(rho):.3f}")
print("so the two copulas agree on every usual dependence number, and disagree by a factor of several in the joint tail")'''

CELLS["rk4b"] = r'''import numpy as np
from statistics import NormalDist
N01 = NormalDist(); Phi, iPhi = N01.cdf, N01.inv_cdf
# Vasicek (2002) one-factor model: name i defaults if sqrt(rho) M + sqrt(1-rho) e_i < Phi^-1(p).
p, rho, names, scen = 0.02, 0.20, 1000, 50_000
rng = np.random.default_rng(8)
M = rng.standard_normal(scen)
pM = np.array([Phi((iPhi(p) - np.sqrt(rho) * m) / np.sqrt(1 - rho)) for m in M])   # default rate given the factor
x = rng.binomial(names, pM) / names                               # simulated default fraction of 1,000 names

def vas_q(a, p=p, rho=rho):                                       # large-portfolio quantile of the default rate
    return Phi((iPhi(p) + np.sqrt(rho) * iPhi(a)) / np.sqrt(1 - rho))
def vas_cdf(y, p=p, rho=rho):
    return Phi((np.sqrt(1 - rho) * iPhi(y) - iPhi(p)) / np.sqrt(rho))

grid = np.linspace(-8, 8, 4001); w = np.exp(-grid**2 / 2) / np.sqrt(2 * np.pi) * (grid[1] - grid[0])
pg = np.array([Phi((iPhi(p) - np.sqrt(rho) * m) / np.sqrt(1 - rho)) for m in grid])
print(f"mean default rate: simulated {x.mean():.5f}, theory p = {p}")
print(f"sd of default rate: simulated {x.std():.5f}; large portfolio (quadrature) {np.sqrt((w*pg**2).sum()-p**2):.5f}; "
      f"plus binomial noise for 1,000 names {np.sqrt((w*pg**2).sum()-p**2 + (w*pg*(1-pg)).sum()/names):.5f}")
print(f"{'quantile':>9} {'simulated, 1,000 names':>23} {'Vasicek limit (infinitely many names)':>38}")
for a in (0.5, 0.9, 0.99, 0.999):
    print(f"{a:9.3f} {np.quantile(x, a):23.4f} {vas_q(a):38.4f}")
print("the 1,000-name quantiles sit a little above the limit: idiosyncratic luck adds variance, and the 99.9% point rests on 50 scenarios")
print(f"P(default rate > 10%): simulated {(x > 0.10).mean():.4f}, Vasicek {1 - vas_cdf(0.10):.4f}")
print(f"with independent defaults (rho = 0), the 99.9% quantile for 1,000 names would be about "
      f"{(p + 3.09*np.sqrt(p*(1-p)/names)):.4f}")

# Basel IRB capital for a corporate loan uses exactly this formula, with a correlation that falls as PD rises
def irb_rho(pd): k = (1 - np.exp(-50 * pd)) / (1 - np.exp(-50)); return 0.12 * k + 0.24 * (1 - k)
for pd in (0.001, 0.01, 0.02, 0.05):
    R = irb_rho(pd); K = 0.45 * (vas_q(0.999, pd, R) - pd)           # LGD 45%, one-year maturity
    print(f"IRB: PD {pd:5.1%}  correlation {R:.3f}  99.9% conditional PD {vas_q(0.999, pd, R):.4f}  capital {K:.2%} of exposure")

# Why it mattered in 2008: tranche expected losses move in opposite directions as correlation rises
LGD = 0.6
def tranche_el(a, d, rho_):
    pg_ = np.array([Phi((iPhi(p) - np.sqrt(rho_) * m) / np.sqrt(1 - rho_)) for m in grid])
    L = LGD * pg_                                                  # portfolio loss given the factor (large pool)
    return (w * (np.clip(L - a, 0, d - a) / (d - a))).sum()
print("\nexpected loss of each tranche, as a share of its size (pool PD 2%, LGD 60%, pool EL 1.2%)")
print(f"{'rho':>5} {'0-3%':>8} {'3-7%':>8} {'7-15%':>8} {'15-100%':>9}")
for r_ in (0.05, 0.2, 0.4, 0.7):
    print(f"{r_:5.2f} " + " ".join(f"{tranche_el(a, d, r_):8.4%}" for a, d in ((0, .03), (.03, .07), (.07, .15), (.15, 1.0))))
print("equity loses value as correlation falls; the senior tranches look riskless at low correlation and are not")'''

CELLS["rk4c"] = r'''import numpy as np
from statistics import NormalDist
N01 = NormalDist()
# CVA for an at-the-money 5-year payer swap (pay fixed, receive floating), notional 1.
# Simple exposure model: the par swap rate moves like Brownian motion with normal vol sig.
# Value at t: V(t) = (S(t) - K) A(t), with A(t) the annuity of the remaining annual payments.
T, sig, r, K = 5.0, 0.01, 0.05, 0.05
pay = np.arange(1, 6)
def annuity(t):
    return np.array([np.sum(np.exp(-r * (pay[pay > tt] - tt))) for tt in np.atleast_1d(t)])
grid = np.linspace(0, T, 61)[1:]                                   # monthly
A = annuity(grid)

rng = np.random.default_rng(31)
n = 100_000
dW = rng.standard_normal((n, len(grid))) * np.sqrt(grid[0])
S = K + sig * np.cumsum(dW, axis=1)
V = (S - K) * A[None, :]
EE = np.maximum(V, 0).mean(0); PFE = np.quantile(V, 0.975, axis=0)
EE_th = A * sig * np.sqrt(grid) / np.sqrt(2 * np.pi)               # E[max(X,0)] = sd / sqrt(2 pi) for X ~ N(0, sd^2)
k = np.argmax(EE)
print(f"expected exposure peaks at t = {grid[k]:.2f}y: simulated {EE[k]:.5f}, formula {EE_th[k]:.5f}  (shape A(t) sqrt(t): rises, then amortises)")
for tt in (0.5, 1.5, 2.5, 3.5, 4.5):
    j = np.argmin(abs(grid - tt))
    print(f"   t = {grid[j]:.2f}: EE {EE[j]:.5f} (formula {EE_th[j]:.5f})   PFE 97.5% {PFE[j]:.5f} (formula {1.96*np.sqrt(np.pi*2)*EE_th[j]:.5f})")

# Counterparty: 5y CDS 150 bp, recovery 40% -> flat hazard 2.5%
R, s = 0.40, 0.015
lam = s / (1 - R)
Q = np.exp(-lam * np.r_[0, grid]); dPD = Q[:-1] - Q[1:]
D = np.exp(-r * grid)
cva = (1 - R) * np.sum(D * EE * dPD)
cva_th = (1 - R) * np.sum(D * EE_th * dPD)
print(f"\nCVA = (1-R) sum D(t) EE(t) dPD(t) = {cva*1e4:.2f} bp of notional (formula EE: {cva_th*1e4:.2f} bp)")
print(f"   as a running spread over the swap's annuity: {cva/annuity(0)[0]*1e4:.2f} bp a year")
print(f"   rule of thumb CVA ~ s x average discounted EE x T: {s*np.mean(D*EE)*T*1e4:.2f} bp")

# Monte Carlo with default times: independent of the rates (no wrong-way risk), then correlated with them
def cva_mc(beta, m=50_000):
    z = (S[:, -1] - K) / (sig * np.sqrt(T))                        # standardised final rate move of each path
    Y = beta * z + np.sqrt(1 - beta**2) * rng.standard_normal(n)
    U = np.array([N01.cdf(y) for y in Y[:m]])                     # high Y -> U near 1 -> -log U small -> early default
    tau = -np.log(U) / lam
    idx = np.minimum((tau / grid[0]).astype(int), len(grid) - 1)
    hit = tau < T
    loss = np.zeros(m)
    loss[hit] = (1 - R) * np.exp(-r * tau[hit]) * np.maximum(V[:m][hit, idx[hit]], 0)
    return loss.mean(), loss.std() / np.sqrt(m)
for beta, lab in ((0.0, "independent"), (0.5, "wrong-way: default likelier when rates rise"), (-0.5, "right-way")):
    c, se = cva_mc(beta)
    print(f"Monte Carlo CVA, {lab:44s}: {c*1e4:6.2f} bp (se {se*1e4:.2f})")
print("for a payer swap the bank is owed money when rates rise; if the counterparty is likelier to fail then, CVA grows")'''
