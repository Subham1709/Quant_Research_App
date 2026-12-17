CELLS = {}
CELLS["vo1a"] = r'''import numpy as np, math
rng = np.random.default_rng(91)
# Simulate days of a driftless GBM log price observed m times a day; build open/high/low/close.
sig_d = 0.01                 # true daily volatility (about 15.9% a year)
def days(n, m, mu_d=0.0, gap_sd=0.0):
    z = rng.standard_normal((n, m))
    x = np.cumsum((mu_d - sig_d**2/2)/m + sig_d/np.sqrt(m)*z, axis=1)
    x = np.hstack([np.zeros((n, 1)), x])          # log price path within the day, open at 0
    g = gap_sd*rng.standard_normal(n)              # overnight jump from yesterday's close to today's open
    return g, x[:, -1], x.max(1), x.min(1)        # gap o, close c, high h, low l (all relative to the open)
def estimators(g, c, h, l):
    cc = (g + c)**2                                # close-to-close squared return (mean zero by design)
    pk = (h - l)**2/(4*math.log(2))                # Parkinson (1980)
    gk = 0.5*(h - l)**2 - (2*math.log(2) - 1)*c**2 # Garman-Klass (1980), open-to-close only
    rs = h*(h - c) + l*(l - c)                     # Rogers-Satchell (1991), drift-robust
    return dict(cc=cc, pk=pk, gk=gk, rs=rs)
n, V = 20_000, sig_d**2
print("Per-day variance estimators, true daily variance = 1.00 (in units of sigma^2)")
print("steps/day   estimator   mean/true   efficiency   bias-corrected efficiency   theory (continuous path)")
theory = dict(cc=1.0, pk=4.91, gk=7.4, rs=6.0)
for m in [78, 390, 2340]:
    g, c, h, l = days(n, m)
    E = estimators(g, c, h, l)
    for k, v in E.items():
        eff = E['cc'].var()/v.var()
        print(f"{m:>8}    {k:>8}     {v.mean()/V:6.3f}     {eff:7.2f}            {eff*(v.mean()/E['cc'].mean())**2:7.2f}              {theory[k]:5.2f}")
print("\nDiscrete highs and lows understate the true range, so Parkinson and GK are biased low;")
print("the bias shrinks as the number of observations per day grows.")

# drift: Parkinson and GK assume zero drift; Rogers-Satchell does not
g, c, h, l = days(n, 390, mu_d=0.01)
E = estimators(g, c, h, l)
print(f"\nWith a drift of 1% a day (as large as the daily vol): Parkinson {E['pk'].mean()/V:.3f}, GK {E['gk'].mean()/V:.3f}, RS {E['rs'].mean()/V:.3f}  (truth 1)")

# Yang-Zhang over a 20-day window with overnight gaps: variance of overnight gaps is 0.3 of the day
win, nwin = 20, 2000
g, c, h, l = days(win*nwin, 390, gap_sd=math.sqrt(0.3)*sig_d)
G, C, E = g.reshape(nwin, win), c.reshape(nwin, win), estimators(g, c, h, l)
RS = E['rs'].reshape(nwin, win)
k = 0.34/(1.34 + (win + 1)/(win - 1))
vo = G.var(1, ddof=1); vc = C.var(1, ddof=1); vrs = RS.mean(1)
yz = vo + k*vc + (1 - k)*vrs
ccw = (G + C).var(1, ddof=1)
pkw = E['pk'].reshape(nwin, win).mean(1)
true_tot = 1.3*V
print(f"\n20-day windows, overnight variance 0.3, intraday 1.0, total 1.3 (units of sigma^2); YZ weight k = {k:.3f}")
for name, est in [("close-to-close", ccw), ("Parkinson (misses the gap)", pkw), ("Yang-Zhang", yz)]:
    print(f"  {name:>27}: mean {est.mean()/V:5.3f}   sd {est.std()/V:5.3f}   efficiency vs CC {ccw.var()/est.var():5.2f}")
'''

CELLS["vo1b"] = r'''import numpy as np, math
rng = np.random.default_rng(92)
# 1. Annualising and the sampling error of a volatility estimate
sig = 0.20
for n in [21, 63, 252]:
    r = sig/np.sqrt(252)*rng.standard_normal((20_000, n))
    s = r.std(1, ddof=1)*np.sqrt(252)
    print(f"{n:>4} daily returns: mean estimate {s.mean():.4f}, sd {s.std():.4f}, theory sigma/sqrt(2n) = {sig/np.sqrt(2*n):.4f}")
print("A one-month vol estimate of 20% has a 95% band of roughly 14% to 26%.\n")

# 2. Realised variance and microstructure noise: plain RV against two-scale RV (Zhang, Mykland, Ait-Sahalia 2005)
m_full, days = 23_400, 200          # one-second prices over a 6.5-hour day
iv = (0.20**2)/252                  # integrated variance of one day
eta = 0.0002                        # noise sd: 2 bp of price, roughly a half-spread on a liquid stock
def day():
    x = np.cumsum(np.sqrt(iv/m_full)*rng.standard_normal(m_full))
    return x + eta*rng.standard_normal(m_full)
res = {k: [] for k in ["1s", "5s", "1min", "5min", "15min", "TSRV"]}
for _ in range(days):
    y = day()
    for lab, step in [("1s", 1), ("5s", 5), ("1min", 60), ("5min", 300), ("15min", 900)]:
        res[lab].append(np.sum(np.diff(y[::step])**2))
    # TSRV: average of K sparse RVs minus (nbar/n) times the all-tick RV
    K = 300
    rv_all = np.sum(np.diff(y)**2)
    sub = np.mean([np.sum(np.diff(y[j::K])**2) for j in range(K)])
    nbar = (m_full - K + 1)/K
    res["TSRV"].append((sub - nbar/m_full*rv_all)/(1 - nbar/m_full))
print("Realised variance of one day, relative to the true integrated variance (200 days)")
print("sampling     mean     sd      RMSE")
for k, v in res.items():
    v = np.array(v)/iv
    print(f"{k:>7}   {v.mean():6.3f}  {v.std():6.3f}  {np.sqrt(np.mean((v-1)**2)):6.3f}")
print(f"\nnoise bias of 1-second RV in theory: 2 n eta^2 / IV = {2*m_full*eta**2/iv:.2f}  (so RV/IV about {1+2*m_full*eta**2/iv:.1f})")
print(f"noise variance estimated from all ticks: RV_1s/(2n) = {np.mean(res['1s'])/(2*m_full):.3e}  vs eta^2 = {eta**2:.3e}")
print(f"clean-data RV error at 5 min, theory sqrt(2/m): {math.sqrt(2/78):.3f}")
'''

