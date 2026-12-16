CELLS = {}
CELLS["ml1a"] = r'''import numpy as np
# Ridge, lasso and elastic net by coordinate descent, from scratch.
# Objective: (1/2n)||y - Xb||^2 + lam*( alpha*||b||_1 + (1-alpha)/2*||b||_2^2 )
rng = np.random.default_rng(0)
n, p = 200, 8
C = 0.5 ** np.abs(np.subtract.outer(np.arange(p), np.arange(p)))   # AR(1)-style correlation
X = rng.standard_normal((n, p)) @ np.linalg.cholesky(C).T
beta = np.array([1.5, -1.0, 0, 0, 0.5, 0, 0, 0])
y = X @ beta + rng.standard_normal(n)
X = (X - X.mean(0)) / X.std(0); y = y - y.mean()           # standardise, centre: no intercept needed

soft = lambda z, g: np.sign(z) * np.maximum(np.abs(z) - g, 0.0)

def enet_cd(X, y, lam, alpha=1.0, b=None, tol=1e-12, max_iter=5000):
    n, p = X.shape
    b = np.zeros(p) if b is None else b.copy()
    r = y - X @ b                       # keep the residual up to date: each update costs O(n)
    xx = (X ** 2).sum(0) / n
    for it in range(max_iter):
        step = 0.0
        for j in range(p):
            old = b[j]
            rho = X[:, j] @ r / n + xx[j] * old          # correlation of x_j with the partial residual
            b[j] = soft(rho, lam * alpha) / (xx[j] + lam * (1 - alpha))
            if b[j] != old:
                r -= X[:, j] * (b[j] - old); step = max(step, abs(b[j] - old))
        if step < tol: break
    return b, it + 1

# 1. Ridge by coordinate descent equals the closed form (X'X/n + lam I)^-1 X'y/n
lam = 0.3
b_cd, its = enet_cd(X, y, lam, alpha=0.0)
b_cf = np.linalg.solve(X.T @ X / n + lam * np.eye(p), X.T @ y / n)
print(f"ridge, lam={lam}: max |CD - closed form| = {np.abs(b_cd - b_cf).max():.2e}  ({its} sweeps)")

# 2. Lasso: check the KKT conditions |x_j'r/n| <= lam, with equality and matching sign where b_j != 0
lam = 0.1
b_l, its = enet_cd(X, y, lam)
g = X.T @ (y - X @ b_l) / n
print(f"\nlasso, lam={lam}: {its} sweeps, coefficients {np.round(b_l, 3)}")
print("  |x_j'r/n| :", np.round(np.abs(g), 4), " (all <= lam; = lam where b_j != 0)")

# 3. lam_max: the smallest penalty that sets every coefficient to zero
lam_max = np.abs(X.T @ y / n).max()
print(f"\nlam_max = max|x_j'y|/n = {lam_max:.4f};  lasso at 1.001*lam_max -> nonzero: {np.count_nonzero(enet_cd(X, y, 1.001*lam_max)[0])}")

# 4. The path: warm starts from large lam to small
print("\n   lam     nonzero   lasso coefficients")
b = np.zeros(p)
for lam in lam_max * np.array([0.9, 0.5, 0.2, 0.1, 0.03, 0.001]):
    b, _ = enet_cd(X, y, lam, b=b)
    print(f"{lam:7.4f}   {np.count_nonzero(b):>4}      {np.round(b, 2)}")
ols = np.linalg.lstsq(X, y, rcond=None)[0]
print("   OLS               ", np.round(ols, 2))

# 5. Orthonormal design: lasso = soft-threshold of OLS, ridge = OLS shrunk by 1/(1+lam)
Q, _ = np.linalg.qr(rng.standard_normal((n, p))); Q *= np.sqrt(n)      # Q'Q/n = I
yq = Q @ beta + rng.standard_normal(n)
bo = Q.T @ yq / n
print(f"\northonormal X: lasso vs soft(OLS, 0.2): max diff {np.abs(enet_cd(Q, yq, 0.2)[0] - soft(bo, 0.2)).max():.1e};"
      f"  ridge vs OLS/1.2: max diff {np.abs(enet_cd(Q, yq, 0.2, alpha=0)[0] - bo/1.2).max():.1e}")'''
