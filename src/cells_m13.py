CELLS = {}
CELLS["ci1a"] = r'''import numpy as np
rng = np.random.default_rng(13)
# Do firms that announce buybacks earn more over the next year?
# Confounder: cheapness (book-to-market, standardised). Cheap firms buy back more AND earn the value premium.
N = 100_000
x = rng.standard_normal(N)                       # value score
tau_i = 0.01 + 0.01 * x                          # true effect of a buyback on 12m return: 1% on average, larger for cheap firms
y0 = 0.06 + 0.04 * x + 0.20 * rng.standard_normal(N)   # return without a buyback (value premium 4% per s.d.)
y1 = y0 + tau_i                                  # return with a buyback (both potential outcomes exist in a simulation)
e = 1 / (1 + np.exp(-(-0.5 + 1.5 * x)))         # propensity: cheap firms are far more likely to buy back
d = rng.random(N) < e
y = np.where(d, y1, y0)                          # we only ever see one of them

ate, att = tau_i.mean(), tau_i[d].mean()
naive = y[d].mean() - y[~d].mean()
sel = y0[d].mean() - y0[~d].mean()               # selection bias: treated firms would have done better anyway
print(f"share of firms treated            {d.mean():.3f}")
print(f"true ATE                          {100*ate:6.2f}%")
print(f"true ATT                          {100*att:6.2f}%   (treated firms are cheap, and the effect is bigger for cheap firms)")
print(f"naive difference in means         {100*naive:6.2f}%")
print(f"selection bias E[Y0|D=1]-E[Y0|D=0] {100*sel:6.2f}%")
print(f"ATT + selection bias              {100*(att+sel):6.2f}%   (an identity: equals the naive difference exactly)")

# Randomise instead: a coin decides who buys back
dr = rng.random(N) < 0.5
yr = np.where(dr, y1, y0)
diff = yr[dr].mean() - yr[~dr].mean()
se = np.sqrt(yr[dr].var(ddof=1) / dr.sum() + yr[~dr].var(ddof=1) / (~dr).sum())
print(f"\nrandomised difference             {100*diff:6.2f}%   s.e. {100*se:.2f}%, true ATE {100*ate:.2f}%")

# Back to observational data: adjust for the confounder
X = np.column_stack([np.ones(N), d, x])
b = np.linalg.lstsq(X, y, rcond=None)[0]
vw = np.sum(tau_i * e * (1 - e)) / np.sum(e * (1 - e))
print(f"regression y ~ d + x              {100*b[1]:6.2f}%   theory: effects weighted by e(1-e) = {100*vw:.2f}%, not the ATE")
# Inverse propensity weighting with a logistic propensity fitted by Newton's method
Z = np.column_stack([np.ones(N), x]); w = np.zeros(2)
for _ in range(25):
    p = 1 / (1 + np.exp(-Z @ w))
    g = Z.T @ (d - p); H = (Z * (p * (1 - p))[:, None]).T @ Z
    w += np.linalg.solve(H, g)
p = 1 / (1 + np.exp(-Z @ w))
ipw = np.mean(d * y / p) - np.mean((~d) * y / (1 - p))
ipw_h = np.sum(d * y / p) / np.sum(d / p) - np.sum((~d) * y / (1 - p)) / np.sum((~d) / (1 - p))
print(f"fitted propensity coefficients    {w.round(3)}   (true [-0.5, 1.5])")
print(f"IPW (Horvitz-Thompson)            {100*ipw:6.2f}%")
print(f"IPW (normalised, Hajek)           {100*ipw_h:6.2f}%   target ATE {100*ate:.2f}%")
print(f"largest weight 1/p among treated  {np.max(1/p[d]):.1f}   (overlap is fine here; weights explode when it isn't)")'''

CELLS["ci1b"] = r'''import numpy as np
rng = np.random.default_rng(7)
# 1. Survivorship: 2,000 funds, every one with true alpha exactly zero.
F, T = 2000, 120                                   # 10 years of monthly excess returns over the benchmark
r = 0.02 * rng.standard_normal((F, T))             # 2% monthly tracking error, no skill
alive = np.ones(F, bool); death = np.full(F, T)
for t in range(36, T):                             # a fund is closed if its trailing 3-year return is in the bottom 5%
    trail = r[:, t-36:t].sum(axis=1)
    cut = np.quantile(trail[alive], 0.05) if t % 12 == 0 else -np.inf
    dead_now = alive & (trail < cut)
    death[dead_now] = t; alive &= ~dead_now
ann = lambda m: 12 * m
full = np.array([r[i, :death[i]].mean() for i in range(F)])
print(f"funds alive at the end          {alive.sum()} of {F}")
print(f"mean alpha, all funds           {100*ann(r.mean()):+.2f}% a year   (truth 0)")
print(f"mean alpha, survivors only      {100*ann(r[alive].mean()):+.2f}% a year")
print(f"mean alpha, dead funds (to death) {100*ann(full[~alive].mean()):+.2f}% a year")
t_surv = r[alive].mean(axis=1).mean() / (r[alive].mean(axis=1).std(ddof=1) / np.sqrt(alive.sum()))
print(f"t-stat of the survivors' average {t_surv:.1f}   (a 'significant' alpha made purely by deleting losers)")

# 2. Look-ahead as reverse causality: index membership decided at the END of the year.
N = 3000
cap0 = rng.lognormal(0, 1.2, N)                    # start-of-year market cap
ret = 0.08 + 0.35 * rng.standard_normal(N)         # this year's return, unrelated to anything
cap1 = cap0 * np.exp(ret)
in_start = cap0 >= np.quantile(cap0, 0.7)          # top 30% by size at the start of the year (known in time)
in_end = cap1 >= np.quantile(cap1, 0.7)            # top 30% at the end (known only after the year)
for name, m in [("membership at start (honest)", in_start), ("membership at end (look-ahead)", in_end)]:
    gap = ret[m].mean() - ret[~m].mean()
    se = np.sqrt(ret[m].var(ddof=1) / m.sum() + ret[~m].var(ddof=1) / (~m).sum())
    print(f"{name:32s} return gap {100*gap:+6.2f}%   t = {gap/se:+.1f}")
print("the end-of-year list is partly caused by this year's return: the arrow runs from outcome to 'signal'.")

# 3. Collider: two independent drivers, and a sample selected on their sum
a = rng.standard_normal(100_000); b = rng.standard_normal(100_000)
s = a + b > 1.5                                     # e.g. a firm IPOs if it is profitable OR the market is hot
print(f"\ncorr(a, b) in everyone            {np.corrcoef(a, b)[0,1]:+.3f}")
print(f"corr(a, b) in the selected sample {np.corrcoef(a[s], b[s])[0,1]:+.3f}   (conditioning on a collider creates dependence)")'''

