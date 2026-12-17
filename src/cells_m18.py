CELLS = {}
CELLS["ar1a"] = r'''import numpy as np
rng = np.random.default_rng(189)
# 2,000 stocks over 20 years of monthly returns. A stock is delisted for good once its price
# falls below 20% of its starting level (bankruptcy, takeover at a low, exchange delisting).
N, T = 2000, 240
beta = rng.uniform(0.6, 1.4, N)
vol = rng.uniform(0.04, 0.12, N)                   # monthly idiosyncratic vol
mkt = 0.006 + 0.045 * rng.standard_normal(T)
r = beta * mkt[:, None] + vol * rng.standard_normal((T, N))   # no stock has alpha: E[r] = beta x E[market]
logp = np.cumsum(np.log1p(np.clip(r, -0.95, None)), axis=0)
dead = np.maximum.accumulate(logp < np.log(0.2), axis=0)          # once dead, always dead
alive = np.vstack([np.ones((1, N), bool), ~dead[:-1]])            # held during month t if alive at its start
dl_ret = np.where(dead & ~np.vstack([np.zeros((1, N), bool), dead[:-1]]), -0.30, 0.0)  # delisting month loss
r_true = np.where(alive, r + dl_ret, np.nan)

survivors = ~dead[-1]
ew_all = np.nanmean(r_true, axis=1)
ew_surv = r[:, survivors].mean(axis=1)
ann = lambda x: 12 * np.mean(x)
print(f"stocks alive at the end           {survivors.sum()} of {N}")
print(f"equal-weight return, full history {100*ann(ew_all):5.2f}% a year")
print(f"equal-weight return, survivors    {100*ann(ew_surv):5.2f}% a year")
print(f"survivorship bias                 {100*(ann(ew_surv)-ann(ew_all)):5.2f}% a year, with zero true alpha anywhere")

# The bias is worse for a signal that loads on risk. Sort on trailing 12-month volatility.
def vol_sort(R, mask):
    out = []
    for t in range(12, T):
        hist = R[t-12:t]
        ok = mask[t] & np.all(np.isfinite(hist), axis=0)
        s = np.nanstd(hist[:, ok], axis=0)
        q = np.quantile(s, [0.2, 0.8])
        hi, lo = ok.copy(), ok.copy()
        hi[ok] = s >= q[1]; lo[ok] = s <= q[0]
        out.append(np.nanmean(R[t, hi]) - np.nanmean(R[t, lo]))
    return np.array(out)
ls_all = vol_sort(r_true, alive)
ls_surv = vol_sort(np.where(survivors, r, np.nan), np.broadcast_to(survivors, (T, N)))
for name, x in [("full history", ls_all), ("survivors only", ls_surv)]:
    print(f"high-vol minus low-vol, {name:14s} {100*ann(x):6.2f}% a year, t = {np.mean(x)/np.std(x, ddof=1)*np.sqrt(len(x)):5.2f}")
'''
CELLS["ar1b"] = r'''import numpy as np
rng = np.random.default_rng(182)
# Quarterly earnings surprises for 500 firms over 15 years. The surprise is public only on the
# announcement date, 20 to 60 trading days after the quarter ends. The market reacts on that day.
N, Q, D = 500, 60, 63                     # firms, quarters, trading days per quarter
T = Q * D
surprise = rng.standard_normal((Q, N))
lag = rng.integers(20, 61, (Q, N))        # announcement day, counted from quarter end
ann_day = (np.arange(Q)[:, None] + 1) * D + lag
r = 0.015 * rng.standard_normal((T + 80, N))
for q in range(Q):                        # 1.5% jump per s.d. of surprise on the announcement day
    for i in range(N):
        r[ann_day[q, i], i] += 0.015 * surprise[q, i]
        r[ann_day[q, i]+1:ann_day[q, i]+41, i] += 0.0001 * surprise[q, i]   # small drift after (PEAD)

def latest_known(known_from, t):
    # as-of join: for each firm, the most recent quarter whose information date is before day t
    ok = known_from < t
    idx = np.where(ok.any(axis=0), Q - 1 - np.argmax(ok[::-1], axis=0), -1)
    return np.where(idx >= 0, surprise[np.maximum(idx, 0), np.arange(N)], np.nan)

def run(known_from):
    # hold +1 in the top-surprise quintile and -1 in the bottom one, using each firm's
    # latest surprise whose information date is before day t
    pnl = []
    for t in range(2 * D, T, 1):
        s = latest_known(known_from, t)
        ok = np.isfinite(s)
        lo, hi = np.quantile(s[ok], [0.2, 0.8])
        w = np.where(s >= hi, 1.0, 0.0) - np.where(s <= lo, 1.0, 0.0)
        pnl.append(w @ r[t] / np.sum(np.abs(w)) * 2)
    pnl = np.array(pnl)
    return 252 * pnl.mean(), np.sqrt(252) * pnl.mean() / pnl.std(ddof=1)

quarter_end = (np.arange(Q)[:, None] + 1) * D + np.zeros((1, N), int)
for name, kf in [("dated by fiscal quarter end", quarter_end),
                 ("known the day before it is announced", ann_day - 1),
                 ("known after the announcement day's close", ann_day)]:
    a, s = run(kf)
    print(f"{name:44s} return {100*a:6.1f}% a year, Sharpe {s:5.2f}")
'''
CELLS["ar1c"] = r'''import numpy as np
rng = np.random.default_rng(183)
# 300 stocks, 5 years of daily closes with no reversal effect at all. Then 0.1% of prints are
# bad ticks: a close recorded 8% away from the truth that is correct again the next day.
N, T = 300, 1260
true_r = 0.0004 + 0.018 * rng.standard_normal((T, N))
logp = np.cumsum(true_r, axis=0)
bad = rng.random((T, N)) < 0.001
rec_logp = logp + np.where(bad, rng.choice([-0.08, 0.08], (T, N)), 0.0)
rec_r = np.diff(rec_logp, axis=0, prepend=0.0)

def reversal(R):
    # yesterday's losers minus yesterday's winners, equal weight, rebalanced daily
    sig = -R[:-1]
    z = (sig - sig.mean(1, keepdims=True)) / sig.std(1, keepdims=True)
    w = z / np.abs(z).sum(1, keepdims=True)
    pnl = (w * R[1:]).sum(1)
    return 252 * pnl.mean(), np.sqrt(252) * pnl.mean() / pnl.std(ddof=1)

def winsor(R, k=5.0):
    med = np.median(R, axis=1, keepdims=True)
    mad = 1.4826 * np.median(np.abs(R - med), axis=1, keepdims=True)
    return np.clip(R, med - k * mad, med + k * mad)

def flag_bounces(R, thr=0.05):
    # a jump that fully reverses the next day is a likely bad print: set both days to missing
    b = (np.abs(R[:-1]) > thr) & (np.abs(R[1:]) > thr) & (np.sign(R[:-1]) != np.sign(R[1:]))
    out = R.copy(); out[:-1][b] = 0.0; out[1:][b] = 0.0
    return out, b.sum()

print("one-day reversal, Sharpe on the recorded data:")
for name, R in [("clean data (the truth)", true_r), ("with 0.1% bad ticks", rec_r),
                ("bad ticks, winsorised at 5 MAD", winsor(rec_r))]:
    a, s = reversal(R)
    print(f"  {name:32s} return {100*a:6.1f}% a year, Sharpe {s:5.2f}")
fixed, nflag = flag_bounces(rec_r)
a, s = reversal(fixed)
print(f"  {'bad ticks, bounce filter':32s} return {100*a:6.1f}% a year, Sharpe {s:5.2f}   ({nflag} prints flagged, {bad.sum()} were bad)")
'''
CELLS["ar2a"] = r'''import numpy as np
rng = np.random.default_rng(184)
# A cross-sectional signal with a true information coefficient of 0.03 on 500 stocks,
# rebalanced weekly for 10 years. Check the fundamental law: IR ~ IC x sqrt(breadth).
N, T, ic_true = 500, 520, 0.03
def rank(x):
    r = np.empty_like(x); r[np.argsort(x)] = np.arange(len(x)); return (r - r.mean()) / r.std()
ics, pnl = [], []
for t in range(T):
    s = rng.standard_normal(N)
    noise = rng.standard_normal(N)
    z = ic_true * s + np.sqrt(1 - ic_true**2) * noise          # standardised next-week return
    ret = 0.03 * z                                              # 3% weekly residual vol
    ics.append(np.corrcoef(rank(s), rank(ret))[0, 1])          # Spearman rank IC
    w = s / np.abs(s).sum()                                     # signal-weighted, dollar neutral-ish, gross 1
    pnl.append(w @ ret)
ics, pnl = np.array(ics), np.array(pnl)
print(f"mean rank IC            {ics.mean():.4f}   (truth {ic_true}, Spearman runs a touch below Pearson)")
print(f"IC standard deviation    {ics.std(ddof=1):.4f}   (theory 1/sqrt(N) = {1/np.sqrt(N):.4f})")
print(f"ICIR per week            {ics.mean()/ics.std(ddof=1):.3f}")
print(f"t-stat of mean IC        {ics.mean()/ics.std(ddof=1)*np.sqrt(T):.2f}")
ir = pnl.mean() / pnl.std(ddof=1) * np.sqrt(52)
print(f"annual IR of the portfolio {ir:.2f}")
print(f"fundamental law            IC x sqrt(N x 52) = {ic_true*np.sqrt(N*52):.2f}")
for n in [50, 200, 1000, 3000]:
    print(f"  breadth {n:5d} stocks -> predicted IR {ic_true*np.sqrt(n*52):5.2f}")
'''
CELLS["ar2b"] = r'''import numpy as np
rng = np.random.default_rng(185)
# Signal decay. The signal is an AR(1) in time for each stock with persistence rho (weekly),
# and it predicts next week's return with IC 0.04. Measure IC at longer horizons and turnover.
N, T, ic1 = 1000, 600, 0.04
def run(rho):
    s = rng.standard_normal(N); S = []
    for t in range(T):
        s = rho * s + np.sqrt(1 - rho**2) * rng.standard_normal(N); S.append(s)
    S = np.array(S)
    R = ic1 * S + np.sqrt(1 - ic1**2) * rng.standard_normal((T, N))   # R[t] is the return in week t+1
    ic_h = [np.mean([np.corrcoef(S[t], R[t+h])[0, 1] for t in range(0, T - 20, 3)]) for h in range(0, 13)]
    w = S / np.abs(S).sum(1, keepdims=True)
    turnover = np.abs(np.diff(w, axis=0)).sum(1).mean()
    return np.array(ic_h), turnover
for rho in [0.5, 0.8, 0.95]:
    ic_h, to = run(rho)
    hl = np.log(0.5) / np.log(rho)
    print(f"rho {rho:.2f}: half-life {hl:5.1f} weeks, weekly turnover {100*to:5.1f}% of gross"
          f" (theory sqrt(2(1 - rho)) = {100*np.sqrt(2*(1-rho)):5.1f}%)")
    print("   IC at lag 0..8:", " ".join(f"{x:+.3f}" for x in ic_h[:9]))
    print("   theory  ic*rho^h:", " ".join(f"{ic1*rho**h:+.3f}" for h in range(9)))
'''
CELLS["ar2c"] = r'''import numpy as np
# Capacity. Gross alpha a (per year) on a book of size A, traded with annual turnover tau.
# Square-root impact: cost per dollar traded = spread/2 + k * sigma * sqrt(Q / ADV),
# with Q the dollars traded per name per day. Net alpha falls as A grows; dollar profit peaks.
alpha_g   = 0.08        # 8% a year gross on the gross book
tau       = 12.0        # turnover: the book is replaced 12 times a year (about monthly)
n_names   = 400
adv       = 5e6         # average daily dollar volume per name (small and mid caps)
sigma_d   = 0.02        # daily volatility
half_spread = 0.0005    # 5 bp
k         = 1.0         # impact coefficient (order 1 in most studies)
days      = 252
def net_alpha(A):
    traded_per_year = tau * A
    q = traded_per_year / days / n_names            # dollars per name per day, spread evenly
    cost_per_dollar = half_spread + k * sigma_d * np.sqrt(q / adv)
    return alpha_g - tau * cost_per_dollar, cost_per_dollar
print(f"{'book size':>12s} {'trade/ADV':>10s} {'cost per $':>11s} {'net alpha':>10s} {'net $ profit':>14s}")
for A in [10e6, 50e6, 100e6, 250e6, 500e6, 1e9, 2e9, 4e9]:
    na, c = net_alpha(A)
    q = tau * A / days / n_names
    print(f"{A/1e6:10.0f} m {100*q/adv:9.2f}% {1e4*c:8.1f} bp {100*na:9.2f}% {na*A/1e6:11.1f} m")
# Closed form: net(A) = a - tau*h - tau*k*sigma*sqrt(tau*A/(days*n*adv)). Profit A*net(A) peaks
# where d/dA = 0, i.e. at the book size where the impact cost equals 2/3 of (a - tau*h).
c0 = tau * k * sigma_d / np.sqrt(days * n_names * adv / tau)
edge = alpha_g - tau * half_spread
A_star = (2 * edge / (3 * c0))**2
A_zero = (edge / c0)**2
print(f"\nprofit-maximising book  {A_star/1e6:7.0f} m, net alpha there {100*net_alpha(A_star)[0]:.2f}%")
print(f"book where alpha is gone {A_zero/1e6:7.0f} m")
'''
CELLS["ar3a"] = r'''import numpy as np
rng = np.random.default_rng(186)
# Timing. 400 stocks, 6 years of daily data. Each day's close-to-close return has a
# component that the signal computed at that same close partly predicts... because the
# signal uses that close. Trading at the close that produced the signal is impossible.
N, T = 400, 1500
f = rng.standard_normal((T, N))                       # news that arrives during day t
r = 0.015 * (0.25 * f + rng.standard_normal((T, N)))  # day t return reflects it
r[1:] += 0.0006 * f[:-1]                              # and a little drift the next day
signal = f + 2.0 * rng.standard_normal((T, N))         # a noisy read of the same news, known at day t's close
def bt(lag, cost_bp):
    w = signal / np.abs(signal).sum(1, keepdims=True)  # dollar-neutral-ish, gross 1
    w = np.vstack([np.zeros((lag, N)), w[:T-lag]])     # weights decided at t-lag's close earn day t
    gross = (w * r).sum(1)
    turn = np.abs(np.diff(w, axis=0, prepend=0)).sum(1)
    net = gross - turn * cost_bp / 1e4
    sr = lambda x: np.sqrt(252) * x.mean() / x.std(ddof=1)
    return 252 * gross.mean(), sr(gross), 252 * net.mean(), sr(net), turn.mean()
print(f"{'execution':40s} {'gross':>7s} {'SR':>5s} {'net 10bp':>9s} {'SR':>5s} {'daily turnover':>15s}")
for name, lag in [("trade at the signal's own close (wrong)", 0), ("trade at the next close", 1), ("trade two closes later", 2)]:
    g, sg, n, sn, to = bt(lag, 10)
    print(f"{name:40s} {100*g:6.1f}% {sg:5.2f} {100*n:8.1f}% {sn:5.2f} {100*to:13.0f}%")
'''
CELLS["ar3b"] = r'''import numpy as np
rng = np.random.default_rng(187)
# Turnover against cost. A fast signal (weekly half-life) with daily IC 0.02 on 500 stocks.
# Option 1: smooth the signal with an EWMA. Option 2: keep yesterday's weights unless the
# target moves by more than a buffer. Find the setting with the best net Sharpe at each cost.
N, T, ic, rho = 500, 1500, 0.02, 0.9
S = np.empty((T, N)); s = rng.standard_normal(N)
for t in range(T):
    s = rho * s + np.sqrt(1 - rho**2) * rng.standard_normal(N); S[t] = s
R = 0.02 * (ic * S + np.sqrt(1 - ic**2) * rng.standard_normal((T, N)))   # R[t]: return earned by weights set at t
def run(halflife, buffer, cost_bp):
    lam = 0.5 ** (1 / halflife) if halflife > 0 else 0.0
    sm = np.zeros(N); w = np.zeros(N); pnl = []; turn = []
    for t in range(T):
        sm = lam * sm + (1 - lam) * S[t]
        tgt = sm / np.abs(sm).sum()
        new = np.where(np.abs(tgt - w) > buffer / N, tgt, w)
        turn.append(np.abs(new - w).sum()); w = new
        pnl.append(w @ R[t] - turn[-1] * cost_bp / 1e4)
    p = np.array(pnl[50:])
    return np.sqrt(252) * p.mean() / p.std(ddof=1), np.mean(turn[50:])
for cost in [0, 5, 15]:
    print(f"cost {cost:2d} bp per unit traded")
    for hl in [0, 2, 5, 10]:
        row = []
        for buf in [0.0, 0.5, 1.0]:
            sr, to = run(hl, buf, cost)
            row.append(f"SR {sr:5.2f} (turn {100*to:3.0f}%)")
        print(f"   EWMA half-life {hl:2d}d | buffer 0, 0.5, 1.0 x avg weight: " + " | ".join(row))
'''
CELLS["ar3c"] = r'''import numpy as np
rng = np.random.default_rng(188)
# Where does the alpha live? A signal whose predictive power is asymmetric: the worst-ranked
# stocks underperform a lot (crowded, hard to borrow), the best ones outperform a little.
# Shorting costs a borrow fee that is high exactly for those names.
N, T = 1000, 120                                  # stocks, months
s = rng.standard_normal((T, N))
pct = (np.argsort(np.argsort(s, axis=1), axis=1) + 0.5) / N
alpha = np.where(pct < 0.1, -0.010, 0.0) + np.where(pct > 0.9, 0.003, 0.0)   # monthly
r = 0.008 + alpha + 0.10 * rng.standard_normal((T, N))
fee = np.where(pct < 0.1, rng.choice([0.0025, 0.02, 0.10], (T, N), p=[0.6, 0.3, 0.1]), 0.0025) / 12   # annual fee to monthly
mkt = r.mean(1)
long_ = np.where(pct > 0.9, r, np.nan); short_ = np.where(pct < 0.1, r, np.nan)
L = np.nanmean(long_, 1) - mkt; S = mkt - np.nanmean(short_, 1)
S_net = S - np.nanmean(np.where(pct < 0.1, fee, np.nan), 1)
ann = lambda x: 12 * x.mean(); t = lambda x: x.mean() / x.std(ddof=1) * np.sqrt(len(x))
print(f"long leg minus market        {100*ann(L):5.2f}% a year, t = {t(L):5.2f}")
print(f"market minus short leg        {100*ann(S):5.2f}% a year, t = {t(S):5.2f}")
print(f"short leg after borrow fees   {100*ann(S_net):5.2f}% a year, t = {t(S_net):5.2f}")
print(f"long-short, gross             {100*ann(L+S):5.2f}% a year")
print(f"long-short, net of borrow     {100*ann(L+S_net):5.2f}% a year")
print(f"long-only (vs market)         {100*ann(L):5.2f}% a year: most of the paper alpha was in the short leg")
hard = np.where(pct < 0.1, fee * 12 >= 0.02, False)
print(f"share of short names with fee >= 2% a year: {hard.sum()/ (pct < 0.1).sum():.0%}")
'''
CELLS["ar4a"] = r'''import numpy as np
from math import erf, sqrt, log, e
rng = np.random.default_rng(190)
Phi = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
def invPhi(p):                          # bisection is plenty here
    lo, hi = -10.0, 10.0
    for _ in range(80):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if Phi(mid) < p else (lo, mid)
    return (lo + hi) / 2
# Try K strategies that are all pure noise, 5 years of daily returns each, and keep the best.
T, K = 1260, 200
R = 0.01 * rng.standard_normal((T, K))
sr_d = R.mean(0) / R.std(0, ddof=1)                  # daily Sharpe ratios
best = sr_d.argmax(); x = R[:, best]
print(f"best of {K} noise strategies: annual Sharpe {sr_d[best]*np.sqrt(252):.2f}")
# Probabilistic Sharpe ratio against a benchmark SR*, allowing for skew and kurtosis
def psr(x, sr_star):
    sr = x.mean() / x.std(ddof=1)
    z = (x - x.mean()) / x.std(ddof=1); g3 = (z**3).mean(); g4 = (z**4).mean()
    return Phi((sr - sr_star) * sqrt(len(x) - 1) / sqrt(1 - g3 * sr + (g4 - 1) / 4 * sr**2))
print(f"PSR against zero:                 {psr(x, 0.0):.3f}   (looks like a sure thing)")
# Expected maximum Sharpe of K independent noise trials (Bailey and Lopez de Prado)
gamma = 0.5772156649
sr_max = sr_d.std(ddof=1) * ((1 - gamma) * invPhi(1 - 1 / K) + gamma * invPhi(1 - 1 / (K * e)))
print(f"expected best of {K} by luck alone: annual {sr_max*np.sqrt(252):.2f}")
print(f"deflated Sharpe ratio (PSR against that): {psr(x, sr_max):.3f}")
# The same arithmetic on a strategy that does have an edge: true annual Sharpe 1.0
y = 0.01 * (rng.standard_normal(T) + 1.0 / np.sqrt(252) / 1.0)
print(f"real edge, measured annual Sharpe {y.mean()/y.std(ddof=1)*np.sqrt(252):.2f}: "
      f"PSR {psr(y, 0.0):.3f}, DSR if it was the best of {K} {psr(y, sr_max):.3f}")
for k in [1, 10, 100, 1000, 10000]:
    m = 0 if k == 1 else ((1 - gamma) * invPhi(1 - 1 / k) + gamma * invPhi(1 - 1 / (k * e))) / np.sqrt(T) * np.sqrt(252)
    print(f"   trials {k:6d}: luck alone gives a best annual Sharpe of about {m:.2f} over 5 years")
'''
CELLS["ar4b"] = r'''import numpy as np
from itertools import combinations
rng = np.random.default_rng(191)
# Combinatorially symmetric cross-validation. A grid of 100 parameter settings, all noise.
# Split 1000 days into S=16 blocks; every way of picking 8 blocks as in-sample (12,870 ways)
# gives one test: pick the best setting in-sample, see where it ranks out of sample.
def pbo(M, S=16):
    T, N = M.shape; blocks = np.array_split(np.arange(T), S)
    mu = np.array([M[b].sum(0) for b in blocks]); sq = np.array([(M[b]**2).sum(0) for b in blocks]); n = np.array([len(b) for b in blocks])
    logits = []
    for c in combinations(range(S), S // 2):
        i = np.zeros(S, bool); i[list(c)] = True
        def sr(mask):
            m = mu[mask].sum(0) / n[mask].sum(); v = sq[mask].sum(0) / n[mask].sum() - m**2
            return m / np.sqrt(v)
        isr, osr = sr(i), sr(~i)
        rank = (osr < osr[isr.argmax()]).mean() + 0.5 / N     # relative rank of the IS winner out of sample
        logits.append(np.log(rank / (1 - rank)))
    logits = np.array(logits)
    return (logits <= 0).mean(), logits
T, N = 1000, 100
noise = 0.01 * rng.standard_normal((T, N))
p, lg = pbo(noise)
print(f"all noise:           PBO = {p:.2f}  (the in-sample winner lands below the median out of sample half the time)")
edge = noise.copy(); edge[:, :5] += 0.0012        # five settings carry an annual Sharpe near 1.9
p2, lg2 = pbo(edge)
print(f"five real settings:  PBO = {p2:.2f}")
flip = noise.copy(); flip[:500, :10] += 0.003; flip[500:, :10] -= 0.003   # ten settings work, then reverse
p3, lg3 = pbo(flip)
print(f"edge that flips sign halfway: PBO = {p3:.2f}  (worse than a coin: the in-sample winner is usually a loser out of sample)")
print("median logit (above 0 is good):", f"{np.median(lg):.2f}, {np.median(lg2):.2f}, {np.median(lg3):.2f}")
'''
CELLS["ar4c"] = r'''import numpy as np
from math import erf, sqrt
rng = np.random.default_rng(192)
Phi = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
# 300 factor tests: 270 null, 30 real (true monthly t near 3.5 over 20 years). How many survive
# each rule, and how many of the survivors are false?
M, T = 300, 240
true = np.zeros(M, bool); true[:30] = True
mu = np.where(true, 3.5 / np.sqrt(T), 0.0)
x = mu[:, None] + rng.standard_normal((M, T))
t = x.mean(1) / x.std(1, ddof=1) * np.sqrt(T)
p = np.array([2 * (1 - Phi(abs(v))) for v in t])
def bh(p, q, dep=False):                 # Benjamini-Hochberg, or Benjamini-Hochberg-Yekutieli
    m = len(p); c = sum(1 / i for i in range(1, m + 1)) if dep else 1.0
    o = np.argsort(p); ok = p[o] <= q * np.arange(1, m + 1) / (m * c)
    k = np.nonzero(ok)[0].max() + 1 if ok.any() else 0
    out = np.zeros(m, bool); out[o[:k]] = True; return out
def holm(p, a):
    m = len(p); o = np.argsort(p); out = np.zeros(m, bool)
    for j, i in enumerate(o):
        if p[i] <= a / (m - j): out[i] = True
        else: break
    return out
rules = {"t > 1.96 (no correction)": np.abs(t) > 1.96, "t > 3.0 (Harvey, Liu, Zhu)": np.abs(t) > 3.0,
         "Bonferroni 5%": p < 0.05 / M, "Holm 5%": holm(p, 0.05), "BH, FDR 5%": bh(p, 0.05), "BHY, FDR 5%": bh(p, 0.05, True)}
print(f"{'rule':28s} {'kept':>5s} {'real':>5s} {'false':>6s} {'false share':>12s}")
for k, s in rules.items():
    print(f"{k:28s} {s.sum():5d} {(s & true).sum():5d} {(s & ~true).sum():6d} {(s & ~true).sum()/max(s.sum(),1):11.0%}")
# Subperiod stability of one real and one lucky factor
lucky = np.argmax(np.where(true, -9, t))
for name, i in [("a real factor", 0), ("the best null factor", lucky)]:
    halves = [x[i, :120], x[i, 120:]]
    print(f"{name:22s} full t {t[i]:5.2f}; first half t {halves[0].mean()/halves[0].std(ddof=1)*np.sqrt(120):5.2f}, second half t {halves[1].mean()/halves[1].std(ddof=1)*np.sqrt(120):5.2f}")
'''
CELLS["ar5a"] = r'''import numpy as np
rng = np.random.default_rng(193)
# End to end: one-week reversal on a synthetic market with a known edge, built like a real study.
# 600 stocks, 10 years of daily mid prices, a market factor, sector moves, and a small true reversal:
# a share of each stock's idiosyncratic 5-day move comes back over the next 5 days (strength 0.025).
N, T, G = 600, 2520, 12
sector = rng.integers(0, G, N); beta = rng.uniform(0.6, 1.4, N)
m = 0.0003 + 0.010 * rng.standard_normal(T)
s = 0.006 * rng.standard_normal((T, G))
e = 0.018 * rng.standard_normal((T, N))
idio = e.copy()
for t in range(5, T):
    idio[t] -= 0.025 / 5 * e[t-5:t].sum(0)                # the true, small reversal
R = beta * m[:, None] + s[:, sector] + idio
# Signal at close t: minus the 5-day return, with sector average removed (residual reversal)
cum5 = np.vstack([np.zeros((5, N)), np.cumsum(R, 0)[5:] - np.cumsum(R, 0)[:-5]])
res = cum5 - np.array([np.bincount(sector, c, G)[sector] / np.bincount(sector, None, G)[sector] for c in cum5])
z = -(res - res.mean(1, keepdims=True)) / (res.std(1, keepdims=True) + 1e-12)
w = z / np.maximum(np.abs(z).sum(1, keepdims=True), 1e-12) # gross 1, dollar neutral
w = np.vstack([np.zeros((1, N)), w[:-1]])                 # decided at t-1 close, earns day t
gross = (w * R).sum(1)
turn = np.abs(np.diff(w, axis=0, prepend=0)).sum(1)
train, test = slice(250, 1760), slice(1760, T)            # 6 years to build, the last 3 locked away
sr = lambda x: np.sqrt(252) * x.mean() / x.std(ddof=1)
for cost in [0, 2, 5, 10]:
    net = gross - turn * cost / 1e4
    print(f"cost {cost:2d} bp: train SR {sr(net[train]):5.2f}, test SR {sr(net[test]):5.2f}, test return {100*252*net[test].mean():5.1f}% a year")
print(f"average daily turnover {100*turn[250:].mean():.0f}% of gross; break-even cost {1e4*gross[train].mean()/turn[train].mean():.1f} bp")
b = np.polyfit(m[250:], gross[250:], 1)[0]
print(f"market beta of the book {b:.3f} (should be near zero)")
'''
CELLS["ar5b"] = r'''import numpy as np
rng = np.random.default_rng(194)
# Ablation: where did the reversal profit come from? Add bid-ask bounce to closing prints:
# each close is the mid plus or minus a half-spread of 30 bp at random (small, illiquid names). Close-to-close returns
# then mean-revert mechanically, but nobody can trade at the print that caused it.
N, T = 600, 2520
e = 0.018 * rng.standard_normal((T, N))
idio = e.copy()
for t in range(5, T):
    idio[t] -= 0.025 / 5 * e[t-5:t].sum(0)
mid = np.cumsum(idio, 0)                                   # log mid prices (market removed for clarity)
bounce = 0.0030 * rng.choice([-1, 1], (T, N))
close = mid + bounce
def study(px_signal, px_pnl, skip):
    r_sig = np.diff(px_signal, axis=0); r_pnl = np.diff(px_pnl, axis=0)
    c = np.cumsum(r_sig, 0); cum5 = np.vstack([np.zeros((5, N)), c[5:] - c[:-5]])
    z = -(cum5 - cum5.mean(1, keepdims=True)); w = z / np.maximum(np.abs(z).sum(1, keepdims=True), 1e-12)
    w = np.vstack([np.zeros((1 + skip, N)), w[:len(w) - 1 - skip]])
    g = (w * r_pnl).sum(1)[260:]
    return np.sqrt(252) * g.mean() / g.std(ddof=1), 1e4 * 252 * g.mean() / 252
cases = [("closing prints for signal and P&L", close, close, 0),
         ("signal from closes, P&L at mids", close, mid, 0),
         ("signal from closes, skip a day", close, close, 1),
         ("mids for signal and P&L (the true edge)", mid, mid, 0)]
print(f"{'version':42s} {'Sharpe':>7s} {'bp per day':>11s}")
for name, a, b, k in cases:
    s_, bp = study(a, b, k)
    print(f"{name:42s} {s_:7.2f} {bp:10.2f}")
'''
CELLS["ar5c"] = r'''import numpy as np
rng = np.random.default_rng(195)
# A kill switch. Live daily P&L of a strategy with annual Sharpe 1.5 and 16% volatility that
# quietly dies on day 500 (crowding). A one-sided CUSUM on standardised P&L, set from the
# backtest's mean and volatility, sounds when the evidence for "the mean is now zero" piles up.
T, die = 1500, 500
sd = 0.01; mu0 = 1.5 * sd / np.sqrt(252)
def live(dies):
    return sd * rng.standard_normal(T) + np.where((np.arange(T) < die) | (not dies), mu0, 0.0)
def cusum(x, h):
    k = mu0 / (2 * sd)                                     # halfway between the old mean and zero, in sd units
    S = 0.0
    for t, v in enumerate(x):
        S = max(0.0, S + (mu0 - v) / sd - k)
        if S > h: return t
    return None
print(f"daily Sharpe is only {mu0/sd:.3f}: one day of P&L says almost nothing")
for h in [10, 20, 30, 40]:
    fa = np.mean([cusum(live(False), h) is not None for _ in range(400)])
    delays = [cusum(live(True)[die:], h) for _ in range(400)]
    caught = [d for d in delays if d is not None]
    print(f"threshold h={h:2d}: false alarm in 6 healthy years {fa:4.0%}; after death, caught {len(caught)/400:4.0%} of the time, median {np.median(caught):4.0f} days later")
# Compare with a naive rule: stop after a 20% drawdown
fa_dd = []; dl_dd = []
for _ in range(400):
    for dies, store in [(False, fa_dd), (True, dl_dd)]:
        eq = np.cumsum(live(dies)); dd = eq - np.maximum.accumulate(eq)
        hit = np.argmax(dd < -0.20) if (dd < -0.20).any() else None
        store.append(hit)
print(f"naive 20% drawdown stop: false alarm {np.mean([h is not None for h in fa_dd]):.0%}, "
      f"stopped before death {np.mean([h is not None and h < die for h in dl_dd]):.0%}, "
      f"median stop day when it died {np.median([h for h in dl_dd if h is not None and h >= die]):.0f}")
'''
