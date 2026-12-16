CELLS = {}
CELLS["pf1a"] = r'''import numpy as np
rng = np.random.default_rng(161)
# The true world: 20 stocks driven by 3 factors, monthly excess returns, no alpha.
N, K = 20, 3
B = np.column_stack([rng.normal(1.0, 0.25, N), rng.normal(0, 0.8, N), rng.normal(0, 0.8, N)])
F = np.diag([0.045, 0.025, 0.020]) ** 2              # factor vols 4.5%, 2.5%, 2.0% a month
D = np.diag(rng.uniform(0.05, 0.09, N) ** 2)         # specific vols 5% to 9% a month
Sigma = B @ F @ B.T + D
mu = B @ np.array([0.006, 0.002, 0.002])             # premia 0.6%, 0.2%, 0.2% a month
L = np.linalg.cholesky(Sigma)
theta2 = mu @ np.linalg.solve(Sigma, mu)             # true max squared Sharpe (monthly)
sr = lambda w, m, S: (w @ m) / np.sqrt(w @ S @ w)
ew = np.ones(N) / N
print(f"true maximum Sharpe {np.sqrt(12*theta2):.2f} a year;  1/N Sharpe {np.sqrt(12)*sr(ew, mu, Sigma):.2f}")
print("\n   T    E[in-sample SR^2]  theory   in-sample SR   true SR of est. weights   P(worse than 1/N)   median gross/net")
for T in (60, 120, 240, 600):
    th2, ins, outs, lev = [], [], [], []
    for _ in range(400):
        R = mu + rng.standard_normal((T, N)) @ L.T
        m, S = R.mean(0), np.cov(R.T)
        w = np.linalg.solve(S, m)                     # tangency direction from estimates
        th2.append(m @ w); ins.append(sr(w, m, S)); outs.append(sr(w, mu, Sigma))
        lev.append(np.abs(w).sum() / abs(w.sum()))
    theory = (T - 1) / (T - N - 2) * (theta2 + N / T)  # E[m' S^-1 m] for normal returns
    outs = np.array(outs)
    print(f"{T:>4}   {np.mean(th2):.4f}          {theory:.4f}   {np.sqrt(12)*np.mean(ins):5.2f}"
          f"          {np.sqrt(12)*outs.mean():5.2f}                    {np.mean(outs < sr(ew, mu, Sigma)):.2f}"
          f"              {np.median(lev):.1f}")
print("\nIn sample the optimiser always looks better than the truth allows; out of sample it is worse.")
print("Here even 50 years of data (T = 600) loses to 1/N almost every time.")'''
CELLS["pf1b"] = r'''import numpy as np
rng = np.random.default_rng(162)
# Same kind of 3-factor world, 20 stocks. One 50-year history, 10-year rolling window, rebalance every 6 months.
N = 20
B = np.column_stack([rng.normal(1.0, 0.25, N), rng.normal(0, 0.8, N), rng.normal(0, 0.8, N)])
Sigma = B @ np.diag([0.045, 0.025, 0.02])**2 @ B.T + np.diag(rng.uniform(0.05, 0.09, N)**2)
mu = B @ np.array([0.006, 0.002, 0.002])
gam = 4.0                                    # risk aversion, monthly units
T_all, W = 600, 120
R = mu + rng.standard_normal((T_all, N)) @ np.linalg.cholesky(Sigma).T

def mv_budget(m, S):                         # max m'w - gam/2 w'Sw  s.t. 1'w = 1 (closed form)
    a, b = np.linalg.solve(S, m), np.linalg.solve(S, np.ones(N))
    eta = (a.sum() - gam) / b.sum()
    return (a - eta * b) / gam
def proj_capped(V, cap):                    # rows of V onto {0 <= w <= cap, sum w = 1}, exactly
    V = np.atleast_2d(V)                     # sum(clip(v - tau, 0, cap)) is piecewise linear in tau:
    bp = np.sort(np.concatenate([V, V - cap], 1), 1)          # find the kink interval, then interpolate
    f = np.clip(V[:, None, :] - bp[:, :, None], 0, cap).sum(2)  # decreasing in tau
    j = np.clip((f >= 1).sum(1) - 1, 0, bp.shape[1] - 2)
    r = np.arange(len(V)); f0, f1 = f[r, j], f[r, j + 1]
    tau = bp[r, j] + (f0 - 1) / np.where(f0 > f1, f0 - f1, 1) * (bp[r, j + 1] - bp[r, j])
    return np.clip(V - tau[:, None], 0, cap)
def mv_long_only(M, S_list, cap=1.0, iters=150):   # accelerated projected gradient (FISTA), many at once
    M = np.atleast_2d(M); S3 = np.array(S_list).reshape(len(M), N, N)
    step = (1 / (gam * np.linalg.eigvalsh(S3)[:, -1]))[:, None]
    w = y = np.full((len(M), N), 1 / N); t = 1.0
    for _ in range(iters):
        w_new = proj_capped(y + step * (M - gam * np.einsum('kij,kj->ki', S3, y)), cap)
        t_new = (1 + np.sqrt(1 + 4 * t * t)) / 2
        y = w_new + (t - 1) / t_new * (w_new - w); w, t = w_new, t_new
    return w
def resampled_long_only(m, S, T, k=12):     # Michaud: average long-only optima over simulated histories
    Ls = np.linalg.cholesky(S)
    Rs = m + rng.standard_normal((k, T, N)) @ Ls.T
    Ms = Rs.mean(1); Ss = [np.cov(x.T) for x in Rs]
    return mv_long_only(Ms, Ss).mean(0)

rules = ["MV unconstrained", "MV long-only", "MV long-only resampled", "MV long-only, cap 10%",
         "MV, shrunk mean", "min variance", "1/N"]
hist = {r: [] for r in rules}
for t in range(W, T_all, 6):
    X = R[t - W:t]; m, S = X.mean(0), np.cov(X.T)
    m_shr = 0.25 * m + 0.75 * m.mean()       # pull every mean 75% of the way to the grand mean
    hist["MV unconstrained"].append(mv_budget(m, S))
    hist["MV long-only"].append(mv_long_only(m, [S])[0])
    hist["MV long-only resampled"].append(resampled_long_only(m, S, W))
    hist["MV long-only, cap 10%"].append(mv_long_only(m, [S], 0.10)[0])
    hist["MV, shrunk mean"].append(mv_budget(m_shr, S))
    g = np.linalg.solve(S, np.ones(N)); hist["min variance"].append(g / g.sum())
    hist["1/N"].append(np.ones(N) / N)
w_true = mv_budget(mu, Sigma)
ce = lambda w: 12 * (w @ mu - gam / 2 * w @ Sigma @ w)          # true certainty equivalent, a year
print(f"true-parameter optimum: CE {ce(w_true):.2%} a year, Sharpe {np.sqrt(12)*w_true@mu/np.sqrt(w_true@Sigma@w_true):.2f}\n")
print(f"{'rule':<24}{'true CE/yr':>11}{'true Sharpe':>12}{'turnover/reb':>14}{'gross lev':>11}{'max |w|':>9}")
for r in rules:
    Wt = np.array(hist[r])
    c = np.mean([ce(w) for w in Wt]); s = np.mean([np.sqrt(12)*w@mu/np.sqrt(w@Sigma@w) for w in Wt])
    to = np.abs(np.diff(Wt, axis=0)).sum(1).mean()
    print(f"{r:<24}{c:>10.2%}{s:>12.2f}{to:>14.2f}{np.abs(Wt).sum(1).mean():>11.2f}{np.abs(Wt).max(1).mean():>9.2f}")
print("\nturnover = sum of |weight changes| per rebalance; CE = mu'w - (gamma/2) w'Sigma w under the TRUE parameters")'''
CELLS["pf2a"] = r'''import numpy as np
rng = np.random.default_rng(175)
# Cross-section: N stocks, T months. Each stock has 3 standardised characteristics (think beta, value,
# momentum) plus a 4th "junk" one with no premium. Returns: r_it = f0_t + sum_k X_ikt f_kt + e_it.
N, T, K = 500, 240, 4
lam = np.array([0.005, 0.000, 0.003, 0.004, 0.000])     # true premia: intercept, beta, value, mom, junk
fvol = np.array([0.045, 0.020, 0.015, 0.020, 0.010])     # monthly vol of each factor return
def simulate(N, T):
    X = rng.standard_normal((N, K)); Xs, R = [], []
    for t in range(T):
        X = 0.95 * X + np.sqrt(1 - 0.95**2) * rng.standard_normal((N, K))  # characteristics drift slowly
        f = lam + fvol * rng.standard_normal(K + 1)
        R.append(f[0] + X @ f[1:] + 0.08 * rng.standard_normal(N)); Xs.append(X.copy())
    return np.array(Xs), np.array(R)
def fama_macbeth(Xs, R):
    lam_t = np.array([np.linalg.lstsq(np.column_stack([np.ones(len(r)), X]), r, rcond=None)[0]
                      for X, r in zip(Xs, R)])
    return lam_t.mean(0), lam_t.std(0, ddof=1) / np.sqrt(len(R))
Xs, R = simulate(N, T)
est, se = fama_macbeth(Xs, R)
se_th = np.sqrt(fvol**2 + 0.08**2 / N * np.r_[1, np.ones(K)]) / np.sqrt(T)   # factor noise + residual noise
names = ["intercept", "beta", "value", "momentum", "junk"]
print("Fama-MacBeth, one sample (premia in % per month)")
print(f"{'':<11}{'true':>7}{'estimate':>10}{'FM s.e.':>9}{'theory s.e.':>12}{'t-stat':>8}")
for i, n in enumerate(names):
    print(f"{n:<11}{100*lam[i]:>7.2f}{100*est[i]:>10.3f}{100*se[i]:>9.3f}{100*se_th[i]:>12.3f}{est[i]/se[i]:>8.2f}")
# Coverage: does the 95% interval contain the truth 95% of the time?
hits = np.zeros(K + 1)
for _ in range(150):
    e, s = fama_macbeth(*simulate(150, 120))
    hits += np.abs(e - lam) < 1.96 * s
print("\n95% interval coverage over 150 samples (N = 150, T = 120):", np.round(hits / 150, 2))
# Errors in variables: use betas ESTIMATED from 60 months instead of the true exposure
true_b = rng.normal(1, 0.3, N); f_m = 0.006 + 0.045 * rng.standard_normal(60 + T)
Rm = np.outer(f_m, true_b) + 0.08 * rng.standard_normal((60 + T, N))
bh = ((f_m[:60] - f_m[:60].mean()) @ (Rm[:60] - Rm[:60].mean(0))) / ((f_m[:60] - f_m[:60].mean())**2).sum()
lam_true_b = np.mean([np.polyfit(true_b, r, 1)[0] for r in Rm[60:]])
lam_est_b = np.mean([np.polyfit(bh, r, 1)[0] for r in Rm[60:]])
var_noise = 0.08**2 / ((f_m[:60] - f_m[:60].mean())**2).sum()     # sampling variance of each beta estimate
print(f"\nerrors in variables: market premium with true betas {100*lam_true_b:.3f}%, with estimated betas {100*lam_est_b:.3f}%")
print(f"attenuation {lam_est_b/lam_true_b:.2f} vs reliability var(b)/(var(b)+noise) = {true_b.var()/(true_b.var()+var_noise):.2f}")'''
CELLS["pf2b"] = r'''import numpy as np
rng = np.random.default_rng(172)
# 20 years of monthly factor returns: market, size, value, momentum (value and momentum correlated -0.3)
T = 240
m = np.array([0.006, 0.002, 0.003, 0.006]); s = np.array([0.045, 0.030, 0.030, 0.045])
C = np.eye(4); C[2, 3] = C[3, 2] = -0.3
f = m + rng.standard_normal((T, 4)) @ np.linalg.cholesky(np.outer(s, s) * C).T
fundA = f @ np.array([1.0, 0.0, 0.5, 0.4]) + 0.015 * rng.standard_normal(T)      # no skill: factor tilts only
fundB = 0.0025 + f[:, 0] + 0.020 * rng.standard_normal(T)                       # true alpha 0.25% a month
def ols(y, X):
    X = np.column_stack([np.ones(len(y)), X]); b = np.linalg.lstsq(X, y, rcond=None)[0]
    e = y - X @ b; s2 = e @ e / (len(y) - X.shape[1])
    se = np.sqrt(s2 * np.diag(np.linalg.inv(X.T @ X)))
    return b, b / se, 1 - e.var() / y.var(), np.sqrt(s2)
for name, y in (("fund A (factor tilts, no alpha)", fundA), ("fund B (true alpha 3% a year)", fundB)):
    print(name, f": Sharpe {np.sqrt(12)*y.mean()/y.std():.2f}")
    for lab, X in (("CAPM", f[:, :1]), ("4-factor", f)):
        b, t, r2, se = ols(y, X)
        print(f"   {lab:<9} alpha {12*b[0]:6.2%} a year (t = {t[0]:5.2f})   betas {np.round(b[1:], 2)}   R^2 {r2:.2f}")
_, _, _, sB = ols(fundB, f)
print(f"\nexpected t-stat of fund B's alpha after T months: alpha*sqrt(T)/resid vol = {0.0025*np.sqrt(T)/0.02:.2f}")
print(f"months needed for an expected t of 2: (2*0.02/0.0025)^2 = {(2*0.02/0.0025)**2:.0f}  (= {(2*0.02/0.0025)**2/12:.0f} years)")
print(f"appraisal (information) ratio of fund B: {12*0.0025/(np.sqrt(12)*0.02):.2f} a year")'''
CELLS["pf2c"] = r'''import numpy as np
rng = np.random.default_rng(173)
# A Barra-style cross-sectional regression for one month: 300 stocks, 6 industries, 2 styles (size, value).
N, G = 300, 6
ind = rng.integers(0, G, N)
size = rng.standard_normal(N); value = -0.5 * size + np.sqrt(0.75) * rng.standard_normal(N)  # cheap stocks are small
X = np.column_stack([np.eye(G)[ind], size, value])          # industry dummies span the intercept
cap = np.exp(1.5 * size); wts = np.sqrt(cap) / np.sqrt(cap).sum()   # regression weights ~ sqrt(market cap)
f_true = np.r_[rng.normal(0.01, 0.03, G), -0.004, 0.006]
r = X @ f_true + 0.07 * rng.standard_normal(N) / np.sqrt(wts * N)  # bigger stocks have less specific noise
Wd = np.diag(wts)
P = np.linalg.solve(X.T @ Wd @ X, X.T @ Wd)                  # rows = factor-mimicking portfolios
f_hat = P @ r
print("WLS factor returns (true -> estimated):")
for k, nm in enumerate([f"industry {g}" for g in range(G)] + ["size", "value"]):
    print(f"   {nm:<11} {f_true[k]:7.4f} -> {f_hat[k]:7.4f}")
print("\nexposures of the factor-mimicking portfolios, P @ X (should be the identity):")
print(np.round(P @ X, 10)[-2:])
v = P[-1]
print(f"\npure value portfolio: long {v[v>0].sum():.2f}, short {v[v<0].sum():.2f}, net {v.sum():.1e},"
      f" size exposure {v@size:.1e}, value exposure {v@value:.2f}")
# The naive alternative: long the top third by value, short the bottom third
hi, lo = value > np.quantile(value, 2/3), value < np.quantile(value, 1/3)
naive = hi / hi.sum() - lo / lo.sum()
print(f"naive top-minus-bottom third: value exposure {naive@value:.2f}, size exposure {naive@size:.2f},"
      f" largest industry net {np.abs(np.eye(G)[ind].T @ naive).max():.2f}")
print(f"its 'value return' {naive@r:.4f} mixes in size: {naive@value:.2f}*value + ({naive@size:.2f})*size = "
      f"{naive@value*f_true[-1] + naive@size*f_true[-2]:.4f} plus industry and specific noise")'''
