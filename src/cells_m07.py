CELLS = {}
CELLS["bs1a"] = r'''import numpy as np
from math import log, sqrt, exp, erf
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

def bs(S, K, T, r, sig, q=0.0, kind="call"):
    d1 = (log(S / K) + (r - q + 0.5 * sig**2) * T) / (sig * sqrt(T))
    d2 = d1 - sig * sqrt(T)
    if kind == "call":
        return S * exp(-q * T) * N(d1) - K * exp(-r * T) * N(d2), d1, d2
    return K * exp(-r * T) * N(-d2) - S * exp(-q * T) * N(-d1), d1, d2

S, K, T, r, sig = 100.0, 105.0, 0.5, 0.05, 0.25
c, d1, d2 = bs(S, K, T, r, sig)
p, _, _ = bs(S, K, T, r, sig, kind="put")
print(f"d1 = {d1:.4f}   d2 = {d2:.4f}")
print(f"call {c:.4f}   put {p:.4f}")
print(f"put-call parity: C - P = {c - p:.6f}   S - K e^(-rT) = {S - K * exp(-r * T):.6f}")

# Risk-neutral Monte Carlo: S_T = S exp((r - sig^2/2)T + sig sqrt(T) Z), discount at r
rng = np.random.default_rng(7)
Z = rng.standard_normal(1_000_000)
ST = S * np.exp((r - 0.5 * sig**2) * T + sig * sqrt(T) * Z)
pay = np.maximum(ST - K, 0) * exp(-r * T)
print(f"\nMC call {pay.mean():.4f} +/- {pay.std() / 1000:.4f} (1 s.e.)   formula {c:.4f}")
print(f"Q(S_T > K): MC {np.mean(ST > K):.4f}   N(d2) = {N(d2):.4f}")
share = np.mean(ST * (ST > K)) / np.mean(ST)
print(f"share-weighted P(S_T > K): MC {share:.4f}   N(d1) = {N(d1):.4f}   (this is the delta)")

# The real-world drift does not enter the price
mu = 0.15
STp = S * np.exp((mu - 0.5 * sig**2) * T + sig * sqrt(T) * Z)
print(f"\nwith real drift 15%: P(S_T > K) = {np.mean(STp > K):.4f}, "
      f"discounted mean payoff {np.mean(np.maximum(STp - K, 0)) * exp(-r * T):.4f}  <- NOT the price")'''