CELLS["vo1c"] = r'''import numpy as np, math
rng = np.random.default_rng(93)
# A GJR-GARCH with Student-t shocks stands in for 20 years of daily index returns.
n, om, al, ga, be, nu = 5000, 0.02, 0.02, 0.12, 0.90, 10
z = rng.standard_t(nu, n)/math.sqrt(nu/(nu - 2))
r, h = np.empty(n), np.empty(n)
h[0] = om/(1 - al - ga/2 - be)
for t in range(n):
    r[t] = math.sqrt(h[t])*z[t]
    if t + 1 < n:
        h[t+1] = om + (al + ga*(r[t] < 0))*r[t]**2 + be*h[t]
def acf(x, k):
    x = x - x.mean()
    return np.dot(x[:-k], x[k:])/np.dot(x, x)
print("lag     acf(r)    acf(|r|)   acf(r^2)")
for k in [1, 2, 5, 10, 20, 50, 100]:
    print(f"{k:>3}    {acf(r,k):+.3f}     {acf(np.abs(r),k):+.3f}     {acf(r**2,k):+.3f}")
print(f"2/sqrt(n) noise band: {2/math.sqrt(n):.3f}")
print(f"\nkurtosis of returns {np.mean((r-r.mean())**4)/r.var()**2:.2f}  (normal 3);  of r/sigma_t {np.mean(z**4)/z.var()**2:.2f}  (t10 theory 4.0; sample kurtosis converges slowly)")
# leverage: today's return against future squared returns
print("\nleverage effect: corr(r_t, |r_{t+k}|), negative means falls raise future volatility")
for k in [1, 2, 5, 10, 20]:
    a, b = r[:n-k], np.abs(r[k:])
    print(f"  k = {k:>2}: {np.corrcoef(a, b)[0,1]:+.3f}")
# volatility after big down days vs big up days
big = np.quantile(np.abs(r), 0.95)
nxt = np.sqrt(h[1:])
print(f"\nnext-day volatility after a top-5% down day {nxt[r[:-1] < -big].mean():.3f}%, after a top-5% up day {nxt[r[:-1] > big].mean():.3f}%  (average {nxt.mean():.3f}%)")
'''

CELLS["vo2a"] = r'''import numpy as np, math
rng = np.random.default_rng(3)
def nelder_mead(f, x0, step=0.3, iters=600, tol=1e-9):
    n = len(x0); pts = [np.array(x0, float)]
    for i in range(n):
        p = np.array(x0, float); p[i] += step; pts.append(p)
    vals = [f(p) for p in pts]
    for it in range(iters):
        o = np.argsort(vals); pts = [pts[i] for i in o]; vals = [vals[i] for i in o]
        if abs(vals[-1] - vals[0]) < tol: break
        c = np.mean(pts[:-1], axis=0)
        xr = c + (c - pts[-1]); fr = f(xr)
        if fr < vals[0]:
            xe = c + 2*(c - pts[-1]); fe = f(xe)
            pts[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]:
            pts[-1], vals[-1] = xr, fr
        else:
            xc = c + 0.5*(pts[-1] - c); fc = f(xc)
            if fc < vals[-1]: pts[-1], vals[-1] = xc, fc
            else:
                pts = [pts[0] + 0.5*(p - pts[0]) for p in pts]; vals = [f(p) for p in pts]
    return pts[0], vals[0], it
# Simulate GARCH(1,1) with standardised Student-t shocks (variance 1)
n, om, al, be, nu = 4000, 0.05, 0.08, 0.89, 6.0
z = rng.standard_t(nu, n)/math.sqrt(nu/(nu - 2))
r = np.empty(n); h = om/(1 - al - be)
for t in range(n):
    r[t] = math.sqrt(h)*z[t]; h = om + al*r[t]**2 + be*h
R2 = (r**2).tolist(); v0 = float(np.var(r))
def unpack(x):   # unconstrained -> constrained: omega > 0, alpha, beta >= 0, alpha + beta < 1, nu > 2
    w = math.exp(x[0]); e1, e2 = math.exp(x[1]), math.exp(x[2])
    a = e1/(1 + e1 + e2); b = e2/(1 + e1 + e2)
    return w, a, b, 2 + math.exp(x[3])
def nll(x):
    w, a, b, v = unpack(x)
    c = math.lgamma((v+1)/2) - math.lgamma(v/2) - 0.5*math.log(math.pi*(v-2))
    h, s = v0, 0.0
    for e in R2:
        s += c - 0.5*math.log(h) - (v+1)/2*math.log(1 + e/(h*(v-2)))
        h = w + a*e + b*h
    return -s
x, f, it = nelder_mead(nll, [math.log(0.1), math.log(0.1/0.8), math.log(0.8/0.1*0.1/0.1), math.log(8.0)])
x, f, it2 = nelder_mead(nll, x, step=0.05)            # restart from the answer: standard practice with Nelder-Mead
th = np.array(unpack(x))
# standard errors: numerical Hessian in the natural parameters
def nll_nat(p):
    w, a, b, v = p
    if w <= 0 or a < 0 or b < 0 or a + b >= 1 or v <= 2: return 1e10
    c = math.lgamma((v+1)/2) - math.lgamma(v/2) - 0.5*math.log(math.pi*(v-2))
    h, s = v0, 0.0
    for e in R2:
        s += c - 0.5*math.log(h) - (v+1)/2*math.log(1 + e/(h*(v-2)))
        h = w + a*e + b*h
    return -s
eps = np.array([2e-3, 2e-3, 2e-3, 5e-2])*np.maximum(th, 0.01)
H = np.zeros((4, 4))
for i in range(4):
    for j in range(4):
        ei, ej = np.eye(4)[i]*eps[i], np.eye(4)[j]*eps[j]
        H[i, j] = (nll_nat(th+ei+ej) - nll_nat(th+ei-ej) - nll_nat(th-ei+ej) + nll_nat(th-ei-ej))/(4*eps[i]*eps[j])
se = np.sqrt(np.diag(np.linalg.inv(H)))
print(f"Nelder-Mead: {it} + {it2} iterations, negative log-likelihood {f:.2f} (at the truth {nll_nat([om, al, be, nu]):.2f})\n")
print("parameter     true     estimate    std error")
for nm_, t_, e_, s_ in zip(["omega", "alpha", "beta", "nu"], [om, al, be, nu], th, se):
    print(f"{nm_:>9}   {t_:7.3f}    {e_:7.3f}      {s_:6.3f}")
P = th[1] + th[2]
print(f"\npersistence alpha + beta: {P:.4f} (true {al+be:.4f});  half-life ln2/(-ln P): {math.log(2)/-math.log(P):.1f} days (true {math.log(2)/-math.log(al+be):.1f})")
print(f"long-run daily vol sqrt(omega/(1-P)): {math.sqrt(th[0]/(1-P)):.3f}% (true {math.sqrt(om/(1-al-be)):.3f}%), annualised {math.sqrt(252*th[0]/(1-P)):.1f}%")
C = np.linalg.inv(H)
print(f"corr(alpha_hat, beta_hat) = {C[1,2]/math.sqrt(C[1,1]*C[2,2]):+.2f}: the likelihood is a ridge along alpha + beta = constant")
'''

