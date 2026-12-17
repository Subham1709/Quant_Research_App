CELLS = {}
CELLS["mx1a"] = r'''import numpy as np

def zi_book(alpha, mu, delta, L=40, nev=110_000, seed=171):
    """Zero-intelligence (Santa Fe) book with Poisson flow and unit-size orders.
    Limit orders arrive at rate alpha per tick, uniformly within L ticks of the opposite best quote;
    market orders at rate mu (half buys, half sells); every resting share is cancelled at rate delta."""
    rng = np.random.default_rng(seed)
    P = 6000; bid = np.zeros(P, dtype=np.int64); ask = np.zeros(P, dtype=np.int64); m0 = P // 2
    n0 = int(round(alpha / delta))
    for d in range(1, L + 1):
        bid[m0 - d] = n0; ask[m0 + d] = n0
    bb, ba, Nb, Na = m0 - 1, m0 + 1, bid.sum(), ask.sum()
    u = rng.random((nev, 3)); w = rng.exponential(1.0, nev); t = 0.0
    spread, mid, clock = np.empty(nev), np.empty(nev), np.empty(nev)
    prof = np.zeros(2 * L); nprof = 0; best_q = []
    for i in range(nev):
        rl, rm, rc = 2 * alpha * L, mu, delta * (Nb + Na); tot = rl + rm + rc
        t += w[i] / tot                                   # exponential waiting time to the next event
        x = u[i, 0] * tot
        if x < rl:
            d = 1 + int(u[i, 1] * L)
            if (x / rl) < 0.5:
                p = ba - d; bid[p] += 1; Nb += 1; bb = max(bb, p)
            else:
                p = bb + d; ask[p] += 1; Na += 1; ba = min(ba, p)
        elif x < rl + rm:
            if u[i, 1] < 0.5:
                ask[ba] -= 1; Na -= 1
                while ask[ba] == 0: ba += 1
            else:
                bid[bb] -= 1; Nb -= 1
                while bid[bb] == 0: bb -= 1
        else:
            if u[i, 1] * (Nb + Na) < Nb:
                p = int(np.searchsorted(np.cumsum(bid), int(u[i, 2] * Nb), side="right")); bid[p] -= 1; Nb -= 1
                while bid[bb] == 0: bb -= 1
            else:
                p = int(np.searchsorted(np.cumsum(ask), int(u[i, 2] * Na), side="right")); ask[p] -= 1; Na -= 1
                while ask[ba] == 0: ba += 1
        spread[i], mid[i], clock[i] = ba - bb, (ba + bb) / 2, t
        if i > 20_000 and i % 25 == 0:
            c = int(np.floor((ba + bb) / 2))          # depth by distance from the mid, bid side then ask side
            prof[:L] += bid[c - np.arange(L)]; prof[L:] += ask[c + 1 + np.arange(L)]; nprof += 1
            best_q.append(bid[bb])
    return spread[20_000:], mid[20_000:], clock[20_000:], prof / nprof, np.array(best_q)

alpha, mu, delta = 0.5, 10.0, 0.025
s, m, clk, prof, bq = zi_book(alpha, mu, delta)
print(f"order flow: limit {alpha}/tick/unit time, market {mu}/unit time, cancel {delta}/share/unit time")
print(f"average spread {s.mean():.2f} ticks   median {np.median(s):.0f}   P(spread = 1 tick) {np.mean(s == 1):.3f}")
bidside = prof[:40]
print("average bid depth by distance from the mid (ticks 0-11):", np.round(bidside[:12], 1))
print(f"depth 20-35 ticks out: {bidside[20:35].mean():.1f} shares/tick   theory far from the spread: alpha/delta = {alpha/delta:.1f}")
print(f"average size at the best bid {bq.mean():.1f} shares: thin near the spread, because market orders eat there")

# Signature plot of the mid: if it were a pure random walk, variance per unit time would not depend on the horizon
dt_units = 5.0
grid = np.arange(clk[0], clk[-1], dt_units); mg = m[np.searchsorted(clk, grid) - 1]
d1 = np.diff(mg)
for lag in (1, 4, 16, 64):
    dl = mg[lag:] - mg[:-lag]
    print(f"variance of mid change over {lag*dt_units:>4.0f} time units: {dl.var():7.2f} ticks^2  (per unit time {dl.var()/(lag*dt_units):.3f})")
r1 = np.corrcoef(d1[1:], d1[:-1])[0, 1]
print(f"lag-1 autocorrelation of 5-unit mid changes {r1:+.3f}: the mid bounces around inside a wide, changing spread,")
print("so short-horizon variance overstates long-run volatility (the same microstructure noise as Time series lesson 3)")

# Walking the average book with a market buy of Q shares. Near the mid the depth grows roughly linearly,
# rho(d) = b d, so Q shares reach out to D = sqrt(2Q/b) and the average price is (2/3) D: cost grows like sqrt(Q).
ask_prof = prof[40:]
bslope = np.polyfit(np.arange(12) + 0.5, ask_prof[:12], 1)[0]
print(f"\nask depth near the mid grows by b = {bslope:.2f} shares per tick per tick")
for Q in (10, 50, 200, 500):
    cum = np.cumsum(ask_prof); k = np.searchsorted(cum, Q)
    filled = np.minimum(ask_prof, np.maximum(0, Q - np.concatenate([[0], cum[:-1]])))
    avg = (filled * (np.arange(40) + 0.5)).sum() / Q
    print(f"market buy of {Q:>3} shares: average price {avg:5.2f} ticks above the mid (linear-depth theory {2/3*np.sqrt(2*Q/bslope):5.2f}), last level {k}")

# More market orders relative to limit orders: wider spread, thinner book
s2, _, _, prof2, _ = zi_book(alpha, 3 * mu, delta, nev=80_000, seed=172)
print(f"\ntriple the market-order rate: average spread {s2.mean():.2f} ticks (was {s.mean():.2f}), depth 1-5 ticks out {prof2[1:6].mean():.1f} (was {prof[1:6].mean():.1f})")'''