CELLS["ml1b"] = r'''import numpy as np
# Many weak signals: 100 features, each with a tiny true coefficient, together explaining about 5% of the variance.
rng = np.random.default_rng(1)
p, n_test, sigma = 100, 20000, 1.0
tau2 = 0.05 / 0.95 / p                      # prior: beta_j ~ N(0, tau2), so p*tau2/(p*tau2 + 1) = 5%
beta = rng.normal(0, np.sqrt(tau2), p); s2 = beta @ beta          # realised signal variance
Xt = rng.standard_normal((n_test, p)); yt = Xt @ beta + sigma * rng.standard_normal(n_test)
r2 = lambda pred: 1 - np.mean((yt - pred) ** 2) / np.mean((yt - yt.mean()) ** 2)
ridge = lambda X, y, lam: np.linalg.solve(X.T @ X + lam * np.eye(X.shape[1]), X.T @ y)   # penalty lam*||b||^2

def lasso(X, y, lam, iters=500):            # proximal gradient (FISTA) for (1/2n)||y-Xb||^2 + lam*||b||_1: same answer as CD, all numpy
    n, p = X.shape; G = X.T @ X / n; c = X.T @ y / n; L = np.linalg.eigvalsh(G)[-1]
    b = np.zeros(p); z = b.copy(); t = 1.0
    for _ in range(iters):
        w = z + (c - G @ z) / L
        b_new = np.sign(w) * np.maximum(np.abs(w) - lam / L, 0)
        t_new = (1 + np.sqrt(1 + 4 * t * t)) / 2; z = b_new + (t - 1) / t_new * (b_new - b); b, t = b_new, t_new
    return b

print(f"best possible test R^2 (true beta): {r2(Xt @ beta):.4f}\n")
print("    n   OLS (theory)       ridge, Bayes lam   ridge, CV lam      lasso, CV lam (kept)")
for n in [400, 2000]:
    X = rng.standard_normal((n, p)); y = X @ beta + sigma * rng.standard_normal(n)
    folds = np.arange(n) % 5
    cvf = lambda fit, l: np.mean([np.mean((y[folds == k] - X[folds == k] @ fit(X[folds != k], y[folds != k], l)) ** 2) for k in range(5)])
    ols_th = 1 - (1 + p / (n - p - 1)) / (1 + s2)  # E[test MSE] of OLS with Gaussian X is sigma^2 (1 + p/(n-p-1))
    lam_b = sigma ** 2 / tau2                       # ridge = posterior mean under the prior
    grid = np.logspace(1, 5, 17); lam_cv = grid[int(np.argmin([cvf(ridge, l) for l in grid]))]
    lg = np.array([0.0025, 0.005, 0.01, 0.02, 0.04, 0.08, 0.16]); lam_l = lg[int(np.argmin([cvf(lasso, l) for l in lg]))]
    bl = lasso(X, y, lam_l)
    print(f"{n:>5}  {r2(Xt @ ridge(X, y, 0)):7.4f} ({ols_th:7.4f})   {r2(Xt @ ridge(X, y, lam_b)):7.4f} ({lam_b:,.0f})   "
          f"{r2(Xt @ ridge(X, y, lam_cv)):7.4f} ({lam_cv:,.0f})   {r2(Xt @ bl):7.4f} ({lam_l}, {np.count_nonzero(bl)})")
    print(f"       sign of beta_j right: OLS {np.mean(np.sign(ridge(X, y, 0)) == np.sign(beta)):.0%}, "
          f"ridge {np.mean(np.sign(ridge(X, y, lam_b)) == np.sign(beta)):.0%}")'''
CELLS["ml1c"] = r'''import numpy as np
# Ridge as shrinkage along principal components, and its effective degrees of freedom.
rng = np.random.default_rng(2)
n, p = 300, 6
F = rng.standard_normal((n, 1))
X = 0.9 * F + 0.45 * rng.standard_normal((n, p))       # six features driven by one factor: highly collinear
X -= X.mean(0)
y = X @ np.array([0.3, 0.1, 0.0, 0.2, -0.1, 0.0]) + rng.standard_normal(n); y -= y.mean()
U, d, Vt = np.linalg.svd(X, full_matrices=False)
print("singular values d_j:", np.round(d, 1))
for lam in [0.0, 10.0, 100.0, 1000.0]:
    shrink = d ** 2 / (d ** 2 + lam)                    # ridge multiplies the j-th PC fit by d^2/(d^2+lam)
    H = X @ np.linalg.solve(X.T @ X + lam * np.eye(p), X.T)
    b = np.linalg.solve(X.T @ X + lam * np.eye(p), X.T @ y)
    print(f"lam={lam:>6.0f}: shrink factors {np.round(shrink, 3)}  df = sum = {shrink.sum():.3f}  trace(H) = {np.trace(H):.3f}  |b| = {np.linalg.norm(b):.3f}")

# Bootstrap the coefficients: collinearity makes OLS unstable, ridge stable
B = 500; o = np.empty((B, p)); r = np.empty((B, p))
for k in range(B):
    i = rng.integers(0, n, n)
    o[k] = np.linalg.lstsq(X[i], y[i], rcond=None)[0]
    r[k] = np.linalg.solve(X[i].T @ X[i] + 100 * np.eye(p), X[i].T @ y[i])
print("\nbootstrap sd of coefficients  OLS  :", np.round(o.std(0), 3))
print("                               ridge:", np.round(r.std(0), 3), "(lam = 100)")'''