CELLS["vo2b"] = r'''import numpy as np, math
rng = np.random.default_rng(95)
def nelder_mead(f, x0, step=0.3, iters=800, tol=1e-9):
    n = len(x0); pts = [np.array(x0, float)]
    for i in range(n):
        p = np.array(x0, float); p[i] += step; pts.append(p)
    vals = [f(p) for p in pts]
    for it in range(iters):
        o = np.argsort(vals); pts = [pts[i] for i in o]; vals = [vals[i] for i in o]
        if abs(vals[-1] - vals[0]) < tol: break
        c = np.mean(pts[:-1], axis=0)
        xr = c + (c - pts[-1]); fr = f(xr)
        if fr < vals[0]:
            xe = c + 2*(c - pts[-1]); fe = f(xe)
            pts[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]: pts[-1], vals[-1] = xr, fr
        else:
            xc = c + 0.5*(pts[-1] - c); fc = f(xc)
            if fc < vals[-1]: pts[-1], vals[-1] = xc, fc
            else:
                pts = [pts[0] + 0.5*(p - pts[0]) for p in pts]; vals = [f(p) for p in pts]
    return pts[0], vals[0]
# Simulate GJR-GARCH(1,1) with normal shocks: sigma2_t = w + (a + g 1{r<0}) r^2 + b sigma2
n, w0, a0, g0, b0 = 4000, 0.03, 0.02, 0.12, 0.90
r = np.empty(n); h = w0/(1 - a0 - g0/2 - b0); z = rng.standard_normal(n)
for t in range(n):
    r[t] = math.sqrt(h)*z[t]; h = w0 + (a0 + g0*(r[t] < 0))*r[t]**2 + b0*h
R = r.tolist(); v0 = float(np.var(r)); L2P = 0.5*math.log(2*math.pi)
def nll_gjr(x, gjr=True):
    w = math.exp(x[0]); a = math.exp(x[1]); g = math.exp(x[2]) if gjr else 0.0; b = 1/(1 + math.exp(-x[3]))
    if a + g/2 + b >= 0.9999: return 1e10
    h, s = v0, 0.0
    for e in R:
        s += L2P + 0.5*math.log(h) + 0.5*e*e/h
        h = w + (a + (g if e < 0 else 0.0))*e*e + b*h
    return s
def nll_egarch(x):    # ln s2_t = w + b ln s2_{t-1} + a(|z| - sqrt(2/pi)) + g z   (Nelson 1991)
    w, a, g, b = x
    if abs(b) >= 0.9999: return 1e10
    lh, s, c = math.log(v0), 0.0, math.sqrt(2/math.pi)
    for e in R:
        h = math.exp(lh); zz = e/math.sqrt(h)
        s += L2P + 0.5*lh + 0.5*zz*zz
        lh = w + b*lh + a*(abs(zz) - c) + g*zz
    return s
xg, fg = nelder_mead(lambda x: nll_gjr(x, False), [math.log(0.05), math.log(0.08), 0, 2.2])
xg, fg = nelder_mead(lambda x: nll_gjr(x, False), xg, step=0.05)
xj, fj = nelder_mead(nll_gjr, [math.log(0.05), math.log(0.05), math.log(0.05), 2.2])
xj, fj = nelder_mead(nll_gjr, xj, step=0.05)
xe, fe = nelder_mead(nll_egarch, [0.0, 0.1, -0.05, 0.95], step=0.1)
xe, fe = nelder_mead(nll_egarch, xe, step=0.02)
wj, aj, gj, bj = math.exp(xj[0]), math.exp(xj[1]), math.exp(xj[2]), 1/(1 + math.exp(-xj[3]))
print("GJR-GARCH fit      omega    alpha    gamma    beta")
print(f"  true            {w0:6.3f}   {a0:6.3f}   {g0:6.3f}   {b0:6.3f}")
print(f"  estimate        {wj:6.3f}   {aj:6.3f}   {gj:6.3f}   {bj:6.3f}")
print(f"  persistence alpha + gamma/2 + beta = {aj+gj/2+bj:.4f} (true {a0+g0/2+b0:.4f})\n")
print(f"log-likelihoods: GARCH {-fg:.1f}, GJR {-fj:.1f}, EGARCH {-fe:.1f}")
LR = 2*(fg - fj)
print(f"LR test of gamma = 0: LR = {LR:.1f}. gamma sits on the boundary under the null, so the 5% critical value is 2.71 (half chi2(1) mixture), not 3.84")
print(f"EGARCH: w {xe[0]:.4f}, a (size) {xe[1]:.3f}, g (sign) {xe[2]:.3f}, b {xe[3]:.4f}; g < 0 is the leverage effect")
# news impact curves: next variance as a function of today's shock, holding sigma2 at its long-run value
V = w0/(1 - a0 - g0/2 - b0)
print("\nnews impact, next-day vol (%) at long-run vol 1.0 = sqrt(V)")
print("  shock (in sd)   GARCH fit    GJR fit    EGARCH fit")
wg, ag, bg = math.exp(xg[0]), math.exp(xg[1]), 1/(1 + math.exp(-xg[3]))
Vj = wj/(1 - aj - gj/2 - bj)
for s in [-3, -2, -1, 0, 1, 2, 3]:
    e = s*math.sqrt(V)
    hg = wg + ag*e*e + bg*V
    hj = wj + (aj + gj*(e < 0))*e*e + bj*V
    he = math.exp(xe[0] + xe[3]*math.log(V) + xe[1]*(abs(s) - math.sqrt(2/math.pi)) + xe[2]*s)
    print(f"     {s:+d}            {math.sqrt(hg)/math.sqrt(V):.3f}       {math.sqrt(hj)/math.sqrt(V):.3f}      {math.sqrt(he)/math.sqrt(V):.3f}")
'''

