CELLS = {}
CELLS["st1a"] = r'''import numpy as np
rng = np.random.default_rng(101)
# MLE of a normal variance divides by n, so it is biased by the factor (n-1)/n
n, reps, sigma2 = 10, 200_000, 4.0
x = rng.normal(0.0, np.sqrt(sigma2), size=(reps, n))
mle = x.var(axis=1, ddof=0)              # sum (x - xbar)^2 / n
unb = x.var(axis=1, ddof=1)              # sum (x - xbar)^2 / (n - 1)
for name, est in [("MLE  (divide by n)  ", mle), ("unbiased (n - 1)    ", unb)]:
    bias = est.mean() - sigma2
    print(f"{name} mean {est.mean():.3f}  bias {bias:+.3f}  variance {est.var():.3f}  MSE {np.mean((est - sigma2)**2):.3f}")
print(f"theory: MLE bias -sigma^2/n = {-sigma2/n:+.3f};  MSE(MLE) = (2n-1)sigma^4/n^2 = {(2*n-1)*sigma2**2/n**2:.3f};"
      f"  MSE(unbiased) = 2sigma^4/(n-1) = {2*sigma2**2/(n-1):.3f}")

# Poisson: the MLE is the sample mean and it attains the Cramer-Rao bound lambda/n
lam, n = 3.0, 50
lam_hat = rng.poisson(lam, size=(reps, n)).mean(axis=1)
print(f"\nPoisson lambda={lam}, n={n}: Var(lambda_hat) simulated {lam_hat.var():.4f}   CRLB lambda/n = {lam/n:.4f}")

# Bernoulli: Fisher information 1/(p(1-p)); the MLE p_hat has variance p(1-p)/n
p, n = 0.53, 400
p_hat = rng.binomial(n, p, size=reps) / n
print(f"Bernoulli p={p}, n={n}: SD(p_hat) simulated {p_hat.std():.4f}   sqrt(p(1-p)/n) = {np.sqrt(p*(1-p)/n):.4f}")'''
CELLS["st1b"] = r'''import numpy as np
from math import lgamma, log, pi
rng = np.random.default_rng(102)
# Daily returns with fat tails: Student-t with nu = 4, scale 1%, location 0.05%
nu_true, mu_true, s_true, n = 4.0, 0.0005, 0.01, 2500
r = mu_true + s_true * rng.standard_t(nu_true, n)

def loglik(mu, s, nu, x):
    z = (x - mu) / s
    return np.sum(lgamma((nu + 1) / 2) - lgamma(nu / 2) - 0.5 * log(nu * pi) - np.log(s)
                  - (nu + 1) / 2 * np.log1p(z * z / nu))

def fit_given_nu(x, nu, iters=200):
    # EM for location and scale: each point gets weight (nu+1)/(nu+z^2), so outliers count less
    mu, s = np.median(x), x.std()
    for _ in range(iters):
        z2 = ((x - mu) / s) ** 2
        w = (nu + 1) / (nu + z2)
        mu = np.sum(w * x) / np.sum(w)
        s = np.sqrt(np.sum(w * (x - mu) ** 2) / len(x))
    return mu, s

grid = np.arange(2.2, 12.01, 0.1)
prof = []
for nu in grid:
    mu, s = fit_given_nu(r, nu)
    prof.append(loglik(mu, s, nu, r))
prof = np.array(prof)
k = int(np.argmax(prof))
nu_hat = grid[k]
mu_hat, s_hat = fit_given_nu(r, nu_hat)
# curvature of the profile log-likelihood gives a standard error for nu
h = 0.1
curv = (prof[k + 1] - 2 * prof[k] + prof[k - 1]) / h**2
print(f"MLE: nu {nu_hat:.1f}   location {mu_hat*100:.4f}%   scale {s_hat*100:.4f}%   (true 4, 0.0500%, 1.0000%)")
print(f"SE(nu) from curvature of the profile likelihood: {1/np.sqrt(-curv):.2f}")
print(f"likelihood-ratio 95% interval for nu: {grid[prof >= prof[k] - 1.92].min():.1f} to {grid[prof >= prof[k] - 1.92].max():.1f}")
gauss_ll = np.sum(-0.5 * np.log(2 * pi * r.var()) - (r - r.mean())**2 / (2 * r.var()))
print(f"log-likelihood: Student-t {prof[k]:.1f}   normal {gauss_ll:.1f}   (difference {prof[k]-gauss_ll:.1f} for 1 extra parameter)")
print(f"sample excess kurtosis {np.mean(((r - r.mean())/r.std())**4) - 3:.2f}   (t4 has infinite kurtosis, so this number is unstable)")'''
CELLS["st1c"] = r'''import numpy as np
rng = np.random.default_rng(103)
# Mean vs median as estimators of the centre: which is more efficient depends on the tails
n, reps = 100, 20_000
for name, draw, crlb in [("normal", lambda: rng.standard_normal((reps, n)), 1.0),
                         ("Student-t(3)", lambda: rng.standard_t(3, (reps, n)), 1.5)]:
    x = draw()
    vm = n * x.mean(axis=1).var()
    vmed = n * np.median(x, axis=1).var()
    print(f"{name:>13}:  n*Var(mean) {vm:.3f}   n*Var(median) {vmed:.3f}   Cramer-Rao bound {crlb:.3f}")
print("theory, normal: mean 1, median pi/2 = 1.571;  t(3): mean 3, median 1/(4 f(0)^2) = 1.850")'''

