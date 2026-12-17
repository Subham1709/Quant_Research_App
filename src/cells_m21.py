CELLS = {}
CELLS["ec1a"] = r'''import numpy as np
import pandas as pd
# A made-up rupee zero curve (Nelson-Siegel, continuously compounded): about 5.9% at 3 months, 7.05% at 10 years.
def zero(t, b0=0.0725, b1=-0.0150, b2=0.0050, tau=2.0):
    t = np.maximum(np.asarray(t, float), 1e-9)
    x = t / tau
    g = (1 - np.exp(-x)) / x
    return b0 + b1 * g + b2 * (g - np.exp(-x))

def cashflows(coupon, T, freq=2):                    # Indian G-secs pay semi-annual coupons
    times = np.arange(T, 0, -1 / freq)[::-1]
    cf = np.full(times.shape, 100 * coupon / freq)
    cf[-1] += 100
    return times, cf

def price(times, cf, shift=0.0, curve=zero):         # shift: change in every zero rate (parallel)
    return float(np.sum(cf * np.exp(-(curve(times) + shift) * times)))

print("zero curve:", ", ".join(f"{t}y {100*zero(t):.2f}%" for t in (0.25, 1, 2, 5, 10, 30)))
bonds = {"1y zero": (0.0, 1), "10y zero": (0.0, 10), "5y 6.5%": (0.065, 5),
         "10y 7%": (0.07, 10), "30y 7.25%": (0.0725, 30)}
rows, h = [], 1e-4
for name, (c, T) in bonds.items():
    if c == 0:
        times, cf = np.array([float(T)]), np.array([100.0])
    else:
        times, cf = cashflows(c, T)
    P = price(times, cf)
    Pu, Pd = price(times, cf, h), price(times, cf, -h)
    D = (Pd - Pu) / (2 * P * h)                       # effective duration (bump the curve)
    C = (Pu + Pd - 2 * P) / (P * h * h)               # effective convexity
    w = cf * np.exp(-zero(times) * times) / P
    rows.append([name, P, D, float(w @ times), C, P * D * 1e-4])
tab = pd.DataFrame(rows, columns=["bond", "price", "eff. duration", "Macaulay (zero-curve)", "convexity", "DV01 (Rs per 100)"])
print(tab.round(3).to_string(index=False))
print("check: a zero-coupon bond's duration is its maturity (continuous compounding): 1.000 and 10.000 above")

# How good is the Taylor expansion dP/P = -D dy + 0.5 C dy^2 for the 10y 7% bond?
times, cf = cashflows(0.07, 10)
P = price(times, cf); D = tab.iloc[3, 2]; C = tab.iloc[3, 4]
print("\nparallel shift   exact %chg   duration only   duration+convexity")
for dy in (-0.02, -0.01, -0.0025, 0.0025, 0.01, 0.02):
    ex = price(times, cf, dy) / P - 1
    print(f"{1e4*dy:+6.0f} bp      {100*ex:+8.3f}     {100*(-D*dy):+8.3f}        {100*(-D*dy + 0.5*C*dy*dy):+8.3f}")

# Bullet vs barbell with the same duration and the same money
tb, cb = cashflows(0.065, 5)
t2, c2 = cashflows(0.06, 2); t30, c30 = cashflows(0.0725, 30)
def stats(t, c):
    P = price(t, c); Pu, Pd = price(t, c, h), price(t, c, -h)
    return P, (Pd - Pu) / (2 * P * h), (Pu + Pd - 2 * P) / (P * h * h)
P5, D5, C5 = stats(tb, cb); P2, D2, C2 = stats(t2, c2); P30, D30, C30 = stats(t30, c30)
a = (D30 - D5) / (D30 - D2)                           # weight in the 2y so the duration matches the 5y
print(f"\nbullet: 5y bond, duration {D5:.2f}, convexity {C5:.1f}")
print(f"barbell: {100*a:.1f}% in 2y + {100*(1-a):.1f}% in 30y, duration {a*D2+(1-a)*D30:.2f}, convexity {a*C2+(1-a)*C30:.1f}")
def barbell_ret(curve):
    return a * price(t2, c2, curve=curve) / P2 + (1 - a) * price(t30, c30, curve=curve) / P30 - 1
print("scenario                        bullet     barbell")
for lab, cv in [("parallel +150 bp", lambda t: zero(t) + 0.015), ("parallel -150 bp", lambda t: zero(t) - 0.015),
                ("steepener: 2y -50, 30y +50 bp", lambda t: zero(t) + 0.01 * (np.clip(t, 2, 30) - 2) / 28 - 0.005),
                ("flattener: 2y +50, 30y -50 bp", lambda t: zero(t) - 0.01 * (np.clip(t, 2, 30) - 2) / 28 + 0.005)]:
    print(f"{lab:<31} {100*(price(tb, cb, curve=cv)/P5-1):+7.2f}%   {100*barbell_ret(cv):+7.2f}%")
print("Same duration, more convexity: the barbell wins on big parallel moves either way, and loses when the curve steepens.")'''