CELLS["ml2a"] = r'''import numpy as np
# A CART regression tree from scratch, then bagging and a random forest with out-of-bag error.
rng = np.random.default_rng(3)
def make(n):
    X = rng.uniform(-1, 1, (n, 5))
    f = np.sin(3 * X[:, 0]) + 0.8 * (X[:, 1] > 0) * X[:, 2] + 0.5 * X[:, 3] ** 2   # X[:,4] is noise
    return X, f + 0.5 * rng.standard_normal(n), f
X, y, _ = make(1000); Xt, yt, ft = make(5000)

def best_split(X, y, feats, min_leaf):
    best = (np.inf, None, None); n = len(y)
    for j in feats:
        o = np.argsort(X[:, j]); xs, ys = X[o, j], y[o]
        cs, cs2 = np.cumsum(ys), np.cumsum(ys ** 2)
        k = np.arange(min_leaf, n - min_leaf + 1)            # left child gets the first k rows
        if len(k) == 0: continue
        sl = cs[k - 1]; sr = cs[-1] - sl
        sse = (cs2[-1] - sl ** 2 / k - sr ** 2 / (n - k))   # SSE(left) + SSE(right)
        ok = xs[k - 1] < xs[np.minimum(k, n - 1)]            # can't split between equal values
        if not ok.any(): continue
        sse = np.where(ok, sse, np.inf); i = int(np.argmin(sse))
        if sse[i] < best[0]: best = (sse[i], j, 0.5 * (xs[k[i] - 1] + xs[k[i]]))
    return best

def grow(X, y, depth, min_leaf=5, mtry=None):
    if depth == 0 or len(y) < 2 * min_leaf: return y.mean()
    feats = rng.choice(X.shape[1], mtry, replace=False) if mtry else range(X.shape[1])
    sse, j, t = best_split(X, y, feats, min_leaf)
    if j is None: return y.mean()
    m = X[:, j] <= t
    return (j, t, grow(X[m], y[m], depth - 1, min_leaf, mtry), grow(X[~m], y[~m], depth - 1, min_leaf, mtry))

def predict(node, X):
    if not isinstance(node, tuple): return np.full(len(X), node)
    j, t, l, r = node; m = X[:, j] <= t; out = np.empty(len(X))
    out[m] = predict(l, X[m]); out[~m] = predict(r, X[~m]); return out

mse = lambda a, b: np.mean((a - b) ** 2)
print(f"noise variance (the floor): {0.25:.3f}")
for d in [2, 4, 6, 10]:
    tr = grow(X, y, d)
    print(f"single tree depth {d:>2}: train MSE {mse(predict(tr, X), y):.3f}   test MSE {mse(predict(tr, Xt), yt):.3f}")

def forest(B, mtry):
    P = np.zeros(len(Xt)); oob_sum = np.zeros(len(y)); oob_n = np.zeros(len(y)); preds = []
    for b in range(B):
        i = rng.integers(0, len(y), len(y)); out = np.setdiff1d(np.arange(len(y)), i)
        tr = grow(X[i], y[i], 10, 5, mtry)
        pt = predict(tr, Xt); P += pt; preds.append(pt)
        oob_sum[out] += predict(tr, X[out]); oob_n[out] += 1
    m = oob_n > 0
    rho = np.mean(np.corrcoef(np.array(preds) - ft)[np.triu_indices(B, 1)])
    return P / B, mse(oob_sum[m] / oob_n[m], y[m]), rho
for name, mtry in [("bagging (all 5 features)", None), ("random forest (mtry = 2)", 2)]:
    P, oob, rho = forest(40, mtry)
    print(f"{name}: test MSE {mse(P, yt):.3f}   out-of-bag MSE {oob:.3f}   avg correlation of tree errors {rho:.2f}")'''
CELLS["ml2b"] = r'''import numpy as np
# Gradient boosting from scratch: depth-2 regression trees fitted to residuals (the negative gradient of squared loss).
rng = np.random.default_rng(4)
def make(n):
    X = rng.uniform(-1, 1, (n, 5))
    f = np.sin(3 * X[:, 0]) + 0.8 * (X[:, 1] > 0) * X[:, 2] + 0.5 * X[:, 3] ** 2
    return X, f + 0.5 * rng.standard_normal(n)
X, y = make(1000); Xv, yv = make(1000); Xt, yt = make(5000)

def stump_tree(X, g, depth, min_leaf=10):
    # least-squares tree of given depth on targets g; returns a function
    if depth == 0 or len(g) < 2 * min_leaf: v = g.mean(); return lambda Z: np.full(len(Z), v)
    best = (np.inf, 0, 0.0); n = len(g)
    for j in range(X.shape[1]):
        o = np.argsort(X[:, j]); xs, gs = X[o, j], g[o]; cs = np.cumsum(gs)
        k = np.arange(min_leaf, n - min_leaf + 1); sl = cs[k - 1]
        gain = sl ** 2 / k + (cs[-1] - sl) ** 2 / (n - k)      # maximising this minimises SSE
        i = int(np.argmax(gain))
        if -gain[i] < best[0]: best = (-gain[i], j, 0.5 * (xs[k[i] - 1] + xs[min(k[i], n - 1)]))
    _, j, t = best; m = X[:, j] <= t
    L, Rr = stump_tree(X[m], g[m], depth - 1, min_leaf), stump_tree(X[~m], g[~m], depth - 1, min_leaf)
    def f(Z):
        out = np.empty(len(Z)); mm = Z[:, j] <= t
        out[mm] = L(Z[mm]); out[~mm] = Rr(Z[~mm]); return out
    return f

def boost(eta, rounds, depth=2):
    F, Fv, Ft = np.full(len(y), y.mean()), np.full(len(yv), y.mean()), np.full(len(yt), y.mean())
    hist = []
    for m in range(1, rounds + 1):
        g = y - F                                   # -dL/dF for L = (y - F)^2 / 2
        h = stump_tree(X, g, depth)
        F += eta * h(X); Fv += eta * h(Xv); Ft += eta * h(Xt)
        hist.append((m, np.mean((y - F) ** 2), np.mean((yv - Fv) ** 2), np.mean((yt - Ft) ** 2)))
    return np.array(hist)

for eta in [1.0, 0.1]:
    H = boost(eta, 400)
    print(f"learning rate {eta}:")
    for m in [1, 10, 50, 100, 200, 400]:
        print(f"   round {m:>3}: train MSE {H[m-1,1]:.3f}   validation {H[m-1,2]:.3f}   test {H[m-1,3]:.3f}")
    b = int(np.argmin(H[:, 2]))
    print(f"   early stopping on validation picks round {b+1}: test MSE {H[b,3]:.3f}   (noise floor 0.250)")'''