CELLS["st2a"] = r'''import numpy as np
from statistics import NormalDist
rng = np.random.default_rng(201)
z = NormalDist().inv_cdf(0.975)
t_crit = {10: 2.262, 30: 2.045, 250: 1.970}      # t quantiles with n - 1 degrees of freedom
reps = 50_000
print("coverage of the nominal 95% t-interval for the mean")
for n in [10, 30, 250]:
    for name, draw, mu in [("normal", lambda: rng.standard_normal((reps, n)), 0.0),
                           ("lognormal (skewed)", lambda: rng.lognormal(0, 1, (reps, n)), np.exp(0.5))]:
        x = draw()
        m, se = x.mean(axis=1), x.std(axis=1, ddof=1) / np.sqrt(n)
        cov = np.mean(np.abs(m - mu) <= t_crit[n] * se)
        print(f"  n={n:>3}  {name:<19} {cov:.3f}")

# Delta method: annualised volatility from n daily returns, sigma_hat has SE about sigma/sqrt(2n)
n, sigma = 250, 0.012
x = rng.normal(0, sigma, (reps, n))
s = x.std(axis=1, ddof=1)
se = s / np.sqrt(2 * n)
cov = np.mean(np.abs(s - sigma) <= z * se)
print(f"\nvolatility from {n} normal days: SD(sigma_hat) simulated {s.std()*np.sqrt(252)*100:.3f}%  "
      f"delta method {sigma/np.sqrt(2*n)*np.sqrt(252)*100:.3f}% (annualised)   coverage {cov:.3f}")
xt = rng.standard_t(4, (reps, n)) * sigma / np.sqrt(2)      # same variance, fat tails (t4)
st = xt.std(axis=1, ddof=1)
print(f"same with t(4) returns: SD(sigma_hat) simulated {st.std()*np.sqrt(252)*100:.3f}%   "
      f"normal-theory interval covers only {np.mean(np.abs(st - sigma) <= z * st/np.sqrt(2*n)):.3f}")'''