CELLS["ci1c"] = r'''import numpy as np
rng = np.random.default_rng(21)
# A small causal graph. C confounds D and Y. D affects Y directly and through a mediator M.
# S is a collider: caused by both D and Y (think 'media coverage' or 'still in the database').
N = 200_000
C = rng.standard_normal(N)
D = 0.8 * C + rng.standard_normal(N)
M = 0.5 * D + rng.standard_normal(N)
Y = 0.3 * D + 0.4 * M + 1.0 * C + rng.standard_normal(N)
S = 0.7 * D + 0.7 * Y + rng.standard_normal(N)
total, direct = 0.3 + 0.5 * 0.4, 0.3
print(f"true total effect of D on Y  {total:.3f}   (0.3 direct + 0.5 x 0.4 through M)")
print(f"true direct effect           {direct:.3f}")
def coef(*cols):
    X = np.column_stack([np.ones(N), D, *cols])
    return np.linalg.lstsq(X, Y, rcond=None)[0][1]
rows = [("Y ~ D", coef()), ("Y ~ D + C", coef(C)), ("Y ~ D + C + M", coef(C, M)),
        ("Y ~ D + C + S", coef(C, S)), ("Y ~ D + C + M + S", coef(C, M, S))]
for name, b in rows:
    print(f"{name:20s} coefficient on D = {b:+.3f}")
# Omitted-variable bias formula for the first row: bias = gamma * Cov(D, C)/Var(D)
ovb = 1.0 * 0.8 / (0.8**2 + 1)
print(f"\nomitted variable bias predicted {ovb:.3f}; observed {rows[0][1]-total:.3f}")
print("controlling for C closes the backdoor path D <- C -> Y; adding M blocks part of the effect;")
print("adding S opens a path through the collider and biases the answer, even with C included.")'''
CELLS["ci2a"] = r'''import numpy as np
rng = np.random.default_rng(2)
# MacKinlay (1997) event study on simulated data with a known answer.
N, L1 = 200, 250                       # firms, estimation-window length
tau = np.arange(-10, 11)               # event window, day 0 = announcement
T = L1 + len(tau)                      # each firm: 250 estimation days, then 21 event days
def simulate(effect, rng):
    rm = 0.0004 + 0.01 * rng.standard_normal((N, T))         # market return on each firm's own calendar
    beta = rng.uniform(0.5, 1.5, N)[:, None]
    sig = rng.uniform(0.01, 0.03, N)[:, None]                 # idiosyncratic daily vol differs across firms
    r = 0.0002 + beta * rm + sig * rng.standard_normal((N, T))
    r[:, L1:] += effect                                       # planted abnormal returns in event time
    return r, rm
def study(r, rm, w1, w2):
    """Market-model abnormal returns, CAR(w1,w2) per firm and its exact variance (MacKinlay eq. for V)."""
    est, ev = slice(0, L1), slice(L1, T)
    x, y = rm[:, est], r[:, est]
    xm, ym = x.mean(1, keepdims=True), y.mean(1, keepdims=True)
    b = ((x - xm) * (y - ym)).sum(1, keepdims=True) / ((x - xm) ** 2).sum(1, keepdims=True)
    a = ym - b * xm
    s2 = ((y - a - b * x) ** 2).sum(1) / (L1 - 2)               # residual variance
    ar = r[:, ev] - a - b * rm[:, ev]
    g = ((tau >= w1) & (tau <= w2)).astype(float)
    car = ar @ g
    # Var(CAR) = s2 * (g'g + g'X*(X'X)^-1X*'g): the second term is the estimation error in alpha and beta
    sxx = ((x - xm) ** 2).sum(1)
    xe = rm[:, ev]
    gx = (g * xe).sum(1)                                      # g'x* for each firm
    L = g.sum()
    est_err = (L ** 2) / L1 + ((gx - L * xm[:, 0]) ** 2) / sxx
    vcar = s2 * (L + est_err)
    return ar, car, vcar, s2
effect = np.zeros(len(tau)); effect[tau == -1] = 0.005; effect[tau == 0] = 0.02   # a leak, then the news
r, rm = simulate(effect, rng)
ar, car, vcar, s2 = study(r, rm, -1, 1)
aar = ar.mean(0)
print("day   AAR      t (AAR)   planted")
for k in range(-3, 4):
    i = k + 10
    t = aar[i] / np.sqrt(s2.sum() / N**2)
    print(f"{k:+3d}  {100*aar[i]:+6.2f}%  {t:+7.2f}    {100*effect[i]:+.2f}%")
J1 = car.mean() / np.sqrt(vcar.sum() / N**2)
scar = car / np.sqrt(vcar)
J2 = np.sqrt(N * (L1 - 4) / (L1 - 2)) * scar.mean()          # Patell-style standardised test
tcs = car.mean() / (car.std(ddof=1) / np.sqrt(N))             # cross-sectional t
print(f"\nCAAR(-1,+1) = {100*car.mean():.2f}%   (planted 2.50%)")
print(f"J1 (variance from the estimation window) = {J1:.1f}")
print(f"J2 (standardised CARs)                    = {J2:.1f}")
print(f"cross-sectional t                         = {tcs:.1f}")
print(f"share of Var(CAR) due to estimating alpha and beta: {np.mean((vcar - 3*s2)/vcar):.3%}   (small with 250 days)")

# Is the t-statistic right? Re-run the whole study 400 times with NO effect.
J1s, tcs_s = [], []
for rep in range(400):
    r0, rm0 = simulate(np.zeros(len(tau)), rng)
    _, c0, v0, _ = study(r0, rm0, -1, 1)
    J1s.append(c0.mean() / np.sqrt(v0.sum() / N**2)); tcs_s.append(c0.mean() / (c0.std(ddof=1) / np.sqrt(N)))
J1s, tcs_s = np.array(J1s), np.array(tcs_s)
print(f"\nunder the null: mean of J1 {J1s.mean():+.3f}, s.d. {J1s.std():.3f} (theory 0 and 1)")
print(f"rejection rate at 5%: J1 {np.mean(np.abs(J1s) > 1.96):.3f}, cross-sectional t {np.mean(np.abs(tcs_s) > 1.96):.3f}   (theory 0.05)")'''