CELLS["ec1b"] = r'''import numpy as np
rng = np.random.default_rng(211)
# Part 1. Estimate a Taylor rule from simulated monthly data.
# True rule: i* = r* + pi + 0.5 (pi - pi*) + 0.5 x   (inflation coefficient 1.5, gap 0.5)
# with smoothing: i_t = rho i_{t-1} + (1 - rho) i*_t + e_t
T, rstar, pistar, rho = 600, 1.5, 4.0, 0.85
pi = np.empty(T); x = np.empty(T); i = np.empty(T)
pi[0], x[0], i[0] = 4.0, 0.0, 5.5
for t in range(1, T):
    pi[t] = pistar + 0.97 * (pi[t-1] - pistar) + 0.35 * rng.standard_normal()
    x[t] = 0.90 * x[t-1] + 0.40 * rng.standard_normal()
    istar = rstar + pi[t] + 0.5 * (pi[t] - pistar) + 0.5 * x[t]
    i[t] = rho * i[t-1] + (1 - rho) * istar + 0.10 * rng.standard_normal()
X = np.column_stack([np.ones(T-1), i[:-1], pi[1:], x[1:]])
b, *_ = np.linalg.lstsq(X, i[1:], rcond=None)
res = i[1:] - X @ b
se = np.sqrt(np.diag(res @ res / (T - 1 - 4) * np.linalg.inv(X.T @ X)))
print("regress i_t on [1, i_(t-1), pi_t, x_t]")
for nm, v, s, tr in zip(["const", "i lag", "pi", "gap"], b, se,
                        [(1-rho)*(rstar - 0.5*pistar), rho, (1-rho)*1.5, (1-rho)*0.5]):
    print(f"  {nm:<6} {v:7.3f}  (se {s:.3f})   true {tr:.3f}")
print(f"long-run inflation response {b[2]/(1-b[1]):.2f} (true 1.5),  gap response {b[3]/(1-b[1]):.2f} (true 0.5)")
print(f"implied neutral real rate r* = (const/(1-rho) + 0.5*pi*) = {b[0]/(1-b[1]) + 0.5*pistar:.2f} (true {rstar})")
# What does the rule say for a given reading? (made-up numbers)
for p_, g_ in [(6.1, 0.0), (4.0, -1.0), (2.5, -1.5)]:
    print(f"  inflation {p_:.1f}%, gap {g_:+.1f}%  ->  rule rate {rstar + p_ + 0.5*(p_-pistar) + 0.5*g_:.2f}%")

# Part 2. Expectations hypothesis: why an inverted curve predicts rate cuts.
# Monthly short rate AR(1) around mu; n-month yield = average expected short rate + term premium.
phi, mu, sig, n, k, tp = 0.97, 6.0, 0.25, 120, 12, 1.0
M = 200_000
r = np.empty(M); r[0] = mu
e = rng.standard_normal(M)
for t in range(1, M):
    r[t] = mu + phi * (r[t-1] - mu) + sig * e[t]
a_n = (1 - phi**n) / (n * (1 - phi))
y10 = mu + (r - mu) * a_n + tp
spread = y10 - r
dr = r[k:] - r[:-k]
s = spread[:-k]
slope = np.polyfit(s, dr, 1)[0]
print(f"\nshort rate AR(1): phi {phi}, mean {mu}%;  a_n for 10y = {a_n:.4f}")
print(f"regression of next-12-month change in the short rate on the 10y-short spread: slope {slope:.3f}")
print(f"theory (phi^k - 1)/(a_n - 1) = {(phi**k - 1)/(a_n - 1):.3f}")
inv = s < 0
print(f"curve inverted {inv.mean():.1%} of months (theory: short rate above mu + tp/(1-a_n) = {mu + tp/(1-a_n):.2f}%)")
print(f"average 12-month change in the short rate: inverted {dr[inv].mean():+.2f} pp,  upward-sloping {dr[~inv].mean():+.2f} pp")
print("Inversion here means only one thing: the short rate is high and expected to fall. No recession is in the model.")'''