CELLS["st2b"] = r'''import numpy as np
rng = np.random.default_rng(202)
# AR(1) daily returns: r_t = phi r_{t-1} + e_t. The iid bootstrap ignores the dependence.
phi, n, B = 0.3, 500, 2000
def ar1(n):
    e = rng.normal(0, 1, n + 100)
    r = np.empty_like(e); r[0] = e[0]
    for t in range(1, len(e)):
        r[t] = phi * r[t - 1] + e[t]
    return r[100:]

r = ar1(n)
true_se = np.sqrt(1 / (1 - phi**2) * (1 + phi) / (1 - phi) / n)    # long-run variance / n
iid = np.array([rng.choice(r, n).mean() for _ in range(B)])
def block_boot(x, L):
    k = int(np.ceil(len(x) / L))
    starts = rng.integers(0, len(x) - L + 1, size=(B, k))
    idx = (starts[:, :, None] + np.arange(L)).reshape(B, -1)[:, :len(x)]
    return x[idx].mean(axis=1)
print(f"true SE of the mean (theory)      {true_se:.4f}")
print(f"naive formula s/sqrt(n)           {r.std(ddof=1)/np.sqrt(n):.4f}")
print(f"iid bootstrap SE                  {iid.std():.4f}")
for L in [5, 10, 25]:
    print(f"moving-block bootstrap, L = {L:>2}    {block_boot(r, L).std():.4f}")
mc = np.array([ar1(n).mean() for _ in range(2000)])
print(f"Monte Carlo SE over 2,000 fresh paths {mc.std():.4f}")'''
CELLS["st2c"] = r'''import numpy as np
from statistics import NormalDist
rng = np.random.default_rng(203)
# Coverage of three 95% intervals for a Sharpe ratio, 3 years of daily returns, fat tails
n, reps, B = 756, 400, 400
mu, sd = 0.0004, 0.01                            # true daily Sharpe 0.04 (about 0.63 a year)
sr_true = mu / sd
z = NormalDist().inv_cdf(0.975)
hit = {"delta, normal": 0, "delta, skew+kurt": 0, "bootstrap percentile": 0}
for _ in range(reps):
    x = mu + sd * rng.standard_t(5, n) / np.sqrt(5 / 3)    # t5 scaled to sd
    m, s = x.mean(), x.std(ddof=1)
    sr = m / s
    g3 = np.mean(((x - m) / s) ** 3); g4 = np.mean(((x - m) / s) ** 4)
    se1 = np.sqrt((1 + sr**2 / 2) / n)
    se2 = np.sqrt((1 - g3 * sr + (g4 - 1) / 4 * sr**2) / n)    # Mertens (2002)
    bs = x[rng.integers(0, n, (B, n))]
    bsr = bs.mean(axis=1) / bs.std(axis=1, ddof=1)
    lo, hi = np.percentile(bsr, [2.5, 97.5])
    hit["delta, normal"] += abs(sr - sr_true) <= z * se1
    hit["delta, skew+kurt"] += abs(sr - sr_true) <= z * se2
    hit["bootstrap percentile"] += lo <= sr_true <= hi
for k, v in hit.items():
    print(f"{k:<22} coverage {v/reps:.3f}")
print(f"annual Sharpe {sr_true*np.sqrt(252):.2f}; one SE of the annual Sharpe is about {np.sqrt(252/n):.2f} after {n//252} years")'''

