CELLS = {}
CELLS["fi1a"] = r'''import numpy as np
# A bond is a list of cash flows. Price = sum of each cash flow discounted at the yield.
def cashflows(coupon, T, freq=2, face=100):
    n = int(round(T * freq)); t = np.arange(1, n + 1) / freq
    cf = np.full(n, face * coupon / freq); cf[-1] += face
    return t, cf
def price(y, t, cf, freq=2):
    return np.sum(cf / (1 + y / freq) ** (freq * t))
def ytm(P, t, cf, freq=2):          # bisection: price falls as yield rises
    lo, hi = -0.05, 1.0
    for _ in range(100):
        mid = (lo + hi) / 2
        if price(mid, t, cf, freq) > P: lo = mid
        else: hi = mid
    return (lo + hi) / 2
t, cf = cashflows(0.06, 10)
P = price(0.07, t, cf)
print(f"10-year 6% semi-annual bond at a 7% yield: price {P:.4f}")
print(f"yield recovered from that price: {ytm(P, t, cf)*100:.6f}%")
# Duration and convexity, by formula and by bumping the yield
y = 0.07; disc = (1 + y / 2) ** (-2 * t); pv = cf * disc
mac = np.sum(t * pv) / P
mod = mac / (1 + y / 2)
conv = np.sum(cf * t * (t + 0.5) * disc) / (P * (1 + y / 2) ** 2)
h = 1e-4
mod_b = -(price(y + h, t, cf) - price(y - h, t, cf)) / (2 * h * P)
conv_b = (price(y + h, t, cf) - 2 * P + price(y - h, t, cf)) / (h * h * P)
print(f"Macaulay duration {mac:.4f} y | modified {mod:.4f} (bumped {mod_b:.4f}) | convexity {conv:.2f} (bumped {conv_b:.2f})")
print(f"DV01 (price change for 1 bp) = {mod*P*1e-4:.4f} per 100 face")
print("\nshift    exact     duration   dur+convexity")
for bp in [-200, -100, -25, 25, 100, 200]:
    dy = bp / 1e4; ex = price(y + dy, t, cf) - P
    d1 = -mod * P * dy; d2 = d1 + 0.5 * conv * P * dy * dy
    print(f"{bp:+5d}  {ex:+9.4f}  {d1:+9.4f}  {d2:+9.4f}")
print("Duration alone always underprices the bond (convexity is a gift to the holder); the second-order term fixes most of the gap.")
'''

CELLS["fi1b"] = r'''import numpy as np
# Immunise a 10-year liability with 2-year and 30-year zero-coupon bonds (a barbell),
# matching present value and duration, then shock the curve.
y0 = 0.05
def pv(T, y): return np.exp(-y * T)            # continuous compounding keeps the maths clean
L_T, L_face = 10, 1_000_000
PV_L = L_face * pv(L_T, y0)
# Solve w2*2 + w30*30 = 10 with w2 + w30 = 1 (duration of a zero is its maturity)
w30 = (L_T - 2) / (30 - 2); w2 = 1 - w30
a2 = w2 * PV_L / pv(2, y0); a30 = w30 * PV_L / pv(30, y0)
print(f"liability PV {PV_L:,.0f} | hold face {a2:,.0f} of the 2y zero and {a30:,.0f} of the 30y zero")
print("\nparallel shift   surplus (assets - liability)")
for bp in [-300, -100, -50, 0, 50, 100, 300]:
    y = y0 + bp / 1e4
    s = a2 * pv(2, y) + a30 * pv(30, y) - L_face * pv(L_T, y)
    print(f"{bp:+6d} bp       {s:+12,.0f}")
print("The barbell has more convexity than the liability, so any parallel move leaves a surplus.")
# A twist breaks it: short rates down, long rates up
print("\ntwist (2y moves -x, 30y moves +x, 10y unchanged)")
for bp in [25, 50, 100]:
    x = bp / 1e4
    s = a2 * pv(2, y0 - x) + a30 * pv(30, y0 + x) - L_face * pv(L_T, y0)
    print(f"  x = {bp:3d} bp: surplus {s:+12,.0f}")
print("Duration matching only protects against parallel moves; Lesson 3 hedges slope as well.")
'''