CELLS["bs1b"] = r'''import numpy as np
from math import log, sqrt, exp, erf
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

def call(S, K, T, r, sig, q=0.0):
    d1 = (log(S / K) + (r - q + 0.5 * sig**2) * T) / (sig * sqrt(T))
    return S * exp(-q * T) * N(d1) - K * exp(-r * T) * N(d1 - sig * sqrt(T))

# 1. The formula solves the PDE  V_t + (r - q) S V_S + 1/2 sig^2 S^2 V_SS - r V = 0
K, r, q, sig = 100.0, 0.04, 0.02, 0.3
hS, ht = 1e-2, 1e-5
print("PDE residual by finite differences (tau = time to expiry, V_t = -V_tau):")
for S, tau in [(80, 0.25), (100, 0.25), (120, 1.0), (100, 2.0)]:
    V = call(S, K, tau, r, sig, q)
    VS = (call(S + hS, K, tau, r, sig, q) - call(S - hS, K, tau, r, sig, q)) / (2 * hS)
    VSS = (call(S + hS, K, tau, r, sig, q) - 2 * V + call(S - hS, K, tau, r, sig, q)) / hS**2
    Vt = -(call(S, K, tau + ht, r, sig, q) - call(S, K, tau - ht, r, sig, q)) / (2 * ht)
    res = Vt + (r - q) * S * VS + 0.5 * sig**2 * S**2 * VSS - r * V
    print(f"  S={S:>4}  tau={tau:<5} V={V:8.4f}   residual {res:+.1e}")

# 2. Merton: a dividend yield q is the same as pricing on S e^(-qT) with no dividend
S, T = 100.0, 1.0
print(f"\nMerton with q=2%: {call(S, K, T, r, sig, q):.6f}   "
      f"BS on S e^(-qT): {call(S * exp(-q * T), K, T, r, sig):.6f}")

# 3. Why the hedge works: over one small step, V - Delta*S has almost no randomness
rng = np.random.default_rng(1)
S, T, sig, r = 100.0, 0.5, 0.25, 0.0
d1 = (log(S / K) + 0.5 * sig**2 * T) / (sig * sqrt(T))
V0, D = call(S, K, T, r, sig), N(d1)
print("\none step of length dt:   sd(option change)   sd(hedged change)   ratio")
for dt in [1 / 52, 1 / 252, 1 / 2520]:
    Z = rng.standard_normal(20_000)
    S1 = S * np.exp(-0.5 * sig**2 * dt + sig * sqrt(dt) * Z)
    V1 = np.array([call(s, K, T - dt, r, sig) for s in S1])
    dV, dH = V1 - V0, (V1 - V0) - D * (S1 - S)
    print(f"  dt = 1/{round(1 / dt):<5}        {dV.std():.4f}             {dH.std():.5f}         {dH.std() / dV.std():.4f}")
print("unhedged noise falls like sqrt(dt); hedged noise falls like dt, so it vanishes when summed")'''
CELLS["bs2a"] = r'''from math import log, sqrt, exp, erf, pi
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
n = lambda x: exp(-0.5 * x * x) / sqrt(2 * pi)

def price(S, K, T, r, sig, q, kind):
    d1 = (log(S / K) + (r - q + 0.5 * sig**2) * T) / (sig * sqrt(T)); d2 = d1 - sig * sqrt(T)
    if kind == "call":
        return S * exp(-q * T) * N(d1) - K * exp(-r * T) * N(d2)
    return K * exp(-r * T) * N(-d2) - S * exp(-q * T) * N(-d1)

def greeks(S, K, T, r, sig, q, kind):
    d1 = (log(S / K) + (r - q + 0.5 * sig**2) * T) / (sig * sqrt(T)); d2 = d1 - sig * sqrt(T)
    s = 1 if kind == "call" else -1
    delta = s * exp(-q * T) * N(s * d1)
    gamma = exp(-q * T) * n(d1) / (S * sig * sqrt(T))
    vega = S * exp(-q * T) * n(d1) * sqrt(T)
    theta = (-S * exp(-q * T) * n(d1) * sig / (2 * sqrt(T))
             - s * r * K * exp(-r * T) * N(s * d2) + s * q * S * exp(-q * T) * N(s * d1))
    rho = s * K * T * exp(-r * T) * N(s * d2)
    return dict(delta=delta, gamma=gamma, vega=vega, theta=theta, rho=rho)

def fd(S, K, T, r, sig, q, kind, h=1e-4):
    P = lambda **k: price(k.get("S", S), K, k.get("T", T), k.get("r", r), k.get("sig", sig), q, kind)
    hs = h * S
    return dict(delta=(P(S=S + hs) - P(S=S - hs)) / (2 * hs),
                gamma=(P(S=S + hs) - 2 * P() + P(S=S - hs)) / hs**2,
                vega=(P(sig=sig + h) - P(sig=sig - h)) / (2 * h),
                theta=-(P(T=T + h) - P(T=T - h)) / (2 * h),
                rho=(P(r=r + h) - P(r=r - h)) / (2 * h))

S, K, T, r, sig, q = 100.0, 110.0, 0.75, 0.03, 0.22, 0.01
for kind in ["call", "put"]:
    g, f = greeks(S, K, T, r, sig, q, kind), fd(S, K, T, r, sig, q, kind)
    print(f"{kind}: price {price(S, K, T, r, sig, q, kind):.4f}")
    for k in g:
        print(f"   {k:<6} closed form {g[k]:+.6f}   finite diff {f[k]:+.6f}   diff {abs(g[k] - f[k]):.1e}")
gc, gp = greeks(S, K, T, r, sig, q, "call"), greeks(S, K, T, r, sig, q, "put")
print(f"\ncall delta - put delta = {gc['delta'] - gp['delta']:.6f}   e^(-qT) = {exp(-q * T):.6f}")
print(f"gamma and vega are the same for call and put: {gc['gamma']:.6f} {gp['gamma']:.6f}, {gc['vega']:.4f} {gp['vega']:.4f}")
print("units: vega is per 1.00 of vol (divide by 100 for one vol point); theta is per year (divide by 365 for a day)")'''
CELLS["bs2b"] = r'''from math import log, sqrt, exp, erf, pi
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
n = lambda x: exp(-0.5 * x * x) / sqrt(2 * pi)

def call_greeks(S, K, T, sig, r=0.0):
    d1 = (log(S / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T)); d2 = d1 - sig * sqrt(T)
    C = S * N(d1) - K * exp(-r * T) * N(d2)
    return C, N(d1), n(d1) / (S * sig * sqrt(T)), S * n(d1) * sqrt(T), -S * n(d1) * sig / (2 * sqrt(T)) - r * K * exp(-r * T) * N(d2)

# At-the-money (K = S, r = 0) rules of thumb
print("sig  T(yrs)   call     0.4*sig*sqrt(T)*S   delta  0.5+0.2*sig*sqrt(T)   gamma   0.4/(S sig sqrt T)")
S = 100.0
for sig, T in [(0.2, 1 / 12), (0.2, 1.0), (0.4, 0.25), (0.8, 1.0), (1.0, 2.0)]:
    C, D, G, V, Th = call_greeks(S, S, T, sig)
    x = sig * sqrt(T)
    print(f"{sig:.1f}  {T:6.3f}  {C:7.3f}   {0.4 * x * S:7.3f}            {D:.4f}  {0.5 + 0.2 * x:.4f}               {G:.5f}  {0.4 / (S * x):.5f}")
print("the approximations are first order in sig*sqrt(T): good below about 0.5, poor at 1.4")

# Exact relations (r = 0): theta = -1/2 sig^2 S^2 gamma, and vega = sig T S^2 gamma
S, K, T, sig = 100.0, 95.0, 0.3, 0.35
C, D, G, V, Th = call_greeks(S, K, T, sig)
print(f"\ntheta {Th:.5f}   -1/2 sig^2 S^2 gamma {-0.5 * sig**2 * S**2 * G:.5f}")
print(f"vega  {V:.5f}   sig T S^2 gamma      {sig * T * S**2 * G:.5f}")

# With r > 0 the PDE gives the general link theta + 1/2 sig^2 S^2 gamma + r S delta - r C = 0
r = 0.05
C, D, G, V, Th = call_greeks(S, K, T, sig, r)
print(f"r=5%: theta + 1/2 sig^2 S^2 gamma + r S delta - r C = {Th + 0.5 * sig**2 * S**2 * G + r * S * D - r * C:.2e}")

# Trader's mental maths: daily breakeven move and one day of theta for a 1-month ATM option
sig, T = 0.2, 1 / 12
C, D, G, V, Th = call_greeks(S, S, T, sig)
move = sig / sqrt(252) * S
print(f"\n1-month ATM, vol 20%: daily breakeven move sig/sqrt(252) = {move:.3f} (about sig/16)")
print(f"gamma P&L of that move 1/2 G dS^2 = {0.5 * G * move**2:.4f}   theta per trading day {-Th / 252:.4f}  (equal by design)")
print(f"vega per vol point {V / 100:.4f}   0.004*S*sqrt(T) = {0.004 * S * sqrt(T):.4f}")'''
CELLS["bs2c"] = r'''import numpy as np
from math import log, sqrt, exp, erf, pi
n = lambda x: np.exp(-0.5 * x * x) / sqrt(2 * pi)

# Where do gamma and vega peak in spot? Grid search against the closed forms
K, r, q, sig = 100.0, 0.03, 0.0, 0.3
S = np.linspace(40, 200, 160_001)
print(" T      argmax gamma  K e^-(r-q+3sig^2/2)T   argmax vega  K e^-(r-q-sig^2/2)T   ATM gamma  gamma*sqrt(T)")
for T in [2.0, 1.0, 0.25, 1 / 12, 1 / 52]:
    d1 = (np.log(S / K) + (r - q + 0.5 * sig**2) * T) / (sig * sqrt(T))
    gamma = np.exp(-q * T) * n(d1) / (S * sig * sqrt(T))
    vega = S * np.exp(-q * T) * n(d1) * sqrt(T)
    g_atm = gamma[np.argmin(abs(S - K))]
    print(f"{T:6.3f}   {S[gamma.argmax()]:8.3f}      {K * exp(-(r - q + 1.5 * sig**2) * T):8.3f}           "
          f"{S[vega.argmax()]:8.3f}     {K * exp(-(r - q - 0.5 * sig**2) * T):8.3f}         {g_atm:.4f}     {g_atm * sqrt(T):.4f}")
print("ATM gamma grows like 1/sqrt(T): gamma*sqrt(T) is roughly constant; vega peaks slightly above the strike")

# Cash gamma across spot for a 1-month option: P&L of a 1% move, against one day of theta
T = 1 / 12
print("\n  S    gamma    P&L of a 1% move 1/2 G (0.01 S)^2    theta per calendar day")
for s in [80, 90, 95, 100, 105, 110, 120]:
    d1 = (log(s / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T))
    G = float(n(d1)) / (s * sig * sqrt(T))
    Nd2 = 0.5 * (1 + erf((d1 - sig * sqrt(T)) / sqrt(2)))
    th = -s * float(n(d1)) * sig / (2 * sqrt(T)) - r * K * exp(-r * T) * Nd2
    print(f"{s:>4}   {G:.4f}        {0.5 * G * (0.01 * s)**2:.4f}                          {th / 365:+.4f}")
print("gamma and theta live in the same place: near the strike, close to expiry")'''
CELLS["bs3a"] = r'''import numpy as np
from math import log, sqrt, exp, erf, pi

def N(x):
    # vectorised normal cdf (Abramowitz-Stegun 7.1.26, error below 2e-7)
    z = np.abs(x) / sqrt(2)
    t = 1 / (1 + 0.3275911 * z)
    e = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * np.exp(-z * z)
    return 0.5 * (1 + np.sign(x) * e)

# Short one ATM call, sold at the BS price, delta hedged n times. Realised vol = implied vol.
S0, K, T, sig, r = 100.0, 100.0, 0.25, 0.2, 0.0
d1 = 0.5 * sig * sqrt(T)
C0 = S0 * float(N(d1)) - K * float(N(d1 - sig * sqrt(T)))
vega = S0 * sqrt(T) * exp(-d1 * d1 / 2) / sqrt(2 * pi)
rng = np.random.default_rng(11)
paths = 20_000
print(f"premium {C0:.4f}, vega {vega:.3f} per 1.00 of vol")
print("hedges   mean P&L   sd P&L   Derman-Kamal sqrt(pi/4)*vega*sig/sqrt(n)   skew")
sds = []
for nh in [13, 52, 208]:
    dt = T / nh
    S = np.full(paths, S0); cash = np.full(paths, C0)
    delta = np.zeros(paths)
    for i in range(nh):
        tau = T - i * dt
        newd = N((np.log(S / K) + 0.5 * sig**2 * tau) / (sig * sqrt(tau)))
        cash -= (newd - delta) * S          # buy the change in hedge
        delta = newd
        S = S * np.exp(-0.5 * sig**2 * dt + sig * sqrt(dt) * rng.standard_normal(paths))
    pnl = cash + delta * S - np.maximum(S - K, 0)
    sk = np.mean((pnl - pnl.mean())**3) / pnl.std()**3
    sds.append(pnl.std())
    print(f"{nh:>5}    {pnl.mean():+.4f}    {pnl.std():.4f}       {sqrt(pi / 4) * vega * sig / sqrt(nh):.4f}                     {sk:+.2f}")
print(f"4x the hedges: sd ratio {sds[0] / sds[1]:.2f} and {sds[1] / sds[2]:.2f}   (theory 2.00)")'''
CELLS["bs3b"] = r'''import numpy as np
from math import sqrt, pi, erf

def N(x):
    # vectorised normal cdf (Abramowitz-Stegun 7.1.26, error below 2e-7): fast enough for 10 million calls
    z = np.abs(x) / sqrt(2)
    t = 1 / (1 + 0.3275911 * z)
    e = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * np.exp(-z * z)
    return 0.5 * (1 + np.sign(x) * e)
n = lambda x: np.exp(-0.5 * x * x) / sqrt(2 * pi)
Ns = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
call = lambda S, K, T, s: S * Ns((np.log(S / K) + 0.5 * s * s * T) / (s * sqrt(T))) - K * Ns((np.log(S / K) - 0.5 * s * s * T) / (s * sqrt(T)))

# Buy an ATM call at implied 20%; the stock really moves with 25% vol. r = 0.
S0, K, T, si, sr = 100.0, 100.0, 0.25, 0.20, 0.25
Vi, Vr = call(S0, K, T, si), call(S0, K, T, sr)
print(f"price at implied {Vi:.4f}, value at realised {Vr:.4f}, edge V(sr) - V(si) = {Vr - Vi:.4f}")
vega = S0 * sqrt(T) * float(n(0.5 * sr * sqrt(T)))

paths = 10_000
for label, mu, steps in [("drift 0, daily hedge", 0.0, 63), ("drift 0, 10 hedges a day", 0.0, 630), ("drift 20%, daily hedge", 0.20, 63)]:
    rng = np.random.default_rng(3)
    dt = T / steps
    S = np.full(paths, S0)
    pnl = {si: np.full(paths, -Vi), sr: np.full(paths, -Vi)}
    gt = np.zeros(paths)                    # running sum of 1/2 Gamma S^2 (ret^2 - si^2 dt)
    for i in range(steps):
        tau = T - i * dt
        Snew = S * np.exp((mu - 0.5 * sr**2) * dt + sr * sqrt(dt) * rng.standard_normal(paths))
        for sh in (si, sr):
            d1 = (np.log(S / K) + 0.5 * sh**2 * tau) / (sh * sqrt(tau))
            pnl[sh] -= N(d1) * (Snew - S)            # long the call, short delta shares
        d1i = (np.log(S / K) + 0.5 * si**2 * tau) / (si * sqrt(tau))
        gt += 0.5 * n(d1i) / (S * si * sqrt(tau)) * S**2 * ((Snew / S - 1)**2 - si**2 * dt)
        S = Snew
    for sh in pnl:
        pnl[sh] += np.maximum(S - K, 0)
    a, b = pnl[si], pnl[sr]
    print(f"\n{label}:")
    print(f"  hedge with implied-vol delta : mean {a.mean():+.4f}  sd {a.std():.4f}   P(loss) {np.mean(a < 0):.3f}")
    print(f"  hedge with realised-vol delta: mean {b.mean():+.4f}  sd {b.std():.4f}   "
          f"(discrete-hedging noise sqrt(pi/4) vega sr / sqrt(n) = {sqrt(pi / 4) * vega * sr / sqrt(steps):.4f})")
    print(f"  sum of 1/2 Gamma S^2 (ret^2 - si^2 dt): mean {gt.mean():+.4f}, corr with implied-delta P&L {np.corrcoef(gt, a)[0, 1]:.3f}")'''