CELLS["ec2a"] = r'''import numpy as np
import pandas as pd
# Covered interest parity with made-up quotes (INR per USD). Simple interest for under a year, annual for 1y.
S = 85.00
i_inr, i_usd = 0.0650, 0.0425
for lab, T in [("1 month", 1/12), ("3 months", 0.25), ("1 year", 1.0)]:
    F = S * (1 + i_inr * T) / (1 + i_usd * T)
    Fc = S * np.exp((i_inr - i_usd) * T)               # continuous version, for comparison
    print(f"{lab:<9} forward {F:8.4f}  forward points {100*(F-S):6.1f} paise   continuous-rate version {Fc:8.4f}")
# Exact check: both routes give the same rupees at T
T = 1.0; F = S * (1 + i_inr) / (1 + i_usd)
route_inr = 1e7 * (1 + i_inr)                         # keep Rs 1 crore in rupees
route_usd = 1e7 / S * (1 + i_usd) * F                 # convert, earn dollar interest, convert back forward
print(f"\nRs 1 crore after 1y: rupee route {route_inr:,.2f}, dollar route {route_usd:,.2f}")

# A mispriced forward: market quote 88.00 against fair 86.83. Arbitrage per USD 1 of notional.
Fm = 88.00
borrow_inr = S                                        # borrow Rs 85, buy $1
owe = borrow_inr * (1 + i_inr)
receive = 1 * (1 + i_usd) * Fm                        # invest $1, sell $1.0425 forward at 88
print(f"forward quoted {Fm:.2f}, fair {F:.4f}: borrow rupees, buy and lend dollars, sell dollars forward")
print(f"   receive Rs {receive:.4f}, repay Rs {owe:.4f}, profit Rs {receive-owe:.4f} per $1, locked in today")

# With bid-ask spreads the parity condition becomes a band, not a line.
Sb, Sa = 84.98, 85.02
inr_b, inr_l = 0.0670, 0.0630                         # borrow / lend rupees
usd_b, usd_l = 0.0445, 0.0405                         # borrow / lend dollars
upper = Sa * (1 + inr_b) / (1 + usd_l)                # above this, selling USD forward is an arbitrage
lower = Sb * (1 + inr_l) / (1 + usd_b)                # below this, buying USD forward is an arbitrage
print(f"\nno-arbitrage band for the 1y forward: {lower:.3f} to {upper:.3f}  (mid-rate fair value {F:.3f})")
print(f"band width {upper-lower:.3f} rupees, {1e4*(upper-lower)/F:.0f} bp of the forward")

# CIP deviations. Implied USD rate: the cost of dollars obtained by borrowing rupees and swapping them (spot + forward).
# Basis x in the Du-Tepper-Verdelhan convention: the amount added to the rupee rate that restores parity,
#   (1 + i_usd) = (1 + i_inr + x) * S / F.  x < 0 means swapped dollars cost more than direct dollars.
quotes = pd.DataFrame({"forward": [86.8345, 86.50, 87.30]})
quotes["implied USD rate %"] = 100 * (S * (1 + i_inr) / quotes["forward"] - 1)
quotes["basis x (bp)"] = 1e4 * ((1 + i_usd) * quotes["forward"] / S - (1 + i_inr))
print("\n" + quotes.round(3).to_string(index=False))
print("Forward below fair value: dollars via the swap cost more than 4.25%, x is negative (the post-2008 pattern for most currencies against the dollar).")'''