CELLS["st3a"] = r'''import numpy as np
from statistics import NormalDist
N = NormalDist()
rng = np.random.default_rng(301)
# The t-statistic of mean daily returns is about (annual Sharpe) x sqrt(years)
for sr in [0.5, 1.0, 2.0]:
    yrs = ((N.inv_cdf(0.975) + N.inv_cdf(0.80)) / sr) ** 2
    print(f"annual Sharpe {sr}: about {yrs:.1f} years for 80% power at 5% (two-sided)")

# Simulate power: true annual Sharpe 1.0, 5 years of daily data, many backtests
sr, yrs, reps = 1.0, 5, 20_000
n = 252 * yrs
x = rng.normal(sr / np.sqrt(252) * 0.01, 0.01, (reps, n))
t = x.mean(axis=1) / (x.std(axis=1, ddof=1) / np.sqrt(n))
print(f"\nSharpe 1.0 over {yrs} years: mean t-stat {t.mean():.2f} (theory {sr*np.sqrt(yrs):.2f})")
print(f"power at |t| > 1.96: simulated {np.mean(np.abs(t) > 1.96):.3f}   theory {1 - N.cdf(1.96 - sr*np.sqrt(yrs)) + N.cdf(-1.96 - sr*np.sqrt(yrs)):.3f}")
# Under the null the p-value is uniform: a 'significant' result 5% of the time, whatever n is
x0 = rng.normal(0, 0.01, (reps, n))
t0 = x0.mean(axis=1) / (x0.std(axis=1, ddof=1) / np.sqrt(n))
p0 = 2 * (1 - np.vectorize(N.cdf)(np.abs(t0)))
print(f"null strategies: share with p < 0.05 = {np.mean(p0 < 0.05):.3f};  deciles of p: {np.round(np.quantile(p0, [.1,.5,.9]), 2)}")'''
CELLS["st3b"] = r'''import numpy as np
from statistics import NormalDist
N = NormalDist()
rng = np.random.default_rng(309)
# 1,000 candidate signals, 50 truly work (annual Sharpe 1.0), 950 are noise. 5 years each.
M, M1, yrs, q = 1000, 50, 5, 0.05
true = np.zeros(M, bool); true[:M1] = True
t = rng.standard_normal(M) + np.where(true, 1.0 * np.sqrt(yrs), 0.0)
p = np.array([2 * (1 - N.cdf(abs(v))) for v in t])

def report(name, rej):
    fd = np.sum(rej & ~true); td = np.sum(rej & true)
    fdp = fd / max(rej.sum(), 1)
    print(f"{name:<24} discoveries {rej.sum():>4}   true {td:>3}   false {fd:>3}   FDP {fdp:.2f}   power {td/M1:.2f}")

report("p < 0.05, no correction", p < 0.05)
report("Bonferroni p < 0.05/M", p < q / M)
order = np.argsort(p)
thr = q * np.arange(1, M + 1) / M
below = np.nonzero(p[order] <= thr)[0]
k = below.max() + 1 if len(below) else 0
bh = np.zeros(M, bool); bh[order[:k]] = True
report("Benjamini-Hochberg q=5%", bh)
report("|t| > 3 (Harvey et al.)", np.abs(t) > 3)
print(f"\nBonferroni threshold as a t-stat: {N.inv_cdf(1 - q/(2*M)):.2f};  BH cut-off p-value {p[order][k-1]:.5f}")'''
CELLS["st3c"] = r'''import numpy as np
from statistics import NormalDist
N = NormalDist()
# Deflated Sharpe ratio (Bailey and Lopez de Prado, 2014)
def expected_max_sr(n_trials, var_sr):
    g = 0.5772156649
    return np.sqrt(var_sr) * ((1 - g) * N.inv_cdf(1 - 1 / n_trials) + g * N.inv_cdf(1 - 1 / (n_trials * np.e)))

def psr(sr, sr0, T, skew, kurt):
    # probability that the true Sharpe exceeds sr0, given T observations of non-normal returns
    return N.cdf((sr - sr0) * np.sqrt(T - 1) / np.sqrt(1 - skew * sr + (kurt - 1) / 4 * sr**2))

T = 5 * 252                      # five years of daily returns
sr_daily = 1.5 / np.sqrt(252)    # best backtest shows an annual Sharpe of 1.5
skew, kurt = -0.5, 6.0
var_sr = 1 / T                   # variance of Sharpe estimates across trials (daily units), if all are noise
for n_trials in [1, 10, 100, 1000]:
    sr0 = 0.0 if n_trials == 1 else expected_max_sr(n_trials, var_sr)
    print(f"trials {n_trials:>5}: noise benchmark {sr0*np.sqrt(252):.2f} annual   DSR = {psr(sr_daily, sr0, T, skew, kurt):.3f}")

# Check the benchmark by brute force: the best of 100 pure-noise strategies
rng = np.random.default_rng(303)
best = [ (lambda x: (x.mean(axis=1) / x.std(axis=1, ddof=1)).max())(rng.normal(0, 1, (100, T))) for _ in range(200)]
print(f"\nsimulated mean of the best of 100 noise Sharpes: {np.mean(best)*np.sqrt(252):.2f} annual   formula {expected_max_sr(100, var_sr)*np.sqrt(252):.2f}")'''