CELLS["vo2c"] = r'''import numpy as np, math
rng = np.random.default_rng(96)
def nelder_mead(f, x0, step=0.3, iters=800, tol=1e-9):
    n = len(x0); pts = [np.array(x0, float)]
    for i in range(n):
        p = np.array(x0, float); p[i] += step; pts.append(p)
    vals = [f(p) for p in pts]
    for it in range(iters):
        o = np.argsort(vals); pts = [pts[i] for i in o]; vals = [vals[i] for i in o]
        if abs(vals[-1] - vals[0]) < tol: break
        c = np.mean(pts[:-1], axis=0)
        xr = c + (c - pts[-1]); fr = f(xr)
        if fr < vals[0]:
            xe = c + 2*(c - pts[-1]); fe = f(xe)
            pts[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]: pts[-1], vals[-1] = xr, fr
        else:
            xc = c + 0.5*(pts[-1] - c); fc = f(xc)
            if fc < vals[-1]: pts[-1], vals[-1] = xc, fc
            else:
                pts = [pts[0] + 0.5*(p - pts[0]) for p in pts]; vals = [f(p) for p in pts]
    return pts[0], vals[0]
# A GJR world with a realised-variance proxy: RV_t = sigma2_t * chi2(78)/78 (5-minute RV without noise)
n, w0, a0, g0, b0 = 6000, 0.03, 0.02, 0.12, 0.90
r, h = np.empty(n), np.empty(n); h[0] = w0/(1 - a0 - g0/2 - b0); z = rng.standard_normal(n)
for t in range(n):
    r[t] = math.sqrt(h[t])*z[t]
    if t + 1 < n: h[t+1] = w0 + (a0 + g0*(r[t] < 0))*r[t]**2 + b0*h[t]
RV = h*rng.chisquare(78, n)/78
tr = 3000; Rtr = r[:tr].tolist(); v0 = float(np.var(r[:tr]))
def filt(par, x, gjr):
    w, a, g, b = par; out = np.empty(len(x) + 1); out[0] = v0
    for t, e in enumerate(x): out[t+1] = w + (a + (g if (gjr and e < 0) else 0.0))*e*e + b*out[t]
    return out
def fit(gjr):
    def nll(x):
        w, a, g, b = math.exp(x[0]), math.exp(x[1]), (math.exp(x[2]) if gjr else 0.0), 1/(1 + math.exp(-x[3]))
        if a + g/2 + b >= 0.9999: return 1e10
        hh, s = v0, 0.0
        for e in Rtr:
            s += 0.5*math.log(hh) + 0.5*e*e/hh
            hh = w + (a + (g if e < 0 else 0.0))*e*e + b*hh
        return s
    x, _ = nelder_mead(nll, [math.log(0.05), math.log(0.05), math.log(0.05), 2.2])
    x, _ = nelder_mead(nll, x, step=0.05)
    return (math.exp(x[0]), math.exp(x[1]), math.exp(x[2]) if gjr else 0.0, 1/(1 + math.exp(-x[3])))
pg, pj = fit(False), fit(True)
f_true = h[tr:]
f_g = filt(pg, r, False)[tr:n]
f_j = filt(pj, r, True)[tr:n]
ew = np.empty(n + 1); ew[0] = v0
for t in range(n): ew[t+1] = 0.94*ew[t] + 0.06*r[t]**2
f_e = ew[tr:n]
f_r = np.array([r[t-21:t].var() for t in range(tr, n)])
f_c = np.full(n - tr, r[:tr].var())
def mse(p, f): return np.mean((p - f)**2)
def qlike(p, f): return np.mean(p/f - np.log(p/f) - 1)
print("one-day variance forecasts, out of sample (3,000 days)")
print("forecast            MSE vs r^2   QLIKE* vs r^2   MSE vs RV   QLIKE vs RV")
for name, f in [("true sigma2", f_true), ("GJR (fitted)", f_j), ("GARCH (fitted)", f_g), ("EWMA 0.94", f_e), ("rolling 21 days", f_r), ("constant", f_c)]:
    p2 = r[tr:]**2
    q = np.mean(p2/f + np.log(f))
    print(f"{name:>16}    {mse(p2, f):8.3f}      {q:8.4f}       {mse(RV[tr:], f):7.3f}     {qlike(RV[tr:], f):7.4f}")
print("*QLIKE against r^2 is computed as mean(r^2/h + ln h), which differs from p/h - ln(p/h) - 1 only by a term that is the same for every forecast;")
print(" the full form needs ln(r^2), undefined on a zero-return day.")
print("The noisy proxy ranks the forecasts as the truth would (Patton 2011), but RV separates them far more sharply.\n")
# term structure of volatility from the fitted GJR: average variance over the next T days
w, a, g, b = pj; P = a + g/2 + b; V = w/(1 - P)
print(f"GJR term structure: long-run vol {math.sqrt(252*V):.1f}%/yr, persistence {P:.4f}, half-life {math.log(2)/-math.log(P):.0f} days")
print("horizon (days)   avg vol if today's vol is 2x long run   if 0.6x long run   EWMA (flat)")
for T in [1, 5, 21, 63, 126, 252]:
    avg = lambda s1: V + (s1 - V)*(1 - P**T)/((1 - P)*T)
    print(f"{T:>10}            {math.sqrt(252*avg(4*V)):6.1f}%                            {math.sqrt(252*avg(0.36*V)):6.1f}%          {math.sqrt(252*4*V):6.1f}%")
'''

CELLS["vo3a"] = r'''import numpy as np, math
rng = np.random.default_rng(97)
# raw SVI (Gatheral 2004): total implied variance w(k) = a + b(rho(k-m) + sqrt((k-m)^2 + s^2)), k = ln(K/F)
def svi(k, a, b, rho, m, s): return a + b*(rho*(k - m) + np.sqrt((k - m)**2 + s**2))
T = 0.25
true = (0.002, 0.08, -0.70, 0.02, 0.10)           # a typical equity-index 3-month slice
k = np.linspace(-0.40, 0.20, 31)
iv_true = np.sqrt(svi(k, *true)/T)
iv_mkt = iv_true + 0.003*rng.standard_normal(k.size)    # quotes with 0.3 vol-point noise
w_mkt = iv_mkt**2*T
# Quasi-explicit fit (Zeliade, 2009): for fixed (m, s), w is linear in (a, b*rho, b): solve by least squares.
def inner(m, s):
    y = (k - m)/s
    X = np.column_stack([np.ones_like(k), s*y, s*np.sqrt(y*y + 1)])   # columns for a, b*rho, b
    c, *_ = np.linalg.lstsq(X, w_mkt, rcond=None)
    a, d, b = c
    rho = d/b if b > 0 else 0.0
    if b <= 0 or abs(rho) >= 1: return 1e9, None
    p = (a, b, rho, m, s)
    return np.sum((np.sqrt(np.maximum(svi(k, *p), 1e-12)/T) - iv_mkt)**2), p
best = (1e18, None)
for m in np.linspace(-0.2, 0.2, 41):              # coarse grid over the two nonlinear parameters
    for s in np.linspace(0.02, 0.5, 49):
        e, p = inner(m, s)
        if e < best[0]: best = (e, p, m, s)
e0, p0, m0, s0 = best
# refine (m, s) with a few Newton-free pattern-search steps
hm, hs = 0.01, 0.01
for _ in range(60):
    moved = False
    for dm, ds in [(hm, 0), (-hm, 0), (0, hs), (0, -hs)]:
        if s0 + ds <= 0.005: continue
        e, p = inner(m0 + dm, s0 + ds)
        if e < e0: e0, p0, m0, s0, moved = e, p, m0 + dm, s0 + ds, True
    if not moved: hm, hs = hm/2, hs/2
print("            a        b       rho       m       sigma")
print("true   " + "".join(f"{v:9.4f}" for v in true))
print("fit    " + "".join(f"{v:9.4f}" for v in p0))
rmse = math.sqrt(e0/k.size)
print(f"\nfit RMSE {rmse*100:.3f} vol points against 0.300 of quote noise (expected about {0.3*math.sqrt(26/31):.3f} with 5 parameters)")
print("\n  k = ln(K/F)   quote    SVI fit   true")
for kk in [-0.40, -0.20, -0.10, 0.0, 0.10, 0.20]:
    i = np.argmin(abs(k - kk))
    print(f"   {k[i]:+.2f}       {iv_mkt[i]*100:6.2f}   {math.sqrt(svi(k[i], *p0)/T)*100:6.2f}   {iv_true[i]*100:6.2f}")
a, b, rho, m, s = p0
print(f"\nATM vol {math.sqrt(svi(0, *p0)/T)*100:.2f}%, ATM skew d(vol)/dk {(math.sqrt(svi(0.001,*p0)/T)-math.sqrt(svi(-0.001,*p0)/T))/0.002:.3f}")
print(f"wing slopes of total variance: left b(1-rho) = {b*(1-rho):.3f}, right b(1+rho) = {b*(1+rho):.3f}; Lee's bound: both at most 2")
print(f"minimum total variance a + b s sqrt(1-rho^2) = {a + b*s*math.sqrt(1-rho**2):.5f} (must be >= 0)")
print("\nThe smile is recovered to within the noise even where single parameters are not: a, rho and sigma trade off against each other.")
'''