CELLS["fi1c"] = r'''import numpy as np
# Clean price, dirty price and pull to par for a 5-year 8% annual bond, yield fixed at 6%.
c, F, y, T = 0.08, 100.0, 0.06, 5
def dirty(tau):                       # tau = time elapsed since issue, in years
    times = np.arange(1, T + 1) - tau
    times = times[times > 1e-12]
    cf = np.full(len(times), c * F); cf[-1] += F
    return np.sum(cf * (1 + y) ** (-times))
print(" time   dirty    accrued   clean")
for tau in [0, 0.25, 0.5, 0.75, 0.999, 1.0, 2.0, 3.0, 4.0, 4.5, 4.999]:
    frac = tau - np.floor(tau)
    acc = c * F * frac
    d = dirty(tau)
    print(f"{tau:5.3f}  {d:8.4f}  {acc:7.4f}  {d - acc:8.4f}")
print("The dirty price jumps down by the coupon on each payment date; the clean price (quoted on screens) moves smoothly toward 100.")
# Premium and discount bonds converge to par
print("\nclean price at each anniversary for three coupons (yield 6%)")
for cc in [0.04, 0.06, 0.08]:
    row = []
    for k in range(T + 1):
        n = T - k; times = np.arange(1, n + 1)
        p = np.sum(cc * F * (1 + y) ** (-times)) + F * (1 + y) ** (-n) if n > 0 else F
        row.append(f"{p:7.2f}")
    print(f"  coupon {cc:.0%}: " + " ".join(row))
'''

CELLS["fi2a"] = r'''import numpy as np
# Bootstrap a zero curve from annual par yields (bonds or swaps paying an annual coupon equal to the par rate).
T = np.arange(1, 11)
par = np.array([3.0, 3.3, 3.55, 3.75, 3.9, 4.0, 4.08, 4.14, 4.18, 4.2]) / 100
D = np.zeros(len(T))
for i, s in enumerate(par):
    # 1 = s * sum(D_1..D_i) + D_i  =>  D_i = (1 - s * sum(D_1..D_{i-1})) / (1 + s)
    D[i] = (1 - s * D[:i].sum()) / (1 + s)
zero = D ** (-1 / T) - 1                      # annual compounding
fwd = np.r_[1 / D[0] - 1, D[:-1] / D[1:] - 1] # one-year forward rates
print("mat  par     discount   zero     1y fwd")
for i in range(len(T)):
    print(f"{T[i]:3d}  {par[i]*100:5.2f}%  {D[i]:.6f}  {zero[i]*100:5.3f}%  {fwd[i]*100:5.3f}%")
# Check: every par bond reprices to exactly 100
err = max(abs(100 * (par[i] * D[:i + 1].sum() + D[i]) - 100) for i in range(len(T)))
print(f"largest repricing error: {err:.2e}")
print("On an upward-sloping curve: forwards > zeros > par yields. Forwards are the curve's 'marginal' rates.")
'''

CELLS["fi2b"] = r'''import numpy as np
# Interpolating between curve points changes the forward curve a lot.
knots = np.array([1, 2, 3, 5, 7, 10, 20, 30.])
z = np.array([3.0, 3.35, 3.6, 3.9, 4.05, 4.2, 4.45, 4.4]) / 100     # continuously compounded zeros
grid = np.linspace(1, 30, 2901)
def natural_spline(x, y, xx):
    n = len(x); h = np.diff(x)
    A = np.zeros((n, n)); b = np.zeros(n); A[0, 0] = A[-1, -1] = 1
    for i in range(1, n - 1):
        A[i, i - 1:i + 2] = [h[i - 1], 2 * (h[i - 1] + h[i]), h[i]]
        b[i] = 3 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1])
    c = np.linalg.solve(A, b)
    bb = (np.diff(y) / h) - h * (2 * c[:-1] + c[1:]) / 3; d = np.diff(c) / (3 * h)
    k = np.clip(np.searchsorted(x, xx) - 1, 0, n - 2); dx = xx - x[k]
    return y[k] + bb[k] * dx + c[k] * dx ** 2 + d[k] * dx ** 3
methods = {
    "linear on zero rates": np.interp(grid, knots, z),
    "linear on log discount (flat fwd)": np.interp(grid, knots, z * knots) / grid,
    "natural cubic spline on zeros": natural_spline(knots, z, grid),
}
for name, zz in methods.items():
    f = np.gradient(zz * grid, grid)           # instantaneous forward = d(zT)/dT
    jumps = np.max(np.abs(np.diff(f))) * 1e4
    print(f"{name:36s} fwd range {f.min()*100:5.2f}% to {f.max()*100:5.2f}% | biggest step between grid points {jumps:7.2f} bp")
print("Linear zeros give a sawtooth forward curve with jumps at every knot; flat forwards are piecewise constant;")
print("the spline is smooth but can overshoot. Desks choose by what they price: forwards matter for swaps and caps.")
'''

