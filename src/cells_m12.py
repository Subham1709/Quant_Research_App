CELLS = {}
CELLS["ts1a"] = r'''import numpy as np
# Spurious regression (Granger and Newbold, 1974): regress one random walk on another,
# completely independent one, and look at the t-statistic of the slope.
rng = np.random.default_rng(1)

def slope_t(y, x):
    X = np.column_stack([np.ones(len(x)), x])
    b, *_ = np.linalg.lstsq(X, y, rcond=None)
    e = y - X @ b
    s2 = e @ e / (len(y) - 2)
    se = np.sqrt(s2 * np.linalg.inv(X.T @ X)[1, 1])
    r2 = 1 - e @ e / np.sum((y - y.mean())**2)
    return b[1] / se, r2

reps = 2000
for n in [50, 200, 1000]:
    tl, tw, r2l = [], [], []
    for _ in range(reps):
        a, b = rng.standard_normal(n), rng.standard_normal(n)
        t, r2 = slope_t(np.cumsum(a), np.cumsum(b))   # levels: two random walks
        tl.append(t); r2l.append(r2)
        tw.append(slope_t(a, b)[0])                   # the same shocks, differenced
    tl, tw = np.abs(tl), np.abs(tw)
    print(f"n={n:>5}  levels: P(|t|>1.96) = {np.mean(tl > 1.96):.3f}  median |t| = {np.median(tl):5.2f}"
          f"  median R2 = {np.median(r2l):.3f}   differences: P(|t|>1.96) = {np.mean(tw > 1.96):.3f}")
print("\nThe level regression 'finds' a relation most of the time, and it gets worse as n grows:")
print("the t-statistic grows like sqrt(n), so it has no limiting distribution. Differences behave.")'''
CELLS["ts1b"] = r'''import numpy as np
# Augmented Dickey-Fuller from scratch, its non-standard null distribution, and the half-life
rng = np.random.default_rng(2)

def adf_t(y, lags=1):
    """t-stat of gamma in  dy_t = c + gamma*y_{t-1} + sum_j a_j dy_{t-j} + e_t"""
    dy = np.diff(y)
    rows = len(dy) - lags
    X = [np.ones(rows), y[lags:-1]]
    for j in range(1, lags + 1):
        X.append(dy[lags - j:-j])
    X = np.column_stack(X); z = dy[lags:]
    b, *_ = np.linalg.lstsq(X, z, rcond=None)
    e = z - X @ b
    s2 = e @ e / (rows - X.shape[1])
    return b[1] / np.sqrt(s2 * np.linalg.inv(X.T @ X)[1, 1]), b

# 1. Null distribution: simulate random walks, collect the ADF t-statistics
n, reps = 250, 4000
tstats = np.array([adf_t(np.cumsum(rng.standard_normal(n)))[0] for _ in range(reps)])
q = np.quantile(tstats, [0.01, 0.05, 0.10])
print(f"ADF t under a unit root (n={n}, constant): 1%, 5%, 10% quantiles = {q.round(2)}")
print("MacKinnon's tables give about -3.46, -2.87, -2.57. A normal table would say -2.33, -1.645, -1.28.")
print(f"mean of the null t-stat {tstats.mean():.2f}: it is centred well below zero")

# 2. Power: how often do we reject a unit root when the series is AR(1) with phi < 1?
for phi in [0.99, 0.97, 0.95, 0.90]:
    rej = 0
    for _ in range(1000):
        e = rng.standard_normal(n); y = np.empty(n); y[0] = e[0] / np.sqrt(1 - phi**2)
        for t in range(1, n): y[t] = phi * y[t-1] + e[t]
        rej += adf_t(y)[0] < q[1]
    print(f"phi = {phi}: half-life {np.log(0.5)/np.log(phi):6.1f} days, ADF rejects at 5% in {rej/10:5.1f}% of samples")

# 3. Half-life from the Dickey-Fuller regression: one path, then how noisy the estimate is
phi = 0.97
hl = []
for rep in range(500):
    n = 1000; e = rng.standard_normal(n); y = np.empty(n); y[0] = e[0] / np.sqrt(1 - phi**2)
    for t in range(1, n): y[t] = phi * y[t-1] + e[t]
    t, b = adf_t(y, lags=0)
    if rep == 0:
        print(f"\none path, phi = 0.97, n = 1000: gamma_hat = {b[1]:.4f} (true {phi-1:.2f}), ADF t = {t:.2f}")
    hl.append(-np.log(2) / np.log(1 + b[1]) if b[1] < 0 else np.inf)
hl = np.array(hl)
print(f"true half-life -ln2/ln(phi) = {-np.log(2)/np.log(phi):.1f} days")
print(f"500 estimates from 1,000 days each: median {np.median(hl):.1f}, 5%-95% range {np.quantile(hl,0.05):.1f} to {np.quantile(hl,0.95):.1f} days")
print("The estimate is biased short (gamma_hat is biased down, Kendall bias about -(1+3phi)/n) and wide.")
'''
CELLS["ts1c"] = r'''import numpy as np
# Lo-MacKinlay variance ratio: VR(q) = Var(q-period return) / (q * Var(1-period return))
rng = np.random.default_rng(3)

def vr_test(r, q):
    n = len(r); mu = r.mean()
    s1 = np.sum((r - mu)**2) / (n - 1)
    rq = np.convolve(r, np.ones(q), "valid")              # overlapping q-period sums
    m = q * (n - q + 1) * (1 - q / n)
    sq = np.sum((rq - q * mu)**2) / m
    vr = sq / s1
    z = (vr - 1) / np.sqrt(2 * (2 * q - 1) * (q - 1) / (3 * q * n))   # homoskedastic z
    return vr, z

n = 2500                                    # ten years of daily returns
iid = rng.standard_normal(n) * 0.01
ar = np.empty(n); ar[0] = 0                  # returns with small negative autocorrelation
e = rng.standard_normal(n) * 0.01
for t in range(1, n): ar[t] = -0.10 * ar[t-1] + e[t]
mom = np.empty(n); mom[0] = 0                # small positive autocorrelation
for t in range(1, n): mom[t] = 0.10 * mom[t-1] + e[t]
print("q    iid VR (z)        phi=-0.10 VR (z)     phi=+0.10 VR (z)")
for q in [2, 5, 10, 20]:
    a, b, c = vr_test(iid, q), vr_test(ar, q), vr_test(mom, q)
    print(f"{q:<4} {a[0]:.3f} ({a[1]:+.2f})    {b[0]:.3f} ({b[1]:+.2f})       {c[0]:.3f} ({c[1]:+.2f})")
print("\nexact theory for AR(1) returns, VR(q) = 1 + 2*sum_k (1 - k/q) phi^k:")
for phi in [-0.10, 0.10]:
    print(f"  phi = {phi:+.2f}: " + "  ".join(f"q={q}: {1 + 2*sum((1-k/q)*phi**k for k in range(1,q)):.3f}" for q in [2, 5, 10, 20])
          + f"   limit (1+phi)/(1-phi) = {(1+phi)/(1-phi):.3f}")
print(f"standard error of VR(20) under iid: {np.sqrt(2*39*19/(3*20*n)):.3f}, so single samples wander")
print("Below 1 means mean reversion in prices, above 1 means trending. With fat-tailed, heteroskedastic")
print("returns use Lo-MacKinlay's robust z instead; the homoskedastic one over-rejects.")'''
CELLS["ts2a"] = r'''import numpy as np
# ACF and PACF signatures of AR(1), AR(2), MA(1) and ARMA(1,1)
rng = np.random.default_rng(4)
n = 5000

def simulate(phi, theta, n):
    e = rng.standard_normal(n + 200); y = np.zeros(n + 200)
    for t in range(2, n + 200):
        y[t] = sum(p * y[t-1-i] for i, p in enumerate(phi)) + e[t] + sum(q * e[t-1-i] for i, q in enumerate(theta))
    return y[200:]

def acf(y, K):
    y = y - y.mean(); d = y @ y
    return np.array([y[k:] @ y[:len(y)-k] / d for k in range(1, K + 1)])

def pacf(rho):
    """Durbin-Levinson: partial autocorrelations from autocorrelations rho_1..rho_K"""
    K = len(rho); out = np.zeros(K); phi = np.zeros(K)
    for k in range(K):
        if k == 0:
            a = rho[0]; new = np.array([a])
        else:
            a = (rho[k] - phi[:k] @ rho[k-1::-1]) / (1 - phi[:k] @ rho[:k])
            new = np.concatenate([phi[:k] - a * phi[:k][::-1], [a]])
        phi[:k+1] = new; out[k] = a
    return out

models = {"AR(1) phi=0.7": ([0.7], []), "AR(2) 0.5, 0.3": ([0.5, 0.3], []),
          "MA(1) theta=0.6": ([], [0.6]), "ARMA(1,1) 0.7, 0.4": ([0.7], [0.4])}
band = 1.96 / np.sqrt(n)
print(f"95% band for white noise: +/-{band:.3f}\n")
for name, (ph, th) in models.items():
    y = simulate(ph, th, n); r = acf(y, 5); p = pacf(r)
    print(f"{name:<20} ACF  " + " ".join(f"{v:+.2f}" for v in r))
    print(f"{'':<20} PACF " + " ".join(f"{v:+.2f}" for v in p))
print("\ntheory: AR(1) ACF 0.70 0.49 0.34 0.24 0.17, PACF cuts off after lag 1")
print("        AR(2) rho1 = 0.5/(1-0.3) = 0.714, PACF cuts off after lag 2 at phi2 = 0.30")
print("        MA(1) rho1 = 0.6/(1+0.36) = 0.441, ACF cuts off after lag 1, PACF decays with alternating sign")
print("        ARMA(1,1) rho1 = (1+0.28)(0.7+0.4)/(1+0.56+0.16) = 0.819, then rho_k = 0.7 rho_(k-1): both ACF and PACF tail off")'''
CELLS["ts2b"] = r'''import numpy as np
# Fit an AR(2) by Yule-Walker and by least squares, then forecast and check the error bands
rng = np.random.default_rng(18)
phi1, phi2, sigma, n = 0.5, 0.3, 1.0, 1000
e = rng.standard_normal(n + 500) * sigma; y = np.zeros(n + 500)
for t in range(2, n + 500): y[t] = phi1 * y[t-1] + phi2 * y[t-2] + e[t]
y = y[500:]

yc = y - y.mean(); g = np.array([yc[k:] @ yc[:n-k] / n for k in range(3)])
G = np.array([[g[0], g[1]], [g[1], g[0]]])
yw = np.linalg.solve(G, g[1:])                        # Yule-Walker: Gamma phi = gamma
X = np.column_stack([np.ones(n-2), y[1:-1], y[:-2]])
ols, *_ = np.linalg.lstsq(X, y[2:], rcond=None)        # conditional MLE = OLS
res = y[2:] - X @ ols; s2 = res @ res / (n - 5)
se = np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
print(f"Yule-Walker  phi = {yw.round(3)}")
print(f"OLS          phi = {ols[1:].round(3)}  se = {se[1:].round(3)}   (true 0.5, 0.3; se theory sqrt((1-phi2^2)/n) = {np.sqrt((1-phi2**2)/n):.3f})")

# psi weights of the MA(infinity) form give the h-step forecast error variance
H = 10; psi = np.zeros(H); psi[0] = 1
for j in range(1, H):
    psi[j] = phi1 * psi[j-1] + (phi2 * psi[j-2] if j >= 2 else 0)
mse = sigma**2 * np.cumsum(psi**2)
print("\nh   forecast sd (theory)   simulated sd of h-step error   95% coverage")
reps = 4000; errs = np.zeros((reps, H))
for r in range(reps):
    a, b = 0.0, 0.0                                   # start from y_t = y_{t-1} = 0 without loss
    f1, f0 = 0.0, 0.0
    for h in range(H):
        new = phi1 * a + phi2 * b + rng.standard_normal() * sigma
        fc = phi1 * f1 + phi2 * f0
        errs[r, h] = new - fc
        b, a = a, new; f0, f1 = f1, fc
for h in [0, 1, 2, 4, 9]:
    sd = np.sqrt(mse[h]); cov = np.mean(np.abs(errs[:, h]) < 1.96 * sd)
    print(f"{h+1:<3} {sd:8.3f}               {errs[:, h].std():8.3f}                     {cov:.3f}")
g0 = sigma**2 * (1 - phi2) / ((1 + phi2) * ((1 - phi2)**2 - phi1**2))
print(f"unconditional sd of y: theory {np.sqrt(g0):.3f}, this sample {np.sqrt(g[0]):.3f}; the h-step band tends to it as forecasts lose all skill")'''
CELLS["ts2c"] = r'''import numpy as np
from math import lgamma, exp, log
# Ljung-Box from scratch, and why tiny return autocorrelation still matters
rng = np.random.default_rng(6)

def chi2_sf(x, k):
    """P(chi2_k > x) via the regularised lower incomplete gamma series"""
    a, z = k / 2, x / 2
    term = s = 1 / a
    for i in range(1, 500):
        term *= z / (a + i); s += term
    return 1 - exp(-z + a * log(z) - lgamma(a)) * s

def ljung_box(x, m):
    x = x - x.mean(); n = len(x); d = x @ x
    r = np.array([x[k:] @ x[:n-k] / d for k in range(1, m + 1)])
    Q = n * (n + 2) * np.sum(r**2 / (n - np.arange(1, m + 1)))
    return Q, chi2_sf(Q, m)

n = 2500
wn = rng.standard_normal(n)
ar = np.zeros(n)
for t in range(1, n): ar[t] = 0.05 * ar[t-1] + wn[t]
print(f"white noise:       Q(10) = {ljung_box(wn, 10)[0]:6.2f}  p = {ljung_box(wn, 10)[1]:.3f}")
print(f"AR(1), phi = 0.05: Q(10) = {ljung_box(ar, 10)[0]:6.2f}  p = {ljung_box(ar, 10)[1]:.3f}")
r1 = (ar[1:]-ar.mean()) @ (ar[:-1]-ar.mean()) / np.sum((ar-ar.mean())**2)
print(f"   but the lag-1 test alone: rho1_hat = {r1:.3f}, z = rho1*sqrt(n) = {r1*np.sqrt(n):.2f}: pooling 10 lags dilutes a lag-1 effect")
print(f"chi2(10) 95% point is 18.31; check: P(chi2_10 > 18.31) = {chi2_sf(18.31, 10):.3f}")

# Size check: rejection rate of Ljung-Box on white noise
rej = np.mean([ljung_box(rng.standard_normal(500), 10)[1] < 0.05 for _ in range(1000)])
print(f"rejection rate on white noise, n = 500: {rej:.3f} (nominal 0.05)")

# A lag-1 autocorrelation of 0.05 is invisible in R^2 but worth a lot if you can trade it cheaply
rho, vol = 0.05, 0.01
print(f"\nrho = {rho}: R^2 of predicting tomorrow from today = {rho**2:.4f}")
print(f"daily expected edge from trading sign(r_t) is about rho*vol*sqrt(2/pi) = {rho*vol*np.sqrt(2/np.pi)*1e4:.1f} bp per day")
print(f"annualised Sharpe of that rule ~ rho*sqrt(2/pi)*sqrt(252) = {rho*np.sqrt(2/np.pi)*np.sqrt(252):.2f}, before costs")

# Bid-ask bounce: trades alternate between bid and ask, so trade-price changes are negatively autocorrelated
m = np.cumsum(rng.standard_normal(20000) * 0.01)        # efficient mid price (in rupees)
s = 0.05                                                # bid-ask spread
p = m + s / 2 * rng.choice([-1, 1], size=m.size)        # each trade hits bid or ask at random
dp = np.diff(p); dp = dp - dp.mean()
c1 = dp[1:] @ dp[:-1] / len(dp)
print(f"\nRoll model: lag-1 autocovariance of trade-price changes = {c1:.6f}  (theory -s^2/4 = {-s**2/4:.6f})")
print(f"Roll's spread estimate 2*sqrt(-cov) = {2*np.sqrt(-c1):.4f}  (true spread {s})")'''
CELLS["ts3a"] = r'''import numpy as np
# GARCH(1,1) by maximum likelihood, with a Nelder-Mead optimiser written from scratch
rng = np.random.default_rng(12)
omega, alpha, beta, n = 0.02, 0.08, 0.90, 5000          # daily returns in %, long-run variance 1
r = np.empty(n); s2 = omega / (1 - alpha - beta)
for t in range(n):
    r[t] = np.sqrt(s2) * rng.standard_normal()
    s2 = omega + alpha * r[t]**2 + beta * s2

def negloglik(p, r):
    w, a, b = p
    if w <= 0 or a < 0 or b < 0 or a + b >= 1: return 1e10
    s2 = r.var(); ll = 0.0                                # start the recursion at the sample variance
    for x in r:
        ll += np.log(s2) + x * x / s2
        s2 = w + a * x * x + b * s2
    return 0.5 * (ll + len(r) * np.log(2 * np.pi))

def nelder_mead(f, x0, step=0.05, tol=1e-7, maxit=2000):
    pts = [np.array(x0, float)] + [np.array(x0, float) + step * np.eye(len(x0))[i] for i in range(len(x0))]
    vals = [f(p) for p in pts]
    for it in range(maxit):
        order = np.argsort(vals); pts = [pts[i] for i in order]; vals = [vals[i] for i in order]
        if abs(vals[-1] - vals[0]) < tol: break
        c = np.mean(pts[:-1], axis=0)
        xr = c + (c - pts[-1]); fr = f(xr)
        if fr < vals[0]:
            xe = c + 2 * (c - pts[-1]); fe = f(xe)
            pts[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]:
            pts[-1], vals[-1] = xr, fr
        else:
            xc = c + 0.5 * (pts[-1] - c); fc = f(xc)
            if fc < vals[-1]: pts[-1], vals[-1] = xc, fc
            else:
                pts = [pts[0] + 0.5 * (p - pts[0]) for p in pts]; vals = [f(p) for p in pts]
    return pts[0], vals[0], it

f = lambda p: negloglik(p, r)
est, nll, its = nelder_mead(f, [0.1, 0.05, 0.80])
# standard errors from a finite-difference Hessian of the negative log-likelihood
h = 1e-4; k = 3; Hm = np.zeros((k, k))
for i in range(k):
    for j in range(k):
        ei, ej = np.eye(k)[i] * h, np.eye(k)[j] * h
        Hm[i, j] = (f(est + ei + ej) - f(est + ei - ej) - f(est - ei + ej) + f(est - ei - ej)) / (4 * h * h)
se = np.sqrt(np.diag(np.linalg.inv(Hm)))
for name, true, e_, s_ in zip(["omega", "alpha", "beta"], [omega, alpha, beta], est, se):
    print(f"{name:<6} true {true:.3f}   MLE {e_:.3f}   se {s_:.3f}")
print(f"Nelder-Mead iterations: {its}, max log-likelihood {-nll:.1f}  (at the true parameters: {-f([omega, alpha, beta]):.1f})")
print(f"persistence alpha+beta = {est[1]+est[2]:.3f} (true 0.98); half-life of a variance shock = {np.log(0.5)/np.log(est[1]+est[2]):.0f} days (true {np.log(0.5)/np.log(0.98):.0f})")
print(f"long-run daily vol = {np.sqrt(est[0]/(1-est[1]-est[2])):.3f}% (true 1.000%)")
k_th = 3 * (1 - (alpha+beta)**2) / (1 - (alpha+beta)**2 - 2 * alpha**2)
print(f"\nkurtosis of returns: sample {np.mean(r**4)/np.mean(r**2)**2:.2f}, GARCH theory {k_th:.2f}; standardised residuals check below")
s2 = r.var(); z = np.empty(n)
for t in range(n):
    z[t] = r[t] / np.sqrt(s2); s2 = est[0] + est[1] * r[t]**2 + est[2] * s2
print(f"standardised residuals: var {z.var():.3f}, kurtosis {np.mean(z**4)/np.mean(z**2)**2:.2f} (normal 3)")'''
CELLS["ts3b"] = r'''import numpy as np
# Forecasting volatility: EWMA vs GARCH vs a rolling window, judged with a noisy proxy
rng = np.random.default_rng(8)
omega, alpha, beta, n = 0.02, 0.08, 0.90, 6000
r = np.empty(n); s2t = np.empty(n); s2 = 1.0
for t in range(n):
    s2t[t] = s2; r[t] = np.sqrt(s2) * rng.standard_normal()
    s2 = omega + alpha * r[t]**2 + beta * s2

def ewma(r, lam):
    out = np.empty(len(r)); v = r[:50].var()
    for t in range(len(r)):
        out[t] = v; v = lam * v + (1 - lam) * r[t]**2
    return out

garch = np.empty(n); v = 1.0
for t in range(n):
    garch[t] = v; v = omega + alpha * r[t]**2 + beta * v
roll = np.array([r[max(0, t-63):t].var() if t > 20 else 1.0 for t in range(n)])
fc = {"GARCH (true params)": garch, "EWMA lambda=0.94": ewma(r, 0.94), "EWMA lambda=0.97": ewma(r, 0.97),
      "63-day rolling": roll, "constant (long-run)": np.ones(n)}
proxy = r**2                                            # unbiased but very noisy proxy for sigma_t^2
print("one-day-ahead variance forecasts, scored on t = 500..6000")
print("forecast               MSE vs r^2   QLIKE vs r^2   MSE vs true sigma^2")
for k, f in fc.items():
    a = slice(500, n)
    mse_p = np.mean((proxy[a] - f[a])**2)
    qlike = np.mean(proxy[a] / f[a] - np.log(proxy[a] / f[a]) - 1)
    mse_t = np.mean((s2t[a] - f[a])**2)
    print(f"{k:<22} {mse_p:9.3f}     {qlike:8.4f}       {mse_t:8.4f}")
print("The proxy ranks forecasts the same way as the truth, but its scale is dominated by noise.")
print("MSE and QLIKE are 'robust' losses (Patton, 2011): in expectation they rank forecasts correctly with r^2.")

# Mincer-Zarnowitz: regress r^2 on the forecast; a good forecast has intercept 0 and slope 1
X = np.column_stack([np.ones(n - 500), garch[500:]])
b, *_ = np.linalg.lstsq(X, proxy[500:], rcond=None)
pred = X @ b
r2 = 1 - np.sum((proxy[500:] - pred)**2) / np.sum((proxy[500:] - proxy[500:].mean())**2)
print(f"\nMincer-Zarnowitz for GARCH: intercept {b[0]:.3f}, slope {b[1]:.3f}, R^2 {r2:.3f}")
print("Even the TRUE variance explains only a small share of r^2, because r^2 = sigma^2 * z^2 and Var(z^2) = 2.")

# Multi-step GARCH forecast: E[sigma^2_{t+h}] = V + (alpha+beta)^(h-1) (sigma^2_{t+1} - V)
V, pers = omega / (1 - alpha - beta), alpha + beta
for h in [1, 5, 22, 66, 250]:
    print(f"h = {h:>3}: forecast from sigma^2 = 4 (a 2% daily vol spike) -> {V + pers**(h-1)*(4 - V):.2f}")'''