CELLS["ec2b"] = r'''import numpy as np
rng = np.random.default_rng(212)
# Carry trade: borrow a low-rate currency, hold a high-rate one. Monthly excess return
#   rx = d/12 - (normal FX move) - (crash, with probability lam/12 a month, of size J)
d, sig, lam, J = 0.04, 0.08, 0.10, 0.12              # 4% a year differential, 8% FX vol, one 12% crash a decade on average
p = lam / 12
def sim(months, n):
    z = rng.standard_normal((n, months))
    crash = rng.random((n, months)) < p
    return d / 12 + sig / np.sqrt(12) * z - J * crash, crash
r = sim(12 * 20_000, 1)[0].ravel()                    # one very long history (20,000 years) for the moments
m3 = np.mean((r - r.mean())**3)
var_th = sig**2 / 12 + p * (1 - p) * J**2
skew_th = (p * (1 - p) * (1 - 2 * p) * (-J)**3) / var_th**1.5
print(f"mean annual return  {12*r.mean():.4f}   theory d - lam*J = {d - lam*J:.4f}")
print(f"annual volatility   {np.sqrt(12)*r.std():.4f}   theory {np.sqrt(12*var_th):.4f}")
print(f"Sharpe ratio        {np.sqrt(12)*r.mean()/r.std():.3f}   theory {(d - lam*J)/np.sqrt(12*var_th):.3f}")
print(f"monthly skewness    {m3/r.std()**3:.3f}   theory {skew_th:.3f}")
print(f"worst month {100*r.min():.1f}%,  share of months below -10%: {np.mean(r < -0.10):.4f}")

# The peso problem: judge the strategy on 10-year samples.
R, cr = sim(120, 20_000)
crashes = cr.sum(1)
sr = np.sqrt(12) * R.mean(1) / R.std(1)
nc = crashes == 0
print(f"\n10-year samples with no crash: {nc.mean():.3f}   theory (1-p)^120 = {(1-p)**120:.3f}")
print(f"median Sharpe in crash-free samples {np.median(sr[nc]):.2f},  in samples with crashes {np.median(sr[~nc]):.2f},  true {(d - lam*J)/np.sqrt(12*var_th):.2f}")
print(f"crash-free samples have zero skew: median monthly skew {np.median(((R[nc]-R[nc].mean(1,keepdims=True))**3).mean(1)/R[nc].std(1)**3):.2f}")

# Fama's regression: change in the log exchange rate on the interest differential.
# UIP says slope 1 (high-rate currencies fall by the differential). Simulate a world where the slope is -0.5.
n_cur, T = 10, 480                                    # 10 currencies, 40 years of months
dd = np.empty((n_cur, T)); dd[:, 0] = rng.normal(0.02, 0.03, n_cur)
for t in range(1, T):
    dd[:, t] = dd[:, 0] + 0.98 * (dd[:, t-1] - dd[:, 0]) + 0.003 * rng.standard_normal(n_cur)
for b_true in (1.0, -0.5):
    ds = b_true * dd / 12 + 0.03 * rng.standard_normal((n_cur, T))   # monthly depreciation of the high-rate currency
    x, y = (dd / 12).ravel(), ds.ravel()
    X = np.column_stack([np.ones_like(x), x])
    b, *_ = np.linalg.lstsq(X, y, rcond=None)
    res = y - X @ b
    se = np.sqrt(res.var() / ((x - x.mean())**2).sum())
    carry = (dd / 12 - ds).ravel()
    print(f"true slope {b_true:+.1f}: estimated {b[1]:+.2f} (se {se:.2f});  average carry return {100*carry.mean()*12:+.2f}% a year, theory (1 - slope) x mean differential = {100*(1-b_true)*dd.mean():+.2f}%")
print("Slope 1 means carry earns nothing on average; slope below 1 is the forward premium puzzle, and carry pays.")
print("Note the standard errors: even 4,800 currency-months pin the slope down only to about +-0.3 (two standard errors).")'''