CELLS["fi2c"] = r'''import numpy as np
# Nelson-Siegel: z(T) = b0 + b1*(1-e^{-T/l})/(T/l) + b2*((1-e^{-T/l})/(T/l) - e^{-T/l})
rng = np.random.default_rng(1002)
T = np.array([0.25, 0.5, 1, 2, 3, 5, 7, 10, 15, 20, 30.])
def basis(T, lam):
    x = T / lam; f1 = (1 - np.exp(-x)) / x
    return np.column_stack([np.ones_like(T), f1, f1 - np.exp(-x)])
true = np.array([4.5, -1.5, 1.2]); lam_true = 2.0
y = basis(T, lam_true) @ true + rng.normal(0, 0.03, len(T))      # percent, with 3 bp noise
best = None
for lam in np.linspace(0.3, 8, 400):               # for fixed lambda it's linear least squares
    X = basis(T, lam); b, *_ = np.linalg.lstsq(X, y, rcond=None)
    sse = np.sum((X @ b - y) ** 2)
    if best is None or sse < best[0]: best = (sse, lam, b)
sse, lam, b = best
print(f"fitted lambda {lam:.2f} (true {lam_true}) | b0 level {b[0]:.3f} | b1 slope {b[1]:.3f} | b2 curvature {b[2]:.3f}")
print(f"fit error (rms): {np.sqrt(sse/len(T))*100:.1f} bp")
print("Long end -> b0, very short end -> b0 + b1; b2 adds a hump near maturity ~ lambda.")
for k in [0.25, 2, 10, 30]:
    print(f"  T = {k:5.2f}: fitted {(basis(np.array([k]), lam) @ b).item():.3f}%")
'''

CELLS["fi3a"] = r'''import numpy as np
# Daily yield changes generated by level, slope and curvature factors plus noise. PCA recovers them.
rng = np.random.default_rng(1003)
T = np.array([0.5, 1, 2, 3, 5, 7, 10, 15, 20, 30.])
level = np.ones_like(T)
slope = (T - T.mean()) / np.ptp(T) * 2
curv = 1 - ((np.log(T) - np.log(5)) / 2) ** 2
N = 2500
F = rng.normal(0, 1, (N, 3)) * np.array([6.0, 2.5, 1.2])            # bp per day
dY = F @ np.vstack([level, slope, curv]) + rng.normal(0, 0.6, (N, len(T)))
C = np.cov(dY.T); vals, vecs = np.linalg.eigh(C); vals, vecs = vals[::-1], vecs[:, ::-1]
share = vals / vals.sum()
print("variance explained by the first five components:", np.round(share[:5] * 100, 1), "%")
print("cumulative after three:", f"{share[:3].sum()*100:.1f}%")
print("\ntenor   PC1     PC2     PC3")
for i, t in enumerate(T):
    s = np.sign(vecs[:, :3].sum(0)); s[1] = np.sign(vecs[-1, 1]); s[2] = np.sign(vecs[4, 2])
    v = vecs[i, :3] * s
    print(f"{t:5.1f}  {v[0]:+.3f}  {v[1]:+.3f}  {v[2]:+.3f}")
print("PC1 is nearly flat (level), PC2 rises with maturity (slope), PC3 bends in the middle (curvature),")
print("the same picture Litterman and Scheinkman (1991) found in real Treasury data.")
'''