CELLS["ci2b"] = r'''import numpy as np
rng = np.random.default_rng(22)
# Two ways a correct-looking t-test lies: event-induced variance and clustered event dates.
N, L1 = 100, 200
def one_study(cluster, ev_var, rng, rho=0.0):
    """Returns (J1, Patell J2, BMP, BMP adjusted by Kolari-Pynnonen, portfolio t) for an event-day test with no mean effect."""
    T = L1 + 1
    if cluster:   # same calendar dates for all firms: market and an industry factor are shared
        rm = 0.01 * rng.standard_normal(T); rm = np.tile(rm, (N, 1))
        ind = 0.02 * np.sqrt(rho / (1 - rho)) * rng.standard_normal(T)    # common residual component
    else:
        rm = 0.01 * rng.standard_normal((N, T)); ind = np.zeros(T)
    beta = rng.uniform(0.5, 1.5, (N, 1))
    eps = 0.02 * rng.standard_normal((N, T)) + ind
    eps[:, -1] *= np.sqrt(ev_var)        # event-day variance multiplied, mean zero: some firms up, some down
    r = beta * rm + eps
    x, y = rm[:, :L1], r[:, :L1]
    xm, ym = x.mean(1, keepdims=True), y.mean(1, keepdims=True)
    sxx = ((x - xm) ** 2).sum(1, keepdims=True)
    b = ((x - xm) * (y - ym)).sum(1, keepdims=True) / sxx; a = ym - b * xm
    res = y - a - b * x
    s = np.sqrt((res ** 2).sum(1) / (L1 - 2))
    ar = r[:, -1] - a[:, 0] - b[:, 0] * rm[:, -1]
    c = 1 + 1 / L1 + (rm[:, -1] - xm[:, 0]) ** 2 / sxx[:, 0]          # forecast-error correction
    sar = ar / (s * np.sqrt(c))
    J1 = ar.mean() / np.sqrt((s ** 2).sum() / N ** 2)
    J2 = sar.sum() / np.sqrt(N * (L1 - 2) / (L1 - 4))
    bmp = sar.mean() / (sar.std(ddof=1) / np.sqrt(N))                    # Boehmer, Musumeci and Poulsen (1991)
    R = np.corrcoef(res / s[:, None]); rbar = (R.sum() - N) / (N * (N - 1))
    kp = bmp * np.sqrt((1 - rbar) / (1 + (N - 1) * rbar))                # Kolari and Pynnonen (2010)
    # calendar-time / portfolio approach: one equal-weighted portfolio, its own time-series variance
    pr = res.mean(0); pt = ar.mean() / pr.std(ddof=1)
    return J1, J2, bmp, kp, pt
names = ["J1", "Patell J2", "BMP", "BMP + Kolari-Pynnonen", "portfolio t"]
for title, kw in [("independent dates, no extra variance", dict(cluster=False, ev_var=1.0)),
                  ("independent dates, event-day variance x3", dict(cluster=False, ev_var=3.0)),
                  ("same date, residual correlation 0.05", dict(cluster=True, ev_var=1.0, rho=0.05)),
                  ("same date, rho 0.05 and variance x3", dict(cluster=True, ev_var=3.0, rho=0.05))]:
    out = np.array([one_study(rng=rng, **kw) for _ in range(500)])
    rej = np.mean(np.abs(out) > 1.96, axis=0)
    print(f"{title}")
    print("   " + "   ".join(f"{n} {r:.3f}" for n, r in zip(names, rej)))
print("\nall nulls are true, so every number should be near 0.05.")
print(f"theory for J1 with variance x3: P(|Z| > 1.96/sqrt(3)) = {2*(1-0.5*(1+__import__('math').erf(1.96/np.sqrt(3)/np.sqrt(2)))):.3f}")
print(f"theory for J1 with rho 0.05: Var inflation 1+(N-1)rho = {1+99*0.05:.2f}, rejection P(|Z| > 1.96/sqrt(5.95)) = {2*(1-0.5*(1+__import__('math').erf(1.96/np.sqrt(5.95)/np.sqrt(2)))):.3f}")'''