CELLS["st4a"] = r'''import numpy as np
rng = np.random.default_rng(401)
# OLS three ways, and the geometry: the fitted values are a projection
n = 500
X = np.column_stack([np.ones(n), rng.normal(0, 1, n), rng.normal(0, 1, n)])
beta = np.array([0.1, 0.8, -0.3])
y = X @ beta + rng.normal(0, 0.5, n)
b_normal = np.linalg.solve(X.T @ X, X.T @ y)
b_lstsq = np.linalg.lstsq(X, y, rcond=None)[0]
Q, R = np.linalg.qr(X)
b_qr = np.linalg.solve(R, Q.T @ y)
print("normal equations", np.round(b_normal, 4))
print("lstsq            ", np.round(b_lstsq, 4))
print("QR               ", np.round(b_qr, 4))
H = X @ np.linalg.solve(X.T @ X, X.T)            # hat matrix
e = y - H @ y
print(f"\nH idempotent: max|HH - H| = {np.abs(H @ H - H).max():.1e};  trace(H) = {np.trace(H):.2f} (= number of columns)")
print(f"residuals orthogonal to X: max|X'e| = {np.abs(X.T @ e).max():.1e}")
r2 = 1 - e @ e / np.sum((y - y.mean())**2)
print(f"R^2 = {r2:.3f};  squared correlation of y and y_hat = {np.corrcoef(y, H @ y)[0,1]**2:.3f}")
s2 = e @ e / (n - X.shape[1])
se = np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
print("standard errors  ", np.round(se, 4), "  theory about 0.5/sqrt(n) =", round(0.5/np.sqrt(n), 4))'''
CELLS["st4b"] = r'''import numpy as np
rng = np.random.default_rng(402)
# Beta of a stock on the market when the noise is bigger on big-market days
n, reps, beta = 500, 4000, 1.2
b_hat, se_ols, se_white, se_hc3 = [], [], [], []
for _ in range(reps):
    m = rng.standard_t(4, n) * 0.01 / np.sqrt(2)          # market returns, fat tails, 1% daily vol
    e = rng.normal(0, 1, n) * 0.01 * (0.3 + 60 * np.abs(m))  # idiosyncratic noise grows with |market move|
    y = beta * m + e
    X = np.column_stack([np.ones(n), m])
    XtXi = np.linalg.inv(X.T @ X)
    b = XtXi @ X.T @ y
    u = y - X @ b
    se_ols.append(np.sqrt(u @ u / (n - 2) * XtXi[1, 1]))
    meat = (X * u[:, None]**2).T @ X
    se_white.append(np.sqrt((XtXi @ meat @ XtXi)[1, 1]))
    lev = np.sum(X @ XtXi * X, axis=1)                    # leverage h_ii: big market days have high leverage
    meat3 = (X * (u / (1 - lev))[:, None]**2).T @ X
    se_hc3.append(np.sqrt((XtXi @ meat3 @ XtXi)[1, 1]))
    b_hat.append(b[1])
b_hat = np.array(b_hat)
print(f"mean beta_hat {b_hat.mean():.3f} (true {beta}): OLS is still unbiased")
print(f"true SD of beta_hat over {reps} samples   {b_hat.std():.4f}")
print(f"average classical OLS standard error     {np.mean(se_ols):.4f}")
print(f"average White (HC0) standard error       {np.mean(se_white):.4f}")
print(f"average HC3 standard error               {np.mean(se_hc3):.4f}")
for name, se in [("classical", se_ols), ("White HC0", se_white), ("HC3", se_hc3)]:
    print(f"rejection rate of the true beta at 5%, {name:<9}: {np.mean(np.abs((b_hat - beta) / np.array(se)) > 1.96):.3f}")'''
