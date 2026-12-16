CELLS = {}
CELLS["na1a"] = r'''import numpy as np
# Cost of carry: the forward price is what it costs to hold the asset until delivery
S0, r, T = 22000.0, 0.065, 0.25        # an index at 22,000, 6.5% rupee rate, 3 months
q = 0.012                               # dividend yield 1.2% a year
F_fair = S0 * np.exp((r - q) * T)
print(f"fair 3-month index forward  F = S0 e^((r-q)T) = {F_fair:,.2f}")

# Discrete dividend version: stock at 1,500, a 20-rupee dividend in 2 months, 6-month forward
S, D, td, T2 = 1500.0, 20.0, 2/12, 0.5
I = D * np.exp(-r * td)
print(f"stock with a dividend: PV(div) = {I:.3f}, F = (S0 - I) e^(rT) = {(S - I) * np.exp(r * T2):,.3f}")

# Arbitrage when the quoted forward is too rich: cash and carry, per unit, cash flows at T
F_mkt = F_fair + 60
ST = np.array([18000, 22000, 26000.0])
leg_spot = ST * np.exp(q * T) * np.exp(-q * T)        # buy e^(-qT) units now, dividends reinvested -> 1 unit at T
borrow = -S0 * np.exp(-q * T) * np.exp(r * T)          # repay the loan that bought them
short_fwd = F_mkt - ST
print("cash and carry P&L at T for S_T =", ST.astype(int), "->", np.round(leg_spot + borrow + short_fwd, 4))
print(f"locked profit = F_mkt - F_fair = {F_mkt - F_fair:.4f} at every S_T")

# Value of an old forward: long at K = 21,500 struck earlier, now 3 months left
K = 21500.0
f = S0 * np.exp(-q * T) - K * np.exp(-r * T)
print(f"value of the old long forward = S0 e^(-qT) - K e^(-rT) = {f:,.2f}  (= (F_fair - K) e^(-rT) = {(F_fair - K) * np.exp(-r * T):,.2f})")

# Covered interest parity: USD/INR
spot, r_inr, r_usd = 83.0, 0.065, 0.050
for tau in (0.25, 1.0):
    F_cont = spot * np.exp((r_inr - r_usd) * tau)
    F_simple = spot * (1 + r_inr * tau) / (1 + r_usd * tau)
    print(f"USD/INR {tau:>4} y forward: continuous {F_cont:.4f}, simple-interest {F_simple:.4f}, "
          f"forward points {100 * (F_simple - spot):.1f} paise")'''
CELLS["na1b"] = r'''import numpy as np
# A 5-year swap, annual payments, on a toy upward-sloping zero curve
T = np.arange(1, 6)
z = 0.060 + 0.004 * np.log(T)               # continuously compounded zero rates
P = np.exp(-z * T)                          # discount factors
annuity = P.sum()                           # year fractions are all 1
par = (1 - P[-1]) / annuity
print("discount factors", np.round(P, 5))
print(f"par swap rate (1 - P(0,5)) / sum P = {100 * par:.4f}%")

# Value an off-market payer swap (pay fixed 6.0%, receive floating) on notional 100 crore = 1e9
N, K = 1e9, 0.060
# Route 1: long a floating-rate note (worth par at a reset date) minus a fixed-coupon bond
frn = N
fixed_bond = N * (K * annuity + P[-1])
v1 = frn - fixed_bond
# Route 2: a strip of FRAs: each period swaps the forward rate for K
fwd = P[:-1] / P[1:] - 1                     # simple forward rates for years 2..5
fwd = np.concatenate([[1 / P[0] - 1], fwd])
v2 = N * np.sum(P * (fwd - K))
# Route 3: annuity times rate difference
v3 = N * annuity * (par - K)
print(f"payer swap value: bonds {v1/1e7:,.4f} crore, FRAs {v2/1e7:,.4f} crore, annuity x (par - K) {v3/1e7:,.4f} crore")

# DV01: change in value for a 1bp parallel rise of the zero curve
P_up = np.exp(-(z + 1e-4) * T)
v_up = N * (1 - P_up[-1] - K * P_up.sum())
print(f"DV01 of the payer swap: bump and reprice {(v_up - v1)/1e5:,.3f} lakh per bp, "
      f"formula N(5 P5 + K sum t P) x 1bp = {N*1e-4*(5*P[-1] + K*np.sum(T*P))/1e5:,.3f} lakh")'''