CELLS["mx1b"] = r'''import numpy as np
rng = np.random.default_rng(172)
# Roll (1984): efficient price m_t random walk, trades at m_t + c q_t with q_t = +1 (buy) or -1 (sell)
n, c, sig = 200_000, 0.05, 0.03          # half-spread Rs 0.05 (spread Rs 0.10), Rs 0.03 efficient noise per trade
def roll(dp):
    g = np.cov(dp[1:], dp[:-1])[0, 1]
    return np.sqrt(-g) if g < 0 else np.nan, g

q = rng.choice([-1, 1], n); m = 1000 + np.cumsum(sig * rng.standard_normal(n)); p = m + c * q
est, g = roll(np.diff(p))
print(f"iid signs:          cov(dp_t, dp_t-1) = {g:+.5f}  theory -c^2 = {-c*c:+.5f};  Roll half-spread {est:.4f} (true {c})")

# Persistent order flow: P(same sign as last trade) = 0.7, so rho = 0.4
rho = 0.4; q2 = np.empty(n, dtype=int); q2[0] = 1
flip = rng.random(n) > 0.7
for t in range(1, n): q2[t] = -q2[t-1] if flip[t] else q2[t-1]
est2, g2 = roll(np.diff(m + c * q2))
print(f"persistent signs:   cov = {g2:+.5f}  theory -c^2(1-rho)^2 = {-(c*(1-rho))**2:+.5f};  Roll estimate {est2:.4f} = c(1-rho) = {c*(1-rho):.4f}")

# Informed flow: each trade moves the efficient price by lam * q (permanent impact)
lam = 0.02
m3 = 1000 + np.cumsum(lam * q + sig * rng.standard_normal(n)); p3 = m3 + c * q
est3, g3 = roll(np.diff(p3))
print(f"with impact lam={lam}: cov = {g3:+.5f}  theory -c(c+lam) = {-c*(c+lam):+.5f}")

# Effective spread = realised spread + price impact (all as half-spreads, averaged over trades)
mid_now = np.concatenate([[1000.0], m3[:-1]])   # quote midpoint just before each trade
h = 10
eff = q[:-h] * (p3[:-h] - mid_now[:-h])
real = q[:-h] * (p3[:-h] - mid_now[h:])
imp = q[:-h] * (mid_now[h:] - mid_now[:-h])
print(f"\neffective half-spread {eff.mean():.4f}  (theory c + lam = {c+lam:.4f}: distance from the pre-trade mid)")
print(f"realised half-spread after {h} trades {real.mean():.4f}  (theory c = {c:.4f}: measured against the mid {h} trades later)")
print(f"price impact after {h} trades {imp.mean():.4f}  (theory lam = {lam})   check: realised + impact = {real.mean()+imp.mean():.4f}")
print("The market maker keeps the realised spread; the impact part is what informed traders take back.")'''

CELLS["mx1c"] = r'''import numpy as np
rng = np.random.default_rng(173)
# Your limit buy sits at position k in the queue at the best bid (k = 1 is the front).
# Market sells arrive at rate mu (each takes one order); each order ahead of you cancels at rate theta;
# the price moves away at rate nu, after which you cancel unfilled. Rates per second.
mu, theta, nu = 1.0, 0.02, 0.05

def p_fill(k):
    j = np.arange(k)                       # orders ahead of you as the queue shrinks: k-1, ..., 0
    return np.prod((mu + theta * j) / (mu + theta * j + nu))

def sim(k, n=20_000):
    fills = 0
    for _ in range(n):
        j = k - 1
        while True:
            r = mu + theta * j + nu
            x = rng.random() * r
            if x < nu: break                # price moved away first
            if j == 0:
                fills += 1; break           # a market sell reaches you
            j -= 1                          # market sell or a cancel ahead of you
    return fills / n

half_spread, adverse = 0.5, 0.3            # in ticks: what you earn on a fill, and the average adverse move after it
print(" position   P(fill) formula   simulated   value of the order (ticks)")
for k in (1, 2, 5, 10, 20, 40):
    pf = p_fill(k)
    print(f"{k:>9}   {pf:15.3f}   {sim(k, 6000 if k > 10 else 20000):9.3f}   {pf*(half_spread-adverse):10.3f}")
print("\nThe front of the queue fills most often. In a large-tick stock, where the queue is long and the spread")
print("is one tick most of the time, that position is an asset worth fighting for: this is the latency race.")

# Expected wait at the front with no cancellations: exponential with mean 1/mu given a fill before nu
w = rng.exponential(1 / (mu + nu), 100_000)
print(f"\nfront of queue: mean time to the next event {w.mean():.3f} s  (theory 1/(mu+nu) = {1/(mu+nu):.3f})")
# A queue of 30 orders ahead, no cancels: time to reach the front ~ Gamma(30, mu)
g = rng.exponential(1 / mu, (50_000, 30)).sum(1)
print(f"30 ahead, no cancels: mean wait {g.mean():.1f} s (theory 30/mu = {30/mu:.0f}), P(wait > 40 s) {np.mean(g > 40):.3f}")'''