CELLS["vo3b"] = r'''import numpy as np, math
# Butterfly arbitrage in an SVI slice: the density g(k) must be non-negative (Gatheral and Jacquier, 2014)
def svi(k, a, b, rho, m, s): return a + b*(rho*(k - m) + np.sqrt((k - m)**2 + s**2))
def svi_d(k, a, b, rho, m, s):
    q = np.sqrt((k - m)**2 + s**2)
    return b*(rho + (k - m)/q), b*s**2/q**3
def g(k, p):
    w = svi(k, *p); w1, w2 = svi_d(k, *p)
    return (1 - k*w1/(2*w))**2 - w1**2/4*(1/w + 0.25) + w2/2
N = lambda x: 0.5*(1 + math.erf(x/math.sqrt(2)))
def density(k, p):        # risk-neutral density of k = ln(S_T/F) implied by the slice
    w = svi(k, *p); d2 = -k/np.sqrt(w) - np.sqrt(w)/2
    return g(k, p)/np.sqrt(2*np.pi*w)*np.exp(-d2**2/2)
good = (0.002, 0.08, -0.70, 0.02, 0.10)            # the slice of cell vo3a (T = 0.25)
bad = (-0.0410, 0.1331, 0.3060, 0.3586, 0.4153)    # Axel Vogt's example, T = 1 (Gatheral and Jacquier, 2014)
k = np.linspace(-4.0, 3.0, 14001); dk = k[1] - k[0]
for name, p in [("equity slice", good), ("Vogt slice", bad)]:
    gg = g(k, p); q = density(k, p)
    i = np.argmin(gg)
    neg = k[gg < 0]
    print(f"{name}: min g(k) = {gg[i]:+.4f} at k = {k[i]:+.3f}" + (f";  g < 0 on k in [{neg.min():+.3f}, {neg.max():+.3f}]" if neg.size else ";  g >= 0 everywhere"))
    print(f"   density integrates to {q.sum()*dk:.4f}; E[S_T/F] = {np.sum(np.exp(k)*q)*dk:.4f} (both should be 1)")
# the same check in price space: a butterfly made of three calls must cost at least zero
F, T = 1.0, 1.0
def call(K, p):
    kk = math.log(K/F); w = svi(kk, *p); sw = math.sqrt(w)
    d1 = -kk/sw + sw/2
    return F*N(d1) - K*N(d1 - sw)
qb = density(k, bad); bad_zone = g(k, bad) < 0
print(f"\nVogt slice: 'probability' of the region where g < 0: {qb[bad_zone].sum()*dk:+.2e}; probability of S_T/F above {math.exp(k[bad_zone].min()):.2f}: {qb[k >= k[bad_zone].min()].sum()*dk:.2e}")
print("Butterflies C(K-h) - 2C(K) + C(K+h), h = 0.1, in millionths of the forward:")
for K in [1.5, 1.9, 2.2, 2.5, 3.0, 3.6]:
    bf = call(K - 0.1, bad) - 2*call(K, bad) + call(K + 0.1, bad)
    print(f"   K = {K:.2f} (k = {math.log(K):+.2f}): {bf*1e6:+8.3f}" + ("   <- negative: you are paid to own a payoff that is never negative" if bf < 0 else ""))
print("The arbitrage is tiny in money but it breaks every density-based tool: local vol (Lesson 4) would need a negative variance there.")
'''

CELLS["vo3c"] = r'''import numpy as np, math
# A surface without calendar or butterfly arbitrage: SSVI (Gatheral and Jacquier, 2014)
#   w(k, theta) = theta/2 (1 + rho phi k + sqrt((phi k + rho)^2 + 1 - rho^2)),  theta = ATM total variance
# power-law phi(theta) = eta / (theta^gamma (1 + theta)^(1 - gamma))
rho, eta, gam = -0.7, 1.0, 0.45
phi = lambda th: eta/(th**gam*(1 + th)**(1 - gam))
def w(k, th): f = phi(th); return th/2*(1 + rho*f*k + np.sqrt((f*k + rho)**2 + 1 - rho**2))
Ts = np.array([1/12, 0.25, 0.5, 1.0, 2.0])
atm = np.array([0.24, 0.22, 0.21, 0.205, 0.20])   # ATM vols: an inverted-then-flat term structure
th = atm**2*Ts
print("ATM total variance theta(T):", np.round(th, 5), " increasing:", bool(np.all(np.diff(th) > 0)))
print("butterfly-free conditions, both must hold for every slice:")
for T, t in zip(Ts, th):
    c1 = t*phi(t)*(1 + abs(rho)); c2 = t*phi(t)**2*(1 + abs(rho))
    print(f"   T = {T:5.3f}: theta phi (1+|rho|) = {c1:.3f} (< 4)   theta phi^2 (1+|rho|) = {c2:.3f} (<= 4)")
k = np.linspace(-0.8, 0.4, 121)
W = np.array([w(k, t) for t in th])
print(f"\ncalendar check: total variance increases with T at every strike: {bool(np.all(np.diff(W, axis=0) >= 0))}")
print("\nimplied vols (%)  k:  " + "".join(f"{kk:>7.2f}" for kk in [-0.4, -0.2, 0.0, 0.2]))
for T, row in zip(Ts, W):
    print(f"         T = {T:5.3f}   " + "".join(f"{math.sqrt(row[np.argmin(abs(k-kk))]/T)*100:7.2f}" for kk in [-0.4, -0.2, 0.0, 0.2]))
# ATM skew term structure: SSVI gives d sigma/dk at k=0 = rho phi(theta) sqrt(theta) / (2 sqrt(T))
print("\nATM skew dsigma/dk and the power law it follows")
sks = []
for T, t in zip(Ts, th):
    sk = rho*phi(t)*math.sqrt(t)/(2*math.sqrt(T)); sks.append(sk)
    print(f"   T = {T:5.3f}: skew {sk:+.3f}   skew x sqrt(T) = {sk*math.sqrt(T):+.3f}")
slope = np.polyfit(np.log(Ts), np.log(-np.array(sks)), 1)[0]
print(f"log-log slope of |skew| against T: {slope:.2f}  (equity index data: roughly -0.3 to -0.5; Heston gives about -1 at long maturities)")
# what a calendar arbitrage looks like: a 1-month vol of 30% against a 2-month vol of 20% at the same k
w1, w2 = 0.30**2/12, 0.20**2*2/12
print(f"\n1-month vol 30% and 2-month vol 20%: total variance {w1:.5f} > {w2:.5f}, so the 1-month call is worth more than the 2-month call at the same forward moneyness: sell the short-dated, buy the long-dated.")
'''