CELLS["ml3a"] = r'''import numpy as np
# Purged k-fold with an embargo, and how much overlapping labels leak under shuffled k-fold.
rng = np.random.default_rng(5)
T, K = 1000, 5

def ar1(phi):                                           # slow-moving features that predict nothing
    x = np.zeros(T); e = rng.standard_normal(T)
    for t in range(1, T): x[t] = phi * x[t - 1] + e[t]
    return (x - x.mean()) / x.std()

def knn_predict(Xtr, ytr, Xte, k=5):
    d = ((Xte[:, None, :] - Xtr[None, :, :]) ** 2).sum(-1)
    return ytr[np.argpartition(d, k, axis=1)[:, :k]].mean(1)

def splits(scheme, h, embargo=0.01):
    idx = np.arange(T); emb = int(embargo * T)
    if scheme == "shuffled":
        f = rng.permutation(T) % K
        for k in range(K): yield idx[f != k], idx[f == k]
        return
    for k in range(K):
        lo, hi = k * T // K, (k + 1) * T // K                 # contiguous test block [lo, hi)
        train = (idx < lo) | (idx >= hi)
        if scheme == "purged":
            # label of row t uses returns t+1..t+h. Purge training rows whose label window overlaps the
            # test labels' windows (lo+1 .. hi-1+h), then embargo emb rows after the test block.
            train &= (idx + h < lo + 1) | (idx > hi - 1 + h)
            train &= ~((idx >= hi) & (idx < hi + h + emb))
        yield idx[train], idx[lo:hi]

reps = 10
print(" h    shuffled k-fold     contiguous      purged + embargo    (mean IC over 10 datasets +/- s.e.; truth is 0)")
for h in [1, 5, 20]:
    res = {s: [] for s in ["shuffled", "contiguous", "purged"]}
    for _ in range(reps):
        ret = 0.01 * rng.standard_normal(T + h + 1)           # returns are pure noise
        F = np.column_stack([ar1(0.98) for _ in range(3)])
        y = np.array([ret[t + 1:t + 1 + h].sum() for t in range(T)])   # h-day forward return: labels overlap
        for s in res:
            res[s].append(np.mean([np.corrcoef(knn_predict(F[tr], y[tr], F[te]), y[te])[0, 1] for tr, te in splits(s, h)]))
    print(f"{h:>2}  " + "  ".join(f"{np.mean(v):>8.3f} +/- {np.std(v)/np.sqrt(reps):.3f}" for v in res.values()))

h = 20; tr, te = list(splits("purged", h))[2]
print(f"\nh = {h}, middle fold: test rows {len(te)}, training rows kept {len(tr)}, removed {T - len(te) - len(tr)} (h - 1 on the left, h + an embargo of {int(0.01*T)} on the right)")'''
CELLS["ml3b"] = r'''import numpy as np
from itertools import combinations
# Combinatorial purged CV: N groups, k test groups per split -> C(N,k) splits and k*C(N,k)/N backtest paths.
N, k = 6, 2
spl = list(combinations(range(N), k))
paths = k * len(spl) // N
print(f"N = {N}, k = {k}: {len(spl)} train/test splits, each group tested {len(spl)*k//N} times -> {paths} full backtest paths")

# Assemble paths: for each group g, list the splits that test it; path j takes the j-th of those.
use = {g: [s for s in range(len(spl)) if g in spl[s]] for g in range(N)}
for j in range(paths):
    print(f"   path {j+1}: groups 0..{N-1} predicted by splits {[use[g][j] for g in range(N)]}")

# Use it: pick the best of 20 worthless rules on each training set, record its out-of-sample returns.
rng = np.random.default_rng(6)
T, M = 1500, 20
R = 0.01 * rng.standard_normal((T, M))                 # 20 strategies, true Sharpe 0
grp = np.arange(T) * N // T
sh = lambda x: x.mean() / x.std() * np.sqrt(252)
oos = np.zeros((paths, T)); is_best = []
for s, test_groups in enumerate(spl):
    tr = ~np.isin(grp, test_groups)                    # (no label overlap here, so no purge needed)
    sr_is = R[tr].mean(0) / R[tr].std(0) * np.sqrt(252); best = int(np.argmax(sr_is)); is_best.append(sr_is[best])
    for g in test_groups:
        j = use[g].index(s); oos[j, grp == g] = R[grp == g, best]
print(f"\nin-sample Sharpe of the selected rule: mean {np.mean(is_best):.2f} over {len(spl)} splits")
print("out-of-sample Sharpe on each CPCV path:", np.round([sh(p) for p in oos], 2))
print(f"mean {np.mean([sh(p) for p in oos]):.2f}, sd {np.std([sh(p) for p in oos]):.2f}   (one dataset; one walk-forward path would give a single number like these)")

def run():
    R = 0.01 * rng.standard_normal((T, M)); isb, pm = [], []
    oos = np.zeros((paths, T))
    for s, test_groups in enumerate(spl):
        tr = ~np.isin(grp, test_groups)
        a = R[tr].mean(0) / R[tr].std(0) * np.sqrt(252); best = int(np.argmax(a)); isb.append(a[best])
        for g in test_groups: oos[use[g].index(s), grp == g] = R[grp == g, best]
    return np.mean(isb), np.mean([sh(p) for p in oos])
res = np.array([run() for _ in range(200)])
print(f"over 200 datasets: in-sample Sharpe of the winner {res[:,0].mean():.2f}, mean CPCV out-of-sample Sharpe {res[:,1].mean():.3f} +/- {res[:,1].std()/np.sqrt(200):.3f}")'''