CELLS["ci2c"] = r'''import numpy as np
rng = np.random.default_rng(500)
# Index inclusion: announcement on day 0, index funds buy at the close of the effective day (+5).
# Planted: +3.0% on announcement, +2.0% spread over days 1..5 (price pressure), then -2.0% reverting over days 6..25.
N, L1 = 120, 250
tau = np.arange(-20, 61)
T = L1 + len(tau)
eff = np.zeros(len(tau))
eff[tau == 0] = 0.03
eff[(tau >= 1) & (tau <= 5)] = 0.02 / 5
eff[(tau >= 6) & (tau <= 25)] = -0.02 / 20
rm = 0.0004 + 0.011 * rng.standard_normal((N, T))
beta = rng.uniform(0.7, 1.3, (N, 1))
r = 0.0002 + beta * rm + 0.018 * rng.standard_normal((N, T))
r[:, L1:] += eff
x, y = rm[:, :L1], r[:, :L1]
xm, ym = x.mean(1, keepdims=True), y.mean(1, keepdims=True)
b = ((x - xm) * (y - ym)).sum(1, keepdims=True) / ((x - xm) ** 2).sum(1, keepdims=True); a = ym - b * xm
s2 = ((y - a - b * x) ** 2).sum(1) / (L1 - 2)
ar = r[:, L1:] - a - b * rm[:, L1:]
def car(w1, w2):
    m = (tau >= w1) & (tau <= w2)
    c = ar[:, m].sum(1)
    se = np.sqrt((s2 * m.sum()).sum()) / N
    return c.mean(), c.mean() / se, eff[m].sum()
print("window                 CAAR     t      planted")
for name, (w1, w2) in [("run-up (-20,-1)", (-20, -1)), ("announcement (0,0)", (0, 0)), ("to effective (1,5)", (1, 5)),
                       ("reversal (6,25)", (6, 25)), ("calm (26,60)", (26, 60)), ("whole (0,60)", (0, 60))]:
    m, t, p = car(w1, w2)
    print(f"{name:22s} {100*m:+6.2f}%  {t:+6.1f}   {100*p:+.2f}%")
# CAR vs buy-and-hold abnormal return over a long window
m = (tau >= 0) & (tau <= 60)
bh = np.prod(1 + r[:, L1:][:, m], 1) - np.prod(1 + (a + b * rm[:, L1:])[:, m], 1)
print(f"\nCAAR(0,60) {100*ar[:, m].sum(1).mean():.2f}%   mean BHAR(0,60) {100*bh.mean():.2f}%")
print("close over 60 days at these volatilities; for long horizons and volatile stocks they diverge, and BHAR is what an investor earns.")
print("permanent part = 3.0% announcement; the 2.0% run to the effective day was price pressure and was given back.")'''
CELLS["ci3a"] = r'''import numpy as np
rng = np.random.default_rng(3)
# A tick-size pilot: 100 of 200 small stocks get a wider tick from period 10. Outcome: quoted spread in bp.
n, T, T0, effect = 200, 20, 10, 3.0
g = np.arange(n) < 100                                   # treated group
unit = 20 + 8 * rng.standard_normal(n) + 4 * g           # treated stocks have wider spreads to begin with: fine for DiD
time = np.cumsum(0.5 * rng.standard_normal(T))           # common market-wide shocks
def panel(effect, trend_gap, rho, rng):
    e = np.zeros((n, T)); e[:, 0] = rng.standard_normal(n)
    for t in range(1, T):                                # AR(1) errors within each stock
        e[:, t] = rho * e[:, t-1] + np.sqrt(1 - rho**2) * rng.standard_normal(n)
    y = unit[:, None] + time[None, :] + 2.0 * e
    y += trend_gap * g[:, None] * (np.arange(T) - T0)[None, :]   # a differential trend breaks parallel trends
    D = g[:, None] & (np.arange(T) >= T0)[None, :]
    return y + effect * D, D
def dd(A):                                               # two-way demeaning = unit and time fixed effects (balanced panel)
    return A - A.mean(1, keepdims=True) - A.mean(0, keepdims=True) + A.mean()
def twfe(y, regs):
    """OLS of dd(y) on dd(regs); returns coefficients, naive s.e. and s.e. clustered by stock."""
    Y = dd(y).ravel(); X = np.column_stack([dd(r.astype(float)).ravel() for r in regs])
    XtX_inv = np.linalg.inv(X.T @ X); b = XtX_inv @ X.T @ Y; u = Y - X @ b
    dof = len(Y) - n - T + 1 - X.shape[1]
    se_naive = np.sqrt(np.diag(XtX_inv) * (u @ u) / dof)
    S = sum(np.outer(X[i*T:(i+1)*T].T @ u[i*T:(i+1)*T], X[i*T:(i+1)*T].T @ u[i*T:(i+1)*T]) for i in range(n))
    se_cl = np.sqrt(np.diag(XtX_inv @ S @ XtX_inv) * n / (n - 1))
    return b, se_naive, se_cl
y, D = panel(effect, 0.0, 0.5, rng)
pre, post = np.arange(T) < T0, np.arange(T) >= T0
did = (y[g][:, post].mean() - y[g][:, pre].mean()) - (y[~g][:, post].mean() - y[~g][:, pre].mean())
b, sn, sc = twfe(y, [D])
print(f"2x2 difference in means     {did:.3f} bp   (planted {effect})")
print(f"TWFE coefficient            {b[0]:.3f} bp   naive s.e. {sn[0]:.3f}, clustered s.e. {sc[0]:.3f}")
# Event-study regression: one dummy per period relative to treatment, period -1 omitted
rel = np.arange(T) - T0
regs = [g[:, None] & (rel == k)[None, :] for k in rel if k != -1]
b, sn, sc = twfe(y, regs)
ks = [k for k in rel if k != -1]
print("\nevent-study coefficients (should be 0 before, 3 after):")
print("  " + "  ".join(f"{k:+d}:{v:+.2f}" for k, v in zip(ks, b) if k in (-5, -3, -2, 0, 1, 3, 5, 9)))

# Parallel trends violated: treated spreads drift up 0.4 bp a period anyway
y2, D2 = panel(effect, 0.4, 0.5, rng)
b2 = twfe(y2, [D2])[0][0]
be = twfe(y2, [g[:, None] & (rel == k)[None, :] for k in rel if k != -1])[0]
print(f"\nwith a differential trend: TWFE {b2:.2f} bp (planted 3.0; bias = 0.4 x 10 = 4.0 from the trend gap between the two halves)")
print("pre-period coefficients reveal it: " + "  ".join(f"{k:+d}:{v:+.2f}" for k, v in zip(ks, be) if k in (-9, -6, -3, -2)))

# Bertrand, Duflo and Mullainathan (2004): placebo reforms with serially correlated errors
rej_n = rej_c = 0
for rep in range(200):
    yp, Dp = panel(0.0, 0.0, 0.8, rng)
    b, sn, sc = twfe(yp, [Dp])
    rej_n += abs(b[0] / sn[0]) > 1.96; rej_c += abs(b[0] / sc[0]) > 1.96
print(f"\nplacebo reforms, AR(1) errors with rho 0.8: naive s.e. rejects {rej_n/200:.2f}, clustered s.e. rejects {rej_c/200:.2f} (should be 0.05)")'''

CELLS["ci3b"] = r'''import numpy as np
rng = np.random.default_rng(34)
# Staggered adoption: three equal cohorts start trading a new product (or get a rule) in periods 4, 8 and 12.
# No never-treated group. Effects grow with time since adoption: 0.3 per period, so dynamic and heterogeneous.
n, T = 1500, 16
G = np.repeat([4, 8, 12], n // 3)                        # adoption period of each unit
t = np.arange(T)
E = t[None, :] - G[:, None]                              # event time
D = E >= 0
tau = np.where(D, 0.3 * (E + 1), 0.0)                    # true effect of unit i at time t
y = rng.standard_normal(n)[:, None] + 0.1 * t[None, :] + tau + 0.5 * rng.standard_normal((n, T))
dd = lambda A: A - A.mean(1, keepdims=True) - A.mean(0, keepdims=True) + A.mean()
Dt = dd(D.astype(float))
b_twfe = (Dt * dd(y)).sum() / (Dt ** 2).sum()
print(f"true ATT (average effect over treated unit-periods)  {tau[D].mean():.3f}")
print(f"TWFE static coefficient                              {b_twfe:.3f}")

# Goodman-Bacon decomposition into 2x2 DiDs. k = earlier cohort, l = later cohort.
cohorts = [4, 8, 12]; share = {c: np.mean(G == c) for c in cohorts}
Dbar = {c: np.mean(t >= c) for c in cohorts}             # share of periods a cohort is treated
VD = (Dt ** 2).mean()
total, parts = 0.0, []
for i, k in enumerate(cohorts):
    for l in cohorts[i+1:]:
        nk, nl = share[k], share[l]; nkl = nk / (nk + nl)
        # (a) early k treated, late l as control, periods before l
        w = (t < l); pre = t < k; mid = (t >= k) & (t < l)
        b_a = (y[G == k][:, mid].mean() - y[G == k][:, pre].mean()) - (y[G == l][:, mid].mean() - y[G == l][:, pre].mean())
        s_a = ((nk + nl) * (1 - Dbar[l])) ** 2 * nkl * (1 - nkl) * (Dbar[k] - Dbar[l]) / (1 - Dbar[l]) * (1 - Dbar[k]) / (1 - Dbar[l]) / VD
        # (b) late l treated, ALREADY-TREATED k as control, periods from k on
        post = t >= l
        b_b = (y[G == l][:, post].mean() - y[G == l][:, mid].mean()) - (y[G == k][:, post].mean() - y[G == k][:, mid].mean())
        s_b = ((nk + nl) * Dbar[k]) ** 2 * nkl * (1 - nkl) * (Dbar[l] / Dbar[k]) * (Dbar[k] - Dbar[l]) / Dbar[k] / VD
        parts += [(f"{k} vs {l}, {l} as control", b_a, s_a), (f"{l} vs {k}, already-treated {k} as control", b_b, s_b)]
print("\nGoodman-Bacon 2x2 estimates and weights:")
for name, b, s in parts:
    print(f"  {name:40s} estimate {b:+.3f}   weight {s:.3f}")
print(f"  weights sum to {sum(s for _, _, s in parts):.4f}; weighted sum {sum(b*s for _, b, s in parts):.4f} = TWFE {b_twfe:.4f}")
print("  the 'already-treated as control' comparisons subtract the early cohort's growing effect: they can be negative.")

# Callaway and Sant'Anna (2021): ATT(g,t) with not-yet-treated units as controls, base period g-1
att, wts, ev = [], [], {}
for gg in cohorts:
    for tt in range(gg, T):
        ctrl = G > tt                                    # not yet treated at tt
        if not ctrl.any(): continue
        a = (y[G == gg, tt] - y[G == gg, gg-1]).mean() - (y[ctrl, tt] - y[ctrl, gg-1]).mean()
        att.append(a); wts.append((G == gg).sum()); ev.setdefault(tt - gg, []).append((a, 0.3 * (tt - gg + 1)))
att, wts = np.array(att), np.array(wts)
truth_cs = np.mean([0.3 * (tt - gg + 1) for gg in cohorts for tt in range(gg, T) if (G > tt).any()])
print(f"\nCallaway-Sant'Anna overall ATT (cells with a valid control): {np.average(att, weights=wts):.3f}   truth for the same cells {truth_cs:.3f}")
print("(lower than 1.55 because the late cohort and periods 12-15 have no untreated control: no design can recover those cells)")
print("event-time ATT(e):  " + "  ".join(f"e={e}: {np.mean([p[0] for p in v]):.2f} (true {v[0][1]:.1f})" for e, v in sorted(ev.items())))'''