CELLS["vo4a"] = r'''import numpy as np, math
rng = np.random.default_rng(98)
S0, r, T = 100.0, 0.02, 1.0
v0, kap, th, xi, rho = 0.04, 1.5, 0.04, 0.5, -0.7
print(f"Feller ratio 2 kappa theta / xi^2 = {2*kap*th/xi**2:.2f}  (below 1: the variance can touch zero, as in most fitted equity surfaces)")
def cf(u, T, v0=v0, kap=kap, th=th, xi=xi, rho=rho):
    """E[exp(iu ln S_T)] in Heston, 'little trap' form of Albrecher et al. (2007)"""
    a = kap - rho*xi*1j*u
    d = np.sqrt(a*a + xi*xi*(1j*u + u*u))
    g = (a - d)/(a + d)
    e = np.exp(-d*T)
    C = 1j*u*(math.log(S0) + r*T) + kap*th/xi**2*((a - d)*T - 2*np.log((1 - g*e)/(1 - g)))
    D = (a - d)/xi**2*(1 - e)/(1 - g*e)
    return np.exp(C + D*v0)
x, wq = np.polynomial.legendre.leggauss(256)             # Gauss-Legendre on (0, 200]
U = 100*(x + 1); W = 100*wq
def heston_call(K, T, **kw):
    lk = math.log(K)
    p2 = 0.5 + np.sum(W*np.real(np.exp(-1j*U*lk)*cf(U, T, **kw)/(1j*U)))/math.pi
    p1 = 0.5 + np.sum(W*np.real(np.exp(-1j*U*lk)*cf(U - 1j, T, **kw)/(1j*U*cf(-1j, T, **kw))))/math.pi
    return S0*p1 - K*math.exp(-r*T)*p2
# Monte Carlo: full-truncation Euler (Lord, Koekkoek and van Dijk, 2010), 250 steps, S_T as a control variate
n, m = 100_000, 250; dt = T/m
lnS = np.full(n, math.log(S0)); v = np.full(n, v0)
for _ in range(m):
    z1 = rng.standard_normal(n); z2 = rho*z1 + math.sqrt(1 - rho**2)*rng.standard_normal(n)
    vp = np.maximum(v, 0)
    lnS += (r - 0.5*vp)*dt + np.sqrt(vp*dt)*z1
    v += kap*(th - vp)*dt + xi*np.sqrt(vp*dt)*z2
ST = np.exp(lnS); df = math.exp(-r*T)
print(f"\nmartingale check: E[S_T] by MC {ST.mean():.3f}, forward {S0*math.exp(r*T):.3f}")
print("\n  strike   Fourier price   Monte Carlo (+-1 se)     difference / se")
for K in [70, 85, 100, 115, 130]:
    Y = df*np.maximum(ST - K, 0); X = df*ST
    b = np.cov(Y, X)[0, 1]/X.var()
    Yc = Y - b*(X - S0)
    mc, se = Yc.mean(), Yc.std()/math.sqrt(n)
    cfp = heston_call(K, T)
    print(f"  {K:>5}     {cfp:9.4f}      {mc:9.4f} +- {se:.4f}         {(mc - cfp)/se:+.2f}")
# implied vols: the smile Heston produces, and what rho and xi do to it
N = lambda z: 0.5*(1 + math.erf(z/math.sqrt(2)))
def bs(K, T, s): d1 = (math.log(S0/K) + (r + s*s/2)*T)/(s*math.sqrt(T)); return S0*N(d1) - K*math.exp(-r*T)*N(d1 - s*math.sqrt(T))
def iv(P, K, T):
    lo, hi = 1e-4, 3.0
    for _ in range(80):
        mid = 0.5*(lo + hi)
        if bs(K, T, mid) > P: hi = mid
        else: lo = mid
    return 0.5*(lo + hi)
Ks = [70, 85, 100, 115, 130]
print("\n1-year implied vols (%)       K: " + "".join(f"{K:>7}" for K in Ks))
for lab, kw in [("base: rho -0.7, xi 0.5", {}), ("rho = 0", dict(rho=0.0)), ("rho = +0.5", dict(rho=0.5)), ("xi = 0.25", dict(xi=0.25)), ("xi = 1.0", dict(xi=1.0))]:
    print(f"  {lab:>24}     " + "".join(f"{iv(heston_call(K, T, **kw), K, T)*100:7.2f}" for K in Ks))
print("\nrho tilts the smile (skew), xi bends it (curvature); with rho = 0 the smile is symmetric in log-moneyness.")
ex = th + (v0 - th)*(1 - math.exp(-kap*T))/(kap*T)
print(f"expected average variance over 1 year: {ex:.4f} -> vol {math.sqrt(ex)*100:.2f}%; ATM-forward implied vol is a little below it ({iv(heston_call(S0*math.exp(r*T), T), S0*math.exp(r*T), T)*100:.2f}%), because of vol-of-vol convexity")
'''

CELLS["vo4b"] = r'''import numpy as np, math
rng = np.random.default_rng(99)
# Local volatility from an arbitrage-free SSVI surface (zero rates, F = S0 = 1), then reprice by Monte Carlo
rho_s, eta, gam = -0.7, 1.0, 0.45
def theta(T): return 0.04*T                                  # flat 20% ATM vol
def w(k, T):
    t = theta(T); f = eta/(t**gam*(1 + t)**(1 - gam))
    return t/2*(1 + rho_s*f*k + np.sqrt((f*k + rho_s)**2 + 1 - rho_s**2))
def local_var(k, T, h=1e-4, hk=1e-3):
    """Dupire in total-variance form (Gatheral 2006, eq. 1.10)"""
    W = w(k, T); wT = (w(k, T + h) - w(k, T - h))/(2*h)
    wk = (w(k + hk, T) - w(k - hk, T))/(2*hk); wkk = (w(k + hk, T) - 2*W + w(k - hk, T))/hk**2
    den = 1 - k/W*wk + 0.25*(-0.25 - 1/W + k*k/(W*W))*wk*wk + 0.5*wkk
    return wT/den
kg = np.linspace(-1.5, 1.0, 251)
print("local vol against implied vol at T = 0.25 (%)")
print("    k      implied   local")
for kk in [-0.3, -0.2, -0.1, 0.0, 0.1]:
    print(f"  {kk:+.2f}    {math.sqrt(w(kk, 0.25)/0.25)*100:6.2f}   {math.sqrt(local_var(kk, 0.25))*100:6.2f}")
for T in [0.05, 0.25, 1.0]:
    si = (math.sqrt(w(0.01, T)/T) - math.sqrt(w(-0.01, T)/T))/0.02
    sl = (math.sqrt(local_var(0.01, T)) - math.sqrt(local_var(-0.01, T)))/0.02
    print(f"ATM skew at T = {T}: implied {si:+.3f}, local {sl:+.3f}, ratio {sl/si:.2f}  (short-dated theory: 2)")
# Monte Carlo under dX = -sigma^2/2 dt + sigma dW, sigma^2 = local_var(X, t), X = ln(S/F)
n, m, T = 100_000, 200, 1.0; dt = T/m
X = np.zeros(n)
for i in range(m):
    t = max((i + 0.5)*dt, 0.004)
    lv = np.interp(X, kg, local_var(kg, t))
    lv = np.clip(lv, 1e-6, 4.0)
    X += -0.5*lv*dt + np.sqrt(lv*dt)*rng.standard_normal(n)
S = np.exp(X)
N = lambda z: 0.5*(1 + math.erf(z/math.sqrt(2)))
print(f"\nmartingale check: E[S_T] = {S.mean():.4f} (should be 1)")
print("  strike   SSVI implied vol   local-vol MC implied vol (+-1 se in vol)")
for K in [0.7, 0.85, 1.0, 1.15, 1.3]:
    P = np.maximum(S - K, 0); Pc = P - (S - 1)*np.cov(P, S)[0, 1]/S.var()
    pr, se = Pc.mean(), Pc.std()/math.sqrt(n)
    def bs(s): sw = s*math.sqrt(T); d1 = -math.log(K)/sw + sw/2; return N(d1) - K*N(d1 - sw)
    lo, hi = 1e-4, 3.0
    for _ in range(70):
        mid = 0.5*(lo + hi); lo, hi = (lo, mid) if bs(mid) > pr else (mid, hi)
    ivmc = 0.5*(lo + hi); kk = math.log(K)
    vega = math.exp(-(-kk/(ivmc) + ivmc/2)**2/2)/math.sqrt(2*math.pi)*math.sqrt(T)
    print(f"   {K:4.2f}        {math.sqrt(w(kk, T)/T)*100:6.2f}             {ivmc*100:6.2f}  (+- {se/vega*100:.2f})")
print("\nLocal vol reproduces today's vanillas by construction. What it gets wrong is tomorrow's smile: its forward skews flatten (Lesson 4 text).")
'''