CELLS["mx2a"] = r'''import numpy as np
rng = np.random.default_rng(181)
# Glosten-Milgrom: value V is VH or VL (prob p each way). A fraction pi of traders know V and buy if V = VH,
# sell if V = VL. The rest buy or sell with prob 1/2. A competitive market maker sets ask = E[V | buy], bid = E[V | sell].
VL, VH = 99.0, 101.0

def quotes(p, pi):
    pb_h, pb_l = (1 + pi) / 2, (1 - pi) / 2           # P(buy | VH), P(buy | VL)
    ask = (p * pb_h * VH + (1 - p) * pb_l * VL) / (p * pb_h + (1 - p) * pb_l)
    bid = (p * pb_l * VH + (1 - p) * pb_h * VL) / (p * pb_l + (1 - p) * pb_h)
    return bid, ask

for pi in (0.05, 0.1, 0.2, 0.4):
    b, a = quotes(0.5, pi)
    print(f"pi = {pi:.2f}: first bid {b:.3f}, ask {a:.3f}, spread {a-b:.3f}   theory pi*(VH-VL) = {pi*(VH-VL):.3f}")

pi, days, ntr = 0.2, 4000, 150
V = np.where(rng.random(days) < 0.5, VH, VL)
p = np.full(days, 0.5); spreads = np.zeros((ntr, days)); err = np.zeros((ntr, days))
mm = np.zeros(days); inf_pnl = 0.0; noise_pnl = 0.0; n_inf = n_noise = 0
for t in range(ntr):
    b, a = quotes(p, pi); spreads[t] = a - b; err[t] = np.abs((a + b) / 2 - V)
    informed = rng.random(days) < pi
    buy = np.where(informed, V == VH, rng.random(days) < 0.5)
    price = np.where(buy, a, b)
    pnl = np.where(buy, price - V, V - price)          # market maker's P&L on this trade
    mm += pnl
    inf_pnl += -pnl[informed].sum(); n_inf += informed.sum()
    noise_pnl += -pnl[~informed].sum(); n_noise += (~informed).sum()
    p = np.where(buy, a, b)                            # the new quote midpoint belief: P(VH) from the trade price
    p = (p - VL) / (VH - VL)
for t in (0, 10, 25, 50, 100, 149):
    print(f"after {t:>3} trades: average spread {spreads[t].mean():.3f}, average |mid - V| {err[t].mean():.3f}")
print(f"\nmarket maker P&L per trade {mm.mean()/ntr:+.4f} (s.e. {mm.std()/np.sqrt(days)/ntr:.4f}): zero, as competition requires")
print(f"informed traders earn {inf_pnl/n_inf:+.4f} per trade; noise traders lose {noise_pnl/n_noise:+.4f} per trade")
print(f"check: pi * informed gain + (1-pi) * noise loss = {(inf_pnl+noise_pnl)/(n_inf+n_noise):+.4f}")'''

CELLS["mx2b"] = r'''import numpy as np
rng = np.random.default_rng(182)
# Kyle (1985), one period. v ~ N(p0, S0), noise flow u ~ N(0, su^2), insider trades x = beta (v - p0),
# market maker sees y = x + u and sets p = p0 + lam * y = E[v | y].
p0, S0, su = 100.0, 4.0, 1000.0
lam_th, beta_th = np.sqrt(S0) / (2 * su), su / np.sqrt(S0)
n = 400_000
v = p0 + np.sqrt(S0) * rng.standard_normal(n); u = su * rng.standard_normal(n)

# 1. Given the market maker's lambda, what beta maximises the insider's expected profit?
lam = lam_th
betas = np.linspace(100, 1000, 91)
prof = [np.mean(b * (v - p0) * (v - p0 - lam * (b * (v - p0) + u))) for b in betas]
print(f"insider's best beta by grid search {betas[int(np.argmax(prof))]:.0f}   theory 1/(2 lambda) = {1/(2*lam):.0f}")
# 2. Given the insider's beta, the competitive lambda is the regression slope of v on order flow
y = beta_th * (v - p0) + u
lam_hat = np.cov(v, y)[0, 1] / y.var()
print(f"regression slope of v on y {lam_hat:.6f}   theory sqrt(S0)/(2 su) = {lam_th:.6f}  (Rs per share)")
p = p0 + lam_th * y
print(f"Var(v | price) {np.var(v - p):.3f}   theory S0/2 = {S0/2:.3f}: half the private information is revealed")
print(f"insider profit {np.mean(beta_th*(v-p0)*(v-p)):.1f}   theory su*sqrt(S0)/2 = {su*np.sqrt(S0)/2:.1f};  noise traders lose {np.mean(-u*(v-p)):.1f}")

# 3. Estimating lambda from data: 5-minute returns on signed volume, for 40 stocks
print("\nlambda across stocks: regress dp on signed order flow, then log(lambda) on log(sigma) and log(noise volume)")
rows = []
for s in range(40):
    sig_v = np.exp(rng.uniform(np.log(0.05), np.log(0.5)))      # information per bar (Rs)
    s_u = np.exp(rng.uniform(np.log(2e3), np.log(5e4)))         # noise volume per bar (shares)
    T = 2000                                                    # bars
    dv = sig_v * rng.standard_normal(T); uu = s_u * rng.standard_normal(T)
    lam_s = sig_v / (2 * s_u); yy = (s_u / sig_v) * dv + uu
    dp = lam_s * yy + 0.3 * sig_v * rng.standard_normal(T)     # plus public news unrelated to flow
    X = np.column_stack([np.ones(T), yy]); b = np.linalg.lstsq(X, dp, rcond=None)[0]
    rows.append((np.log(sig_v), np.log(s_u), np.log(b[1]), np.log(lam_s)))
rows = np.array(rows)
X = np.column_stack([np.ones(40), rows[:, 0], rows[:, 1]]); co = np.linalg.lstsq(X, rows[:, 2], rcond=None)[0]
print(f"log lambda = {co[0]:.2f} + {co[1]:.2f} log sigma + {co[2]:.2f} log noise volume   (Kyle: slopes +1 and -1)")
print(f"median ratio estimated/true lambda {np.median(np.exp(rows[:,2]-rows[:,3])):.3f}")'''