CELLS["fi3b"] = r'''import numpy as np
# Hedge a long 7-year position with 2-year and 10-year bonds: DV01 hedge versus a two-factor (level + slope) hedge.
rng = np.random.default_rng(1004)
T = np.array([2, 7, 10.])
y0 = np.array([4.0, 4.3, 4.4]) / 100
def zpx(y, T): return 100 * np.exp(-y * T)
dv01 = T * zpx(y0, T) * 1e-4                     # per 100 face, zeros
lev = np.ones(3); slo = (T - 6) / 8
N = 2000
dY = (np.outer(rng.normal(0, 6, N), lev) + np.outer(rng.normal(0, 3, N), slo) + rng.normal(0, 0.7, (N, 3))) / 1e4
pnl = lambda w: (zpx(y0 + dY, T) - zpx(y0, T)) @ w
# 1) DV01 hedge with the 10y only
w_a = np.array([0, 1, -dv01[1] / dv01[2]])
# 2) two instruments, zero exposure to level and slope
B = np.vstack([dv01 * lev, dv01 * slo])             # exposures of each bond to each factor
h = np.linalg.solve(B[:, [0, 2]], -B[:, 1])
w_b = np.array([h[0], 1, h[1]])
for name, w in [("unhedged 7y", np.array([0, 1, 0])), ("DV01 hedge with 10y", w_a), ("level + slope hedge (2y and 10y)", w_b)]:
    p = pnl(w); print(f"{name:34s} weights {np.round(w,3)}  daily P&L sd {p.std():.4f}")
print("Matching DV01 removes level risk but leaves slope risk; the two-factor hedge removes both.")
'''

CELLS["fi3c"] = r'''import numpy as np
# Carry and roll-down: hold a zero for one year; if the curve doesn't move, it rolls down to a lower yield.
T = np.array([1, 2, 3, 4, 5, 7, 10, 20, 30.])
z = np.array([3.0, 3.35, 3.6, 3.78, 3.9, 4.05, 4.2, 4.45, 4.4]) / 100
zi = lambda t: np.interp(t, T, z)
print("bond    yield   1y return if curve unchanged   of which roll-down")
for t in [2, 3, 5, 7, 10, 20, 30]:
    p0 = np.exp(-zi(t) * t); p1 = np.exp(-zi(t - 1) * (t - 1))
    ret = p1 / p0 - 1
    print(f"{t:3d}y   {zi(t)*100:5.2f}%          {ret*100:6.3f}%                  {(ret - zi(t))*100:+6.3f}%")
print(f"cash (1y zero) earns {np.exp(z[0])*100-100:.3f}%")
print("Steep parts of the curve give the most roll-down; past the 20y hump the curve slopes down and roll-down turns negative.")
print("Carry is what you earn if nothing happens; it is a forecast only if forward rates over-predict future rates.")
'''

CELLS["fi4a"] = r'''import numpy as np
# Vasicek: dr = kappa (theta - r) dt + sigma dW. Exact simulation, then compare Monte Carlo bond prices with the closed form.
rng = np.random.default_rng(1005)
k, th, sig, r0 = 0.3, 0.05, 0.01, 0.02
def zcb(T, r=r0):
    B = (1 - np.exp(-k * T)) / k
    A = (th - sig**2 / (2 * k**2)) * (B - T) - sig**2 * B**2 / (4 * k)
    return np.exp(A - B * r)
dt, N = 1 / 52, 40000
for T in [1, 5, 10]:
    n = int(T / dt); r = np.full(N, r0); integ = np.zeros(N)
    e = np.exp(-k * dt); sd = sig * np.sqrt((1 - e * e) / (2 * k))
    for _ in range(n):
        rn = th + (r - th) * e + sd * rng.standard_normal(N)
        integ += 0.5 * (r + rn) * dt; r = rn
    mc = np.exp(-integ)
    print(f"T = {T:2d}: closed form {zcb(T):.5f} | Monte Carlo {mc.mean():.5f} +/- {mc.std()/np.sqrt(N):.5f} | yield {-np.log(zcb(T))/T*100:.3f}%")
print(f"half-life of a rate shock: ln 2 / kappa = {np.log(2)/k:.2f} years")
print(f"long-run sd of r: sigma / sqrt(2 kappa) = {sig/np.sqrt(2*k)*100:.2f}% -> P(r < 0) in the long run = ", end="")
z = -th / (sig / np.sqrt(2 * k)); import math
print(f"{0.5*(1+math.erf(z/math.sqrt(2)))*100:.2f}%")
'''