CELLS["na1c"] = r'''import numpy as np
# Futures vs forwards when interest rates move (Ho-Lee short rate, correlated with the stock)
rng = np.random.default_rng(11)
S0, r0, sig, sr, T = 100.0, 0.05, 0.25, 0.015, 2.0
n_paths, n_steps = 100_000, 100
dt = T / n_steps
fwd = S0 * np.exp(r0 * T - sr**2 * T**3 / 6)        # S0 / P(0,T) in Ho-Lee with a flat start
print(f"forward price S0/P(0,T) = {fwd:.4f}")
for rho in (-0.5, 0.0, 0.5):
    z1 = rng.standard_normal((n_paths, n_steps))
    z2 = rho * z1 + np.sqrt(1 - rho**2) * rng.standard_normal((n_paths, n_steps))
    r = r0 + sr * np.sqrt(dt) * np.cumsum(z2, axis=1)
    r = np.hstack([np.full((n_paths, 1), r0), r[:, :-1]])   # rate known at the start of each step
    logS = np.log(S0) + np.sum((r - sig**2 / 2) * dt + sig * np.sqrt(dt) * z1, axis=1)
    X = np.exp(logS)                                 # futures price = E^Q[S_T]
    Y = np.exp(sig * np.sqrt(dt) * z1.sum(axis=1) - sig**2 * T / 2)   # control variate, E[Y] = 1 exactly
    beta = np.cov(X, Y)[0, 1] / Y.var()
    adj = X - beta * (Y - 1)
    fut_mc, se = adj.mean(), adj.std() / np.sqrt(n_paths)
    fut_th = S0 * np.exp(r0 * T + sr**2 * T**3 / 6 + rho * sig * sr * T**2 / 2)
    print(f"rho {rho:+.1f}: futures E^Q[S_T] MC {fut_mc:.3f} (se {se:.3f}, control variate), formula {fut_th:.3f}, "
          f"futures - forward {1e4 * (fut_th / fwd - 1):5.1f} bp")
print("Zero rate vol (sr = 0) would make futures = forward exactly.")'''
CELLS["na2a"] = r'''import numpy as np
from math import erf, sqrt, log, exp
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
def bs(S, K, r, s, T, q=0.0, call=True):
    d1 = (log(S / K) + (r - q + s * s / 2) * T) / (s * sqrt(T)); d2 = d1 - s * sqrt(T)
    if call: return S * exp(-q * T) * N(d1) - K * exp(-r * T) * N(d2)
    return K * exp(-r * T) * N(-d2) - S * exp(-q * T) * N(-d1)

S, K, r, T, s = 100.0, 100.0, 0.05, 1.0, 0.20
C, P = bs(S, K, r, s, T), bs(S, K, r, s, T, call=False)
print(f"call {C:.4f}, put {P:.4f}, C - P = {C - P:.4f}, S - K e^(-rT) = {S - K * exp(-r * T):.4f}")

# Parity holds for any model: check with a fat-tailed (t, 3 df) terminal distribution, priced by MC under Q
rng = np.random.default_rng(3)
x = rng.standard_t(3, 400_000) / np.sqrt(3)            # unit variance
ST = np.exp(s * np.sqrt(T) * x); ST *= S * np.exp(r * T) / ST.mean()    # force E^Q[S_T] = forward
Cm = np.exp(-r * T) * np.maximum(ST - K, 0).mean(); Pm = np.exp(-r * T) * np.maximum(K - ST, 0).mean()
print(f"fat-tailed model: call {Cm:.4f}, put {Pm:.4f}, C - P = {Cm - Pm:.4f}  (same parity, different prices)")

# A quoted put that is too rich: sell it, synthesise it with a call, short stock and cash (a reversal)
P_mkt = P + 0.75
print(f"\nquoted put {P_mkt:.4f} vs parity value {C - S + K*exp(-r*T):.4f}")
cash0 = P_mkt - C + S                        # sell put, buy call, short stock: cash received today
for STv in (60.0, 100.0, 140.0):
    payoff = -max(K - STv, 0) + max(STv - K, 0) - STv    # = -K whatever S_T is
    print(f"S_T = {STv:5.0f}: cash grows to {cash0 * exp(r * T):.4f}, options and stock pay {payoff:.1f}, "
          f"profit {cash0 * exp(r * T) + payoff:.4f}")
print(f"profit = mispricing x e^(rT) = {0.75 * exp(r * T):.4f}")'''
CELLS["na2b"] = r'''import numpy as np
# Scan a quoted call chain for model-free arbitrage. Three errors are planted.
S, r, T = 100.0, 0.05, 0.5
D = np.exp(-r * T)
K = np.arange(80, 125, 5.0)
C = np.array([21.90, 17.70, 13.60, 9.95, 6.80, 4.95, 2.60, 1.45, 1.50])
# planted: 21.90 at K=80 is below S - K e^(-rT) = 21.98; 4.95 at K=105 breaks convexity; 1.50 at K=120 rises with K
print("K :", K.astype(int)); print("C :", C)
lb = np.maximum(S - K * D, 0)
for k, c, l in zip(K, C, lb):
    if c < l - 1e-9: print(f"lower bound broken at K={k:.0f}: C={c} < S - K e^(-rT) = {l:.3f}  -> buy call, short stock, lend K e^(-rT)")
slope = np.diff(C) / np.diff(K)
for i, sl in enumerate(slope):
    if sl > 0 or sl < -D: print(f"slope broken between {K[i]:.0f} and {K[i+1]:.0f}: {sl:.3f} not in [-e^(-rT), 0] = [{-D:.3f}, 0]")
fly = C[:-2] - 2 * C[1:-1] + C[2:]
for i, b in enumerate(fly):
    tag = "  <- negative butterfly: buy it for a credit, payoff >= 0" if b < 0 else ""
    print(f"butterfly {K[i]:.0f}/{K[i+1]:.0f}/{K[i+2]:.0f}: {b:+.3f}{tag}")

# The American put bounds and early exercise: a deep in-the-money put
Kp, Sp = 100.0, 40.0
print(f"\nEuropean put bound K e^(-rT) - S = {Kp*D - Sp:.3f} is below intrinsic {Kp - Sp:.1f}: "
      f"an American put this deep should be exercised (time value of K is {Kp*(1-D):.3f})")'''