CELLS["mx2c"] = r'''import numpy as np
# Order flow imbalance (Cont, Kukanov and Stoikov 2014) on a simulated zero-intelligence book.
def run(alpha, mu, delta, L=40, nev=120_000, seed=0):
    rng = np.random.default_rng(seed)
    P = 6000; bid = np.zeros(P, dtype=np.int64); ask = np.zeros(P, dtype=np.int64); m0 = P // 2
    for d in range(1, L + 1):
        bid[m0 - d] = int(alpha / delta); ask[m0 + d] = int(alpha / delta)
    bb, ba, Nb, Na = m0 - 1, m0 + 1, bid.sum(), ask.sum()
    u = rng.random((nev, 3)); rec = np.empty((nev, 4))
    for i in range(nev):
        rl, rm, rc = 2 * alpha * L, mu, delta * (Nb + Na); x = u[i, 0] * (rl + rm + rc)
        if x < rl:
            d = 1 + int(u[i, 1] * L)
            if x < rl / 2: p = ba - d; bid[p] += 1; Nb += 1; bb = max(bb, p)
            else: p = bb + d; ask[p] += 1; Na += 1; ba = min(ba, p)
        elif x < rl + rm:
            if u[i, 1] < 0.5:
                ask[ba] -= 1; Na -= 1
                while ask[ba] == 0: ba += 1
            else:
                bid[bb] -= 1; Nb -= 1
                while bid[bb] == 0: bb -= 1
        else:
            if u[i, 1] * (Nb + Na) < Nb:
                p = int(np.searchsorted(np.cumsum(bid), int(u[i, 2] * Nb), side="right")); bid[p] -= 1; Nb -= 1
                while bid[bb] == 0: bb -= 1
            else:
                p = int(np.searchsorted(np.cumsum(ask), int(u[i, 2] * Na), side="right")); ask[p] -= 1; Na -= 1
                while ask[ba] == 0: ba += 1
        rec[i] = bb, bid[bb], ba, ask[ba]
    return rec[10_000:]

def ofi_regression(rec, w=40):
    Pb, qb, Pa, qa = rec.T
    e = ((Pb[1:] >= Pb[:-1]) * qb[1:] - (Pb[1:] <= Pb[:-1]) * qb[:-1]
         - (Pa[1:] <= Pa[:-1]) * qa[1:] + (Pa[1:] >= Pa[:-1]) * qa[:-1])
    mid = (Pb + Pa) / 2
    k = (len(e) // w) * w
    ofi = e[:k].reshape(-1, w).sum(1)
    dmid = mid[w:k + 1:w] - mid[0:k - w + 1:w]
    b = np.cov(dmid, ofi)[0, 1] / ofi.var(); r2 = np.corrcoef(dmid, ofi)[0, 1] ** 2
    nxt = np.corrcoef(ofi[:-1], dmid[1:])[0, 1]
    return b, r2, nxt, (qb.mean() + qa.mean()) / 2

print(" book (limit, market, cancel rates)   depth at best   spread   slope (ticks/share)   R^2   corr(OFI, next dmid)")
res = []
for a, mu_, de in ((0.3, 6.0, 0.02), (1.0, 10.0, 0.02), (3.0, 15.0, 0.02)):
    rec = run(a, mu_, de, L=20, nev=55_000, seed=7)
    b, r2, nxt, D = ofi_regression(rec, w=20)
    res.append((D, b))
    print(f" {a:>4}, {mu_:>4}, {de:<26}{D:>10.1f}{(rec[:,2]-rec[:,0]).mean():>9.2f}{b:>17.3f}{r2:>10.2f}{nxt:>14.3f}")
res = np.array(res); ex = np.polyfit(np.log(res[:, 0]), np.log(res[:, 1]), 1)[0]
print(f"\nslope ~ depth^{ex:.2f}: a deeper book moves less per share of imbalance (Cont et al. find roughly 1/depth)")
print("Contemporaneous R^2 is sizeable; the NEXT window's move is weakly and negatively related here (the mid bounces).")
print("OFI is a strong nowcast and a weak forecast; the small forecasting part is what fast traders compete for.")'''