CELLS["bs4a"] = r'''import numpy as np
from math import log, sqrt, exp, erf, pi
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
n = lambda x: exp(-0.5 * x * x) / sqrt(2 * pi)

def call(S, K, T, r, sig):
    if sig <= 0:
        return max(S - K * exp(-r * T), 0.0)
    d1 = (log(S / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T))
    return S * N(d1) - K * exp(-r * T) * N(d1 - sig * sqrt(T))

def vega(S, K, T, r, sig):
    d1 = (log(S / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T))
    return S * n(d1) * sqrt(T)

def iv_newton(C, S, K, T, r, tol=1e-10):
    # start at the inflection point of C(sig): from there Newton is monotone and never overshoots
    sig = sqrt(2 * abs(log(S / K) + r * T) / T) or 0.2
    for it in range(1, 100):
        diff = call(S, K, T, r, sig) - C
        if abs(diff) < tol:
            return sig, it
        sig -= diff / vega(S, K, T, r, sig)
    return sig, it

def iv_bisect(C, S, K, T, r, tol=1e-10):
    lo, hi, it = 1e-6, 5.0, 0
    while hi - lo > tol:
        mid, it = 0.5 * (lo + hi), it + 1
        lo, hi = (mid, hi) if call(S, K, T, r, mid) < C else (lo, mid)
    return 0.5 * (lo + hi), it

# Round trip: price with a known vol, then recover it
S, r = 100.0, 0.02
worst, its_n, its_b = 0.0, [], []
for K in [50, 70, 90, 100, 110, 130, 160]:
    for T in [0.02, 0.25, 1.0, 3.0]:
        for sig in [0.05, 0.2, 0.5, 1.2]:
            C = call(S, K, T, r, sig)
            if C - max(S - K * exp(-r * T), 0) < 1e-9:   # no time value left to invert
                continue
            sn, a = iv_newton(C, S, K, T, r); sb, b = iv_bisect(C, S, K, T, r)
            worst = max(worst, abs(sn - sig), abs(sb - sig)); its_n.append(a); its_b.append(b)
print(f"{len(its_n)} round trips, worst vol error {worst:.1e}")
print(f"Newton iterations: mean {np.mean(its_n):.1f}, max {max(its_n)}   bisection: mean {np.mean(its_b):.1f}")

# Brenner-Subrahmanyam: ATM-forward vol from price, sig ~ sqrt(2 pi / T) C / S
print("\nATM:  true vol   Brenner-Subrahmanyam   (C/S)/(0.4 sqrt T)")
for sig, T in [(0.15, 0.25), (0.3, 1.0), (0.6, 0.5), (1.0, 1.0)]:
    C = call(S, S, T, 0.0, sig)
    print(f"      {sig:.3f}      {sqrt(2 * pi / T) * C / S:.4f}               {C / S / (0.4 * sqrt(T)):.4f}")

# Vega is tiny far from the money, so a price error becomes a big vol error
for K in [100, 140, 180]:
    v = vega(S, K, 0.25, r, 0.3)
    print(f"K={K}: vega {v:.4f} per 1.00 vol -> a 0.01 price error moves implied vol by {0.01 / v * 100:.2f} vol points")'''