CELLS["ec3a"] = r'''import numpy as np
rng = np.random.default_rng(3)
# Event study with a known effect. 600 events, market model, daily returns.
N, est, L = 600, 250, 31                              # estimation window 250 days, event window days -10..+20
beta = rng.uniform(0.6, 1.4, N); alpha = rng.normal(0.0002, 0.0002, N); s_e = rng.uniform(0.015, 0.025, N)
def simulate(effect, drift_share, rho=0.0, same_day=False, all_good=False):
    """effect: day-0 move with the news; drift_share: part of the total move that arrives over days 1..20."""
    days = est + L
    mkt = 0.01 * rng.standard_normal((1 if same_day else N, days))
    common = rng.standard_normal((1, days))           # shared shock: only matters when events share a date
    eps = s_e[:, None] * (np.sqrt(1 - rho) * rng.standard_normal((N, days)) + np.sqrt(rho) * common)
    r = alpha[:, None] + beta[:, None] * mkt + eps
    sign = np.ones(N) if all_good else rng.choice([-1.0, 1.0], N)
    t0 = est + 10                                     # index of day 0
    total = effect / (1 - drift_share)
    r[:, t0] += sign * effect
    r[:, t0 + 1:t0 + 21] += sign[:, None] * total * drift_share / 20
    m = np.broadcast_to(mkt, r.shape)                 # fit the market model on the estimation window
    mE, rE = m[:, :est], r[:, :est]
    mc, rc = mE - mE.mean(1, keepdims=True), rE - rE.mean(1, keepdims=True)
    b = (mc * rc).sum(1) / (mc**2).sum(1)
    a = rE.mean(1) - b * mE.mean(1)
    resE = (rE - a[:, None] - b[:, None] * mE) * sign[:, None]
    AR = (r[:, est:] - a[:, None] - b[:, None] * m[:, est:]) * sign[:, None]   # signed: positive = moved with the news
    return AR, resE
AR, _ = simulate(0.03, 0.0)
caar = AR.mean(0).cumsum()
print("Efficient reaction (all of a 3% move on day 0):")
print(f"  CAAR(-10,-1) {100*caar[9]:+.2f}% (true 0)   AAR(0) {100*AR[:, 10].mean():+.2f}% (true 3.00)   CAAR(1,20) {100*(caar[-1]-caar[10]):+.2f}% (true 0)")
t0 = AR[:, 10].mean() / (AR[:, 10].std(ddof=1) / np.sqrt(N))
print(f"  t-stat of AAR(0) {t0:.1f};  rough theory 0.03/(0.0204/sqrt(600)) = {0.03/0.0204*np.sqrt(N):.1f}")
AR, _ = simulate(0.018, 0.4)
car_post = AR[:, 11:].sum(1)
print("Underreaction (60% of a 3% move on day 0, the rest drifts in over days 1 to 20):")
print(f"  AAR(0) {100*AR[:, 10].mean():+.2f}% (true 1.80)   CAAR(1,20) {100*car_post.mean():+.2f}% (true 1.20)   t {car_post.mean()/(car_post.std(ddof=1)/np.sqrt(N)):.2f}")
print(f"  SE of CAAR(1,20) {100*car_post.std(ddof=1)/np.sqrt(N):.2f}%;  theory sqrt(20)*0.0204/sqrt(600) = {100*np.sqrt(20)*0.0204/np.sqrt(N):.2f}%")

# Clustering: one event date for all 200 firms (say a regulation hitting every bank), residual correlation 0.05,
# and NO true effect. Compare the naive cross-sectional t-test with the portfolio method.
N = 200
beta, alpha, s_e = beta[:N], alpha[:N], s_e[:N]
reps, rho = 1000, 0.05
rej_naive = rej_port = 0
for _ in range(reps):
    AR, resE = simulate(0.0, 0.5, rho=rho, same_day=True, all_good=True)
    ar0 = AR[:, 10]
    rej_naive += abs(ar0.mean() / (ar0.std(ddof=1) / np.sqrt(N))) > 1.96
    port = resE.mean(0)                               # the equal-weighted portfolio's estimation-window residuals
    rej_port += abs(ar0.mean() / port.std(ddof=1)) > 1.96
from math import erf
infl = np.sqrt((1 + (N - 1) * rho) / (1 - rho))     # true SE of the mean over the naive (cross-sectional) SE
print(f"\nno effect, one shared event date, residual correlation {rho}:")
print(f"  naive t-test rejects {rej_naive/reps:.2f} of the time;  portfolio method {rej_port/reps:.2f}  (nominal 0.05)")
print(f"  the naive SE is too small by sqrt((1+(N-1)rho)/(1-rho)) = {infl:.2f}x;")
print(f"  theory naive rejection P(|Z| > 1.96/{infl:.2f}) = {1 - erf(1.96 / infl / np.sqrt(2)):.2f}")'''
CELLS["ec3b"] = r'''import numpy as np
rng = np.random.default_rng(214)
# Part 1. Markets price surprises. A data release A = theta + noise; consensus C is the market's prior mean.
# Price change = lam * (E[theta | A] - C) = lam * kappa * (A - C), with kappa = s_p^2 / (s_p^2 + s_n^2).
n, lam, s_p = 400, 6.0, 1.0                           # lam: bp move in the 10y yield per unit change in expected fundamentals
for label, s_n in [("precise release (s_n = 0.5)", 0.5), ("noisy release (s_n = 1.5)", 1.5)]:
    C = rng.normal(0, 2, n)                           # consensus moves around over time
    theta = C + s_p * rng.standard_normal(n)
    A = theta + s_n * rng.standard_normal(n)
    kappa = s_p**2 / (s_p**2 + s_n**2)
    dy = lam * kappa * (A - C) + 1.0 * rng.standard_normal(n)     # plus 1bp of unrelated noise
    b_s = np.polyfit(A - C, dy, 1)[0]
    b_a = np.polyfit(A, dy, 1)[0]
    r2s = np.corrcoef(A - C, dy)[0, 1]**2; r2a = np.corrcoef(A, dy)[0, 1]**2
    print(f"{label}: slope on surprise {b_s:.2f} (theory lam*kappa = {lam*kappa:.2f}, R2 {r2s:.2f});  slope on raw release {b_a:.2f} (theory {lam*s_p**2/(4+s_p**2+s_n**2):.2f}, R2 {r2a:.2f})")
print("Regress on the raw number and the slope is biased towards zero and the fit worsens: the consensus was already in the price.")
print("A noisier release moves the price less per unit of surprise: the market shrinks it towards the consensus.")

# Part 2. Limits to arbitrage. A twin-share style mispricing m (in %) mean-reverts with a 6-month half-life.
# You short the expensive twin at m0 = 10% and plan to hold a year. Your risk manager stops you out at m = 20%.
days, P, m0, stop = 252, 20_000, 10.0, 20.0
phi = 0.5 ** (1 / 126)
vol = 1.0                                             # daily noise in the spread, %
m = np.full(P, m0); stopped = np.zeros(P, bool); exit_m = np.full(P, np.nan)
for t in range(days):
    m = phi * m + vol * rng.standard_normal(P)
    hit = (~stopped) & (m >= stop)
    exit_m[hit] = m[hit]; stopped |= hit
pnl_hold = m0 - m                                     # profit if you could always hold to the end
pnl_stop = np.where(stopped, m0 - exit_m, m0 - m)
print(f"\nexpected profit holding a year: {pnl_hold.mean():.2f}%   theory m0*(1 - phi^252) = {m0*(1-phi**days):.2f}%")
print(f"P(spread ever reaches {stop:.0f}%) = {stopped.mean():.3f}")
print(f"with the stop: mean profit {pnl_stop.mean():.2f}%, P(loss) {np.mean(pnl_stop < 0):.3f}, average loss when stopped {pnl_stop[stopped].mean():.2f}%")
print(f"without the stop: P(loss at the end) {np.mean(pnl_hold < 0):.3f}")
print("The trade is good in expectation, but the paths that hurt are the ones where capital is withdrawn: Shleifer and Vishny's point.")'''