CELLS["ml4a"] = r'''import numpy as np
# Triple-barrier labels: +1 if the upper barrier is hit first, -1 for the lower, 0 if time runs out.
rng = np.random.default_rng(7)

def triple_barrier(logp, t0s, up, dn, h):
    out = []
    for t0 in t0s:
        path = logp[t0 + 1:t0 + 1 + h] - logp[t0]
        hu = np.flatnonzero(path >= up[t0]); hd = np.flatnonzero(path <= -dn[t0])
        tu = hu[0] if len(hu) else h; td = hd[0] if len(hd) else h
        if tu == h and td == h: out.append((0, h, path[-1]))
        elif tu < td: out.append((1, tu + 1, path[tu]))
        else: out.append((-1, td + 1, path[td]))
    return np.array(out)

# 1. Constant volatility, no drift, barriers at +/- m daily sds, vertical barrier at h days
sig, m, h, T = 0.01, 3.0, 10, 200_000
logp = np.concatenate([[0], np.cumsum(sig * rng.standard_normal(T))])
lab = triple_barrier(logp, np.arange(0, T - h, 5), np.full(T, m * sig), np.full(T, m * sig), h)
def p_stay(a, t, terms=50):        # Brownian motion started in the middle of (-a, a), unit variance per day
    n = np.arange(terms)
    return 4 / np.pi * np.sum((-1) ** n / (2 * n + 1) * np.exp(-(2 * n + 1) ** 2 * np.pi ** 2 * t / (8 * a ** 2)))
print(f"share labelled 0 (time ran out): {np.mean(lab[:,0]==0):.3f}")
print(f"   continuous-time theory, barrier {m}: {p_stay(m, h):.3f}   with the discrete-monitoring shift {m}+0.5826: {p_stay(m + 0.5826, h):.3f}")
print(f"share +1: {np.mean(lab[:,0]==1):.3f}   share -1: {np.mean(lab[:,0]==-1):.3f}   (symmetric, no drift: equal)")
print(f"average holding period: {lab[:,1].mean():.2f} days (of at most {h})")

# 2. Realistic: volatility regimes, barriers scaled by an EWMA volatility estimate known at t0
T = 3000
vol = np.where((np.arange(T) // 250) % 2 == 0, 0.007, 0.02)         # calm year, stormy year, ...
r = vol * rng.standard_normal(T); logp = np.concatenate([[0], np.cumsum(r)])
ew = np.zeros(T); ew[0] = 0.01 ** 2
for t in range(1, T): ew[t] = 0.94 * ew[t - 1] + 0.06 * r[t - 1] ** 2   # uses returns up to t-1 only
sd = np.sqrt(ew)
t0s = np.arange(50, T - h)
for name, bar in [("fixed 3% barriers      ", np.full(T, 0.03)), ("EWMA vol x sqrt(h) each", sd * np.sqrt(h))]:
    L = triple_barrier(logp, t0s, bar, bar, h)
    calm = vol[t0s] < 0.01
    print(f"{name}: share 0-labels in calm years {np.mean(L[calm,0]==0):.2f}, in stormy years {np.mean(L[~calm,0]==0):.2f}")'''
CELLS["ml4b"] = r'''import numpy as np
# Overlapping labels: concurrency, average uniqueness, sample weights and the sequential bootstrap.
rng = np.random.default_rng(8)
T, n = 400, 120
t0 = np.sort(rng.choice(T - 20, n, replace=False))
t1 = t0 + rng.integers(1, 20, n)                              # label i spans the days [t0_i, t1_i]
I = np.zeros((T, n), bool)
for i in range(n): I[t0[i]:t1[i] + 1, i] = True               # indicator matrix: day t is in label i
c = I.sum(1)                                                  # concurrency: labels alive on day t
u = (I / np.maximum(c, 1)[:, None]).sum(0) / I.sum(0)          # average uniqueness of each label
print(f"mean concurrency on covered days {c[c>0].mean():.2f}; average uniqueness {u.mean():.3f}")
print(f"'effective' number of independent labels sum(u) = {u.sum():.1f} out of {n}")
print(f"uniqueness of the 5 most and least crowded labels: {np.round(np.sort(u)[:5],2)} ... {np.round(np.sort(u)[-5:],2)}")

def avg_uniq(sample):                                         # average uniqueness of a bootstrap draw
    cc = I[:, sample].sum(1)
    return np.mean([(1 / cc[I[:, i]]).mean() for i in sample])

def seq_bootstrap(size):
    cc = np.zeros(T); out = []
    span = I.sum(0)
    for _ in range(size):
        uu = (I.T @ (1 / (cc + 1))) / span                    # uniqueness of each candidate if drawn next
        p = uu / uu.sum(); i = rng.choice(n, p=p); out.append(i); cc += I[:, i]
    return out
std = [avg_uniq(rng.integers(0, n, n)) for _ in range(30)]
seq = [avg_uniq(seq_bootstrap(n)) for _ in range(30)]
print(f"\naverage uniqueness of a draw: standard bootstrap {np.mean(std):.3f}, sequential bootstrap {np.mean(seq):.3f}")

# Weights: uniqueness times |return attributed to the label| (Lopez de Prado, ch. 4), normalised to sum to n
ret = 0.01 * rng.standard_normal(T)
w = np.array([abs((ret[t0[i]:t1[i] + 1] / c[t0[i]:t1[i] + 1]).sum()) for i in range(n)])
w *= n / w.sum()
print(f"return-attribution weights: min {w.min():.2f}, median {np.median(w):.2f}, max {w.max():.2f} (sum = {w.sum():.0f})")'''
CELLS["ml4c"] = r'''import numpy as np
# What is "55% accuracy" worth, and meta-labelling: a second model decides when to act on the first.
p = np.array([0.51, 0.52, 0.55, 0.60])
sr_bet = (2 * p - 1) / (2 * np.sqrt(p * (1 - p)))               # symmetric +1/-1 payoffs
for pi, s in zip(p, sr_bet):
    print(f"hit rate {pi:.2f}: Sharpe per bet {s:.3f}  -> annualised, 1 bet a day {s*np.sqrt(252):.2f}; 10 independent bets a day {s*np.sqrt(2520):.2f}")
pw, pl = 0.5, -1.0                                              # win +0.5, lose -1: break-even hit rate 2/3
print(f"payoffs +0.5/-1: break-even precision {-pl/(pw-pl):.3f}; at 0.70 the Sharpe per bet is "
      f"{((pw-pl)*0.7+pl)/((pw-pl)*np.sqrt(0.7*0.3)):.3f}")

# Meta-labelling. The primary rule (sign of 20-day momentum) only works when a noisy state variable z is high.
rng = np.random.default_rng(9)
T = 6000
z = np.zeros(T)
for t in range(1, T): z[t] = 0.97 * z[t - 1] + 0.25 * rng.standard_normal()
r = np.zeros(T); mom = np.zeros(T)
for t in range(20, T):
    mom[t] = r[t - 20:t].sum()
    r[t] = 0.002 * np.sign(mom[t]) * (z[t] > 0.3) + 0.01 * rng.standard_normal()
side = np.sign(mom[20:]); out = side * r[20:]; zz = z[20:]
label = (out > 0).astype(float)                               # meta-label: did the primary bet make money?
feat = np.column_stack([np.ones_like(zz), zz + 0.3 * rng.standard_normal(len(zz)), np.abs(mom[20:])])
half = len(out) // 2
def logit_newton(X, y, iters=25):
    b = np.zeros(X.shape[1])
    for _ in range(iters):
        q = 1 / (1 + np.exp(-X @ b)); W = q * (1 - q)
        b += np.linalg.solve(X.T @ (X * W[:, None]) + 1e-6 * np.eye(X.shape[1]), X.T @ (y - q))
    return b
b = logit_newton(feat[:half], label[:half])
q = 1 / (1 + np.exp(-feat[half:] @ b)); act = q > 0.5
o, l = out[half:], label[half:]
sr = lambda x: x.mean() / x.std() * np.sqrt(252)
prec_all, prec_meta = l.mean(), l[act].mean()
rec = (act & (l == 1)).sum() / (l == 1).sum()
print(f"\ntest half: primary rule alone   precision {prec_all:.3f}, Sharpe {sr(o):.2f}, trades {len(o)}")
print(f"           with meta-label filter precision {prec_meta:.3f}, recall {rec:.2f}, F1 {2*prec_meta*rec/(prec_meta+rec):.2f}, "
      f"Sharpe {sr(np.where(act, o, 0.0)):.2f}, trades {act.sum()}")
print(f"           sizing by q (bet 2q - 1 when q > 0.5): Sharpe {sr(np.where(act, (2*q-1)*o, 0.0)):.2f}")'''