CELLS["mx3a"] = r'''import numpy as np
rng = np.random.default_rng(191)
# Almgren-Chriss (2000) example: sell X = 1e6 shares over T = 5 days in N = 5 steps.
X, T, N = 1e6, 5.0, 5
S0, sig = 50.0, 0.95                       # $/share/day^0.5 (30% annual vol on a $50 stock)
eps, eta, gam = 0.0625, 2.5e-6, 2.5e-7     # half spread $, temporary impact $/(share/day), permanent $/share
tau = T / N; eta_t = eta * (1 - gam * tau / (2 * eta))

def ac_discrete(lam):
    kt = np.arccosh(1 + lam * sig**2 * tau**2 / (2 * eta_t)) / tau   # 2(cosh(k tau) - 1) = lam sig^2 tau^2 / eta~
    t = np.arange(N + 1) * tau
    return X * np.sinh(kt * (T - t)) / np.sinh(kt * T), kt

def ac_solve(lam):                          # the same problem solved as a linear system (first-order conditions)
    A = np.zeros((N - 1, N - 1)); b = np.zeros(N - 1); c = lam * sig**2 * tau**2 / eta_t
    for j in range(N - 1):
        A[j, j] = 2 + c
        if j > 0: A[j, j - 1] = -1
        if j < N - 2: A[j, j + 1] = -1
    b[0] = X
    return np.concatenate([[X], np.linalg.solve(A, b), [0.0]])

def cost_var(x):
    n = -np.diff(x)
    E = 0.5 * gam * X**2 + eps * X + eta_t / tau * (n**2).sum()
    V = sig**2 * tau * (x[1:]**2).sum()
    return E, V

for lam in (1e-8, 1e-7, 1e-6, 1e-5):
    x, kt = ac_discrete(lam); xs = ac_solve(lam); E, V = cost_var(x)
    print(f"lambda {lam:.0e}: holdings (1000s) {np.round(x/1e3).astype(int)}  max |closed form - linear solve| {np.abs(x-xs).max():.1e}"
          f"  E[cost] ${E/1e3:,.0f}k  sd ${np.sqrt(V)/1e3:,.0f}k  1/kappa {1/kt:.2f} days")
E0, V0 = cost_var(X * (1 - np.arange(N + 1) / N))
print(f"TWAP (lambda -> 0): E[cost] ${E0/1e3:,.0f}k  sd ${np.sqrt(V0)/1e3:,.0f}k")

# Monte Carlo: simulate the price dynamics and check E and Var of the implementation shortfall
lam = 1e-6; x, _ = ac_discrete(lam); n = -np.diff(x); E, V = cost_var(x)
M = 200_000; xi = rng.standard_normal((M, N))
S = S0 + np.cumsum(sig * np.sqrt(tau) * xi - tau * gam * n / tau, axis=1)       # S_k after step k
Sprev = np.column_stack([np.full(M, S0), S[:, :-1]])
exec_px = Sprev - eps - eta * n / tau
IS = X * S0 - (exec_px * n).sum(1)
print(f"\nMonte Carlo lambda=1e-6: mean IS ${IS.mean()/1e3:,.1f}k (formula ${E/1e3:,.1f}k), sd ${IS.std()/1e3:,.1f}k (formula ${np.sqrt(V)/1e3:,.1f}k)")

# Continuous-time closed form: x(t) = X sinh(k(T-t))/sinh(kT), k = sqrt(lam sig^2/eta)
k = np.sqrt(lam * sig**2 / eta); tt = np.linspace(0, T, 6)
print("continuous-time trajectory (1000s):", np.round(X * np.sinh(k * (T - tt)) / np.sinh(k * T) / 1e3).astype(int), f"  k = {k:.3f}/day vs discrete {_:.3f}")'''