CELLS["ec4a"] = r'''import numpy as np
rng = np.random.default_rng(215)
# Independent private values, uniform on [0, 1]. First-price: equilibrium bid (n-1)/n * v. Second-price: bid v.
M = 200_000
print(" n   E[rev] 1st   E[rev] 2nd   theory (n-1)/(n+1)   sd 1st   sd 2nd   winner surplus (theory 1/(n+1))")
for n in (2, 3, 5, 10):
    v = rng.random((M, n))
    vs = np.sort(v, axis=1)
    rev1 = (n - 1) / n * vs[:, -1]                    # highest bidder pays own (shaded) bid
    rev2 = vs[:, -2]                                  # highest bidder pays the second-highest value
    print(f"{n:>2}   {rev1.mean():.4f}       {rev2.mean():.4f}       {(n-1)/(n+1):.4f}             {rev1.std():.4f}   {rev2.std():.4f}   {(vs[:, -1]-rev1).mean():.4f} / {(vs[:, -1]-rev2).mean():.4f} ({1/(n+1):.4f})")
print("Revenue equivalence: same mean, but the first-price auction's revenue is less risky.")

# Best-response check: n = 3, your value 0.8, the two rivals bid (2/3) v.
n, v0 = 3, 0.8
rivals = (n - 1) / n * rng.random((M, n - 1))
best = rivals.max(1)
grid = np.round(np.arange(0.40, 0.70, 0.02), 2)
pay = [(v0 - b) * np.mean(best < b) for b in grid]
print(f"\nyour value {v0}; expected payoff by bid (rivals use the equilibrium):")
print("  " + "  ".join(f"{b:.2f}:{p:.4f}" for b, p in zip(grid, pay)))
print(f"best bid on the grid {grid[int(np.argmax(pay))]:.2f}; theory (n-1)/n * v = {(n-1)/n*v0:.3f}, payoff (v-b)(1.5b)^2 = {(v0-0.5333)*(1.5*0.5333)**2:.4f}")

# A reserve price raises revenue. Two bidders, second-price, reserve r.
v = rng.random((M, 2)); hi, lo = v.max(1), v.min(1)
for r in (0.0, 0.25, 0.5, 0.75):
    rev = np.where(hi < r, 0.0, np.maximum(lo, r))
    th = 1/3 + r**2 - 4/3 * r**3
    print(f"reserve {r:.2f}: revenue {rev.mean():.4f}  theory 1/3 + r^2 - 4r^3/3 = {th:.4f}  unsold {np.mean(hi < r):.3f}")
print("Myerson: with uniform values the optimal reserve is 0.5 whatever n is; it costs some sales and gains on the rest.")'''