CELLS["ml5a"] = r'''import numpy as np
# Permutation importance and the substitution effect: two near-copies share the credit.
rng = np.random.default_rng(10)
n, rho = 4000, 0.95
x1 = rng.standard_normal(n); x2 = rho * x1 + np.sqrt(1 - rho ** 2) * rng.standard_normal(n)
x3 = rng.standard_normal(n); x4 = rng.standard_normal(n)              # x4 is pure noise
X = np.column_stack([x1, x2, x3, x4]); y = x1 + 0.5 * x3 + rng.standard_normal(n)
tr, te = slice(0, n // 2), slice(n // 2, n)
ridge = lambda X, y, lam: np.linalg.solve(X.T @ X + lam * np.eye(X.shape[1]), X.T @ y)
mse = lambda b, X, y: np.mean((y - X @ b) ** 2)

for lam in [0.0, 500.0]:
    b = ridge(X[tr], y[tr], lam); base = mse(b, X[te], y[te])
    imp = np.zeros(4); clus = 0.0
    for _ in range(20):                                        # average over 20 shuffles to cut the noise
        for j in range(4):
            Xp = X[te].copy(); Xp[:, j] = rng.permutation(Xp[:, j]); imp[j] += (mse(b, Xp, y[te]) - base) / 20
        Xp = X[te].copy(); pi = rng.permutation(n // 2); Xp[:, :2] = Xp[pi][:, :2]   # shuffle x1, x2 together
        clus += (mse(b, Xp, y[te]) - base) / 20
    print(f"lam = {lam:>4.0f}: coefficients {np.round(b, 2)}")
    e = y[te] - X[te] @ b; Xc = X[te] - X[te].mean(0); ec = e - e.mean()
    th = 2 * b ** 2 * X[te].var(0) + 2 * b * (Xc.T @ ec) / len(e)       # 2 b_j^2 Var(x_j) + 2 b_j Cov(e, x_j)
    gx = Xc[:, :2] @ b[:2]
    print(f"   permutation importance {np.round(imp, 3)}   theory {np.round(th, 3)}")
    print(f"   clustered importance of (x1, x2): {clus:.3f}   theory 2 Var(g) + 2 Cov(e, g), g = b1 x1 + b2 x2: {2*np.var(gx) + 2*np.mean(gx*ec):.3f}")

# Drop-column importance: refit without the feature. x2 stands in for x1, so dropping x1 costs only (1 - rho^2).
full = mse(ridge(X[tr], y[tr], 0), X[te], y[te])
for j in range(4):
    keep = [k for k in range(4) if k != j]
    print(f"drop x{j+1}: test MSE rises by {mse(ridge(X[tr][:, keep], y[tr], 0), X[te][:, keep], y[te]) - full:.3f}", end="")
    print(f"   (theory for x1: 1 - rho^2 = {1 - rho**2:.4f})" if j == 0 else "")

# Unstable credit: bootstrap the OLS split between x1 and x2
bs = np.array([ridge(X[i], y[i], 0)[:2] for i in [rng.integers(0, n // 2, n // 2) for _ in range(200)]])
print(f"\nbootstrap OLS: b1 ranges {bs[:,0].min():.2f} to {bs[:,0].max():.2f}, b2 {bs[:,1].min():.2f} to {bs[:,1].max():.2f}; b1 + b2 sd {np.std(bs.sum(1)):.3f}")'''
CELLS["ml5b"] = r'''import numpy as np
from itertools import combinations
from math import factorial
# Exact Shapley values (interventional, with a background sample) for a small model, by enumerating coalitions.
rng = np.random.default_rng(11)
p = 4
f = lambda X: 2 * X[:, 0] + 1.0 * X[:, 1] + 1.5 * X[:, 0] * X[:, 2]      # x4 is unused by the model
bg = rng.standard_normal((2000, p)) + np.array([0.5, 0.0, 1.0, 0.0])     # background data, E[x] = (0.5, 0, 1, 0)

def v(x, S):                    # value of coalition S: average model output with x_S fixed, the rest from the background
    Z = bg.copy(); Z[:, list(S)] = x[list(S)]
    return f(Z).mean()

def shapley(x):
    phi = np.zeros(p)
    for j in range(p):
        others = [k for k in range(p) if k != j]
        for s in range(p):
            for S in combinations(others, s):
                w = factorial(s) * factorial(p - s - 1) / factorial(p)
                phi[j] += w * (v(x, S + (j,)) - v(x, S))
    return phi

x = np.array([1.0, -2.0, 2.0, 3.0])
phi = shapley(x); base = f(bg).mean()
print("x =", x, f"  f(x) = {f(x[None])[0]:.3f}   E f = {base:.3f}")
print("Shapley values:", np.round(phi, 3))
print(f"efficiency: sum = {phi.sum():.3f} = f(x) - E f = {f(x[None])[0] - base:.3f}")
m = bg.mean(0)
print(f"linear part of x2: b2*(x2 - E x2) = {1.0 * (x[1] - m[1]):.3f};  unused x4 gets {phi[3]:.3f}")
# the interaction 1.5*x1*x3 is shared between x1 and x3
print(f"x1 gets 2*(x1 - E x1) = {2*(x[0]-m[0]):.3f} plus its share of the interaction: {phi[0] - 2*(x[0]-m[0]):.3f}; x3 gets {phi[2]:.3f}")

# Global importance = mean |SHAP| over many points; it explains the MODEL, not the world.
pts = rng.standard_normal((200, p)) + np.array([0.5, 0.0, 1.0, 0.0])
S = np.array([shapley(z) for z in pts[:60]])
print("\nmean |SHAP| over 60 points:", np.round(np.abs(S).mean(0), 3))'''