CELLS["ci3c"] = r'''import numpy as np
rng = np.random.default_rng(303)
# Synthetic control: one market introduces a transaction tax after period 40; 20 donor markets don't.
# Outcome: log turnover. Data come from a factor model, so a weighted average of donors can track the treated market.
J, T0, T1, K = 20, 40, 20, 3
T = T0 + T1
f = np.cumsum(0.15 * rng.standard_normal((T, K)), axis=0)      # common factors (persistent)
lam = rng.uniform(0, 1, (J, K))                                # donors' loadings
w_true = np.zeros(J); w_true[[2, 7, 11, 15]] = [0.4, 0.3, 0.2, 0.1]
lam1 = w_true @ lam                                            # treated market's loadings lie inside the donors' hull
level = rng.uniform(0, 1, J); lev1 = w_true @ level
Y0 = level[None, :] + f @ lam.T + 0.03 * rng.standard_normal((T, J))   # donors
y1_0 = lev1 + f @ lam1 + 0.03 * rng.standard_normal(T)                 # treated market without the tax
effect = np.where(np.arange(T) >= T0, -0.15, 0.0)                       # tax cuts turnover by 15 log points
y1 = y1_0 + effect

def simplex_proj(v):                                           # Euclidean projection onto {w >= 0, sum w = 1}
    u = np.sort(v)[::-1]; css = np.cumsum(u); k = np.arange(1, len(v) + 1)
    rho = np.nonzero(u - (css - 1) / k > 0)[0][-1]
    return np.maximum(v - (css[rho] - 1) / (rho + 1), 0)
def synth(y, X):                                               # min ||y - X w||^2 over the simplex, projected gradient
    w = np.full(X.shape[1], 1 / X.shape[1]); L = np.linalg.eigvalsh(X.T @ X).max()
    for _ in range(5000):
        w = simplex_proj(w - (X.T @ (X @ w - y)) / L)
    return w
w = synth(y1[:T0], Y0[:T0])
gap = y1 - Y0 @ w
rmspe = lambda g: np.sqrt(np.mean(g ** 2))
print("largest weights:", ", ".join(f"donor {j}: {w[j]:.2f}" for j in np.argsort(-w)[:5]))
print("the data were built from donors 2, 7, 11, 15 (0.4, 0.3, 0.2, 0.1), but with 3 factors many mixes fit as well:")
print(f"pre-period RMSPE, fitted weights {rmspe(gap[:T0]):.4f}; true weights {rmspe(y1[:T0] - Y0[:T0] @ w_true):.4f}   (noise s.d. 0.03)")
print(f"post-period average gap  {gap[T0:].mean():+.3f}   (planted -0.150)")
did = (y1[T0:].mean() - y1[:T0].mean()) - (Y0[T0:].mean() - Y0[:T0].mean())
print(f"DiD against the plain donor average  {did:+.3f}   (biased: the treated market loads on the factors differently)")
# Placebo-in-space inference: pretend each donor was treated
ratio1 = rmspe(gap[T0:]) / rmspe(gap[:T0])
ratios = []
for j in range(J):
    others = np.delete(np.arange(J), j)
    wj = synth(Y0[:T0, j], Y0[:T0][:, others])
    gj = Y0[:, j] - Y0[:, others] @ wj
    ratios.append(rmspe(gj[T0:]) / rmspe(gj[:T0]))
rank = 1 + np.sum(np.array(ratios) >= ratio1)
print(f"post/pre RMSPE ratio: treated {ratio1:.1f}, placebos median {np.median(ratios):.1f}, max {max(ratios):.1f}")
print(f"permutation p-value = rank/(J+1) = {rank}/{J+1} = {rank/(J+1):.3f}   (the smallest possible with 20 donors is 1/21 = 0.048)")'''
CELLS["ci4a"] = r'''import numpy as np
rng = np.random.default_rng(4)
# Does analyst coverage narrow bid-ask spreads? Unobserved firm quality u raises coverage AND narrows spreads,
# so OLS overstates the benefit. Instrument: a broker merger that drops coverage (Hong and Kacperczyk, 2010).
n, beta = 3000, -0.8                     # true effect: one more analyst narrows the spread by 0.8 bp
def draw(pi, rng, n=n):
    z = (rng.random(n) < 0.3).astype(float)                # firm was covered by both merging brokers
    u = rng.standard_normal(n)
    x = 6 + pi * z + 2.0 * u + 0.5 * rng.standard_normal(n)      # coverage (endogenous)
    y = 25 + beta * x - 2.0 * u + 0.5 * rng.standard_normal(n)   # spread in bp
    return y, x, z
def ols(X, y):
    XtXi = np.linalg.inv(X.T @ X); b = XtXi @ X.T @ y
    return b, XtXi
def tsls(y, x, z):
    n = len(y); Z = np.column_stack([np.ones(n), z]); X = np.column_stack([np.ones(n), x])
    g, _ = ols(Z, x); xhat = Z @ g                            # first stage
    b, XtXi = ols(np.column_stack([np.ones(n), xhat]), y)    # second stage
    u_right = y - X @ b                                       # residuals with the ACTUAL x
    u_wrong = y - np.column_stack([np.ones(n), xhat]) @ b    # what a naive second-stage regression uses
    se = np.sqrt(XtXi[1, 1] * (u_right @ u_right) / (n - 2))
    se_wrong = np.sqrt(XtXi[1, 1] * (u_wrong @ u_wrong) / (n - 2))
    v = x - xhat; F = (g[1] ** 2) / (np.linalg.inv(Z.T @ Z)[1, 1] * (v @ v) / (n - 2))   # first-stage F (one instrument)
    return b[1], se, se_wrong, F, g[1]
y, x, z = draw(-1.0, rng)
b_ols = ols(np.column_stack([np.ones(n), x]), y)[0][1]
b_iv, se, se_wrong, F, pi_hat = tsls(y, x, z)
wald = (y[z == 1].mean() - y[z == 0].mean()) / (x[z == 1].mean() - x[z == 0].mean())
ols_theory = beta + (-2.0 * 2.0) / (2.0**2 + 0.25 + 0.21 * 1.0)  # beta + Cov(x, error)/Var(x); Var(z)=0.21, pi=-1
print(f"true effect              {beta:+.3f} bp per analyst")
print(f"OLS                      {b_ols:+.3f}   (theory {ols_theory:+.3f}: quality is confounded with coverage)")
print(f"2SLS                     {b_iv:+.3f}   s.e. {se:.3f}  (s.e. from a naive second stage {se_wrong:.3f}: wrong)")
print(f"Wald ratio               {wald:+.3f}   = reduced form / first stage, identical to 2SLS with one binary instrument")
print(f"first stage: merger cuts coverage by {-pi_hat:.2f} analysts, F = {F:.0f}")

# Weak instruments: shrink the first stage until F is small, and repeat 2,000 times.
def mc(pi, reps=2000, n=500):
    est, t_rej, ar_rej, Fs = [], 0, 0, []
    for _ in range(reps):
        y, x, z = draw(pi, rng, n)
        b, se, _, F, _ = tsls(y, x, z)
        est.append(b); Fs.append(F); t_rej += abs((b - beta) / se) > 1.96
        # Anderson-Rubin: regress y - beta0 x on z and t-test the slope; valid however weak z is
        r = y - beta * x; Z = np.column_stack([np.ones(n), z]); g, ZtZi = ols(Z, r); e = r - Z @ g
        ar_rej += abs(g[1] / np.sqrt(ZtZi[1, 1] * (e @ e) / (n - 2))) > 1.96
    est = np.array(est)
    return np.median(Fs), np.median(est), np.percentile(est, [5, 95]), t_rej / reps, ar_rej / reps
b_ols_pop = beta + (-4.0) / (2.0**2 + 0.25)
print(f"\nOLS probability limit (no instrument at all): {b_ols_pop:+.3f}")
print("first-stage pi   median F   median 2SLS   5%-95% range        2SLS t-test size   Anderson-Rubin size")
for pi in (-1.0, -0.4, -0.2, -0.05):
    Fm, med, rng5, tr, ar = mc(pi)
    print(f"   {pi:+.2f}      {Fm:7.1f}     {med:+7.3f}     [{rng5[0]:+7.2f}, {rng5[1]:+7.2f}]     {tr:.3f}              {ar:.3f}")
print("weak instruments pull 2SLS towards OLS, widen its spread and wreck the t-test; Anderson-Rubin keeps its 5% size.")'''