CELLS["na2c"] = r'''import numpy as np
from math import erf, sqrt, log, exp, pi
N = np.vectorize(lambda x: 0.5 * (1 + erf(x / sqrt(2))))
def bs_call(S, K, r, s, T):
    d1 = (np.log(S / K) + (r + s * s / 2) * T) / (s * np.sqrt(T)); d2 = d1 - s * np.sqrt(T)
    return S * N(d1) - K * np.exp(-r * T) * N(d2)

S, r, s, T = 100.0, 0.03, 0.25, 0.5
h = 0.5
K = np.arange(40, 220 + h, h)
C = bs_call(S, K, r, s, T)
dens = np.exp(r * T) * (C[:-2] - 2 * C[1:-1] + C[2:]) / h**2      # Breeden-Litzenberger
Km = K[1:-1]
mu = log(S) + (r - s * s / 2) * T; v = s * sqrt(T)
true = np.exp(-(np.log(Km) - mu)**2 / (2 * v * v)) / (Km * v * sqrt(2 * pi))
print(f"density from butterflies integrates to {np.sum(dens) * h:.4f}")
print(f"its mean {np.sum(Km * dens) * h:.4f} vs forward S e^(rT) = {S * exp(r * T):.4f}")
print(f"largest gap to the lognormal density {np.max(np.abs(dens - true)):.2e} (peak density {true.max():.4f})")
for k in (80, 100, 120):
    i = np.argmin(np.abs(Km - k))
    print(f"  K={k}: butterfly density {dens[i]:.5f}, lognormal {true[i]:.5f}")
# Digital call = -dC/dK = e^(-rT) Q(S_T > K)
i = np.argmin(np.abs(K - 100))
dig = -(C[i + 1] - C[i - 1]) / (2 * h)
d2 = (log(S / 100) + (r - s * s / 2) * T) / v
print(f"digital at K=100 from a call spread {dig:.5f} vs e^(-rT) N(d2) = {exp(-r * T) * float(N(d2)):.5f}")'''
CELLS["na3a"] = r'''import numpy as np
from math import erf, sqrt, log, exp
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
# One period: stock 100 -> 120 or 80, rate 0, call struck at 100
S, u, d, K = 100.0, 1.2, 0.8, 100.0
Cu, Cd = max(S*u - K, 0), max(S*d - K, 0)
delta = (Cu - Cd) / (S*u - S*d); B = Cd - delta * S * d
p = (1 - d) / (u - d)
print(f"replicate: hold {delta} shares and {B:+.1f} in cash; cost {delta*S + B:.2f}; risk-neutral p = {p}, "
      f"p Cu + (1-p) Cd = {p*Cu + (1-p)*Cd:.2f}")

def crr(S, K, r, s, T, n, call=True, american=False):
    dt = T / n; u = exp(s * sqrt(dt)); d = 1 / u; disc = exp(-r * dt)
    p = (exp(r * dt) - d) / (u - d)
    j = np.arange(n + 1); ST = S * u**j * d**(n - j)
    V = np.maximum(ST - K, 0) if call else np.maximum(K - ST, 0)
    for i in range(n - 1, -1, -1):
        V = disc * (p * V[1:] + (1 - p) * V[:-1])
        if american:
            Si = S * u**np.arange(i + 1) * d**(i - np.arange(i + 1))
            V = np.maximum(V, (Si - K) if call else (K - Si))
    return V[0]

S, K, r, s, T = 100.0, 100.0, 0.05, 0.2, 1.0
d1 = (log(S/K) + (r + s*s/2)*T)/(s*sqrt(T)); d2 = d1 - s*sqrt(T)
bsc = S*N(d1) - K*exp(-r*T)*N(d2)
print(f"\nBlack-Scholes call {bsc:.5f}")
for n in (1, 2, 5, 10, 25, 50, 100, 101, 500, 1000):
    c = crr(S, K, r, s, T, n)
    print(f"n={n:>4}: CRR call {c:.5f}  error {c - bsc:+.5f}  n x error {n*(c - bsc):+.3f}")
avg = 0.5 * (crr(S, K, r, s, T, 100) + crr(S, K, r, s, T, 101))
print(f"average of n=100 and 101: {avg:.5f}, error {avg - bsc:+.6f}")'''
CELLS["na3b"] = r'''import numpy as np
from math import exp, sqrt
def tree(S, K, r, s, T, n, call, american, divs=()):
    # CRR tree; divs = [(time, cash)] handled by the escrowed-dividend trick (tree on S minus PV of dividends)
    dt = T / n; u = exp(s * sqrt(dt)); d = 1 / u; disc = exp(-r * dt); p = (exp(r * dt) - d) / (u - d)
    pvd = lambda t: sum(D * exp(-r * (td - t)) for td, D in divs if td > t + 1e-12)
    X0 = S - pvd(0.0)
    j = np.arange(n + 1); X = X0 * u**j * d**(n - j)
    V = np.maximum(X - K, 0) if call else np.maximum(K - X, 0)
    bound = []
    for i in range(n - 1, -1, -1):
        V = disc * (p * V[1:] + (1 - p) * V[:-1])
        if american:
            Si = X0 * u**np.arange(i + 1) * d**(i - np.arange(i + 1)) + pvd(i * dt)
            ex = (Si - K) if call else (K - Si)
            hit = ex > V + 1e-12
            V = np.maximum(V, ex)
            if not call and hit.any(): bound.append((i * dt, Si[hit].max()))
    return V[0], bound

S, K, r, s, T, n = 100.0, 100.0, 0.05, 0.25, 1.0, 1000
eu_p, _ = tree(S, K, r, s, T, n, False, False)
am_p, bd = tree(S, K, r, s, T, n, False, True)
print(f"European put {eu_p:.4f}, American put {am_p:.4f}, early-exercise premium {am_p - eu_p:.4f}")
bd = sorted(bd)
for t in (0.25, 0.5, 0.9, 0.99):
    b = min(bd, key=lambda z: abs(z[0] - t))
    print(f"  exercise boundary at t = {b[0]:.3f}: exercise if S <= {b[1]:.2f}")
eu_c, _ = tree(S, K, r, s, T, n, True, False)
am_c, _ = tree(S, K, r, s, T, n, True, True)
print(f"\nno dividends: European call {eu_c:.4f}, American call {am_c:.4f}  (equal: never exercise early)")
divs = [(0.5, 7.0)]
eu_cd, _ = tree(S, K, r, s, T, n, True, False, divs)
am_cd, _ = tree(S, K, r, s, T, n, True, True, divs)
print(f"7-rupee dividend at t = 0.5: European call {eu_cd:.4f}, American call {am_cd:.4f}  "
      f"(premium {am_cd - eu_cd:.4f}: exercise just before the ex-date when deep in the money)")
print(f"rule of thumb: early exercise of the call can pay only if D > K(1 - e^(-r(T - t_D))) = {K*(1 - exp(-r*0.5)):.3f}")'''
CELLS["na3c"] = r'''import numpy as np
from math import exp, sqrt
# The tree's replicating portfolio hedges perfectly on every path, whatever the real-world odds
S0, K, r, s, T, n = 100.0, 105.0, 0.05, 0.3, 1.0, 50
dt = T / n; u = exp(s * sqrt(dt)); d = 1 / u; R = exp(r * dt); p = (R - d) / (u - d)
# option values on the whole tree, V[i][j] = value at step i after j up-moves
V = [None] * (n + 1)
j = np.arange(n + 1); V[n] = np.maximum(S0 * u**j * d**(n - j) - K, 0)
for i in range(n - 1, -1, -1):
    V[i] = (p * V[i + 1][1:] + (1 - p) * V[i + 1][:-1]) / R
rng = np.random.default_rng(7)
for p_real in (0.30, 0.50, 0.70):
    errs = []
    for path in range(2000):
        cash, jj, S = V[0][0], 0, S0
        for i in range(n):
            delta = (V[i + 1][jj + 1] - V[i + 1][jj]) / (S * u - S * d)
            cash -= delta * S                        # buy delta shares, rest in cash
            up = rng.random() < p_real
            S = S * u if up else S * d; jj += up
            cash = cash * R + delta * S              # cash grows, shares revalued, then liquidate
        errs.append(cash - max(S - K, 0))
    errs = np.array(errs)
    print(f"real-world p = {p_real:.2f}: max |hedge error| over 2,000 paths = {np.abs(errs).max():.1e}")
print(f"price at t = 0: {V[0][0]:.4f}; risk-neutral p = {p:.4f} is only a pricing weight")'''
CELLS["na4a"] = r'''import numpy as np
# One period, three states. Payoff matrix D: rows are assets, columns are states.
r = 0.0
D = np.array([[1.0, 1.0, 1.0],        # bond
              [120.0, 100.0, 80.0],   # stock
              [20.0, 0.0, 0.0]])      # call struck at 100
prices = np.array([1 / (1 + r), 100.0, 6.0])
psi = np.linalg.solve(D, prices)          # state prices: prices = D psi
print("state prices psi =", np.round(psi, 4), " sum =", round(psi.sum(), 4))
print("risk-neutral probabilities =", np.round(psi / psi.sum(), 4))

# Quote the call too rich: a state price turns negative and its Arrow security is an arbitrage
prices_bad = np.array([1.0, 100.0, 12.0])
psi_bad = np.linalg.solve(D, prices_bad)
print("\ncall at 12: psi =", np.round(psi_bad, 4))
k = int(np.argmin(psi_bad))
theta = np.linalg.solve(D.T, np.eye(3)[k])       # portfolio paying 1 in state k only
print(f"Arrow security for state {k}: holdings bond/stock/call = {np.round(theta, 4)}, "
      f"cost {theta @ prices_bad:+.4f}, payoff {np.round(D.T @ theta, 4)}  -> paid to own a free lottery ticket")

# Drop the call: incomplete. Risk-neutral measures q = (a, 1-2a, a) for a in (0, 1/2)
a = np.linspace(1e-6, 0.5 - 1e-6, 100_001)
put = np.vstack([a, 1 - 2*a, a]).T @ np.array([0.0, 0.0, 10.0])    # put struck at 90 pays 10 in the down state
print(f"\nstock and bond only: put(90) price ranges over ({put.min():.3f}, {put.max():.3f}) across risk-neutral measures")
# super-replication: min B + 100 Delta s.t. B + Delta S_k >= payoff_k, by checking every pair of binding constraints
S1, pay = np.array([120., 100., 80.]), np.array([0., 0., 10.])
best = np.inf
for i in range(3):
    for j in range(i + 1, 3):
        A = np.array([[1, S1[i]], [1, S1[j]]]); B_, Dl = np.linalg.solve(A, pay[[i, j]])
        if np.all(B_ + Dl * S1 >= pay - 1e-12): best = min(best, B_ + 100 * Dl)
print(f"cheapest super-hedge costs {best:.3f} = sup over risk-neutral measures (duality)")'''
CELLS["na4b"] = r'''import numpy as np
from math import erf, sqrt, log, exp
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
rng = np.random.default_rng(8)
S0, K, r, s, T, n = 100.0, 110.0, 0.04, 0.3, 1.0, 1_000_000
Z = rng.standard_normal(n // 2); Z = np.concatenate([Z, -Z])       # antithetic pairs
ST_Q = S0 * np.exp((r - s*s/2) * T + s*sqrt(T) * Z)          # bank account numeraire
ST_S = S0 * np.exp((r + s*s/2) * T + s*sqrt(T) * Z)          # stock numeraire: drift r + sigma^2
d1 = (log(S0/K) + (r + s*s/2)*T)/(s*sqrt(T)); d2 = d1 - s*sqrt(T)
print(f"Q(S_T > K)   MC {np.mean(ST_Q > K):.4f}   N(d2) {N(d2):.4f}")
print(f"Q^S(S_T > K) MC {np.mean(ST_S > K):.4f}   N(d1) {N(d1):.4f}")
pay = exp(-r*T) * np.maximum(ST_Q - K, 0); call_direct = pay.mean()
se = np.std(0.5 * (pay[:n//2] + pay[n//2:])) / np.sqrt(n // 2)       # antithetic pairs are the independent units
call_split = S0 * np.mean(ST_S > K) - K * exp(-r*T) * np.mean(ST_Q > K)
print(f"call: E^Q[e^(-rT)(S_T-K)+] = {call_direct:.4f} (se {se:.4f}); S0 Q^S - K e^(-rT) Q = {call_split:.4f}; "
      f"Black-Scholes {S0*N(d1) - K*exp(-r*T)*N(d2):.4f}")
print(f"martingale checks: E^Q[S_T e^(-rT)] = {np.mean(ST_Q)*exp(-r*T):.3f} (S0 = 100); "
      f"E^(Q^S)[e^(rT)/S_T] = {np.mean(exp(r*T)/ST_S):.5f} (1/S0 = 0.01)")
# Radon-Nikodym: dQ^S/dQ = S_T e^(-rT) / S0. Reweight Q-draws and recover Q^S probabilities
w = ST_Q * exp(-r*T) / S0
print(f"reweighting Q-paths by S_T e^(-rT)/S0: mean weight {w.mean():.4f}, Q^S(S_T > K) = {np.mean(w * (ST_Q > K)):.4f}")'''
CELLS["na4c"] = r'''import numpy as np
# Why the theorem needs admissible strategies: the doubling strategy on a fair coin
rng = np.random.default_rng(4)
def doubling(credit, games=200_000, max_rounds=60):
    gains = np.empty(games)
    for g in range(games):
        stake, lost = 1.0, 0.0
        for _ in range(max_rounds):
            if lost + stake > credit:          # can't fund the next bet: stop with the loss
                break
            if rng.random() < 0.5:
                gains[g] = stake - lost; break
            lost += stake; stake *= 2
        else:
            gains[g] = -lost; continue
        if lost + stake > credit: gains[g] = -lost
    return gains
for credit in (15, 1023, 2**20 - 1):
    g = doubling(credit)
    print(f"credit line {credit:>9,}: win 1 with prob {np.mean(g > 0):.5f}, mean gain {g.mean():+.4f} "
          f"(se {g.std()/np.sqrt(len(g)):.4f}), worst loss {g.min():,.0f}")
print("Bounded credit: the fair game stays fair (mean 0). Unbounded credit: a sure win from nothing, which is why")
print("the FTAP restricts to strategies whose value is bounded below.")'''