CELLS["st4c"] = r'''import numpy as np
rng = np.random.default_rng(403)
# Overlapping returns: regress the next 20-day return on a slow signal. There is NO predictability.
def newey_west_se(X, u, L):
    n = len(u)
    XtXi = np.linalg.inv(X.T @ X)
    Xu = X * u[:, None]
    S = Xu.T @ Xu
    for l in range(1, L + 1):
        w = 1 - l / (L + 1)                            # Bartlett weights keep S positive semidefinite
        G = Xu[l:].T @ Xu[:-l]
        S += w * (G + G.T)
    return np.sqrt(np.diag(XtXi @ S @ XtXi))

h, n, reps = 20, 2000, 500
rej_ols = rej_nw = 0
for _ in range(reps):
    r = rng.normal(0, 0.01, n + h)
    fwd = np.convolve(r, np.ones(h), "valid")[1:n + 1]     # sum of r[t+1 .. t+h]: overlapping labels
    s = np.zeros(n); s[0] = rng.normal()
    for t in range(1, n):                                   # persistent signal, AR(1) with phi 0.98
        s[t] = 0.98 * s[t - 1] + rng.normal() * np.sqrt(1 - 0.98**2)
    X = np.column_stack([np.ones(n), s])
    b = np.linalg.lstsq(X, fwd, rcond=None)[0]
    u = fwd - X @ b
    se_ols = np.sqrt(u @ u / (n - 2) * np.linalg.inv(X.T @ X)[1, 1])
    rej_ols += abs(b[1] / se_ols) > 1.96
    rej_nw += abs(b[1] / newey_west_se(X, u, 2 * h)[1]) > 1.96
print(f"false-positive rate at a nominal 5%:  classical OLS t-stat {rej_ols/reps:.3f}   Newey-West (L={2*h}) {rej_nw/reps:.3f}")'''

CELLS["st5a"] = r'''import numpy as np
rng = np.random.default_rng(501)
# Beta-binomial: a trader's hit rate. Prior Beta(a, b) says "most traders are near 50%".
a, b = 50, 50
for wins, n in [(14, 20), (70, 100), (560, 1000)]:
    post_a, post_b = a + wins, b + n - wins
    pm = post_a / (post_a + post_b)
    w = n / (n + a + b)                                    # weight on the data
    draws = rng.beta(post_a, post_b, 100_000)
    lo, hi = np.quantile(draws, [0.025, 0.975])
    print(f"{wins:>4}/{n:<5} raw {wins/n:.3f}   posterior mean {pm:.3f} = {w:.2f} x data + {1-w:.2f} x prior   95% credible {lo:.3f} to {hi:.3f}")

# Normal-normal: a fund's true alpha. Prior N(0, 2%^2); measured alpha 6% with SE 4%.
tau, se, xbar = 0.02, 0.04, 0.06
B = se**2 / (se**2 + tau**2)
print(f"\nshrinkage factor B = se^2/(se^2+tau^2) = {B:.2f};  posterior mean alpha {(1-B)*xbar*100:.2f}%   posterior SD {np.sqrt(1/(1/tau**2+1/se**2))*100:.2f}%")'''
CELLS["st5b"] = r'''import numpy as np
rng = np.random.default_rng(502)
# James-Stein on 50 stocks' mean returns. True annual means spread 3% around 8%; each estimate has SE 15%
p, reps = 50, 5000
tau, se, mu0 = 0.03, 0.15, 0.08
mse = {"raw sample means": 0.0, "James-Stein (to grand mean)": 0.0, "oracle Bayes (knows tau)": 0.0}
for _ in range(reps):
    theta = mu0 + tau * rng.standard_normal(p)
    x = theta + se * rng.standard_normal(p)
    xb = x.mean()
    S = np.sum((x - xb) ** 2)
    B_js = min(1.0, (p - 3) * se**2 / S)                 # positive-part James-Stein, shrink to the mean
    js = xb + (1 - B_js) * (x - xb)
    B = se**2 / (se**2 + tau**2)
    orc = mu0 + (1 - B) * (x - mu0)
    mse["raw sample means"] += np.mean((x - theta) ** 2)
    mse["James-Stein (to grand mean)"] += np.mean((js - theta) ** 2)
    mse["oracle Bayes (knows tau)"] += np.mean((orc - theta) ** 2)
for k, v in mse.items():
    print(f"{k:<30} RMSE {np.sqrt(v/reps)*100:.2f}%")
print(f"theory: raw {se*100:.2f}%   oracle sqrt(se^2 tau^2/(se^2+tau^2)) = {np.sqrt(se**2*tau**2/(se**2+tau**2))*100:.2f}%")'''
CELLS["st5c"] = r'''import numpy as np
# Black-Litterman with three assets: equity India, equity US, bonds
Sigma = np.array([[0.0400, 0.0180, 0.0020],
                  [0.0180, 0.0225, 0.0015],
                  [0.0020, 0.0015, 0.0025]])
w_mkt = np.array([0.3, 0.5, 0.2])
delta, tau = 2.5, 0.05
pi = delta * Sigma @ w_mkt                                 # implied equilibrium excess returns
print("equilibrium returns pi      ", np.round(pi * 100, 2), "%")
# One view: India outperforms the US by 3% a year, with view variance 0.02^2
P = np.array([[1.0, -1.0, 0.0]]); Q = np.array([0.03]); Omega = np.array([[0.02**2]])
A = np.linalg.inv(tau * Sigma)
post = np.linalg.solve(A + P.T @ np.linalg.inv(Omega) @ P, A @ pi + P.T @ np.linalg.inv(Omega) @ Q)
print("posterior returns           ", np.round(post * 100, 2), "%")
print(f"view spread: prior {(pi[0]-pi[1])*100:.2f}%, view 3.00%, posterior {(post[0]-post[1])*100:.2f}%")
w_post = np.linalg.solve(delta * Sigma, post)
print("market weights              ", np.round(w_mkt, 3))
print("weights from posterior mean ", np.round(w_post, 3), "  (only the two assets in the view move much)")
w_raw = np.linalg.solve(delta * Sigma, np.array([0.12, 0.06, 0.04]))
print("weights from raw guesses 12/6/4%", np.round(w_raw, 2), "  (what Markowitz does with noisy inputs)")'''