CELLS["pf3a"] = r'''import numpy as np
rng = np.random.default_rng(181)
# Truth: 100 stocks, 4 factors (market + 3 sector-like), daily returns.
N, K = 100, 4
B = np.column_stack([rng.normal(1, 0.3, N)] + [(rng.integers(0, 3, N) == j) * rng.normal(1, 0.2, N) for j in range(3)])
Fc = np.diag([0.010, 0.006, 0.006, 0.006]) ** 2
D = rng.uniform(0.010, 0.025, N) ** 2
Sigma = B @ Fc @ B.T + np.diag(D)
Lf = np.linalg.cholesky(Fc)
one = np.ones(N); var_opt = 1 / (one @ np.linalg.solve(Sigma, one))
def lw_identity(X):                                     # Ledoit-Wolf towards a scaled identity (Linear algebra lesson 3)
    Xc = X - X.mean(0); T = len(X); S = Xc.T @ Xc / T
    mI = np.trace(S) / N; d2 = ((S - mI * np.eye(N))**2).sum() / N
    b2 = ((Xc**2).sum(1)**2).sum() / T**2 / N - (S**2).sum() / (T * N)
    dl = min(b2, d2) / d2
    return dl * mI * np.eye(N) + (1 - dl) * S, dl
def pca_model(S, k):                                    # top-k eigenvectors + diagonal remainder
    ev, V = np.linalg.eigh(S); V, ev = V[:, -k:], ev[-k:]
    C = (V * ev) @ V.T
    return C + np.diag(np.diag(S - C))
def known_factor_model(X, f):                           # time-series regression on observed factor returns
    G = np.column_stack([np.ones(len(f)), f]); coef = np.linalg.lstsq(G, X, rcond=None)[0]
    E = X - G @ coef; Bh = coef[1:].T
    return Bh @ np.cov(f.T) @ Bh.T + np.diag(E.var(0, ddof=K + 1))
print(f"true GMV vol {np.sqrt(252*var_opt):.2%} a year.  Columns: true variance of the estimated GMV / optimum,")
print("and in brackets predicted variance / true variance (below 1 means the model flatters itself)\n")
print(f"{'T (N/T)':<12}{'sample':>16}{'Ledoit-Wolf':>16}{'PCA, 4 factors':>17}{'known factors':>17}")
for T in (120, 250, 500, 1000):
    res = {k: [] for k in ("s", "lw", "pca", "fm")}
    for _ in range(25):
        f = rng.standard_normal((T, K)) @ Lf.T
        X = f @ B.T + rng.standard_normal((T, N)) * np.sqrt(D)
        S = np.cov(X.T)
        for key, Sh in (("s", S), ("lw", lw_identity(X)[0]), ("pca", pca_model(S, K)), ("fm", known_factor_model(X, f))):
            w = np.linalg.solve(Sh, one); w /= w.sum()
            res[key].append((w @ Sigma @ w / var_opt, (w @ Sh @ w) / (w @ Sigma @ w)))
    row = f"{T:>5} ({N/T:.2f})"
    for key in ("s", "lw", "pca", "fm"):
        a = np.array(res[key]).mean(0); row += f"{a[0]:>10.2f} ({a[1]:.2f})"
    print(row)
print(f"\nrandom-matrix rule for the sample GMV: true/optimum ~ 1/(1-N/T), predicted/true ~ (1-N/T)^2:")
print("   " + "   ".join(f"T={T}: {1/(1-N/T):.2f}, {(1-N/T)**2:.2f}" for T in (120, 250, 500, 1000)))'''
CELLS["pf3b"] = r'''import numpy as np
rng = np.random.default_rng(182)
# Risk decomposition under a factor model, Sigma = B F B' + D. 60 stocks, factors: market, value, momentum.
N = 60
B = np.column_stack([rng.normal(1, 0.25, N), rng.standard_normal(N), rng.standard_normal(N)])
F = np.array([[0.16**2, 0, 0], [0, 0.04**2, -0.3*0.04*0.06], [0, -0.3*0.04*0.06, 0.06**2]])   # annual
D = np.diag(rng.uniform(0.20, 0.40, N) ** 2)
Sigma = B @ F @ B.T + D
sig = rng.standard_normal(N) + 0.8 * B[:, 2]            # a signal that is partly momentum in disguise
ports = {"equal weight, long only": np.ones(N) / N,
         "long-short on the signal": (sig - sig.mean()) / np.abs(sig - sig.mean()).sum()}
for name, w in ports.items():
    vol = np.sqrt(w @ Sigma @ w); x = B.T @ w            # factor exposures
    fac_var, spec_var = x @ F @ x, w @ D @ w
    mcr = Sigma @ w / vol                                # marginal contribution to risk, d vol / d w
    cr = w * mcr                                         # contributions; Euler: they add up to vol
    h = 1e-6; e0 = np.zeros(N); e0[0] = h
    fd = (np.sqrt((w + e0) @ Sigma @ (w + e0)) - vol) / h
    fcon = x * (F @ x) / vol                             # factor-level contributions
    print(f"{name}: vol {vol:.2%}, exposures (mkt, val, mom) = {np.round(x, 2)}")
    print(f"   variance split: factor {fac_var/vol**2:.0%}, specific {spec_var/vol**2:.0%}")
    print(f"   factor contributions to vol (mkt, val, mom): {np.round(fcon, 4)}  + specific {spec_var/vol:.4f}"
          f"  = {fcon.sum() + spec_var/vol:.4f}")
    print(f"   Euler check: sum of w_i * MCR_i = {cr.sum():.6f} vs vol {vol:.6f};  MCR_0 {mcr[0]:.5f} vs finite diff {fd:.5f}")
    top = np.argsort(-np.abs(cr))[:3]
    print(f"   largest contributors: stocks {top}, shares of risk {np.round(cr[top]/vol, 3)}\n")
# Hedge the market: subtract beta-weighted index exposure, recompute
w = ports["long-short on the signal"]; x = B.T @ w
wh = w - x[0] * np.ones(N) / B[:, 0].sum()              # short x_mkt units of a beta-1 basket
print(f"after a market hedge: exposures {np.round(B.T @ wh, 3)}, vol {np.sqrt(wh @ Sigma @ wh):.2%}")'''
CELLS["pf3c"] = r'''import numpy as np
# Diversification has a floor: with average correlation rho, an equal-weight portfolio of N stocks
# with vol sigma has variance sigma^2 * (rho + (1 - rho)/N).
sigma = 0.30
print(" N     rho=0     rho=0.1   rho=0.3   (annual vol of the equal-weight portfolio)")
for N in (1, 5, 10, 30, 100, 1000):
    print(f"{N:>4}" + "".join(f"   {sigma*np.sqrt(r + (1-r)/N):7.2%}" for r in (0, 0.1, 0.3)))
print(f"floor as N -> infinity: {sigma*np.sqrt(0.1):.2%} at rho = 0.1, {sigma*np.sqrt(0.3):.2%} at rho = 0.3")
# Simulate to check one cell: N = 30, rho = 0.3, one common factor
rng = np.random.default_rng(183)
N, T, rho = 30, 200_000, 0.3
z = np.sqrt(rho) * rng.standard_normal((T, 1)) + np.sqrt(1 - rho) * rng.standard_normal((T, N))
print(f"\nsimulated N = 30, rho = 0.3: {sigma*z.mean(1).std():.2%} vs formula {sigma*np.sqrt(rho + (1-rho)/N):.2%}")
# Specific risk of a long-short book shrinks like 1/sqrt(N): n names at weight 2/n each, variance n*(2/n)^2*s^2
# (its factor risk, if it has any, does not shrink)
for n in (20, 80, 320):
    print(f"long-short book of {n:>3} names, 25% specific vol each, gross 2: specific vol {0.25*np.sqrt(n*(2/n)**2):.2%}")'''