CELLS["fi4b"] = r'''import numpy as np, math
# CIR: dr = kappa(theta - r)dt + sigma sqrt(r) dW. Rates stay non-negative; Feller 2 kappa theta >= sigma^2 keeps them off zero.
rng = np.random.default_rng(1006)
def cir_zcb(T, r, k, th, s):
    g = math.sqrt(k * k + 2 * s * s)
    den = (g + k) * (math.exp(g * T) - 1) + 2 * g
    B = 2 * (math.exp(g * T) - 1) / den
    A = (2 * g * math.exp((k + g) * T / 2) / den) ** (2 * k * th / (s * s))
    return A * math.exp(-B * r)
for k, th, s in [(0.5, 0.04, 0.1), (0.5, 0.04, 0.3)]:
    feller = 2 * k * th / s**2
    r0, T, dt, N = 0.03, 5, 1 / 250, 20000
    r = np.full(N, r0); integ = np.zeros(N); zero_hits = 0
    for _ in range(int(T / dt)):                    # full-truncation Euler
        rp = np.maximum(r, 0)
        rn = r + k * (th - rp) * dt + s * np.sqrt(rp * dt) * rng.standard_normal(N)
        integ += np.maximum(r, 0) * dt; r = rn
        zero_hits += np.mean(r <= 0)
    print(f"kappa {k}, theta {th}, sigma {s}: Feller ratio {feller:.2f} ({'holds' if feller >= 1 else 'fails'})")
    print(f"   5y bond closed form {cir_zcb(T, r0, k, th, s):.5f} | Monte Carlo {np.exp(-integ).mean():.5f} | share of steps at or below 0: {zero_hits/(T/dt)*100:.2f}%")
print("When Feller fails the process touches zero often; the scheme must truncate, and the bias grows.")
'''

CELLS["fi4c"] = r'''import numpy as np
# Fit Vasicek to a market zero curve, and see which curve shapes the model can make.
T = np.array([1, 2, 3, 5, 7, 10, 20, 30.])
mkt = np.array([3.0, 3.35, 3.6, 3.9, 4.05, 4.2, 4.45, 4.4]) / 100
def vas_yield(T, r0, k, th, s):
    B = (1 - np.exp(-k * T)) / k
    A = (th - s**2 / (2 * k**2)) * (B - T) - s**2 * B**2 / (4 * k)
    return -(A - B * r0) / T
best = None
for k in np.linspace(0.05, 1.5, 59):
    for s in np.linspace(0.002, 0.03, 29):
        # for fixed kappa and sigma the yield is linear in r0 and theta
        B = (1 - np.exp(-k * T)) / k
        X = np.column_stack([B / T, 1 - B / T]); c = (s**2 / (2 * k**2)) * (B - T) / T + s**2 * B**2 / (4 * k * T)
        coef, *_ = np.linalg.lstsq(X, mkt - c, rcond=None)
        err = np.sum((X @ coef + c - mkt) ** 2)
        if best is None or err < best[0]: best = (err, k, s, coef)
err, k, s, (r0, th) = best
fit = vas_yield(T, r0, k, th, s)
print(f"fitted r0 {r0*100:.2f}%, theta {th*100:.2f}%, kappa {k:.2f}, sigma {s*100:.2f}% | rms error {np.sqrt(err/len(T))*1e4:.1f} bp")
for t, m, f in zip(T, mkt, fit): print(f"  {t:4.0f}y market {m*100:.2f}%  model {f*100:.2f}%")
print("\nshapes: r0 below theta -> rising; above -> falling; large sigma bends the long end down (convexity)")
for r0_, lab in [(0.01, "r0 1%"), (0.05, "r0 5%"), (0.09, "r0 9%")]:
    print(f"  {lab}: " + " ".join(f"{v*100:5.2f}" for v in vas_yield(T, r0_, 0.3, 0.05, 0.015)))
print("A model with 4 numbers can't match every curve exactly; Hull-White adds a time-varying theta(t) to fit it perfectly.")
'''