CELLS["mx3b"] = r'''import numpy as np
rng = np.random.default_rng(192)
# 1. Fitting the square-root law on noisy metaorder data.
n = 20_000
q = np.exp(rng.uniform(np.log(1e-4), np.log(0.2), n))         # Q / daily volume
sig = rng.uniform(0.01, 0.03, n)                               # daily volatility
dur = np.clip(q * rng.uniform(5, 20, n), 0.01, 1.0)            # fraction of the day spent trading
Y, delta = 0.7, 0.5
impact = Y * sig * q**delta + sig * np.sqrt(dur) * rng.standard_normal(n)   # signed in the trade direction
I = impact / sig                                               # impact in units of daily vol
naive = np.polyfit(np.log(q[I > 0]), np.log(I[I > 0]), 1)[0]
edges = np.exp(np.linspace(np.log(1e-4), np.log(0.2), 13)); mids, avg = [], []
for a, b in zip(edges[:-1], edges[1:]):
    m = (q >= a) & (q < b); mids.append(np.sqrt(a * b)); avg.append(I[m].mean())
fit = np.polyfit(np.log(mids), np.log(avg), 1)
print(f"true exponent {delta}, Y = {Y}")
print(f"naive log-log fit on the positive impacts only: exponent {naive:.2f}  (wrong: drops the negatives, noise dominates small orders)")
print(f"fit on bin averages: exponent {fit[0]:.2f}, Y = {np.exp(fit[1]):.2f}")
print(f"share of metaorders whose measured impact has the wrong sign: {np.mean(impact < 0):.2f}")

# 2. Impact decay in a propagator model: p_t = sum_s G(t - s) * eps_s, with G(l) ~ l^(-1/2) (Bouchaud et al. 2004)
Tm = 400                                                       # a metaorder of one buy per step for 400 steps
def G(l): return 1.0 / np.sqrt(np.maximum(l, 0.5))
t = np.arange(1, 3 * Tm + 1)
path = np.array([G(tt - np.arange(min(tt, Tm)) - 0.5).sum() for tt in t])
peak = path[Tm - 1]
print(f"\npropagator, G(l) = l^-1/2: impact at end {peak:.1f}; at 2T {path[2*Tm-1]/peak:.3f} of peak (theory sqrt2 - 1 = {np.sqrt(2)-1:.3f});"
      f" at 3T {path[3*Tm-1]/peak:.3f} (theory sqrt3 - sqrt2 = {np.sqrt(3)-np.sqrt(2):.3f})")
print(f"peak grows like sqrt(T): peak at T/4 is {path[Tm//4-1]/peak:.3f} of peak at T (theory 0.5)")'''

CELLS["mx3c"] = r'''import numpy as np, pandas as pd
rng = np.random.default_rng(193)
# A 6.25-hour session in 75 five-minute bins with the usual U-shaped volume curve.
nb = 75; x = np.linspace(0, 1, nb)
prof = 1 + 2.5 * (x - 0.5) ** 2 * 4; prof[-6:] *= 1.6; prof /= prof.sum()     # heavy open and close
ADV, sig_d, half_spread = 2_000_000, 0.02, 0.0004
Q = 200_000                                                       # buy 10% of ADV today

def cost_bp(sched, vol):
    part = sched / vol                                            # participation rate in each bin
    # cost per share in a bin: half spread + square-root impact on that bin's participation,
    # Y * sigma_bin * sqrt(q_i / V_i) with Y = 0.6 and a flat intraday volatility sigma_d / sqrt(75)
    c = half_spread + 0.6 * sig_d / np.sqrt(nb) * np.sqrt(part)
    return 1e4 * (c * sched).sum() / sched.sum(), part.max()

days = 300; out = {"TWAP": [], "VWAP": [], "front-loaded": []}; track = {"TWAP": [], "VWAP": [], "front-loaded": []}
front = np.exp(-3 * x); front /= front.sum()
for _ in range(days):
    vol = ADV * prof * rng.lognormal(-0.08, 0.4, nb)              # today's realised volume
    ret = sig_d / np.sqrt(nb) * rng.standard_normal(nb)
    px = 1000 * np.exp(np.cumsum(ret))
    mkt_vwap = (px * vol).sum() / vol.sum()
    for name, w in (("TWAP", np.full(nb, 1 / nb)), ("VWAP", prof), ("front-loaded", front)):
        sched = Q * w; c, pmax = cost_bp(sched, vol)
        my_vwap = (px * sched).sum() / Q
        out[name].append((c, pmax)); track[name].append(1e4 * (my_vwap / mkt_vwap - 1))
rows = []
for k in out:
    a = np.array(out[k]); t = np.array(track[k])
    rows.append([k, a[:, 0].mean(), a[:, 1].mean(), t.mean(), t.std()])
print(pd.DataFrame(rows, columns=["schedule", "impact+spread bp", "max participation", "vs market VWAP bp", "VWAP tracking sd bp"]).round(2).to_string(index=False))

# Implementation shortfall decomposition (Perold 1988) for one parent order, with pandas
decision, arrival = 1000.0, 1001.2          # price when the PM decided, price when the order reached the desk
fills = pd.DataFrame({"shares": [40_000, 60_000, 50_000, 30_000], "price": [1001.9, 1002.6, 1003.4, 1004.1]})
target, close, fee_bp = 200_000, 1006.0, 1.5
done = fills.shares.sum(); avg = (fills.shares * fills.price).sum() / done
delay = (arrival - decision) * done
trading = ((fills.price - arrival) * fills.shares).sum()
opportunity = (close - decision) * (target - done)
fees = fee_bp / 1e4 * avg * done
total = delay + trading + opportunity + fees
paper = (close - decision) * target
tab = pd.Series({"delay cost": delay, "trading cost": trading, "opportunity cost": opportunity, "fees": fees, "total shortfall": total})
print("\nIS for a 2-lakh-share buy, 1.8 lakh filled (rupees):"); print(tab.round(0).to_string())
print(f"in bp of the paper portfolio's notional {1e4*total/(decision*target):.1f};  paper profit {paper:,.0f}, real profit {paper-total:,.0f}")'''