CELLS["vo4c"] = r'''import numpy as np, math
rng = np.random.default_rng(100)
N = lambda z: 0.5*(1 + math.erf(z/math.sqrt(2)))
def hagan(F, K, T, al, be, rho, nu):
    """Hagan, Kumar, Lesniewski and Woodward (2002), lognormal implied vol"""
    if abs(F - K) < 1e-12:
        fb = F**(1 - be)
        return al/fb*(1 + ((1-be)**2/24*al**2/fb**2 + rho*be*nu*al/(4*fb) + (2 - 3*rho**2)/24*nu**2)*T)
    fk = (F*K)**((1 - be)/2); lfk = math.log(F/K)
    z = nu/al*fk*lfk
    xz = math.log((math.sqrt(1 - 2*rho*z + z*z) + z - rho)/(1 - rho))
    den = fk*(1 + (1-be)**2/24*lfk**2 + (1-be)**4/1920*lfk**4)
    return al/den*z/xz*(1 + ((1-be)**2/24*al**2/fk**2 + rho*be*nu*al/(4*fk) + (2 - 3*rho**2)/24*nu**2)*T)
def bs_iv(P, F, K, T):
    lo, hi = 1e-4, 3.0
    for _ in range(70):
        mid = 0.5*(lo + hi); sw = mid*math.sqrt(T); d1 = math.log(F/K)/sw + sw/2
        lo, hi = (lo, mid) if F*N(d1) - K*N(d1 - sw) > P else (mid, hi)
    return 0.5*(lo + hi)
# beta = 1 (lognormal SABR): simulate exactly in sigma, log-Euler in F; zero rates, F0 = 100
F0, al, be, rho, nu = 100.0, 0.20, 1.0, -0.4, 0.6
def sabr_mc(T, n=100_000, m=200):
    dt = T/m; lnF = np.full(n, math.log(F0)); s = np.full(n, al)
    for _ in range(m):
        z1 = rng.standard_normal(n); z2 = rho*z1 + math.sqrt(1 - rho**2)*rng.standard_normal(n)
        lnF += -0.5*s*s*dt + s*math.sqrt(dt)*z1
        s *= np.exp(nu*math.sqrt(dt)*z2 - 0.5*nu*nu*dt)
    return np.exp(lnF)
for T in [0.5, 5.0]:
    FT = sabr_mc(T)
    print(f"T = {T}: E[F_T] = {FT.mean():.3f} (martingale: 100).   strike, Hagan vol, Monte Carlo vol (%)")
    for K in [60, 80, 100, 120, 150]:
        P = np.maximum(FT - K, 0); Pc = P - (FT - F0)*np.cov(P, FT)[0, 1]/FT.var()
        print(f"   K = {K:>3}:  Hagan {hagan(F0, K, T, al, be, rho, nu)*100:6.2f}   MC {bs_iv(Pc.mean(), F0, K, T)*100:6.2f}")
print("Hagan's expansion is in nu^2 T: accurate for short expiries, off by a vol point or more far out at long expiries.\n")
# The backbone: how ATM vol moves with the forward, for beta = 1 and beta = 0 calibrated to the same 20% ATM vol at F = 100
T = 1.0
al0 = 0.20*100            # beta = 0: alpha is a normal (price) vol, about sigma_ATM * F
print("backbone: ATM implied vol as the forward moves (alpha, rho, nu held fixed)")
print("   F       beta = 1     beta = 0")
for F in [80, 90, 100, 110, 120]:
    print(f"  {F:>3}     {hagan(F, F, T, al, 1.0, 0.0, 0.0)*100:6.2f}      {hagan(F, F, T, al0, 0.0, 0.0, 0.0)*100:6.2f}")
print("beta = 1: ATM vol does not move with F (sticky moneyness); beta = 0: ATM vol ~ 1/F, so it rises as the forward falls.")
'''

CELLS["vo5a"] = r'''import numpy as np, math
# Variance swap fair strike from a strip of options, in the Heston model of Lesson 4 (vo4a parameters)
S0, r, T = 100.0, 0.02, 30/365
v0, kap, th, xi, rho = 0.06, 1.5, 0.04, 0.5, -0.7
def cf(u, T):
    a = kap - rho*xi*1j*u; d = np.sqrt(a*a + xi*xi*(1j*u + u*u)); g = (a - d)/(a + d); e = np.exp(-d*T)
    C = 1j*u*(math.log(S0) + r*T) + kap*th/xi**2*((a - d)*T - 2*np.log((1 - g*e)/(1 - g)))
    return np.exp(C + (a - d)/xi**2*(1 - e)/(1 - g*e)*v0)
x, wq = np.polynomial.legendre.leggauss(400); U = 150*(x + 1); W = 150*wq
def call(K):
    lk = math.log(K)
    p2 = 0.5 + np.sum(W*np.real(np.exp(-1j*U*lk)*cf(U, T)/(1j*U)))/math.pi
    p1 = 0.5 + np.sum(W*np.real(np.exp(-1j*U*lk)*cf(U - 1j, T)/(1j*U*cf(-1j, T))))/math.pi
    return S0*p1 - K*math.exp(-r*T)*p2
F = S0*math.exp(r*T)
put = lambda K: call(K) - S0 + K*math.exp(-r*T)
model = th + (v0 - th)*(1 - math.exp(-kap*T))/(kap*T)
print(f"30-day Heston expected variance: {model:.5f}  -> fair vol {math.sqrt(model)*100:.3f}")
# CBOE VIX formula: sigma^2 = 2/T sum dK/K^2 e^{rT} Q(K) - 1/T (F/K0 - 1)^2, out-of-the-money options only
def vix(dK, Kmin, Kmax):
    Ks = np.arange(Kmin, Kmax + 1e-9, dK)
    K0 = Ks[Ks <= F].max()
    Q = np.array([put(K) if K < K0 else (call(K) if K > K0 else 0.5*(put(K) + call(K))) for K in Ks])
    dKs = np.gradient(Ks)
    s2 = 2/T*np.sum(dKs/Ks**2*math.exp(r*T)*Q) - (F/K0 - 1)**2/T
    return s2
print("\nstrip                                    variance    vol      error in vol points")
for lab, dK, lo, hi in [("dK = 5, strikes 50 to 150", 5, 50, 150), ("dK = 1, strikes 50 to 150", 1, 50, 150), ("dK = 1, strikes 92 to 110 (truncated)", 1, 92, 110), ("dK = 0.5, strikes 30 to 200", 0.5, 30, 200)]:
    s2 = vix(dK, lo, hi)
    print(f"  {lab:<36}   {s2:.5f}   {math.sqrt(s2)*100:6.3f}     {100*(math.sqrt(s2) - math.sqrt(model)):+.3f}")
print("\nTruncating the strip leaves out tail options, so the strike comes out too low; strikes 5% apart overstate it by a vol point;")
print("a fine, wide strip recovers the model expectation to 0.01 vol points.")
# the replication weights: notional of each option is proportional to 1/K^2
print("\noption weight 2 dK/(T K^2), relative to the K = 100 option:  K = 50: %.1f   K = 70: %.2f   K = 150: %.2f" % ((100/50)**2, (100/70)**2, (100/150)**2))
'''