CELLS["ts3c"] = r'''import numpy as np
# Realised volatility from intraday returns, and what microstructure noise does to it
rng = np.random.default_rng(9)
days, m = 250, 390                                     # 390 one-minute returns per day
daily_vol = 0.01 * np.exp(0.3 * rng.standard_normal(days))   # true daily vol varies day to day
true_iv = daily_vol**2
rv_clean, rv_noisy = {}, {}
eta = 0.0002                                            # noise sd of 2 bp on each observed price
for k in [1, 5, 15, 30, 65, 390]:
    rv_clean[k] = np.zeros(days); rv_noisy[k] = np.zeros(days)
for d in range(days):
    x = np.concatenate([[0], np.cumsum(daily_vol[d] / np.sqrt(m) * rng.standard_normal(m))])   # log price
    y = x + eta * rng.standard_normal(m + 1)                                                  # observed price
    for k in rv_clean:
        rv_clean[k][d] = np.sum(np.diff(x[::k])**2)
        rv_noisy[k][d] = np.sum(np.diff(y[::k])**2)
print("sampling   RV/true (clean)   RV/true (noisy)   relative error sd (clean)")
for k in rv_clean:
    print(f"{k:>4} min    {np.mean(rv_clean[k]/true_iv):8.3f}         {np.mean(rv_noisy[k]/true_iv):8.3f}"
          f"          {np.std(rv_clean[k]/true_iv):.3f}")
print(f"\ntheory, clean: relative sd = sqrt(2/(number of returns)): 1-min {np.sqrt(2/390):.3f}, 5-min {np.sqrt(2/78):.3f}, daily {np.sqrt(2):.3f}")
print(f"theory, noise bias: E[RV]/IV = 1 + 2*N*eta^2/IV; averaged over days: 1-min {1+np.mean(2*390*eta**2/true_iv):.3f}, 5-min {1+np.mean(2*78*eta**2/true_iv):.3f}")
print("This is the 'volatility signature plot': with noise, RV explodes at high frequency, so practitioners use 5-minute RV.")'''
CELLS["ts4a"] = r'''import numpy as np
# Engle-Granger two-step, with critical values simulated from scratch, and an error-correction model
rng = np.random.default_rng(42)

def ols(y, X):
    b, *_ = np.linalg.lstsq(X, y, rcond=None); e = y - X @ b
    s2 = e @ e / (len(y) - X.shape[1]); return b, e, np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))

def df_t(u):                      # DF regression on residuals, no constant (residuals are mean zero)
    du, ul = np.diff(u), u[:-1]
    b, e, se = ols(du, ul[:, None]); return b[0] / se[0]

def eg(y, x):
    b, u, _ = ols(y, np.column_stack([np.ones(len(x)), x])); return b, df_t(u), u

# Critical values: under the null (no cointegration) y and x are independent random walks
n = 500
null = np.array([eg(np.cumsum(rng.standard_normal(n)), np.cumsum(rng.standard_normal(n)))[1] for _ in range(3000)])
cv = np.quantile(null, 0.05)
print(f"Engle-Granger 5% critical value (2 variables, n = {n}): {cv:.2f}   (MacKinnon: about -3.34; plain DF: -2.87)")

# A cointegrated pair: x is a random walk, y = 1.5 x + stationary AR(1) spread with phi = 0.9
x = np.cumsum(rng.standard_normal(n))
u = np.zeros(n)
for t in range(1, n): u[t] = 0.9 * u[t-1] + rng.standard_normal() * 0.5
y = 2.0 + 1.5 * x + u
b, t_eg, uh = eg(y, x)
print(f"cointegrated pair:   beta_hat = {b[1]:.4f} (true 1.5), EG t = {t_eg:.2f}  -> reject no-cointegration: {t_eg < cv}")
z = np.cumsum(rng.standard_normal(n))
b2, t2, _ = eg(z, x)
print(f"independent walks:   beta_hat = {b2[1]:.4f}, EG t = {t2:.2f}  -> reject: {t2 < cv}")

# Superconsistency: the hedge ratio error shrinks like 1/n, not 1/sqrt(n)
for nn in [100, 400, 1600]:
    errs = []
    for _ in range(300):
        xx = np.cumsum(rng.standard_normal(nn)); uu = np.zeros(nn)
        for t in range(1, nn): uu[t] = 0.9 * uu[t-1] + rng.standard_normal() * 0.5
        errs.append(eg(1.5 * xx + uu, xx)[0][1] - 1.5)
    print(f"n = {nn:>5}: sd of beta_hat = {np.std(errs):.5f}   sqrt(n) * sd = {np.sqrt(nn)*np.std(errs):.3f}   n * sd = {nn*np.std(errs):.2f}")
print("sqrt(n)*sd keeps falling while n*sd levels off: the error shrinks like 1/n (superconsistency)")

# Step 2: error-correction model  dy_t = c + a*u_{t-1} + g*dx_t + e_t
dy, dx = np.diff(y), np.diff(x)
bb, _, se = ols(dy, np.column_stack([np.ones(n-1), uh[:-1], dx]))
print(f"\nECM: speed of adjustment a = {bb[1]:.3f} (se {se[1]:.3f}), true -0.10; short-run g = {bb[2]:.3f} (true 1.5)")
print(f"half-life of the spread = {np.log(0.5)/np.log(1+bb[1]):.1f} days (true {np.log(0.5)/np.log(0.9):.1f})")'''
CELLS["ts4b"] = r'''import numpy as np
# A z-score pairs-trading rule, then two classic traps: pairs picked by in-sample search, and a broken relation
rng = np.random.default_rng(11)

def trade(y, x, a, b, mu, sd, entry=2.0, exit_=0.0):
    """Trade the spread s = y - a - b*x with fixed parameters. Returns daily P&L in rupees and trade count."""
    z = (y - a - b * x - mu) / sd; pos, pnl, k = 0, np.zeros(len(y)), 0
    for t in range(len(y) - 1):
        if pos == 0 and abs(z[t]) > entry: pos = -int(np.sign(z[t])); k += 1
        elif pos != 0 and pos * z[t] >= -exit_: pos = 0
        pnl[t+1] = pos * ((y[t+1] - y[t]) - b * (x[t+1] - x[t]))
    return pnl, k

def fit(y, x):
    X = np.column_stack([np.ones(len(x)), x]); c, *_ = np.linalg.lstsq(X, y, rcond=None)
    s = y - X @ c; return c[0], c[1], s.mean(), s.std()

def sharpe(p): return p.mean() / p.std() * np.sqrt(252) if p.std() > 0 else 0.0

n, half = 1500, 750
# 1. A genuinely cointegrated pair: fit on the first 750 days, trade the next 750
x = 100 + np.cumsum(rng.standard_normal(n)); u = np.zeros(n)
for t in range(1, n): u[t] = 0.95 * u[t-1] + rng.standard_normal() * 0.6
y = 10 + 1.2 * x + u
a, b, mu, sd = fit(y[:half], x[:half])
p_in, k_in = trade(y[:half], x[:half], a, b, mu, sd); p_out, k_out = trade(y[half:], x[half:], a, b, mu, sd)
print(f"real pair      in-sample Sharpe {sharpe(p_in):5.2f} ({k_in} trades)   out-of-sample Sharpe {sharpe(p_out):5.2f} ({k_out} trades)")

# 2. Data snooping: in each of 30 worlds, make 100 pairs of INDEPENDENT random walks and keep the one
#    that looks most cointegrated in-sample. Then trade it in-sample and out of sample.
def eg_t(sp):
    ds = np.diff(sp); g = (ds @ sp[:-1]) / (sp[:-1] @ sp[:-1])
    return g / np.sqrt(np.sum((ds - g * sp[:-1])**2) / (len(sp) - 2) / (sp[:-1] @ sp[:-1]))
sin, sout, ts = [], [], []
for world in range(30):
    best = None
    for i in range(100):
        xx = 100 + np.cumsum(rng.standard_normal(n)); yy = 100 + np.cumsum(rng.standard_normal(n))
        a2, b2, m2, s2 = fit(yy[:half], xx[:half]); tt = eg_t(yy[:half] - a2 - b2 * xx[:half])
        if best is None or tt < best[0]: best = (tt, xx, yy, a2, b2, m2, s2)
    tt, xx, yy, a2, b2, m2, s2 = best; ts.append(tt)
    sin.append(sharpe(trade(yy[:half], xx[:half], a2, b2, m2, s2)[0]))
    sout.append(sharpe(trade(yy[half:], xx[half:], a2, b2, m2, s2)[0]))
print(f"snooped pairs  average best EG t {np.mean(ts):.2f} (5% critical value about -3.37, but 100 tries each)")
print(f"               average in-sample Sharpe {np.mean(sin):5.2f}   average out-of-sample Sharpe {np.mean(sout):5.2f}"
      f"   (30 worlds, se about {np.std(sout)/np.sqrt(30):.2f})")

# 3. A structural break: the hedge ratio moves from 1.2 to 0.9 at day 1000; trade with a rolling 250-day fit
yb = 10 + np.where(np.arange(n) < 1000, 1.2, 0.9) * x + u
for label, yy3 in [("stable", y), ("break at day 1000", yb)]:
    pnl = np.zeros(n); pos = 0
    for t in range(250, n - 1):
        a3, b3, m3, s3 = fit(yy3[t-250:t], x[t-250:t]); z = (yy3[t] - a3 - b3 * x[t] - m3) / s3
        if pos == 0 and abs(z) > 2: pos = -int(np.sign(z)); hb = b3
        elif pos != 0 and pos * z >= 0: pos = 0
        if pos: pnl[t+1] = pos * ((yy3[t+1] - yy3[t]) - hb * (x[t+1] - x[t]))
    print(f"rolling fit, {label:<18} P&L days 250-1000: Rs {pnl[250:1000].sum():6.1f}   days 1000-1500: Rs {pnl[1000:].sum():6.1f}   worst day Rs {pnl.min():.1f}")
print("\nSnooped pairs are the look-ahead trap: their selection and parameters used the in-sample period only by luck.")
print("The break turns the spread into a random walk: the rule keeps fading a move that never comes back.")'''
CELLS["ts4c"] = r'''import numpy as np
# Johansen's trace test from scratch: reduced-rank regression in a VECM with one lag
rng = np.random.default_rng(12)

def johansen_trace(Y):
    """Y is T x k in levels. VECM dY_t = Pi Y_{t-1} + c + e_t. Returns eigenvalues and trace stats."""
    dY, Yl = np.diff(Y, axis=0), Y[:-1]
    dY = dY - dY.mean(0); Yl = Yl - Yl.mean(0)            # partial out the constant
    T = len(dY)
    S00, S11, S01 = dY.T @ dY / T, Yl.T @ Yl / T, dY.T @ Yl / T
    M = np.linalg.solve(S11, S01.T) @ np.linalg.solve(S00, S01)
    lam = np.sort(np.real(np.linalg.eigvals(M)))[::-1]
    k = Y.shape[1]
    trace = [-T * np.sum(np.log(1 - lam[r:])) for r in range(k)]
    return lam, np.array(trace)

T, k = 500, 3
# The null distribution of the trace statistic for "rank <= r" depends only on k - r, the number of
# common stochastic trends, so simulate it with k - r independent random walks
cv = {}
for m in [1, 2, 3]:
    sims = [johansen_trace(np.cumsum(rng.standard_normal((T, m)), 0))[1][0] for _ in range(800)]
    cv[m] = np.quantile(sims, 0.95)
print("simulated 5% critical values (constant, no drift in the data): " + ", ".join(f"k-r={m}: {cv[m]:.1f}" for m in cv))

# Three prices driven by two common random-walk trends, so exactly one cointegrating vector
w1, w2 = np.cumsum(rng.standard_normal(T)), np.cumsum(rng.standard_normal(T))
s = np.zeros(T)
for t in range(1, T): s[t] = 0.8 * s[t-1] + rng.standard_normal() * 0.5
Y = np.column_stack([w1 + s, w2, 0.5 * w1 + 0.5 * w2 + rng.standard_normal(T) * 0.3])
lam, tr = johansen_trace(Y)
print(f"eigenvalues: {lam.round(4)}")
for r in range(k):
    print(f"H0: rank <= {r}   trace = {tr[r]:7.2f}   5% critical value {cv[k-r]:5.1f}   reject: {tr[r] > cv[k-r]}")
print("Reject rank 0, keep rank <= 1: one cointegrating vector, as built.")
print("Published tables differ a little by deterministic case (Osterwald-Lenum's case with a drift: 29.7, 15.4, 3.8).")'''
CELLS["ts5a"] = r'''import numpy as np
# VAR(1) by OLS, a Granger-causality Wald test, and impulse responses
rng = np.random.default_rng(13)
A = np.array([[0.5, 0.2],      # y1 depends on lagged y2: y2 Granger-causes y1
              [0.0, 0.7]])     # y2 does not depend on lagged y1
Sigma = np.array([[1.0, 0.3], [0.3, 0.5]])
L = np.linalg.cholesky(Sigma)
n = 1000; Y = np.zeros((n, 2))
for t in range(1, n): Y[t] = A @ Y[t-1] + L @ rng.standard_normal(2)

X = np.column_stack([np.ones(n-1), Y[:-1]]); Z = Y[1:]
B, *_ = np.linalg.lstsq(X, Z, rcond=None)                 # equation-by-equation OLS = MLE for a Gaussian VAR
E = Z - X @ B; S = E.T @ E / (n - 1 - 3)
Ahat = B[1:].T
print("A_hat =\n", Ahat.round(3), "\n(true [[0.5, 0.2], [0, 0.7]])")
cov = np.kron(S, np.linalg.inv(X.T @ X))                  # covariance of vec(B)
# Granger tests: coefficient of y2(t-1) in eq. 1, and of y1(t-1) in eq. 2
for name, eq, reg in [("y2 -> y1", 0, 2), ("y1 -> y2", 1, 1)]:
    idx = eq * 3 + reg; w = B[reg, eq]**2 / cov[idx, idx]
    print(f"Granger test {name}: Wald = {w:7.2f}  (chi2_1 5% point 3.84)  reject non-causality: {w > 3.84}")

# Orthogonalised impulse responses: response of Y_{t+h} to a one-sd structural shock e = L u
Lh = np.linalg.cholesky(S); Ah = np.eye(2)
print("\nh   response of y1 to a y2 shock   (true)    response of y2 to its own shock  (true)")
At = np.eye(2)
for h in range(0, 9):
    est, tru = Ah @ Lh, At @ L
    if h in (0, 1, 2, 4, 8):
        print(f"{h:<3} {est[0,1]:8.3f}                    ({tru[0,1]:.3f})    {est[1,1]:8.3f}                    ({tru[1,1]:.3f})")
    Ah = Ahat @ Ah; At = A @ At
print("\nThe y1 response to a y2 shock is 0 on impact only because of the Cholesky ordering (y1 first).")
print("Reorder the variables and the impact responses change: orthogonalised IRFs depend on the ordering.")
print(f"eigenvalues of A_hat {np.abs(np.linalg.eigvals(Ahat)).round(3)} are inside the unit circle: the VAR is stable")'''
CELLS["ts5b"] = r'''import numpy as np
# Kalman filter for a time-varying hedge ratio:  y_t = beta_t x_t + e_t,  beta_t = beta_{t-1} + w_t
rng = np.random.default_rng(14)
n, R, Q = 1000, 2.0**2, 0.02**2
x = 50 + np.cumsum(rng.standard_normal(n)) * 0.5             # the hedge instrument's price
beta = 1.0 + np.cumsum(rng.standard_normal(n)) * np.sqrt(Q)   # true hedge ratio drifts
y = beta * x + rng.standard_normal(n) * np.sqrt(R)

def kalman(y, x, Q, R, b0=0.0, P0=10.0):
    b, P = b0, P0; bs, Ps, ll = np.empty(n), np.empty(n), 0.0
    for t in range(n):
        P = P + Q                              # predict: the prior widens by the process noise
        F = x[t] * P * x[t] + R                # variance of the one-step prediction error
        v = y[t] - x[t] * b                    # innovation
        K = P * x[t] / F                       # Kalman gain = prior variance share
        b = b + K * v; P = (1 - K * x[t]) * P  # update: Bayes for two Gaussians
        bs[t], Ps[t] = b, P
        ll += -0.5 * (np.log(2 * np.pi * F) + v * v / F)
    return bs, Ps, ll

bk, Pk, ll = kalman(y, x, Q, R)
win = 60
roll = np.array([np.nan if t < win else (x[t-win:t] @ y[t-win:t]) / (x[t-win:t] @ x[t-win:t]) for t in range(n)])
a = slice(100, n)
print(f"RMSE of the hedge-ratio estimate, t = 100..1000:")
print(f"  Kalman filter            {np.sqrt(np.mean((bk[a]-beta[a])**2)):.4f}")
print(f"  {win}-day rolling OLS       {np.sqrt(np.nanmean((roll[a]-beta[a])**2)):.4f}")
print(f"  full-sample OLS (cheats) {np.sqrt(np.mean(((x@y)/(x@x)-beta[a])**2)):.4f}")
z = (bk[a] - beta[a]) / np.sqrt(Pk[a])
print(f"calibration: sd of (estimate - truth)/posterior sd = {z.std():.3f} (should be 1); share inside +/-1.96: {np.mean(np.abs(z)<1.96):.3f}")

# Estimate the process noise Q by maximising the Kalman log-likelihood over a grid
grid = np.array([0.005, 0.01, 0.02, 0.04, 0.08]) ** 2
lls = [kalman(y, x, q, R)[2] for q in grid]
print("\nsd(w)    log-likelihood")
for q, l in zip(grid, lls): print(f"{np.sqrt(q):.3f}    {l:10.1f}")
print(f"maximum at sd(w) = {np.sqrt(grid[int(np.argmax(lls))]):.3f} (true 0.020): the filter's own likelihood picks the noise level")'''
CELLS["ts5c"] = r'''import numpy as np
# The local-level model is EWMA in disguise: the steady-state Kalman gain sets the smoothing weight
rng = np.random.default_rng(15)
for q in [0.01, 0.1, 1.0]:                       # signal-to-noise ratio Q/R
    R = 1.0; Q = q * R; P = 1.0
    for _ in range(500):                         # iterate the Riccati recursion to its fixed point
        Pp = P + Q; K = Pp / (Pp + R); P = (1 - K) * Pp
    K_formula = (-q + np.sqrt(q * q + 4 * q)) / 2
    print(f"Q/R = {q:<5} steady-state gain K = {K:.4f}   formula (-q + sqrt(q^2+4q))/2 = {K_formula:.4f}   EWMA lambda = 1-K = {1-K:.4f}")

# Check on data: the steady-state filter and an EWMA with lambda = 1 - K give the same path
q = 0.1; n = 500
mu = np.cumsum(rng.standard_normal(n) * np.sqrt(q)); y = mu + rng.standard_normal(n)
K = (-q + np.sqrt(q * q + 4 * q)) / 2
kf, ew = np.empty(n), np.empty(n); m = e = y[0]
for t in range(n):
    m = m + K * (y[t] - m); kf[t] = m
    e = (1 - K) * e + K * y[t]; ew[t] = e
print(f"\nmax |Kalman - EWMA| on 500 points: {np.max(np.abs(kf-ew)):.2e}")
print(f"RMSE vs the true level: filter {np.sqrt(np.mean((kf-mu)**2)):.3f}, raw observations {np.sqrt(np.mean((y-mu)**2)):.3f}")
print(f"theory: steady-state posterior sd = sqrt(K*R) = {np.sqrt(K):.3f}")'''
CELLS["ts6a"] = r'''import numpy as np
# A two-regime Gaussian HMM for daily returns: forward algorithm, filtered probabilities, Viterbi
rng = np.random.default_rng(16)
P = np.array([[0.98, 0.02],       # calm -> calm, calm -> turbulent
              [0.05, 0.95]])      # turbulent -> calm, turbulent -> turbulent
mu = np.array([0.05, -0.10]); sd = np.array([0.7, 2.0])    # daily % returns
n = 2000; s = np.zeros(n, int); r = np.zeros(n)
for t in range(n):
    if t: s[t] = rng.random() < P[s[t-1], 1]
    r[t] = mu[s[t]] + sd[s[t]] * rng.standard_normal()
pi0 = np.array([P[1, 0], P[0, 1]]) / (P[0, 1] + P[1, 0])     # stationary distribution
print(f"stationary share of turbulent days {pi0[1]:.3f}, simulated {s.mean():.3f}")
print(f"expected spell lengths: calm {1/P[0,1]:.0f} days, turbulent {1/P[1,0]:.0f} days")

def emis(r, mu, sd):
    return np.exp(-0.5 * ((r[:, None] - mu) / sd)**2) / (sd * np.sqrt(2 * np.pi))

def forward(r, P, mu, sd, pi0):
    B = emis(r, mu, sd); alpha = np.zeros((len(r), 2)); ll = 0.0; a = pi0 * B[0]
    for t in range(len(r)):
        if t: a = (alpha[t-1] @ P) * B[t]
        c = a.sum(); alpha[t] = a / c; ll += np.log(c)        # scale each step to avoid underflow
    return alpha, ll

def viterbi(r, P, mu, sd, pi0):
    lB = np.log(emis(r, mu, sd)); lP = np.log(P); d = np.log(pi0) + lB[0]
    back = np.zeros((len(r), 2), int)
    for t in range(1, len(r)):
        cand = d[:, None] + lP                                 # cand[i, j]: come from i, go to j
        back[t] = cand.argmax(0); d = cand.max(0) + lB[t]
    path = np.zeros(len(r), int); path[-1] = d.argmax()
    for t in range(len(r) - 1, 0, -1): path[t-1] = back[t, path[t]]
    return path

alpha, ll = forward(r, P, mu, sd, pi0)
path = viterbi(r, P, mu, sd, pi0)
ll1 = np.sum(-0.5 * ((r - r.mean()) / r.std())**2 - np.log(r.std() * np.sqrt(2 * np.pi)))
print(f"\nlog-likelihood: HMM {ll:.1f}  vs one normal {ll1:.1f}")
print(f"filtered P(turbulent) > 0.5 matches the true state on {np.mean((alpha[:,1]>0.5)==s):.3f} of days")
print(f"Viterbi path matches the true state on {np.mean(path==s):.3f} of days")
print(f"naive rule |r| > 2% flags turbulence correctly on {np.mean((np.abs(r)>2)==s):.3f} of days")
sw_true = np.sum(np.diff(s) != 0); sw_vit = np.sum(np.diff(path) != 0); sw_filt = np.sum(np.diff(alpha[:,1]>0.5) != 0)
print(f"regime switches: true {sw_true}, Viterbi {sw_vit}, filtered {sw_filt}  (filtering flickers more)")'''
CELLS["ts6b"] = r'''import numpy as np
# Baum-Welch (EM) from scratch, then: do more regimes really help out of sample?
rng = np.random.default_rng(17)

def sim(n, P, mu, sd):
    k = len(mu); s = np.zeros(n, int); r = np.zeros(n)
    for t in range(n):
        if t: s[t] = rng.choice(k, p=P[s[t-1]])
        r[t] = mu[s[t]] + sd[s[t]] * rng.standard_normal()
    return r, s

def fb(r, P, mu, sd, pi):
    B = np.exp(-0.5 * ((r[:, None] - mu) / sd)**2) / (sd * np.sqrt(2 * np.pi)) + 1e-300
    n, k = B.shape; a = np.zeros((n, k)); c = np.zeros(n)
    a[0] = pi * B[0]; c[0] = a[0].sum(); a[0] /= c[0]
    for t in range(1, n):
        a[t] = (a[t-1] @ P) * B[t]; c[t] = a[t].sum(); a[t] /= c[t]
    b = np.ones((n, k))
    for t in range(n - 2, -1, -1):
        b[t] = P @ (B[t+1] * b[t+1]) / c[t+1]
    return a, b, B, c

def baum_welch(r, k, iters=100, seed=0):
    g = np.random.default_rng(seed)
    q = np.quantile(r, np.linspace(0.2, 0.8, k)); mu = q + 0.01 * g.standard_normal(k)
    sd = np.full(k, r.std()) * np.linspace(0.6, 1.6, k)
    P = np.full((k, k), 0.05 / max(k - 1, 1)) + np.eye(k) * (0.95 - 0.05 / max(k - 1, 1)); pi = np.full(k, 1 / k)
    old = -np.inf
    for it in range(iters):
        a, b, B, c = fb(r, P, mu, sd, pi)
        gam = a * b; gam /= gam.sum(1, keepdims=True)                       # E-step: P(s_t | all data)
        xi = (a[:-1, :, None] * P[None] * (B[1:] * b[1:])[:, None, :]) / c[1:, None, None]
        P = xi.sum(0) / xi.sum((0, 2))[:, None]                             # M-step
        w = gam.sum(0); mu = gam.T @ r / w
        sd = np.sqrt(np.maximum((gam * (r[:, None] - mu)**2).sum(0) / w, 1e-4)); pi = gam[0]
        ll = np.log(c).sum()
        if ll - old < 1e-6: break
        old = ll
    return P, mu, sd, pi, ll, it

def loglik(r, P, mu, sd, pi):
    return np.log(fb(r, P, mu, sd, pi)[3]).sum()

Ptrue = np.array([[0.98, 0.02], [0.05, 0.95]]); mut = np.array([0.05, -0.10]); sdt = np.array([0.7, 2.0])
r, s = sim(3000, Ptrue, mut, sdt)
P2, mu2, sd2, pi2, ll2, its = baum_welch(r, 2)
o = np.argsort(sd2)
print(f"EM converged in {its} iterations")
print(f"sd    estimated {sd2[o].round(3)}   true {sdt}")
print(f"mean  estimated {mu2[o].round(3)}   true {mut}")
print(f"stay probabilities estimated {np.diag(P2)[o].round(3)}   true {np.diag(Ptrue)}")
print(f"(means are hard: their se is about sd/sqrt(days in regime) = {sdt[1]/np.sqrt(3000*0.286):.2f}% for the turbulent one)")

# Overfitting: fit 1 to 4 states on a short training sample, score on fresh data from the same 2-state world
train, _ = sim(750, Ptrue, mut, sdt); test, _ = sim(2000, Ptrue, mut, sdt)
print("\nstates  params  train loglik   BIC       test loglik per day")
for k in [1, 2, 3, 4]:
    if k == 1:
        m, v = train.mean(), train.std(); ll_tr = np.sum(-0.5*((train-m)/v)**2 - np.log(v*np.sqrt(2*np.pi)))
        ll_te = np.sum(-0.5*((test-m)/v)**2 - np.log(v*np.sqrt(2*np.pi))); npar = 2
    else:
        Pk, mk, sk, pk, ll_tr, _ = baum_welch(train, k, seed=k)
        ll_te = loglik(test, Pk, mk, sk, pk); npar = k * k + k   # k(k-1) transitions + 2k emission params
    bic = -2 * ll_tr + npar * np.log(len(train))
    print(f"{k:<7} {npar:<7} {ll_tr:10.1f}   {bic:8.1f}   {ll_te/len(test):10.4f}")
print("In-sample likelihood always rises with more states. BIC picks two; out of sample, three states add")
print("essentially nothing and four are worse. Extra regimes fit noise in the training data.")'''