CELLS["bs4b"] = r'''import numpy as np
from math import log, sqrt, exp, erf, pi, factorial
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

def call(S, K, T, r, sig):
    d1 = (log(S / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T))
    return S * N(d1) - K * exp(-r * T) * N(d1 - sig * sqrt(T))

def iv(C, S, K, T, r):
    lo, hi = 1e-4, 3.0
    for _ in range(80):
        mid = 0.5 * (lo + hi)
        lo, hi = (mid, hi) if call(S, K, T, r, mid) < C else (lo, mid)
    return 0.5 * (lo + hi)

def merton(S, K, T, r, sig, lam, mj, sj, terms=40):
    # Merton jump-diffusion: Poisson mixture of BS prices. Jumps J with log J ~ N(mj, sj^2)
    k = exp(mj + 0.5 * sj**2) - 1
    lp = lam * (1 + k)
    tot = 0.0
    for j in range(terms):
        sj2 = sqrt(sig**2 + j * sj**2 / T)
        rj = r - lam * k + j * log(1 + k) / T
        tot += exp(-lp * T) * (lp * T)**j / factorial(j) * call(S, K, T, rj, sj2)
    return tot

S, r, sig = 100.0, 0.0, 0.15
lam, mj, sj = 0.5, -0.15, 0.10           # a jump every two years on average, -15% mean size
for T in [1 / 12, 0.25, 1.0]:
    row = []
    for K in [80, 90, 100, 110, 120]:
        row.append(iv(merton(S, K, T, r, sig, lam, mj, sj), S, K, T, r))
    print(f"T={T:5.3f}  implied vol at K=80..120: " + "  ".join(f"{v:.3f}" for v in row))
print("downside strikes carry higher vol (skew); the skew is steepest at short maturities")

# Breeden-Litzenberger: the density is e^{rT} d^2C/dK^2. Check it is a density with the right mean.
T, h = 0.5, 0.5
Ks = np.arange(20.0, 260.0, h)
C = np.array([merton(S, K, T, r, sig, lam, mj, sj) for K in Ks])
dens = (C[2:] - 2 * C[1:-1] + C[:-2]) / h**2
Km = Ks[1:-1]
print(f"\nimplied density: total mass {dens.sum() * h:.4f}   mean {np.sum(Km * dens) * h:.3f} (forward {S:.1f})   "
      f"min {dens.min():.1e} (no negative mass, so no butterfly arbitrage)")

# Digital = -dC/dK. With skew it differs from N(d2) at the ATM vol
K, dk = 100.0, 0.01
dig = -(merton(S, K + dk, T, r, sig, lam, mj, sj) - merton(S, K - dk, T, r, sig, lam, mj, sj)) / (2 * dk)
s0 = iv(merton(S, K, T, r, sig, lam, mj, sj), S, K, T, r)
skew = (iv(merton(S, K + 1, T, r, sig, lam, mj, sj), S, K + 1, T, r) - iv(merton(S, K - 1, T, r, sig, lam, mj, sj), S, K - 1, T, r)) / 2
d1 = (log(S / K) + 0.5 * s0**2 * T) / (s0 * sqrt(T))
vg = S * exp(-d1 * d1 / 2) / sqrt(2 * pi) * sqrt(T)
print(f"digital call: model {dig:.4f}   N(d2) at ATM vol {N(d1 - s0 * sqrt(T)):.4f}   "
      f"N(d2) - vega*dsig/dK {N(d1 - s0 * sqrt(T)) - vg * skew:.4f}   (skew {skew * 100:.3f} vol pts per strike)")'''