CELLS["fi5a"] = r'''import numpy as np
# Swaps: the fixed leg is an annuity, the floating leg is worth par minus the final discount factor.
T = np.arange(1, 11)
z = np.array([3.0, 3.3, 3.55, 3.75, 3.9, 4.0, 4.08, 4.14, 4.18, 4.2]) / 100
D = np.exp(-z * T)
par = lambda n: (1 - D[n - 1]) / D[:n].sum()
for n in [2, 5, 10]:
    print(f"{n:2d}y par swap rate {par(n)*100:.4f}%  annuity {D[:n].sum():.4f}")
# Value a 10y payer swap struck at the par rate after the curve moves
K, N = par(10), 10_000_000
for bp in [-50, -10, 0, 10, 50]:
    D2 = np.exp(-(z + bp / 1e4) * T)
    v = N * ((1 - D2[-1]) - K * D2.sum())
    print(f"curve {bp:+3d} bp: payer swap value {v:+12,.0f}")
dv01 = N * D.sum() * 1e-4
print(f"rule of thumb DV01 = notional x annuity x 1 bp = {dv01:,.0f} per bp")
print("A payer (pay fixed, receive floating) gains when rates rise: it is short a bond.")
'''

CELLS["fi5b"] = r'''import numpy as np, math
# Caps are strips of caplets; each caplet is a call on a forward rate priced with Black's formula.
N_ = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
T = np.arange(0.5, 5.01, 0.5); tau = 0.5
z = 0.03 + 0.012 * (1 - np.exp(-T / 2))
D = np.exp(-z * T)
F = (np.r_[1.0, D[:-1]] / D - 1) / tau          # forward for each half-year period
def cap(K, vol):
    s = 0.0
    for i in range(1, len(T)):                   # first period's rate is already fixed
        t = T[i - 1]; d1 = (math.log(F[i] / K) + 0.5 * vol**2 * t) / (vol * math.sqrt(t)); d2 = d1 - vol * math.sqrt(t)
        s += D[i] * tau * (F[i] * N_(d1) - K * N_(d2))
    return s
print("5y cap on 100 notional, flat Black vol 25%")
for K in [0.03, 0.035, 0.04, 0.045, 0.05]:
    print(f"  strike {K:.1%}: {cap(K, 0.25)*100:.4f}")
target = cap(0.04, 0.25) * 1.10                 # a market price 10% above the 25% vol price
lo, hi = 0.01, 2.0
for _ in range(60):
    m = (lo + hi) / 2
    lo, hi = (m, hi) if cap(0.04, m) < target else (lo, m)
print(f"flat implied vol that matches a price 10% higher: {lo*100:.3f}%")
floor = lambda K, v: cap(K, v) - sum(D[i] * tau * (F[i] - K) for i in range(1, len(T)))
print(f"floor at 4% from parity (floor = cap - swap): {floor(0.04, 0.25)*100:.4f}")
'''

CELLS["fi5c"] = r'''import numpy as np
# Futures versus forwards: a futures contract is settled daily, so its rate is higher than the forward rate.
# Ho-Lee model (dr = theta dt + sigma dW): the gap is about sigma^2 t1 t2 / 2.
rng = np.random.default_rng(1007)
sig, r0, dt, N = 0.012, 0.03, 1 / 50, 60000
for t1 in [1, 3, 5, 10]:
    t2 = t1 + 0.25; n1 = int(t1 / dt)
    r = np.full(N, r0); integ = np.zeros(N)
    for _ in range(n1):
        integ += r * dt; r = r + sig * np.sqrt(dt) * rng.standard_normal(N)
    # In Ho-Lee with theta = 0 the bond from t1 to t2 is exp(-r(t2-t1) + sigma^2 (t2-t1)^3 / 6)
    h = t2 - t1; P12 = np.exp(-r * h + sig**2 * h**3 / 6)
    L = (1 / P12 - 1) / h                                    # simple rate set at t1
    fut = L.mean()                                           # futures rate: plain expectation
    D1 = np.exp(-integ); P2 = (D1 * P12).mean(); P1 = D1.mean()
    fwd = (P1 / P2 - 1) / h                                  # forward rate from today's bond prices
    print(f"t1 = {t1:2d}y: futures {fut*100:.4f}%  forward {fwd*100:.4f}%  gap {(fut-fwd)*1e4:6.2f} bp  approx {sig**2*t1*t2/2*1e4:6.2f} bp")
print("The gap grows roughly with the square of maturity: about 1 bp at one year, tens of basis points at ten years with 1.2% rate volatility.")
'''