CELLS["ci4b"] = r'''import numpy as np
rng = np.random.default_rng(1000)
# Russell 1000/2000: firms ranked by May market cap; rank 1001 and below go into the Russell 2000,
# where they are the biggest names and get far more index-fund money per rupee of cap (Chang, Hong and Liskovich, 2015).
# Running variable: x = rank - 1000 (x > 0 means Russell 2000). Outcome: passive ownership, % of shares.
years, width = 12, 500
x = np.tile(np.arange(-width + 1, width + 1), years).astype(float)
D = (x > 0).astype(float)                             # sharp design (the pre-2007 rules)
tau = 4.0                                              # planted jump: +4 percentage points of passive ownership
m = lambda x: 12 + 3 * np.tanh(x / 300) + 2e-6 * x**2  # smooth, curved relation between rank and ownership
y = m(x) + tau * D + 2.5 * rng.standard_normal(len(x))
def llr(x, y, h, side_D=None, kernel="tri"):
    """Local linear RD: separate weighted lines on each side, triangular kernel; returns jump and s.e."""
    out = []
    for s in (x <= 0, x > 0):
        k = s & (np.abs(x) < h)
        w = np.maximum(0, 1 - np.abs(x[k]) / h) if kernel == "tri" else np.ones(k.sum())
        X = np.column_stack([np.ones(k.sum()), x[k]])
        XtWX_inv = np.linalg.inv(X.T @ (X * w[:, None])); b = XtWX_inv @ (X * w[:, None]).T @ y[k]
        e = y[k] - X @ b
        V = XtWX_inv @ (X * (w**2 * e**2)[:, None]).T @ X @ XtWX_inv     # heteroskedasticity-robust
        out.append((b[0], V[0, 0], k.sum()))
    return out[1][0] - out[0][0], np.sqrt(out[0][1] + out[1][1]), out[0][2] + out[1][2]
print(f"planted jump {tau:.2f} pp")
print("bandwidth (ranks)   estimate   s.e.   obs")
for h in (25, 50, 100, 200, 400):
    est, se, nobs = llr(x, y, h)
    print(f"      {h:4d}          {est:6.2f}   {se:5.2f}  {nobs}")
# Global polynomial of degree 4 on each side, the approach Gelman and Imbens (2019) warn against
def poly_jump(deg):
    res = []
    for s in (x <= 0, x > 0):
        X = np.column_stack([(x[s] / width) ** p for p in range(deg + 1)])
        res.append(np.linalg.lstsq(X, y[s], rcond=None)[0][0])
    return res[1] - res[0]
print(f"global quartic on each side: {poly_jump(4):.2f};  naive difference in means (all data): {y[D==1].mean()-y[D==0].mean():.2f}")

# Bias-variance trade-off: redraw the noise 300 times and compute the RMSE of each bandwidth
print("\nbandwidth   bias     s.d.    RMSE   (300 redraws; bias from curvature grows with h, noise shrinks)")
for h in (25, 50, 100, 200, 400):
    est = []
    for _ in range(300):
        yy = m(x) + tau * D + 2.5 * rng.standard_normal(len(x))
        k = np.abs(x) < h; xx, ys = x[k], yy[k]
        j = []
        for s in (xx <= 0, xx > 0):
            w = 1 - np.abs(xx[s]) / h; X = np.column_stack([np.ones(s.sum()), xx[s]])
            j.append(np.linalg.solve(X.T @ (X * w[:, None]), (X * w[:, None]).T @ ys[s])[0])
        est.append(j[1] - j[0])
    est = np.array(est) - tau
    print(f"   {h:4d}    {est.mean():+6.3f}   {est.std():5.3f}   {np.sqrt(np.mean(est**2)):5.3f}")'''