CELLS["bs4c"] = r'''from math import log, sqrt, exp, erf, pi, factorial
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

def call(S, K, T, r, sig):
    d1 = (log(S / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T))
    return S * N(d1) - K * exp(-r * T) * N(d1 - sig * sqrt(T))

def iv(C, S, K, T, r):
    lo, hi = 1e-4, 3.0
    for _ in range(80):
        mid = 0.5 * (lo + hi)
        lo, hi = (mid, hi) if call(S, K, T, r, mid) < C else (lo, mid)
    return 0.5 * (lo + hi)

def merton(S, K, T, r, sig, lam=0.5, mj=-0.15, sj=0.10, terms=40):
    k = exp(mj + 0.5 * sj**2) - 1; lp = lam * (1 + k); tot = 0.0
    for j in range(terms):
        tot += exp(-lp * T) * (lp * T)**j / factorial(j) * call(S, K, T, r - lam * k + j * log(1 + k) / T, sqrt(sig**2 + j * sj**2 / T))
    return tot

# The jump model is homogeneous: C(aS, aK) = a C(S, K). So implied vol depends on K/S only:
# the smile moves with spot ("sticky moneyness", close to sticky delta).
S, T, r, sig = 100.0, 0.25, 0.0, 0.15
for K in [90, 100, 110]:
    v0 = iv(merton(S, K, T, r, sig), S, K, T, r)
    v1 = iv(merton(1.05 * S, 1.05 * K, T, r, sig), 1.05 * S, 1.05 * K, T, r)
    v2 = iv(merton(1.05 * S, K, T, r, sig), 1.05 * S, K, T, r)
    print(f"K={K}: vol {v0:.4f};  spot and strike both +5%: {v1:.4f};  spot +5%, same strike: {v2:.4f}")

# Delta in a skew: the model's true delta vs the Black-Scholes delta at the option's own implied vol
print("\n K    model delta   BS delta (sticky strike)   BS delta + vega * dsig/dS (sticky moneyness)")
h = 0.01
for K in [90, 100, 110]:
    model = (merton(S + h, K, T, r, sig) - merton(S - h, K, T, r, sig)) / (2 * h)
    s0 = iv(merton(S, K, T, r, sig), S, K, T, r)
    d1 = (log(S / K) + 0.5 * s0**2 * T) / (s0 * sqrt(T))
    bsd = N(d1)
    vega = S * exp(-d1 * d1 / 2) / sqrt(2 * pi) * sqrt(T)
    dsdS = (iv(merton(S + 0.5, K, T, r, sig), S + 0.5, K, T, r) - iv(merton(S - 0.5, K, T, r, sig), S - 0.5, K, T, r)) / 1.0
    print(f"{K:>3}    {model:.4f}        {bsd:.4f}                     {bsd + vega * dsdS:.4f}")
print("here the smile moves with spot, so with a negative skew the true call delta is ABOVE the BS delta")
print("(if instead vol rises as spot falls faster than this, as equity desks often see, the best hedge delta is below BS)")'''
CELLS["bs5a"] = r'''import numpy as np
from math import log, sqrt, exp, erf, pi
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
n = lambda x: exp(-0.5 * x * x) / sqrt(2 * pi)

def call(S, K, T, r, sig):
    d1 = (log(S / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T))
    return S * N(d1) - K * exp(-r * T) * N(d1 - sig * sqrt(T))

def digital(S, K, T, r, sig):
    d2 = (log(S / K) + (r - 0.5 * sig**2) * T) / (sig * sqrt(T))
    return exp(-r * T) * N(d2), exp(-r * T) * n(d2) / (S * sig * sqrt(T))

S, K, T, r, sig = 100.0, 100.0, 0.5, 0.03, 0.25
D, Dd = digital(S, K, T, r, sig)
print(f"cash-or-nothing digital call (pays 1): e^-rT N(d2) = {D:.5f}")
for h in [5.0, 1.0, 0.1, 0.01]:
    spread = (call(S, K - h, T, r, sig) - call(S, K + h, T, r, sig)) / (2 * h)
    print(f"  call spread K-{h} / K+{h}, {1 / (2 * h):>5.1f} lots of each call: {spread:.5f}")

rng = np.random.default_rng(1)
ST = S * np.exp((r - 0.5 * sig**2) * T + sig * sqrt(T) * rng.standard_normal(1_000_000))
pay = exp(-r * T) * (ST > K)
print(f"  Monte Carlo: {pay.mean():.5f} +/- {pay.std() / 1000:.5f}")
print(f"digital call + digital put = {D + exp(-r * T) * N(-((log(S / K) + (r - 0.5 * sig**2) * T) / (sig * sqrt(T)))):.5f}  = e^-rT {exp(-r * T):.5f}")

# Digital delta at the strike explodes as expiry nears: phi(d2)/(S sig sqrt T)
print("\ndays left   digital delta at S=K   delta at S=K*1.02   vanilla call gamma at S=K")
for days in [180, 30, 5, 1]:
    t = days / 365
    _, d0 = digital(K, K, t, 0.0, sig); _, d2 = digital(1.02 * K, K, t, 0.0, sig)
    g = n(0.5 * sig * sqrt(t)) / (K * sig * sqrt(t))
    print(f"{days:>6}       {d0:.4f}                 {d2:.4f}            {g:.4f}")
print("digital delta = (S/K) x vanilla gamma, equal at S = K: hedging a digital near expiry is running a gamma book")'''
CELLS["bs5b"] = r'''import numpy as np
from math import log, sqrt, exp, erf
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

def call(S, K, T, r, sig):
    d1 = (log(S / K) + (r + 0.5 * sig**2) * T) / (sig * sqrt(T))
    return S * N(d1) - K * exp(-r * T) * N(d1 - sig * sqrt(T))

def down_in_call(S, K, H, T, r, sig):
    # continuous monitoring, H <= K, H < S (reflection principle; Hull's formula with q = 0)
    lam = (r + 0.5 * sig**2) / sig**2
    y = log(H * H / (S * K)) / (sig * sqrt(T)) + lam * sig * sqrt(T)
    return S * (H / S)**(2 * lam) * N(y) - K * exp(-r * T) * (H / S)**(2 * lam - 2) * N(y - sig * sqrt(T))

S, K, H, T, r, sig = 100.0, 100.0, 85.0, 1.0, 0.03, 0.25
c = call(S, K, T, r, sig); di = down_in_call(S, K, H, T, r, sig); do = c - di
print(f"vanilla {c:.4f}   down-and-in {di:.4f}   down-and-out {do:.4f}   (continuous barrier at {H})")

rng = np.random.default_rng(3)
paths, steps = 100_000, 252
dt = T / steps
x = np.full(paths, log(S)); hit_d = np.zeros(paths, bool); hit_c = np.zeros(paths, bool)
h = log(H)
for i in range(steps):
    xn = x + (r - 0.5 * sig**2) * dt + sig * sqrt(dt) * rng.standard_normal(paths)
    hit_d |= xn <= h
    # Brownian bridge: chance the path dipped below h between two monitoring dates
    p_cross = np.where((x > h) & (xn > h), np.exp(-2 * (x - h) * (xn - h) / (sig**2 * dt)), 1.0)
    hit_c |= rng.random(paths) < p_cross
    x = xn
pay = exp(-r * T) * np.maximum(np.exp(x) - K, 0)
se = lambda a: a.std() / sqrt(paths)
print(f"\nMC vanilla {pay.mean():.4f} +/- {se(pay):.4f}")
for name, hit in [("daily monitoring", hit_d), ("continuous (bridge)", hit_c)]:
    a, b = pay * hit, pay * ~hit
    print(f"MC {name:<20} in {a.mean():.4f} +/- {se(a):.4f}   out {b.mean():.4f} +/- {se(b):.4f}   in + out {a.mean() + b.mean():.4f}")
    # control variate: the out-option minus the vanilla has a known-mean partner, so subtract the vanilla's MC error
    cv = b - (pay - c)
    print(f"   out with the vanilla as control variate {cv.mean():.4f} +/- {se(cv):.4f}")
Hs = H * exp(-0.5826 * sig * sqrt(dt))
print(f"Broadie-Glasserman-Kou: daily barrier ~ continuous barrier at {Hs:.3f}: "
      f"down-and-out {c - down_in_call(S, K, Hs, T, r, sig):.4f}")

# Reflection principle check: probability the minimum goes below H
nu = r - 0.5 * sig**2
b = log(H / S)
p_hit = N((b - nu * T) / (sig * sqrt(T))) + exp(2 * nu * b / sig**2) * N((b + nu * T) / (sig * sqrt(T)))
print(f"\nP(min below {H}): formula {p_hit:.4f}   MC bridge {hit_c.mean():.4f}   MC daily {hit_d.mean():.4f}")

# Interview classic: r = 0, barrier = strike -> the down-and-out call is worth S - K
print(f"r=0, H=K=90, S=100: down-and-out call {call(100, 90, 1, 0, 0.3) - down_in_call(100, 90, 90, 1, 0, 0.3):.6f}  (S - K = 10)")'''
CELLS["bs5c"] = r'''from math import log, sqrt, exp, erf
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

def bs(S, K, T, sig, kind):
    d1 = (log(S / K) + 0.5 * sig**2 * T) / (sig * sqrt(T)); d2 = d1 - sig * sqrt(T)
    return S * N(d1) - K * N(d2) if kind == "c" else K * N(-d2) - S * N(-d1)

def down_in_call(S, K, H, T, sig, r=0.0):
    lam = (r + 0.5 * sig**2) / sig**2          # 1/2 when r = q = 0
    y = log(H * H / (S * K)) / (sig * sqrt(T)) + lam * sig * sqrt(T)
    return S * (H / S)**(2 * lam) * N(y) - K * exp(-r * T) * (H / S)**(2 * lam - 2) * N(y - sig * sqrt(T))

# Put-call symmetry (r = q = 0): at the barrier S = H, a call struck at K is worth
# K/H puts struck at H^2/K, for every remaining maturity and vol.
K, H = 100.0, 90.0
print("at S = H: call(K) vs (K/H) * put(H^2/K)")
for T in [0.1, 0.5, 2.0]:
    for sig in [0.1, 0.3, 0.6]:
        print(f"  T={T:<4} sig={sig}:  {bs(H, K, T, sig, 'c'):.6f}   {K / H * bs(H, H * H / K, T, sig, 'p'):.6f}")

# So a down-and-in call is statically hedged by K/H puts struck at H^2/K:
# if the barrier is never hit, both expire worthless (the put is struck below H);
# if it is hit, swap the puts for the call at zero cost.
print("\nS     down-and-in call   (K/H) puts at H^2/K = 81")
for S in [92.0, 100.0, 120.0]:
    print(f"{S:<5}   {down_in_call(S, K, H, 1.0, 0.25):.6f}          {K / H * bs(S, H * H / K, 1.0, 0.25, 'p'):.6f}")'''