CELLS["ec4b"] = r'''import numpy as np
rng = np.random.default_rng(216)
# Part 1. The winner's curse. An oil tract worth V (Rs crore); each of n firms sees s_i = V + sigma * z_i.
def m_order(k, n, grid=np.linspace(-8, 8, 16001)):   # E[k-th smallest of n standard normals], by numerical integration
    from math import comb, erf, sqrt, pi
    Phi = 0.5 * (1 + np.vectorize(erf)(grid / np.sqrt(2)))
    phi = np.exp(-grid**2 / 2) / np.sqrt(2 * pi)
    dens = k * comb(n, k) * Phi**(k - 1) * (1 - Phi)**(n - k) * phi
    return float(np.trapezoid(grid * dens, grid)) if hasattr(np, "trapezoid") else float(np.trapz(grid * dens, grid))
sigma, M = 20.0, 100_000
print(" n   E[max z]  naive 2nd-price profit (theory)     curse-adjusted profit (theory)")
for n in (2, 5, 10, 20):
    V = rng.uniform(50, 150, M)
    s = V[:, None] + sigma * rng.standard_normal((M, n))
    ss = np.sort(s, axis=1)
    mnn, mn1 = m_order(n, n), m_order(n - 1, n)
    naive = V - ss[:, -2]                             # bid your estimate, pay the second-highest estimate
    adj = V - (ss[:, -2] - sigma * mnn)              # everyone shades by sigma * E[max z]
    print(f"{n:>2}   {mnn:.3f}    {naive.mean():+7.2f} ({-sigma*mn1:+7.2f})                {adj.mean():+6.2f} ({sigma*(mnn-mn1):+6.2f})")
print("More bidders make the curse worse: the winner is the most over-optimistic of a bigger crowd.")

# Part 2. IPO underpricing as a winner's curse (Rock, 1986). 100 shares on offer.
# Offer price Rs 100. Uninformed investors always ask for 80 shares. Informed investors ask for 120, but only when the IPO is good.
# Good and bad IPOs are equally likely; a bad one falls l = 10% on listing.
l, M = 0.10, 200_000
good = rng.random(M) < 0.5
alloc_u = np.where(good, 80 * 100 / 200, 80.0)       # oversubscribed when good: pro-rata 50%
for g in (0.10, 0.20, 0.30):
    ret = np.where(good, g, -l) + 0.02 * rng.standard_normal(M)
    profit_u = (alloc_u * 100 * ret).mean()           # offer price Rs 100 a share
    print(f"good IPOs pop {100*g:.0f}%: average first-day return {100*ret.mean():+.2f}%, uninformed profit per IPO Rs {profit_u:+7.1f}")
print(f"break-even pop g = 2l = {2*l:.0%}, so the average IPO is underpriced by 0.5*g - 0.5*l = {0.5*2*l - 0.5*l:.0%} while the uninformed only break even")

# Part 3. 'Acquiring a company' (Samuelson and Bazerman). Value V uniform 0..100 to the owner, 1.5V to you.
# The owner sells if your bid b >= V. What should you bid?
V = rng.uniform(0, 100, 1_000_000)
print("\nbid    simulated E[profit]   theory -0.0025 b^2")
for b in (0, 20, 40, 60, 80, 100):
    prof = np.where(b >= V, 1.5 * V - b, 0.0)
    print(f"{b:>3}    {prof.mean():+8.3f}            {-0.0025*b*b:+8.3f}")
print("Any positive bid loses: if the owner accepts b, V is uniform on [0, b], worth 0.75b to you on average.")'''