CELLS["ci4c"] = r'''import numpy as np
rng = np.random.default_rng(2007)
# Researchers rebuild Russell's ranking from public market caps. Russell uses its own float-adjusted caps,
# so for some firms the rebuilt rank puts them on the wrong side of the cutoff: membership is FUZZY in x.
years, width = 30, 400
x = np.tile(np.arange(-width + 1, width + 1), years).astype(float)
n = len(x)
exact = rng.random(n) < 0.75                                     # 75% of firms: our rank matches Russell's side
eta = 150 * rng.standard_normal(n)                               # the rest: Russell's own rank differs a lot
D = np.where(exact, x > 0, x + eta > 0).astype(float)            # actual Russell 2000 membership
tau = 4.0
y = 12 + 3 * np.tanh(x / 300) + tau * D + 2.5 * rng.standard_normal(n)
def jump(v, h):
    j = []
    for s in (x <= 0, x > 0):
        k = s & (np.abs(x) < h); w = 1 - np.abs(x[k]) / h
        X = np.column_stack([np.ones(k.sum()), x[k]])
        j.append(np.linalg.solve(X.T @ (X * w[:, None]), (X * w[:, None]).T @ v[k])[0])
    return j[1] - j[0]
print("theory: P(Russell 2000 | x) jumps by 0.75 at the cutoff, so the jump in ownership is 0.75 x 4 = 3.0")
for h in (50, 100, 200):
    jy, jd = jump(y, h), jump(D, h)
    print(f"h = {h:3d}: jump in ownership {jy:.2f}, jump in P(Russell 2000) {jd:.3f}, fuzzy RD = ratio {jy/jd:.2f}   (planted {tau})")
print("the jump in y alone (the 'intention to treat') understates the effect by the size of the jump in treatment;")
print("the ratio is 2SLS with 1[x > 0] as the instrument for membership, using only firms near the cutoff.")

# Manipulation check (McCrary, 2008): is the running variable bunched at the cutoff?
# Clean data: one firm per rank, so the density is flat. Now let some firms just below the cutoff move just above it.
def density_jump(xs, h=60, bw=5):
    edges = np.arange(-h, h + bw, bw); c, _ = np.histogram(xs, edges); mid = (edges[:-1] + edges[1:]) / 2
    L, Rr = mid < 0, mid > 0
    fl = np.polyfit(mid[L], c[L], 1); fr = np.polyfit(mid[Rr], c[Rr], 1)
    return np.log(np.polyval(fr, 0) / np.polyval(fl, 0))
x_m = x.copy()
mover = (x_m > -30) & (x_m <= 0) & (rng.random(n) < 0.4)
x_m[mover] = rng.integers(1, 31, mover.sum())
print(f"\nlog density jump at the cutoff: clean {density_jump(x):+.3f}, manipulated {density_jump(x_m):+.3f}")
print("ranks come from market caps on one day in May, which firms can't easily game: one reason this RD is trusted.")'''

CELLS["ci5a"] = r'''import numpy as np
rng = np.random.default_rng(55)
# Partially linear model: Y = theta*D + g(X) + u,  D = m(X) + v,  true theta = 0.5.
# g and m are nonlinear in the same confounders, so a linear control can't absorb them.
theta = 0.5
def draw(n):
    X = rng.standard_normal((n, 5))
    m = np.tanh(2*X[:, 0]) + 0.8*np.cos(2*X[:, 1])
    g = 1.5*np.tanh(2*X[:, 0]) + 1.2*np.cos(2*X[:, 1]) + 0.5*X[:, 2]
    D = m + rng.standard_normal(n)
    Y = theta*D + g + rng.standard_normal(n)
    return X, D, Y
def boost(Xtr, ytr, Xte, rounds=300, lr=0.1, nb=64):
    # gradient boosting with stumps on quantile bins, from scratch (Machine learning lesson 2)
    qs = [np.quantile(Xtr[:, j], np.linspace(0, 1, nb+1)[1:-1]) for j in range(Xtr.shape[1])]
    Btr = np.column_stack([np.searchsorted(q, Xtr[:, j]) for j, q in enumerate(qs)])
    Bte = np.column_stack([np.searchsorted(q, Xte[:, j]) for j, q in enumerate(qs)])
    n = len(ytr); ftr = np.full(n, ytr.mean()); fte = np.full(len(Xte), ytr.mean())
    cnt = [np.cumsum(np.bincount(Btr[:, j], minlength=nb))[:-1] for j in range(Btr.shape[1])]
    for _ in range(rounds):
        r = ytr - ftr; best = (0, None)
        for j in range(Btr.shape[1]):
            s = np.bincount(Btr[:, j], weights=r, minlength=nb); cs = np.cumsum(s)[:-1]; cn = cnt[j]; S = s.sum()
            gain = np.where((cn > 0) & (cn < n), cs**2/np.maximum(cn, 1) + (S - cs)**2/np.maximum(n - cn, 1), -1)
            t = np.argmax(gain)
            if gain[t] > best[0]: best = (gain[t], (j, t, cs[t]/cn[t], (S - cs[t])/(n - cn[t])))
        j, t, a, b = best[1]
        ftr += lr*np.where(Btr[:, j] <= t, a, b); fte += lr*np.where(Bte[:, j] <= t, a, b)
    return fte
def dml(X, D, Y, cross=True, folds=5, **kw):
    n = len(Y); rd = np.empty(n); ry = np.empty(n); fold = rng.permutation(n) % folds
    for f in range(folds):
        te = fold == f; tr = ~te if cross else np.ones(n, bool)
        rd[te] = D[te] - boost(X[tr], D[tr], X[te], **kw)
        ry[te] = Y[te] - boost(X[tr], Y[tr], X[te], **kw)
    th = (rd @ ry)/(rd @ rd)
    psi = rd*(ry - th*rd)                                    # the orthogonal score at theta-hat
    se = np.sqrt(np.mean(psi**2))/np.mean(rd**2)/np.sqrt(len(Y))
    return th, se, rd, ry
def ols_linear(X, D, Y):
    Z = np.column_stack([np.ones(len(Y)), D, X])
    return np.linalg.lstsq(Z, Y, rcond=None)[0][1]
# one sample first
X, D, Y = draw(1000)
th, se, rd, ry = dml(X, D, Y)
print(f"one sample, n = 1000, true theta = {theta}")
print(f"  OLS with linear controls      {ols_linear(X, D, Y):.3f}")
print(f"  regress Y on D, no controls   {np.polyfit(D, Y, 1)[0]:.3f}")
print(f"  DML (5-fold cross-fitting)    {th:.3f}   s.e. {se:.3f}   95% CI [{th-1.96*se:.3f}, {th+1.96*se:.3f}]")
print(f"  share of var(D) left once m(X) is removed: {rd.var()/D.var():.2f}  (the variation DML actually uses)")
def plugin(X, D, Y, rounds, iters=5):
    # the tempting non-orthogonal estimator: learn g with ML, then regress Y - g_hat on D, and repeat
    n = len(Y); th = ols_linear(X, D, Y)
    for _ in range(iters):
        fold = rng.permutation(n) % 5; gh = np.empty(n)
        for f in range(5):
            te = fold == f; gh[te] = boost(X[~te], (Y - th*D)[~te], X[te], rounds=rounds)
        th = D @ (Y - gh)/(D @ D)
    return th
# then a small Monte Carlo (about half a minute in the browser)
R = 12
res = {k: [] for k in ["OLS, linear controls", "plug-in, 60 boosting rounds", "DML,     60 boosting rounds",
                       "plug-in, 300 boosting rounds", "DML,     300 boosting rounds"]}
cover = 0
for r in range(R):
    X, D, Y = draw(1000)
    res["OLS, linear controls"].append(ols_linear(X, D, Y))
    res["plug-in, 60 boosting rounds"].append(plugin(X, D, Y, 60))
    res["DML,     60 boosting rounds"].append(dml(X, D, Y, rounds=60)[0])
    res["plug-in, 300 boosting rounds"].append(plugin(X, D, Y, 300))
    th, se, _, _ = dml(X, D, Y); res["DML,     300 boosting rounds"].append(th); cover += abs(th - theta) < 1.96*se
print(f"\n{R} simulated samples, n = 1000 each:")
for k, v in res.items():
    v = np.array(v); print(f"  {k:30s} mean {v.mean():.3f}   bias {v.mean()-theta:+.3f}   sd {v.std():.3f}")
print(f"  the DML 95% interval (300 rounds) covered 0.5 in {cover} of {R} samples")
print("Linear controls leave tanh and cos in the error term, and they move with D: omitted-variable bias.")
print("The plug-in estimator inherits the learner's error in g one for one (regularisation bias); DML only feels the")
print("product of the errors in m-hat and l-hat, so the same mediocre learner hurts it far less, and a good one not at all.")
'''