CELLS["mx4a"] = r'''import numpy as np
rng = np.random.default_rng(201)
# Avellaneda-Stoikov (2008), their simulation: s0 = 100, T = 1, sigma = 2, dt = 0.005, A = 140, k = 1.5
s0, T, sig, dt, A, k = 100.0, 1.0, 2.0, 0.005, 140.0, 1.5
steps, M = int(T / dt), 1000

def run(gamma, inventory_aware, seed, full_spread=False):
    r = np.random.default_rng(seed)
    s = np.full(M, s0); q = np.zeros(M); cash = np.zeros(M); spr = []
    for i in range(steps):
        tau = T - i * dt
        res = s - q * gamma * sig**2 * tau if inventory_aware else s          # reservation price
        # total spread (2/gamma) ln(1 + gamma/k), plus gamma sigma^2 (T - t) if full_spread. The paper's table
        # reports spreads of 1.33, 1.29 and 1.15, which are the first term alone, so that is the default here.
        half = 0.5 * (2 / gamma * np.log(1 + gamma / k) + (gamma * sig**2 * tau if full_spread else 0.0))
        bid, ask = res - half, res + half; spr.append(2 * half)
        db, da = s - bid, ask - s
        hit_b = r.random(M) < A * np.exp(-k * db) * dt
        hit_a = r.random(M) < A * np.exp(-k * da) * dt
        hb, ha = hit_b.astype(float), hit_a.astype(float)
        q += hb - ha; cash += ha * ask - hb * bid
        s += sig * np.sqrt(dt) * np.where(r.random(M) < 0.5, 1, -1)
    pnl = cash + q * s
    return np.mean(spr), pnl, q

print("gamma   strategy     spread   mean P&L   sd P&L   mean q   sd q     (paper)")
paper = {0.1: [(1.29, 62.94, 5.89, 0.10, 2.80), (1.29, 67.21, 13.43, -0.018, 8.66)],
         0.01: [(1.33, 66.78, 8.76, -0.02, 4.70), (1.33, 67.36, 13.40, -0.31, 8.65)],
         0.5: [(1.15, 33.92, 4.72, -0.02, 1.88), (1.15, 66.20, 14.53, 0.25, 9.06)]}
for g in (0.01, 0.1, 0.5):
    for j, (name, aware) in enumerate((("inventory", True), ("symmetric", False))):
        sp, pnl, q = run(g, aware, seed=7)
        pp = paper[g][j]
        print(f"{g:<6}  {name:<10}{sp:8.2f}{pnl.mean():11.2f}{pnl.std():9.2f}{q.mean():9.2f}{q.std():7.2f}     "
              f"({pp[1]:.2f}, {pp[2]:.2f}, sd q {pp[4]:.2f})")
print("\nSame spread, so the only difference is the skew. At gamma 0.1, skewing around the reservation price gives up")
print("about 4 of 68 in mean P&L but halves the P&L sd and cuts the inventory sd by two-thirds. At gamma 0.01 the cut is")
print("smaller. At gamma 0.5 the skew (gamma sigma^2 T = 2 per unit of inventory at the start) is wider than the whole")
print("spread: one share of inventory puts the ask below the mid, and you dump it at a loss on the next step.")
def run_clip(gamma, seed):
    r = np.random.default_rng(seed); s = np.full(M, s0); q = np.zeros(M); cash = np.zeros(M)
    for i in range(steps):
        tau = T - i * dt; res = s - q * gamma * sig**2 * tau; half = np.log(1 + gamma / k) / gamma
        bid = np.minimum(res - half, s); ask = np.maximum(res + half, s)        # never quote through the mid
        hb = (r.random(M) < A * np.exp(-k * (s - bid)) * dt).astype(float)
        ha = (r.random(M) < A * np.exp(-k * (ask - s)) * dt).astype(float)
        q += hb - ha; cash += ha * ask - hb * bid
        s += sig * np.sqrt(dt) * np.where(r.random(M) < 0.5, 1, -1)
    return cash + q * s
pc = run_clip(0.5, 7)
print(f"gamma 0.5, quotes clipped at the mid: mean P&L {pc.mean():.2f}, sd {pc.std():.2f}. The paper's 33.92 sits between our")
print("two versions: the result at high gamma depends on how a quote through the mid is treated, which the model leaves open.")
sp, pnl, q = run(0.1, True, seed=7, full_spread=True)
print(f"gamma 0.1 with the time term gamma sigma^2 (T-t) added to the spread: average spread {sp:.2f}, mean P&L {pnl.mean():.2f}, sd {pnl.std():.2f}, sd q {q.std():.2f}")'''