CELLS["st6a"] = r'''import numpy as np
rng = np.random.default_rng(601)
# Bias-variance: fit polynomials of rising degree to a smooth curve plus noise
n, sig = 60, 0.3
f = lambda x: np.sin(2 * x)
x = np.sort(rng.uniform(-2, 2, n)); y = f(x) + sig * rng.normal(size=n)
xt = rng.uniform(-2, 2, 5000); yt = f(xt) + sig * rng.normal(size=5000)
def design(x, d): return np.vander(x / 2, d + 1, increasing=True)
folds = rng.permutation(n) % 5
print(" deg   train MSE   test MSE   5-fold CV    AIC      BIC")
for d in [1, 2, 3, 5, 7, 9, 12, 15]:
    b = np.linalg.lstsq(design(x, d), y, rcond=None)[0]
    tr = np.mean((design(x, d) @ b - y) ** 2)
    te = np.mean((design(xt, d) @ b - yt) ** 2)
    cv = 0.0
    for k in range(5):
        m = folds != k
        bk = np.linalg.lstsq(design(x[m], d), y[m], rcond=None)[0]
        cv += np.sum((design(x[~m], d) @ bk - y[~m]) ** 2)
    k_par = d + 2                                          # coefficients plus the noise variance
    aic = n * np.log(tr) + 2 * k_par
    bic = n * np.log(tr) + np.log(n) * k_par
    print(f"{d:>4}   {tr:9.4f}  {te:9.4f}  {cv/n:9.4f}  {aic:8.1f} {bic:8.1f}")
print(f"irreducible noise variance sigma^2 = {sig**2:.3f}: no model can beat it on new data")'''
CELLS["st6b"] = r'''import numpy as np
rng = np.random.default_rng(602)
# Overlapping labels + random k-fold = leakage. The features have NO predictive power.
n, h, k_nn, K, worlds = 1000, 10, 5, 5, 12

def knn_predict(xtr, ytr, xte):
    d = ((xte[:, None, :] - xtr[None, :, :]) ** 2).sum(-1)
    idx = np.argpartition(d, k_nn, axis=1)[:, :k_nn]
    return ytr[idx].mean(axis=1)

def cv_ic(x, y, folds, purge=0, embargo=0):
    preds = np.empty(n)
    for k in range(K):
        te = np.nonzero(folds == k)[0]
        tr = np.ones(n, bool); tr[te] = False
        for t in (te if purge or embargo else []):
            # purge training points whose h-day labels overlap test labels; embargo a few after
            tr[max(0, t - purge):min(n, t + purge + embargo + 1)] = False
        preds[te] = knn_predict(x[tr], y[tr], x[te])
    return np.corrcoef(preds, y)[0, 1]

res = []
for _ in range(worlds):
    r = rng.normal(0, 1, n + h)
    y = np.convolve(r, np.ones(h), "valid")[1:n + 1]      # forward h-day return: labels overlap
    x = np.zeros((n, 3))
    for t in range(1, n):                                  # three slow-moving features, unrelated to r
        x[t] = 0.98 * x[t - 1] + rng.normal(size=3)
    res.append([cv_ic(x, y, rng.permutation(n) % K),
                cv_ic(x, y, np.arange(n) * K // n),
                cv_ic(x, y, np.arange(n) * K // n, purge=h, embargo=h)])
res = np.array(res)
for j, name in enumerate(["random k-fold", "contiguous k-fold", "contiguous + purge + embargo"]):
    print(f"{name:<30} mean IC {res[:, j].mean():+.3f}   spread across {worlds} worlds {res[:, j].std():.3f}")
print("truth: features are independent of future returns, so the honest IC is 0")'''
CELLS["st6c"] = r'''import numpy as np
from statistics import NormalDist
rng = np.random.default_rng(603)
# Overfit a backtest: choose the best moving-average rule in sample, then trade it out of sample.
# Prices are a pure random walk, so no rule has an edge.
n_warm, n_is, n_oos, worlds = 250, 1260, 1260, 30
rules = [(f, s, g) for f in range(1, 60, 3) for s in range(10, 250, 10) if f < s for g in (1, -1)]
F, S, G = (np.array(v) for v in zip(*rules))           # fast window, slow window, trend (+1) or reversal (-1)
best_is, best_oos = [], []
for _ in range(worlds):
    r = rng.normal(0, 0.01, n_warm + n_is + n_oos)
    c = np.cumsum(np.insert(np.cumsum(r), 0, 0))
    t = np.arange(n_warm, len(r) - 1)
    ma = lambda w: (c[t[None, :] + 1] - c[t[None, :] + 1 - w[:, None]]) / w[:, None]
    pnl = G[:, None] * np.sign(ma(F) - ma(S)) * r[t + 1][None, :]   # decided at close t, earns r[t+1]
    ins = t < n_warm + n_is
    sr = lambda x: x.mean(1) / x.std(1) * np.sqrt(252)
    i_sr, o_sr = sr(pnl[:, ins]), sr(pnl[:, ~ins])
    b = int(np.argmax(i_sr))
    best_is.append(i_sr[b]); best_oos.append(o_sr[b])
best_is, best_oos = np.array(best_is), np.array(best_oos)
print(f"{len(rules)} rules tried in each of {worlds} random-walk worlds (5 years in sample, 5 out)")
print(f"average Sharpe of the in-sample winner:  in sample {best_is.mean():.2f}   out of sample {best_oos.mean():+.2f} (SE {best_oos.std()/np.sqrt(worlds):.2f})")
g = 0.5772156649; N = NormalDist(); se = 1 / np.sqrt(5)
emax = lambda m: se * ((1 - g) * N.inv_cdf(1 - 1/m) + g * N.inv_cdf(1 - 1/(m*np.e)))
print(f"expected best of {len(rules)} INDEPENDENT noise rules {emax(len(rules)):.2f};  best of 30 {emax(30):.2f}")
print("the rules are highly correlated, so they behave like a few dozen independent trials, not 860")'''