CELLS["ci5b"] = r'''import numpy as np
rng = np.random.default_rng(7)
# Neyman orthogonality, checked numerically. Perturb the nuisance estimates by delta in a fixed bad
# direction and watch how far theta-hat moves. A non-orthogonal score moves linearly in delta;
# the partialling-out score moves only quadratically.
n, theta = 200_000, 0.5
X = rng.standard_normal((n, 2))
m = np.sin(2*X[:, 0]) + X[:, 1]**2 - 1
g = 2*np.sin(2*X[:, 0]) + 1.5*(X[:, 1]**2 - 1)
D = m + rng.standard_normal(n)
Y = theta*D + g + rng.standard_normal(n)
ell = theta*m + g                                   # E[Y | X], known exactly here
h = np.sin(2*X[:, 0]) + 0.5*X[:, 1]                # a direction of nuisance error that correlates with m
print(" delta   non-orthogonal: (Y - g_hat) on D    orthogonal: (Y - l_hat) on (D - m_hat)")
for delta in [0.0, 0.05, 0.1, 0.2, 0.4]:
    g_hat = g + delta*h
    th_naive = D @ (Y - g_hat)/(D @ D)              # moment E[D (Y - theta D - g)] = 0
    m_hat, l_hat = m + delta*h, ell + delta*h
    vd, vy = D - m_hat, Y - l_hat
    th_orth = vd @ vy/(vd @ vd)                     # moment E[(D - m)(Y - l - theta (D - m))] = 0
    print(f" {delta:5.2f}        {th_naive:8.4f}  (error {th_naive-theta:+.4f})        {th_orth:8.4f}  (error {th_orth-theta:+.4f})")
print("\nThe non-orthogonal error is -delta E[D h]/E[D^2]: linear in delta, so doubling delta doubles it.")
print("The orthogonal error is (1 - theta) delta^2 E[h^2] / (E[v^2] + delta^2 E[h^2]): second order, so at small delta")
print("it is tiny (compare the 0.05 row). That is why DML tolerates ML nuisance estimates converging as slowly as n^(-1/4).")
'''
CELLS["ci5c"] = r'''import numpy as np
rng = np.random.default_rng(2027)
# A spurious "ESG premium". Big firms score higher on ESG, but the score saturates (a logistic in size);
# expected returns have a small-cap premium that is concentrated in the smallest firms (convex in size).
# The true effect of ESG on monthly returns is zero.
def knn(Xtr, ytr, Xte, k=40):
    d2 = (Xte**2).sum(1)[:, None] - 2*Xte@Xtr.T + (Xtr**2).sum(1)[None, :]
    return ytr[np.argpartition(d2, k, axis=1)[:, :k]].mean(1)
def panel(n=1500):
    size = rng.normal(0, 1, n)                       # standardised log market cap
    value = rng.normal(0, 1, n)                      # standardised book-to-market
    esg = 2/(1 + np.exp(-2.5*size)) + rng.normal(0, 0.6, n)
    mu = 0.8*np.exp(-1.5*size) - 0.5 + 0.3*value     # % a month: small-cap premium, convex in size
    ret = mu + rng.normal(0, 3, n)          # ESG does not enter returns at all
    return np.column_stack([size, value]), esg, ret
def tstat_ols(X, d, y):
    Z = np.column_stack([np.ones(len(y)), d, X]); b, *_ = np.linalg.lstsq(Z, y, rcond=None)
    e = y - Z@b; V = np.linalg.inv(Z.T@Z)*(e@e)/(len(y)-Z.shape[1])
    return b[1], b[1]/np.sqrt(V[1, 1])
def dml(X, d, y, folds=5):
    n = len(y); f = rng.permutation(n) % folds; rd = np.empty(n); ry = np.empty(n)
    for k in range(folds):
        te = f == k
        rd[te] = d[te] - knn(X[~te], d[~te], X[te]); ry[te] = y[te] - knn(X[~te], y[~te], X[te])
    th = rd@ry/(rd@rd); psi = rd*(ry - th*rd)
    return th, th/(np.sqrt(np.mean(psi**2))/np.mean(rd**2)/np.sqrt(n))
X, esg, ret = panel()
b, t = tstat_ols(X, esg, ret); th, tt = dml(X, esg, ret)
print("one cross-section of 1,500 stocks, true ESG effect = 0")
print(f"OLS with linear size and value controls: {b:+.3f}% a month per unit of ESG, t = {t:+.2f}")
print(f"DML with 5-fold cross-fitted kNN:       {th:+.3f}% a month per unit of ESG, t = {tt:+.2f}")
rej_ols = rej_dml = 0; R = 150
for r in range(R):
    X, esg, ret = panel()
    rej_ols += abs(tstat_ols(X, esg, ret)[1]) > 1.96; rej_dml += abs(dml(X, esg, ret)[1]) > 1.96
print(f"\nacross {R} simulated cross-sections, share with |t| > 1.96 (a false 'ESG premium'):")
print(f"  OLS, linear controls {100*rej_ols/R:.0f}%     DML {100*rej_dml/R:.0f}%     (should be 5%)")
print("ESG is a curved function of size, so it soaks up the part of the size premium that a straight line in size misses.")
'''