CELLS["mx4b"] = r'''import numpy as np
rng = np.random.default_rng(202)
# Adverse selection and markouts. Fair value jumps by +-J at rate pj per second. The market maker quotes
# V_old +- h and needs `lat` seconds to update; any jump bigger than h before the update is picked off by a fast trader.
# Noise traders arrive at rate A*exp(-k*h) per second, half buying, half selling.
J, pj, A, k = 2.0, 0.05, 0.5, 1.2          # in ticks and seconds
def day(h, lat, secs=23_400):
    jumps = rng.random(secs) < pj
    size = np.where(rng.random(secs) < 0.5, J, -J) * jumps
    noise = rng.random(secs) < A * np.exp(-k * h)
    snipe = jumps & (J > h) & (rng.random(secs) < lat)        # lat = chance the quote is still stale when the sniper arrives
    pnl_noise = h * noise.sum()
    pnl_snipe = -(J - h) * snipe.sum()
    return pnl_noise, pnl_snipe, noise.sum(), snipe.sum()

print(" half-spread h   noise fills   sniped   spread earned   adverse selection   net per day (ticks)")
for h in (0.25, 0.5, 0.83, 1.25, 1.75, 2.1):
    pn, ps, nn, ns = day(h, lat=0.8)
    print(f"{h:>14.2f}{nn:>14}{ns:>9}{pn:>16.0f}{ps:>20.0f}{pn+ps:>14.0f}")
hs = np.linspace(0.05, 2.5, 500)
exp_pnl = A * np.exp(-k * hs) * hs - pj * 0.8 * np.maximum(J - hs, 0)
print(f"\nexpected P&L per second is maximised at h = {hs[np.argmax(exp_pnl)]:.2f} ticks (without snipers: 1/k = {1/k:.2f})")
for lat in (0.8, 0.4, 0.1):
    e = A * np.exp(-k * hs) * hs - pj * lat * np.maximum(J - hs, 0)
    print(f"stale-quote probability {lat:.1f}: best h {hs[np.argmax(e)]:.2f}, expected net {23_400*e.max():.0f} ticks/day")

# Markouts: P&L of each fill marked to the fair value 1 s and 60 s later (signed from the market maker's side)
fills = []
for _ in range(5):
    secs = 23_400; V = np.cumsum(np.where(rng.random(secs) < pj, np.where(rng.random(secs) < 0.5, J, -J), 0.0))
    h = 0.5
    for t in np.nonzero(rng.random(secs - 61) < A * np.exp(-k * h))[0]:
        side = 1 if rng.random() < 0.5 else -1          # +1: MM bought at the bid
        px = V[t] - side * h
        fills.append((side * (V[t] - px), side * (V[t + 1] - px), side * (V[t + 60] - px), 0))
    dV = np.diff(V); jt = np.nonzero(np.abs(dV) > 0)[0]
    for t in jt[(jt < secs - 61) & (rng.random(jt.size) < 0.8)]:
        side = -1 if dV[t] > 0 else 1                   # jump up: the MM sells at the stale ask
        px = V[t] - side * h
        fills.append((side * (V[t] - px), side * (V[t + 1] - px), side * (V[t + 60] - px), 1))
f = np.array(fills)
for lab, m in (("noise fills", f[:, 3] == 0), ("sniped fills", f[:, 3] == 1), ("all fills", np.ones(len(f), bool))):
    print(f"{lab:<13} markout at trade {f[m,0].mean():+.3f}, after 1 s {f[m,1].mean():+.3f}, after 60 s {f[m,2].mean():+.3f} ticks")'''

CELLS["mx4c"] = r'''import numpy as np
# Gueant, Lehalle and Fernandez-Tapia (2013): exact optimal quotes for inventory in {-Q, ..., Q}.
# v(t) = exp(-M (T - t)) 1, with M tridiagonal: M[q,q] = a q^2, M[q,q+-1] = -b,
# a = k gamma sigma^2 / 2, b = A (1 + gamma/k)^(-(1 + k/gamma)).
sig, A, k, gam, Qmax, T = 0.3, 0.9, 0.3, 0.01, 30, 600.0      # ticks, seconds (their example)
qs = np.arange(-Qmax, Qmax + 1)
a = k * gam * sig**2 / 2; b = A * (1 + gam / k) ** (-(1 + k / gam))
M = np.diag(a * qs.astype(float)**2) - b * (np.eye(len(qs), k=1) + np.eye(len(qs), k=-1))
w, U = np.linalg.eigh(M)

def quotes(t):
    v = U @ (np.exp(-w * (T - t)) * (U.T @ np.ones(len(qs))))
    c = np.log(1 + gam / k) / gam
    db = np.full(len(qs), np.nan); da = np.full(len(qs), np.nan)
    db[:-1] = np.log(v[:-1] / v[1:]) / k + c                    # bid: inventory q -> q+1
    da[1:] = np.log(v[1:] / v[:-1]) / k + c                     # ask: inventory q -> q-1
    return db, da

db, da = quotes(0.0)
root = np.sqrt(sig**2 * gam / (2 * k * A) * (1 + gam / k) ** (1 + k / gam))
c = np.log(1 + gam / k) / gam
print(" q    bid depth exact  asymptotic   ask depth exact  asymptotic   (ticks from mid, t = 0)")
for q in (-20, -10, -5, -1, 0, 1, 5, 10, 20):
    i = q + Qmax
    print(f"{q:>3}{db[i]:14.3f}{c + (2*q+1)/2*root:12.3f}{da[i]:16.3f}{c - (2*q-1)/2*root:12.3f}")
print(f"\nflat inventory: total spread {db[Qmax]+da[Qmax]:.3f} ticks (asymptotic 2/gamma ln(1+gamma/k) + root = {2*c+root:.3f})")
print(f"skew per unit of inventory {np.mean(np.diff(db[Qmax-10:Qmax+10])):.3f} ticks (asymptotic {root:.3f})")
db2, da2 = quotes(T - 5.0)
print(f"5 s before the end, flat inventory: spread {db2[Qmax]+da2[Qmax]:.3f} ticks; with q = 10 the bid sits {db2[Qmax+10]:.2f} ticks below mid")
print(f"at the limit q = +{Qmax} you stop bidding; at q = -{Qmax} you stop offering")'''