CELLS["vo5b"] = r'''import numpy as np, math
rng = np.random.default_rng(101)
N = lambda z: 0.5*(1 + np.vectorize(math.erf)(z/math.sqrt(2)))
nd = lambda z: np.exp(-z*z/2)/math.sqrt(2*math.pi)
# Sell a 3-month ATM straddle at 20% implied and delta-hedge daily; the stock really moves at a random realised vol.
S0, K, T, r, si = 100.0, 100.0, 0.25, 0.0, 0.20
m = 63; dt = T/m; npaths = 2000
sr = rng.uniform(0.12, 0.28, npaths)                 # each path has its own realised vol
def greeks(S, tau):
    d1 = (np.log(S/K) + 0.5*si*si*tau)/(si*np.sqrt(tau))
    price = S*(2*N(d1) - 1) - K*(2*N(d1 - si*np.sqrt(tau)) - 1)
    return price, 2*N(d1) - 1, 2*nd(d1)/(S*si*np.sqrt(tau))
S = np.full(npaths, S0)
V, D, G = greeks(S, T)
pnl = np.zeros(npaths); formula = np.zeros(npaths); rv = np.zeros(npaths)
for i in range(m):
    tau = T - i*dt
    V, D, G = greeks(S, tau)
    z = rng.standard_normal(npaths)
    Snew = S*np.exp(-0.5*sr**2*dt + sr*math.sqrt(dt)*z)
    ret = np.log(Snew/S); rv += ret**2
    Vnew = greeks(Snew, tau - dt)[0] if i < m - 1 else np.abs(Snew - K)
    pnl += -(Vnew - V) + D*(Snew - S)                 # short straddle, long delta shares
    formula += 0.5*G*S*S*(si*si*dt - (Snew/S - 1)**2)  # gamma-weighted (implied^2 - realised^2)
    S = Snew
rv = np.sqrt(rv/T)
print("short ATM straddle at 20% implied, hedged daily, 2,000 paths with realised vol drawn from 12% to 28%")
print(f"corr(P&L, sum of 1/2 Gamma S^2 (sigma_i^2 dt - r^2)) = {np.corrcoef(pnl, formula)[0,1]:.3f}")
print(f"mean |P&L - formula| = {np.mean(np.abs(pnl - formula)):.3f} against mean |P&L| = {np.mean(np.abs(pnl)):.3f}")
print("\nrealised vol bucket   mean P&L   sd P&L   P(loss)")
for lo in [0.12, 0.16, 0.20, 0.24]:
    b = (rv >= lo) & (rv < lo + 0.04)
    print(f"   {lo*100:.0f}% to {lo*100+4:.0f}%          {pnl[b].mean():+6.3f}    {pnl[b].std():5.3f}    {np.mean(pnl[b] < 0):.2f}")
vega = 2*S0*nd(0.5*si*math.sqrt(T))*math.sqrt(T)
print(f"\nrough rule: P&L ~ vega x (sigma_i - sigma_r) = {vega:.2f} per vol unit, i.e. {vega/100:.3f} per vol point")
slope = np.polyfit(rv, pnl, 1)[0]
print(f"regression slope of P&L on realised vol: {slope/100:+.3f} per vol point (vega {vega/100:.3f})")
# variance swap on the same paths: P&L = notional x (K_var - realised variance), no path dependence
vnot = vega/(2*si)        # variance notional with the same vega at 20%
vs = vnot*(si*si - rv*rv)
print(f"\nvariance swap with the same vega at inception: corr(P&L, realised variance) = {np.corrcoef(vs, rv*rv)[0,1]:+.4f}")
print(f"straddle: corr(P&L, realised variance) = {np.corrcoef(pnl, rv*rv)[0,1]:+.3f}  (path dependence through gamma: where the stock went matters)")
'''

CELLS["vo5c"] = r'''import numpy as np, math
rng = np.random.default_rng(102)
# 1. The log contract replicates variance: delta-hedge a short position in 2/T ln(S_T/F) and you receive realised variance
T, m, npaths = 1.0, 252, 5000; dt = T/m
vol = 0.15 + 0.10*rng.random(npaths)
S = np.full(npaths, 100.0); hedge = np.zeros(npaths); rv = np.zeros(npaths)
for i in range(m):
    vt = vol*(1 + 0.5*np.sin(6*i/m*math.pi + rng.random()))      # time-varying vol, unknown in advance
    Snew = S*np.exp(-0.5*vt*vt*dt + vt*math.sqrt(dt)*rng.standard_normal(npaths))
    hedge += 2/T*(Snew/S - 1)                                   # hold 2/(T S) shares: the log contract's delta hedge
    rv += np.log(Snew/S)**2
    S = Snew
logpay = -2/T*np.log(S/100.0)                                   # short 2/T log contracts (zero rates, F = 100)
replicated = hedge + logpay
print(f"log-contract replication: mean |replicated - realised variance/T| = {np.mean(np.abs(replicated - rv/T)):.5f}  vs realised variance ~ {np.mean(rv/T):.4f}")
print(f"correlation {np.corrcoef(replicated, rv/T)[0,1]:.5f}; the residual is the cubic and higher terms of discrete monitoring")

# 2. The variance risk premium: a short variance position, month by month, when implied variance carries a premium
days = 25_200                                                   # 100 years of days, so the tail is visible
v = np.empty(days); v[0] = 0.03
J = rng.random(days) < 1/500                                    # rare variance spikes, about one every two years
for t in range(1, days):
    v[t] = max(v[t-1] + 4*(0.03 - v[t-1])/252 + 0.3*math.sqrt(max(v[t-1], 0)/252)*rng.standard_normal() + 0.08*J[t], 1e-4)
h = 21/252; P = math.exp(-4*h)
exp_var = 0.03 + (v - 0.03)*(1 - P)/(4*h) + 0.08*(252/500)*0.5*h  # physical expectation of next month's average variance (spikes counted roughly)
iv2 = 1.15*exp_var + 0.002                                      # implied = expectation plus a premium
r = np.sqrt(v/252)*rng.standard_normal(days)
idx = np.arange(0, days - 22, 21)
real21 = np.array([np.sum(r[t+1:t+22]**2)*252/21 for t in idx])
pnl = iv2[idx] - real21                                         # short a 1-month variance swap, 1 unit of variance notional
print(f"\nmean implied vol {np.mean(np.sqrt(iv2[idx]))*100:.1f}%, mean realised {np.mean(np.sqrt(real21))*100:.1f}%; short variance makes money in {np.mean(pnl > 0)*100:.0f}% of months")
q = np.sort(pnl)
print(f"P&L per month (x100): mean {pnl.mean()*100:+.3f}, median {np.median(pnl)*100:+.3f}, worst 1% {q[int(0.01*len(q))]*100:+.2f}, worst month {q[0]*100:+.2f}, skewness {((pnl-pnl.mean())**3).mean()/pnl.std()**3:.1f}")

# 3. Dispersion: implied correlation from index and component vols
n = 10; w = np.full(n, 1/n); sig = np.linspace(0.22, 0.40, n)
idx_vol = 0.20
num = idx_vol**2 - np.sum(w**2*sig**2)
den = np.sum(np.outer(w*sig, w*sig)) - np.sum(w**2*sig**2)
rho_imp = num/den
print(f"\n10 equal-weight stocks with vols 22% to 40%, index vol 20%: implied correlation {rho_imp:.3f}")
for rho_real in [rho_imp - 0.15, rho_imp, rho_imp + 0.15]:
    var_real = np.sum(w**2*sig**2) + rho_real*den
    print(f"   realised correlation {rho_real:.2f}: index realised vol {math.sqrt(var_real)*100:5.2f}%  -> short index variance P&L {(idx_vol**2 - var_real)*100:+.3f} (x100)")
print("(the long single-stock variance legs break even when each stock realises its implied vol, so the trade is a bet on correlation alone)")
'''