CELLS["ml6a"] = r'''import numpy as np
# A one-hidden-layer MLP with backprop written by hand, a gradient check, and overfitting on weak signals.
rng = np.random.default_rng(12)
def init(d, hdim):
    return {"W1": rng.standard_normal((d, hdim)) / np.sqrt(d), "b1": np.zeros(hdim),
            "W2": rng.standard_normal((hdim, 1)) / np.sqrt(hdim), "b2": np.zeros(1)}
def forward(P, X):
    a = X @ P["W1"] + P["b1"]; h = np.tanh(a); out = (h @ P["W2"] + P["b2"]).ravel()
    return out, (X, h)
def loss_grad(P, X, y):
    out, (X, h) = forward(P, X); n = len(y); e = out - y
    L = 0.5 * np.mean(e ** 2)
    d_out = (e / n)[:, None]                         # dL/d out
    g = {"W2": h.T @ d_out, "b2": d_out.sum(0)}
    d_a = (d_out @ P["W2"].T) * (1 - h ** 2)          # chain rule through tanh
    g["W1"] = X.T @ d_a; g["b1"] = d_a.sum(0)
    return L, g

# 1. Gradient check against central finite differences
X = rng.standard_normal((50, 3)); y = rng.standard_normal(50); P = init(3, 8)
_, g = loss_grad(P, X, y); worst = 0
for k in P:
    for idx in np.ndindex(P[k].shape):
        old = P[k][idx]; eps = 1e-6
        P[k][idx] = old + eps; Lp, _ = loss_grad(P, X, y); P[k][idx] = old - eps; Lm, _ = loss_grad(P, X, y); P[k][idx] = old
        num = (Lp - Lm) / (2 * eps); worst = max(worst, abs(num - g[k][idx]) / max(1e-12, abs(num) + abs(g[k][idx])))
print(f"gradient check: worst relative error {worst:.1e}")

def train(X, y, Xt, yt, hdim, epochs, lr=0.05):
    P = init(X.shape[1], hdim); m = {k: 0 * v for k, v in P.items()}; s = {k: 0 * v for k, v in P.items()}; log = []
    for ep in range(1, epochs + 1):                   # full-batch Adam
        L, g = loss_grad(P, X, y)
        for k in P:
            m[k] = 0.9 * m[k] + 0.1 * g[k]; s[k] = 0.999 * s[k] + 0.001 * g[k] ** 2
            P[k] -= lr * (m[k] / (1 - 0.9 ** ep)) / (np.sqrt(s[k] / (1 - 0.999 ** ep)) + 1e-8)
        if ep in (10, 100, 500, 2000): log.append((ep, L, 0.5 * np.mean((forward(P, Xt)[0] - yt) ** 2)))
    return log

# 2. A strong nonlinear signal: the net learns it
f = lambda X: np.sin(2 * X[:, 0]) * X[:, 1]
X = rng.uniform(-2, 2, (500, 5)); Xt = rng.uniform(-2, 2, (5000, 5))
y = f(X) + 0.3 * rng.standard_normal(500); yt = f(Xt) + 0.3 * rng.standard_normal(5000)
print("\nstrong signal (noise loss floor 0.045):")
for ep, L, Lt in train(X, y, Xt, yt, 32, 2000): print(f"   epoch {ep:>4}: train loss {L:.3f}   test loss {Lt:.3f}")

# 3. A weak signal (R^2 about 2%): the same net memorises noise
y = 0.15 * f(X) + rng.standard_normal(500); yt = 0.15 * f(Xt) + rng.standard_normal(5000)
print(f"weak signal (best possible test loss {0.5*np.mean((yt - 0.15*f(Xt))**2):.3f}, predicting 0 gives {0.5*np.mean(yt**2):.3f}):")
for ep, L, Lt in train(X, y, Xt, yt, 32, 2000): print(f"   epoch {ep:>4}: train loss {L:.3f}   test loss {Lt:.3f}")'''
CELLS["ml6b"] = r'''import numpy as np
from itertools import combinations
# Probability of backtest overfitting (PBO) by combinatorially symmetric cross-validation (CSCV).
rng = np.random.default_rng(13)
T, M, S = 2000, 100, 16                        # 2000 days, 100 strategy configurations, 16 blocks
def pbo(R):
    blk = np.array_split(np.arange(T), S)
    s1 = np.array([R[b].sum(0) for b in blk]); s2 = np.array([(R[b] ** 2).sum(0) for b in blk]); nb = np.array([len(b) for b in blk])
    logits, is_sr, oos_sr = [], [], []
    for J in combinations(range(S), S // 2):
        J = np.array(J); Jc = np.setdiff1d(np.arange(S), J)
        def sharpe(K):
            nn = nb[K].sum(); m = s1[K].sum(0) / nn; v = s2[K].sum(0) / nn - m ** 2
            return m / np.sqrt(v) * np.sqrt(252)
        a, b = sharpe(J), sharpe(Jc); best = int(np.argmax(a))
        w = (np.sum(b < b[best]) + 1) / (M + 1)                 # relative OOS rank of the IS winner, in (0, 1)
        logits.append(np.log(w / (1 - w))); is_sr.append(a[best]); oos_sr.append(b[best])
    logits = np.array(logits)
    slope = np.polyfit(is_sr, oos_sr, 1)[0]
    return np.mean(logits <= 0), len(logits), np.mean(is_sr), np.mean(oos_sr), slope

R = 0.01 * rng.standard_normal((T, M))                         # all configurations worthless
P, n, a, b, sl = pbo(R)
print(f"{n} combinations of {S} blocks")
print(f"all noise:        PBO {P:.2f}   IS Sharpe of winner {a:.2f}   its OOS Sharpe {b:.2f}   OOS-on-IS slope {sl:.2f}")
R2 = R.copy(); R2[:, :5] += 0.01 * 1.5 / np.sqrt(252)          # five configurations with a real Sharpe of 1.5
P, n, a, b, sl = pbo(R2)
print(f"five are real:    PBO {P:.2f}   IS Sharpe of winner {a:.2f}   its OOS Sharpe {b:.2f}   OOS-on-IS slope {sl:.2f}")'''
CELLS["ml6c"] = r'''import numpy as np
from math import erf, sqrt, log, e
# Deflated Sharpe ratio: is the best of N trials better than the best you'd expect from N worthless ones?
Phi = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
def invPhi(q):                                   # bisection is plenty here
    lo, hi = -10.0, 10.0
    for _ in range(80):
        mid = (lo + hi) / 2; lo, hi = (mid, hi) if Phi(mid) < q else (lo, mid)
    return (lo + hi) / 2
g = 0.5772156649
def exp_max_sr(N, var_sr):                       # expected maximum of N i.i.d. N(0, var_sr) Sharpe estimates
    return sqrt(var_sr) * ((1 - g) * invPhi(1 - 1 / N) + g * invPhi(1 - 1 / (N * e)))
def psr(sr, sr0, T, skew=0.0, kurt=3.0):         # probabilistic Sharpe ratio, per-period Sharpe ratios
    return Phi((sr - sr0) * sqrt(T - 1) / sqrt(1 - skew * sr + (kurt - 1) / 4 * sr ** 2))

rng = np.random.default_rng(14)
T, N, reps = 1260, 50, 4000                      # 5 years of daily returns, 50 trials
# Sample the per-period Sharpe estimate of each trial exactly for normal returns: mean and sd are independent
mu = rng.standard_normal((reps, N)) / np.sqrt(T)
sd = np.sqrt(rng.chisquare(T - 1, (reps, N)) / (T - 1))
SR = mu / sd
best = SR.max(1)
sr0 = exp_max_sr(N, 1 / T)
print(f"expected best of {N} per-day Sharpes: simulated {best.mean():.4f}, formula {sr0:.4f}  (annualised {best.mean()*sqrt(252):.2f} vs {sr0*sqrt(252):.2f})")
naive = np.mean([psr(b, 0.0, T) > 0.95 for b in best])
dsr = np.mean([psr(b, sr0, T) > 0.95 for b in best])
print(f"under the null, 'significant at 95%': naive PSR {naive:.1%}  deflated {dsr:.1%}  (should be about 5% or less)")
obs = 1.6 / sqrt(252)
print(f"\nexample: best of {N} trials shows annual Sharpe 1.6 over 5 years:")
print(f"   PSR against 0: {psr(obs, 0.0, T):.3f}   deflated (against {sr0*sqrt(252):.2f}): {psr(obs, sr0, T):.3f}")
print(f"   same with skew -1, kurtosis 8:    deflated {psr(obs, sr0, T, -1.0, 8.0):.3f}")'''