CELLS["pf4a"] = r'''import numpy as np
# Four asset classes: equities, government bonds, commodities, credit (annual vols and correlations)
names = ["equities", "bonds", "commodities", "credit"]
vol = np.array([0.16, 0.06, 0.20, 0.09])
C = np.array([[1, -0.2, 0.3, 0.6], [-0.2, 1, 0.0, 0.3], [0.3, 0.0, 1, 0.2], [0.6, 0.3, 0.2, 1]])
S = np.outer(vol, vol) * C
def erc(S, b=None, sweeps=200):          # cyclical coordinate descent on 1/2 y'Sy - sum b_i log y_i (convex)
    n = len(S); b = np.ones(n) / n if b is None else b; y = 1 / np.sqrt(np.diag(S))
    for _ in range(sweeps):
        for i in range(n):
            a = S[i] @ y - S[i, i] * y[i]  # sum over j != i of S_ij y_j
            y[i] = (-a + np.sqrt(a * a + 4 * S[i, i] * b[i])) / (2 * S[i, i])
    return y / y.sum()
def rc(w, S):                            # percentage risk contributions w_i (S w)_i / w'Sw
    return w * (S @ w) / (w @ S @ w)
g = np.linalg.solve(S, np.ones(4))
rules = {"1/N": np.ones(4) / 4, "inverse vol": (1 / vol) / (1 / vol).sum(), "risk parity (ERC)": erc(S), "min variance": g / g.sum()}
print(f"{'rule':<19}" + "".join(f"{n:>13}" for n in names) + f"{'vol':>8}{'lev for 10%':>12}")
for k, w in rules.items():
    print(f"{k:<19}" + "".join(f"{x:>13.1%}" for x in w) + f"{np.sqrt(w@S@w):>8.2%}{0.10/np.sqrt(w@S@w):>12.2f}")
    print(f"{'  risk share':<19}" + "".join(f"{x:>13.1%}" for x in rc(w, S)))
v = {k: np.sqrt(w @ S @ w) for k, w in rules.items()}
print(f"\nordering (Maillard, Roncalli, Teiletche): min var {v['min variance']:.2%} <= ERC {v['risk parity (ERC)']:.2%} <= 1/N {v['1/N']:.2%}")
# With one common correlation, ERC is exactly inverse volatility
Ceq = np.full((4, 4), 0.3) + 0.7 * np.eye(4); Seq = np.outer(vol, vol) * Ceq
print(f"equal correlations: ERC {np.round(erc(Seq), 4)} vs inverse vol {np.round((1/vol)/(1/vol).sum(), 4)}")
# If every asset has the same Sharpe ratio and correlations are equal, max Sharpe = inverse vol = ERC
mu = 0.3 * vol; t = np.linalg.solve(Seq, mu)
print(f"same Sharpe 0.3, equal correlations: tangency {np.round(t/t.sum(), 4)}")
mu = 0.3 * vol
for k, w in rules.items():
    print(f"   Sharpe of {k:<18} with SR 0.3 for every asset (true correlations): {w@mu/np.sqrt(w@S@w):.3f}")
tt = np.linalg.solve(S, mu); print(f"   maximum possible: {np.sqrt(mu@tt):.3f}")'''
CELLS["pf4b"] = r'''import numpy as np
rng = np.random.default_rng(191)
def hrp(S):
    """Hierarchical risk parity (Lopez de Prado, 2016), from scratch."""
    n = len(S); sd = np.sqrt(np.diag(S)); R = S / np.outer(sd, sd)
    d = np.sqrt(np.clip((1 - R) / 2, 0, None))                    # correlation distance
    dd = np.sqrt(((d[:, None, :] - d[None, :, :])**2).sum(2))      # distance between distance profiles
    clusters = {i: [i] for i in range(n)}; Dm = dd.copy(); np.fill_diagonal(Dm, np.inf)
    ids = list(range(n)); nxt = n
    while len(ids) > 1:                                            # single-linkage agglomeration
        sub = Dm[np.ix_(ids, ids)]; a, b = np.unravel_index(np.argmin(sub), sub.shape)
        i, j = ids[a], ids[b]
        clusters[nxt] = clusters[i] + clusters[j]                  # left-then-right keeps the tree order
        newrow = np.minimum(Dm[i], Dm[j])
        Dm = np.pad(Dm, ((0, 1), (0, 1)), constant_values=np.inf)
        Dm[nxt, :len(newrow)] = newrow; Dm[:len(newrow), nxt] = newrow; Dm[nxt, nxt] = np.inf
        ids = [k for k in ids if k not in (i, j)] + [nxt]; nxt += 1
    order = clusters[ids[0]]                                       # quasi-diagonal order
    w = np.ones(n); stack = [order]
    while stack:                                                   # recursive bisection
        c = stack.pop()
        if len(c) < 2: continue
        L, Rr = c[:len(c)//2], c[len(c)//2:]
        def cvar(idx):
            iv = 1 / np.diag(S)[idx]; iv /= iv.sum(); return iv @ S[np.ix_(idx, idx)] @ iv
        aL = 1 - cvar(L) / (cvar(L) + cvar(Rr))
        w[L] *= aL; w[Rr] *= 1 - aL; stack += [L, Rr]
    return w / w.sum(), order
def erc(S, sweeps=100):
    n = len(S); y = 1 / np.sqrt(np.diag(S))
    for _ in range(sweeps):
        for i in range(n):
            a = S[i] @ y - S[i, i] * y[i]; y[i] = (-a + np.sqrt(a*a + 4*S[i, i]/n)) / (2*S[i, i])
    return y / y.sum()
def gmv(S): g = np.linalg.solve(S, np.ones(len(S))); return g / g.sum()
# Truth: 30 assets in 3 blocks (within-block correlation 0.6, across 0.15), vols 10% to 40%
N = 30; blk = np.repeat([0, 1, 2], 10)
Ct = np.where(blk[:, None] == blk[None, :], 0.6, 0.15); np.fill_diagonal(Ct, 1)
vol = rng.uniform(0.10, 0.40, N); St = np.outer(vol, vol) * Ct / 252
perm = rng.permutation(N); St = St[np.ix_(perm, perm)]                # hide the block structure
w, order = hrp(St)
print("HRP on the true covariance: quasi-diagonal order puts blocks together:", (blk[perm][order]).tolist())
Lt = np.linalg.cholesky(St); opt = gmv(St) @ St @ gmv(St)
rules = {"min variance (sample)": gmv, "inverse variance": lambda S: (1/np.diag(S))/(1/np.diag(S)).sum(),
         "risk parity (ERC)": erc, "HRP": lambda S: hrp(S)[0], "1/N": lambda S: np.ones(N)/N}
print(f"\n{'':<22}" + "".join(f"{'T = '+str(T)+' days':>26}" for T in (40, 120, 500)))
print(f"{'':<22}" + "   true var/opt  instability" * 3)
out = {k: {} for k in rules}
for T in (40, 120, 500):
    acc = {k: [] for k in rules}
    for _ in range(40):
        ws = {}
        for rep in range(2):                                         # two independent samples
            X = rng.standard_t(5, (T, N)) * np.sqrt(3/5) @ Lt.T        # fat tails (t, 5 d.f.), same covariance
            S = np.cov(X.T) + 1e-10 * np.eye(N)
            for k, f in rules.items():
                if k.startswith("min") and T <= N: continue
                ws.setdefault(k, []).append(f(S))
        for k, (wa, wb) in ws.items():
            acc[k].append(((wa @ St @ wa) / opt, np.abs(wa - wb).sum()))
    for k in rules:
        out[k][T] = np.mean(acc[k], 0) if acc[k] else None
for k in rules:
    print(f"{k:<22}" + "".join(f"{'singular':>26}" if out[k][T] is None else f"{out[k][T][0]:>15.2f}{out[k][T][1]:>11.2f}" for T in (40, 120, 500)))
print("\ninstability = sum |w_a - w_b| between two independent samples of the same market")'''
CELLS["pf4c"] = r'''import numpy as np
rng = np.random.default_rng(193)
# Black-Litterman with five assets (annual units)
names = ["India eq", "US eq", "EM eq", "Govt bonds", "Gold"]
vol = np.array([0.20, 0.16, 0.22, 0.06, 0.15])
C = np.array([[1, .6, .7, -.1, .1], [.6, 1, .7, -.2, 0], [.7, .7, 1, -.1, .1], [-.1, -.2, -.1, 1, .2], [.1, 0, .1, .2, 1]])
S = np.outer(vol, vol) * C
w_mkt = np.array([0.10, 0.45, 0.15, 0.25, 0.05]); delta, tau = 2.5, 0.05
pi = delta * S @ w_mkt                                   # implied equilibrium excess returns (reverse optimisation)
print("assets:", names)
print("implied returns pi:", np.round(pi, 4))
P = np.array([[1, -1, 0, 0, 0.0]]); q = np.array([0.03])  # view: India beats the US by 3% a year
Om = np.diag(np.diag(P @ (tau * S) @ P.T))              # He-Litterman default: view as uncertain as the prior
A = np.linalg.inv(tau * S) + P.T @ np.linalg.inv(Om) @ P
mu1 = np.linalg.solve(A, np.linalg.solve(tau * S, pi) + P.T @ np.linalg.solve(Om, q))
mu2 = pi + tau * S @ P.T @ np.linalg.solve(P @ (tau * S) @ P.T + Om, q - P @ pi)
print(f"\nprior spread P pi = {(P@pi)[0]:.4f}, view q = {q[0]:.4f}, posterior spread P mu = {(P@mu1)[0]:.4f}")
print(f"two formulas agree: max |mu1 - mu2| = {np.abs(mu1 - mu2).max():.1e}")
w_bl = np.linalg.solve(delta * S, mu1)
print("posterior mu:      ", np.round(mu1, 4))
print("weights  mkt:", np.round(w_mkt, 4), "\n         BL: ", np.round(w_bl, 4))
print("change   BL - mkt:", np.round(w_bl - w_mkt, 4), " (only the assets in the view move, equal and opposite)")
lam_v = (tau / delta) * np.linalg.solve(P @ (tau * S) @ P.T + Om, q - P @ pi)
print(f"formula (tau/delta) P' (P tau S P' + Omega)^-1 (q - P pi) gives a tilt of {lam_v[0]:.4f} on the view portfolio")
for s in (1e-4, 0.25, 1, 4, 1e4):
    m = pi + tau * S @ P.T @ np.linalg.solve(P @ (tau * S) @ P.T + s * Om, q - P @ pi)
    print(f"   Omega x {s:>7g}: posterior spread {(P@m)[0]:.4f},  India weight {np.linalg.solve(delta*S, m)[0]:.3f}")
# The alternative: plug 10 years of sample means into mean-variance
Xm = pi / 12 + rng.standard_normal((120, 5)) @ np.linalg.cholesky(S / 12).T   # 120 months, true mean pi/12
mu_hist = 12 * Xm.mean(0)
print("\n10-year sample means:", np.round(mu_hist, 4), " (truth = pi)")
print("naive MV weights from them:", np.round(np.linalg.solve(delta * S, mu_hist), 2))'''
CELLS["pf5a"] = r'''import numpy as np
rng = np.random.default_rng(201)
# The fundamental law: IR ~ IC * sqrt(breadth). Each month, N stocks have residual returns sigma*z_i.
# Your score s_i = IC*z_i + sqrt(1-IC^2)*noise has correlation IC with the outcome. Hold w_i ~ s_i / sigma.
def run(N, IC, months=1200, rule="linear"):
    z = rng.standard_normal((months, N))
    s = IC * z + np.sqrt(1 - IC**2) * rng.standard_normal((months, N))
    w = s if rule == "linear" else np.sign(s) if rule == "sign" else (s > 1.2816) * 1.0 - (s < -1.2816)
    pnl = (w * z).sum(1)                                  # sigma cancels: w ~ s/sigma, return sigma*z
    tc = np.corrcoef(w.ravel(), s.ravel())[0, 1]
    return np.sqrt(12) * pnl.mean() / pnl.std(), tc
print(f"{'N':>5}{'IC':>7}{'simulated IR':>14}{'IC*sqrt(12N)':>14}{'exact':>8}")
for N in (50, 200, 1000):
    for IC in (0.02, 0.05):
        ir, _ = run(N, IC)
        print(f"{N:>5}{IC:>7.2f}{ir:>14.2f}{IC*np.sqrt(12*N):>14.2f}{IC*np.sqrt(12*N)/np.sqrt(1+IC**2):>8.2f}")
print("(exact per-period IR is IC*sqrt(N)/sqrt(1 + IC^2); the standard error of each simulated IR is about 0.1)")
print("\nTransfer coefficient: constraints keep only part of the signal. IR ~ TC * IC * sqrt(BR)")
for rule in ("linear", "sign", "top and bottom decile"):
    ir, tc = run(500, 0.03, rule=rule)
    print(f"   {rule:<22} TC {tc:.3f}   IR {ir:.2f}   TC*IC*sqrt(12N) = {tc*0.03*np.sqrt(12*500):.2f}")
print(f"   theory for sign(s): TC = sqrt(2/pi) = {np.sqrt(2/np.pi):.3f}")
print("\nIC needed for an IR of 1:")
for N, f in ((500, 12), (500, 52), (3000, 252), (20, 4)):
    print(f"   {N:>5} stocks rebalanced {f:>3} times a year: IC = 1/sqrt({N*f}) = {1/np.sqrt(N*f):.4f}")'''
CELLS["pf5b"] = r'''import numpy as np
rng = np.random.default_rng(202)
# 1. Square-root impact: cost per unit traded ~ half-spread + Y * sigma_daily * sqrt(Q / ADV)
half_spread, Y, sig_d = 0.0005, 0.8, 0.02
print("cost of trading Q shares, as a fraction of ADV (daily vol 2%, spread 10 bp, Y = 0.8):")
for p in (0.001, 0.01, 0.05, 0.1, 0.25):
    c = half_spread + Y * sig_d * np.sqrt(p)
    print(f"   Q/ADV {p:>6.1%}: {1e4*c:6.1f} bp per unit traded")
# Capacity: alpha a per unit of capital, cost per unit grows like sqrt(AUM), so profit = a*A - k*A^1.5
a, k = 0.04, 0.04 / np.sqrt(5000)     # costs eat all the alpha at AUM = 5,000 crore
A = np.linspace(1, 6000, 60000); prof = a * A - k * A**1.5
print(f"\ncapacity: profit peaks at AUM {A[prof.argmax()]:.0f} crore; formula (2a/3k)^2 = {(2*a/(3*k))**2:.0f}; break-even at {(a/k)**2:.0f}")
# 2. Trade partially towards a decaying signal. 50 assets, AR(1) alpha with half-life of 3 months.
N, T, phi, sig = 50, 2400, 0.5 ** (1/3), 0.06
kappa = 0.008                                        # quadratic impact: cost = kappa * sum(dw^2) / 2 per month
x = rng.standard_normal(N); alphas = []
for t in range(T):
    x = phi * x + np.sqrt(1 - phi**2) * rng.standard_normal(N); alphas.append(0.004 * x)
alphas = np.array(alphas); rets = alphas + sig * rng.standard_normal((T, N))
target = alphas / (2.0 * sig**2)                     # Markowitz target, risk aversion 2
print(f"\n{'trade rate':>10}{'gross SR':>10}{'cost/yr':>9}{'net SR':>8}{'turnover/mo':>13}")
best = None
for rate in (1.0, 0.5, 0.3, 0.2, 0.1, 0.05):
    w = np.zeros(N); pnl, cost, to = [], [], []
    for t in range(T - 1):
        dw = rate * (target[t] - w); w = w + dw
        pnl.append(w @ rets[t + 1]); cost.append(kappa / 2 * dw @ dw); to.append(np.abs(dw).sum())
    pnl, cost = np.array(pnl), np.array(cost); net = pnl - cost
    sr_n = np.sqrt(12) * net.mean() / net.std()
    print(f"{rate:>10.2f}{np.sqrt(12)*pnl.mean()/pnl.std():>10.2f}{12*cost.mean():>9.2%}{sr_n:>8.2f}{np.mean(to):>13.2f}")
    best = max(best or (sr_n, rate), (sr_n, rate))
print(f"best trade rate {best[1]}: trading all the way to the target every month is not optimal once costs exist")'''
CELLS["pf5c"] = r'''import numpy as np
rng = np.random.default_rng(203)
# 300 stocks, 10 sectors, betas around 1. A raw signal that is partly real alpha and partly beta and sector tilts.
N, G, T = 300, 10, 120
sec = rng.integers(0, G, N); beta = rng.normal(1, 0.3, N); Sd = np.eye(G)[sec]
alpha = 0.002 * rng.standard_normal(N)                       # true monthly alpha, persistent
signal = alpha / 0.002 + 1.0 * (beta - 1) / 0.3 + 1.5 * Sd @ rng.standard_normal(G)
w_raw = (signal - signal.mean()); w_raw /= np.abs(w_raw).sum()   # dollar neutral, gross 1
X = np.column_stack([beta, Sd])                              # neutralise beta and every sector (sectors span 1)
w_neu = w_raw - X @ np.linalg.lstsq(X, w_raw, rcond=None)[0]     # residual of a regression of w on X
w_neu /= np.abs(w_neu).sum()
print("exposures      beta     largest sector   net dollars")
for nm, w in (("raw", w_raw), ("neutral", w_neu)):
    print(f"{nm:<10}{w@beta:>9.3f}{np.abs(Sd.T@w).max():>14.3f}{w.sum():>16.1e}")
mkt = 0.006 + 0.045 * rng.standard_normal(T); fs = 0.025 * rng.standard_normal((T, G))
eps = 0.07 * rng.standard_normal((T, N))
R = np.outer(mkt, beta) + fs @ Sd.T + alpha + eps
print("\nattribution of the average monthly return (%) and of the variance")
print(f"{'':<10}{'total':>8}{'market':>8}{'sector':>8}{'alpha':>8}{'noise':>8}{'ann. IR':>9}{'var share mkt+sec':>19}")
for nm, w in (("raw", w_raw), ("neutral", w_neu)):
    parts = np.column_stack([mkt * (w @ beta), fs @ (Sd.T @ w), np.full(T, w @ alpha), eps @ w])
    tot = parts.sum(1)
    sh = (parts[:, 0] + parts[:, 1]).var() / tot.var()
    print(f"{nm:<10}{100*tot.mean():>8.3f}" + "".join(f"{100*p:>8.3f}" for p in parts.mean(0))
          + f"{np.sqrt(12)*tot.mean()/tot.std():>9.2f}{sh:>19.0%}")
print(f"\nexpected alpha per month: raw {100*w_raw@alpha:.3f}%, neutral {100*w_neu@alpha:.3f}%;"
      f" corr(w_raw, w_neu) = {np.corrcoef(w_raw, w_neu)[0,1]:.2f}")'''
