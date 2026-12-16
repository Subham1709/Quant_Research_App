CELLS = {}
CELLS["la1a"] = r'''import numpy as np
rng = np.random.default_rng(21)
# 250 days, an intercept and two regressors (think: market and sector returns)
T = 250
X = np.column_stack([np.ones(T), rng.normal(0, 1, T), rng.normal(0, 1, T)])
y = X @ np.array([0.1, 0.8, -0.3]) + rng.normal(0, 0.5, T)

b_normal = np.linalg.solve(X.T @ X, X.T @ y)          # normal equations
Q, Rm = np.linalg.qr(X)                                # X = QR, then R b = Q'y
b_qr = np.linalg.solve(Rm, Q.T @ y)
b_lstsq = np.linalg.lstsq(X, y, rcond=None)[0]
print("b (normal eqns):", np.round(b_normal, 4))
print("b (QR):         ", np.round(b_qr, 4))
print("b (lstsq):      ", np.round(b_lstsq, 4), "  true [0.1, 0.8, -0.3]")

P = X @ np.linalg.solve(X.T @ X, X.T)                  # hat matrix
e = y - P @ y
print(f"\n|P@P - P| max {np.abs(P @ P - P).max():.1e}   |P - P'| max {np.abs(P - P.T).max():.1e}")
print(f"trace(P) = {np.trace(P):.6f}   (= number of columns, 3)")
print(f"max |X' e| = {np.abs(X.T @ e).max():.1e}   (residual is orthogonal to every column)")

yc = y - y.mean()
TSS, ESS, RSS = yc @ yc, ((P @ y) - y.mean()) @ ((P @ y) - y.mean()), e @ e
print(f"TSS {TSS:.3f} = ESS {ESS:.3f} + RSS {RSS:.3f}  -> {ESS + RSS:.3f}   R^2 = {ESS/TSS:.3f}")
print(f"cond(X) = {np.linalg.cond(X):.3f}   cond(X'X) = {np.linalg.cond(X.T @ X):.3f}   cond(X)^2 = {np.linalg.cond(X)**2:.3f}")'''
CELLS["la1b"] = r'''import numpy as np
rng = np.random.default_rng(22)
# Daily % returns: index (vol 1.1%), bank index (vol 1.5%, corr 0.75 with index)
# and your bank-heavy portfolio. Hedge it with the two futures.
T = 500
C = np.array([[1.1**2, 0.75*1.1*1.5], [0.75*1.1*1.5, 1.5**2]])
F = rng.multivariate_normal([0, 0], C, size=2*T)
port = 0.4*F[:, 0] + 0.7*F[:, 1] + rng.normal(0, 0.6, 2*T)
Xin, yin = F[:T], port[:T]                       # first 500 days: estimate
Xout, yout = F[T:], port[T:]                     # next 500 days: test

Xc, yc = Xin - Xin.mean(0), yin - yin.mean()
h = np.linalg.solve(Xc.T @ Xc, Xc.T @ yc)        # projection of y on the hedges
S = np.cov(np.column_stack([Xin, yin]).T)
h_cov = np.linalg.solve(S[:2, :2], S[:2, 2])     # Sigma_XX^-1 Sigma_Xy
print("hedge ratios (projection):    ", np.round(h, 4))
print("hedge ratios (covariances):   ", np.round(h_cov, 4), "  true [0.4, 0.7]")

res_in = yc - Xc @ h
R2 = 1 - res_in.var() / yc.var()
print(f"\nin-sample:  vol {yin.std():.3f}% -> hedged {res_in.std():.3f}%   variance removed {R2:.1%} (= R^2)")
res_out = yout - Xout @ h
print(f"out-sample: vol {yout.std():.3f}% -> hedged {res_out.std():.3f}%   variance removed {1 - res_out.var()/yout.var():.1%}")

# One hedge only: h = rho * sd_y / sd_x, leaves 1 - rho^2 of the variance
rho = np.corrcoef(yin, Xin[:, 0])[0, 1]
h1 = rho * yin.std() / Xin[:, 0].std()
left = (yin - h1 * Xin[:, 0]).var() / yin.var()
print(f"\nindex only: rho {rho:.3f}, h = {h1:.3f}, variance left {left:.3f} vs 1 - rho^2 = {1 - rho**2:.3f}")'''
CELLS["la1c"] = r'''import numpy as np
rng = np.random.default_rng(23)
# Frisch-Waugh-Lovell: the coefficient on x1 in a multiple regression equals
# the slope from regressing (y with x2 projected out) on (x1 with x2 projected out)
T = 1000
x2 = rng.normal(size=T)
x1 = 0.7 * x2 + rng.normal(scale=0.5, size=T)          # x1 is correlated with x2
y = 1.0 * x1 + 2.0 * x2 + rng.normal(size=T)
X = np.column_stack([np.ones(T), x1, x2])
b = np.linalg.lstsq(X, y, rcond=None)[0]

Z = np.column_stack([np.ones(T), x2])
M = lambda v: v - Z @ np.linalg.lstsq(Z, v, rcond=None)[0]   # residual maker M = I - P_Z
b_fwl = (M(x1) @ M(y)) / (M(x1) @ M(x1))
naive = np.polyfit(x1, y, 1)[0]
print(f"multiple regression coef on x1: {b[1]:.4f}")
print(f"FWL (residualise, then regress): {b_fwl:.4f}")
print(f"naive simple regression y on x1: {naive:.4f}   (biased: it picks up x2's effect)")

# Collinearity: the spread of the coefficient grows like 1/(1 - rho^2)
print("\ncorr(x1,x2)   sd of b1 over 2000 samples (T=100)   theory 1/sqrt(T(1-rho^2))")
for r in [0.0, 0.9, 0.99]:
    est = []
    for _ in range(2000):
        a = rng.normal(size=100); c = r * a + np.sqrt(1 - r*r) * rng.normal(size=100)
        yy = a + c + rng.normal(size=100)
        A = np.column_stack([a, c])
        est.append(np.linalg.solve(A.T @ A, A.T @ yy)[0])
    print(f"   {r:4.2f}          {np.std(est):.3f}                              {1/np.sqrt(100*(1-r*r)):.3f}")'''

CELLS["la2a"] = r'''import numpy as np
rng = np.random.default_rng(31)
# Spectral theorem: a symmetric matrix is Q Lambda Q' with orthonormal Q
A = rng.normal(size=(5, 5)); S = A @ A.T                     # symmetric PSD
lam, Q = np.linalg.eigh(S)
print("eigenvalues:", np.round(lam, 3))
print(f"max |Q'Q - I| = {np.abs(Q.T @ Q - np.eye(5)).max():.1e}   max |Q L Q' - S| = {np.abs(Q @ np.diag(lam) @ Q.T - S).max():.1e}")
print(f"trace {np.trace(S):.4f} = sum of eigenvalues {lam.sum():.4f};  det {np.linalg.det(S):.4f} = product {lam.prod():.4f}")

# Rayleigh quotient: no unit vector beats the top eigenvector
u = rng.normal(size=(100_000, 5)); u /= np.linalg.norm(u, axis=1, keepdims=True)
rq = np.einsum('ij,jk,ik->i', u, S, u)
print(f"best of 100,000 random directions u'Su = {rq.max():.4f}   top eigenvalue {lam[-1]:.4f}")

# Power iteration converges like (lambda2/lambda1)^k
x = np.ones(5)
for k in range(1, 31):
    x = S @ x; x /= np.linalg.norm(x)
    if k in (1, 5, 10, 30):
        print(f"power iteration step {k:>2}: angle to top eigenvector {np.degrees(np.arccos(min(1, abs(x @ Q[:, -1])))):8.4f} deg")
print(f"ratio lambda2/lambda1 = {lam[-2]/lam[-1]:.3f}")

# Equicorrelation: N assets, unit variance, pairwise rho
N, rho = 100, 0.3
E = (1 - rho) * np.eye(N) + rho * np.ones((N, N))
ev = np.linalg.eigvalsh(E)
print(f"\nequicorrelated N={N}, rho={rho}: top eigenvalue {ev[-1]:.2f} (theory 1+(N-1)rho = {1+(N-1)*rho:.2f}),"
      f" others {ev[0]:.2f}..{ev[-2]:.2f} (theory 1-rho = {1-rho:.2f})")
print(f"share of variance in the market mode: {ev[-1]/ev.sum():.3f}")'''
CELLS["la2b"] = r'''import numpy as np
rng = np.random.default_rng(32)
# Simulated daily yield changes (bp) driven by level, slope and curvature
mats = np.array([0.25, 0.5, 1, 2, 3, 5, 7, 10, 20, 30])
lvl = np.ones_like(mats)
slp = (1 - np.exp(-mats / 2)) / (mats / 2)                  # Nelson-Siegel loadings
crv = slp - np.exp(-mats / 2)
B = np.column_stack([lvl, slp - slp.mean(), crv - crv.mean()])
T = 1500
fv = np.array([5.0, 5.0, 7.0])                             # factor vols, bp a day
f = rng.normal(size=(T, 3)) * fv
dy = f @ B.T + rng.normal(0, 0.5, size=(T, len(mats)))

Xc = dy - dy.mean(0)
U, s, Vt = np.linalg.svd(Xc, full_matrices=False)
lam_svd = s**2 / (T - 1)
lam_eig, V = np.linalg.eigh(np.cov(dy.T)); lam_eig, V = lam_eig[::-1], V[:, ::-1]
print("eigenvalues from SVD:", np.round(lam_svd[:4], 3))
print("eigenvalues from eig:", np.round(lam_eig[:4], 3))
share = lam_eig / lam_eig.sum()
print(f"variance explained: PC1 {share[0]:.1%}  PC2 {share[1]:.1%}  PC3 {share[2]:.1%}  top three {share[:3].sum():.1%}")
true = np.linalg.eigvalsh(B @ np.diag(fv**2) @ B.T + 0.25 * np.eye(len(mats)))[::-1]
print("true shares from the model:  ", " ".join(f"{x:.1%}" for x in true[:3] / true.sum()))

for k, name in enumerate(["level", "slope", "curvature"]):
    v = Vt[k] * np.sign(Vt[k][-1] if k < 2 else Vt[k][4])     # fix the arbitrary sign
    print(f"PC{k+1} ({name:9s}) loadings:", " ".join(f"{x:+.2f}" for x in v))

# Eckart-Young: the rank-3 reconstruction error equals the discarded eigenvalues
X3 = (U[:, :3] * s[:3]) @ Vt[:3]
err = np.sum((Xc - X3)**2) / (T - 1)
print(f"\nrank-3 error {err:.4f}  vs sum of eigenvalues 4..10 = {lam_svd[3:].sum():.4f}")'''
CELLS["la2c"] = r'''import numpy as np
rng = np.random.default_rng(33)
# 60 stocks in 3 sectors: market factor + sector factor + noise (daily %)
N, T = 60, 1000
sector = np.repeat([0, 1, 2], 20)
beta = rng.uniform(0.7, 1.3, N)
mkt = rng.normal(0, 1.0, T)
sec = rng.normal(0, 0.6, (T, 3))
R = mkt[:, None] * beta + sec[:, sector] + rng.normal(0, 1.2, (T, N))

C = np.corrcoef(R.T)
lam, V = np.linalg.eigh(C); lam, V = lam[::-1], V[:, ::-1]
v1 = V[:, 0] * np.sign(V[:, 0].sum())
rho_bar = (C.sum() - N) / (N * (N - 1))
print(f"top eigenvalue {lam[0]:.2f}   equicorrelation guess 1+(N-1)*avg rho = {1 + (N-1)*rho_bar:.2f}")
print(f"PC1 loadings all positive? {np.all(v1 > 0)}   corr(loading, beta) = {np.corrcoef(v1, beta)[0,1]:.3f}")
pc1 = (R - R.mean(0)) / R.std(0) @ v1
print(f"corr(PC1 return, market factor) = {np.corrcoef(pc1, mkt)[0,1]:.3f}")
print("next eigenvalues:", np.round(lam[1:6], 2), " (two sector modes stand out, then the noise bulk)")
for k in (1, 2):
    vk = V[:, k]
    print(f"PC{k+1} average loading by sector:", np.round([vk[sector == s].mean() for s in range(3)], 3))'''

CELLS["la3a"] = r'''import numpy as np
rng = np.random.default_rng(41)
# Cholesky by hand for a 3x3 covariance, checked against numpy
S = np.array([[0.04, 0.018, 0.012], [0.018, 0.09, 0.027], [0.012, 0.027, 0.0625]])
n = len(S); L = np.zeros_like(S)
for j in range(n):
    L[j, j] = np.sqrt(S[j, j] - L[j, :j] @ L[j, :j])
    for i in range(j + 1, n):
        L[i, j] = (S[i, j] - L[i, :j] @ L[j, :j]) / L[j, j]
print("L (by hand):\n", np.round(L, 4))
print(f"max |L - numpy cholesky| = {np.abs(L - np.linalg.cholesky(S)).max():.1e}")
Z = rng.standard_normal((200_000, 3))
print("covariance of L z, simulated:\n", np.round(np.cov((Z @ L.T).T), 4))

# A "correlation matrix" built from pairwise guesses that is impossible
Cbad = np.array([[1, 0.9, 0.9], [0.9, 1, 0.0], [0.9, 0.0, 1]])
ev, V = np.linalg.eigh(Cbad)
print("\neigenvalues of the guessed matrix:", np.round(ev, 4), " det", round(np.linalg.det(Cbad), 4))
try:
    np.linalg.cholesky(Cbad)
except np.linalg.LinAlgError:
    print("Cholesky fails: not positive definite")
w = V[:, 0]
print(f"portfolio with 'negative variance': w = {np.round(w, 3)}, w'Cw = {w @ Cbad @ w:.4f}")
# Repair: clip eigenvalues, rescale to unit diagonal
Cfix = V @ np.diag(np.clip(ev, 1e-4, None)) @ V.T
d = np.sqrt(np.diag(Cfix)); Cfix = Cfix / np.outer(d, d)
print("repaired:\n", np.round(Cfix, 3), "\n min eigenvalue", round(np.linalg.eigvalsh(Cfix).min(), 4))

# Condition number amplifies errors in Sigma w = 1
for rho in [0.5, 0.9, 0.99]:
    A = np.array([[1, rho], [rho, 1]])
    k = np.linalg.cond(A)
    b = np.ones(2); db = np.array([0.01, -0.01])
    x = np.linalg.solve(A, b); dx = np.linalg.solve(A, b + db) - x
    amp = (np.linalg.norm(dx) / np.linalg.norm(x)) / (np.linalg.norm(db) / np.linalg.norm(b))
    print(f"rho {rho:4.2f}: cond {k:7.1f} (theory (1+rho)/(1-rho) = {(1+rho)/(1-rho):7.1f}), error amplified x{amp:.1f}")'''
CELLS["la3b"] = r'''import numpy as np
rng = np.random.default_rng(42)
# Pure noise: N independent assets, unit variance, T days. True eigenvalues all 1.
N, T = 100, 400
q = N / T
X = rng.standard_normal((T, N))
lam = np.linalg.eigvalsh(np.cov(X.T, bias=True))
lo, hi = (1 - np.sqrt(q))**2, (1 + np.sqrt(q))**2
print(f"q = N/T = {q}:  sample eigenvalues from {lam.min():.3f} to {lam.max():.3f}")
print(f"Marchenko-Pastur edges: {lo:.3f} to {hi:.3f}   (truth: every eigenvalue is 1)")
print(f"mean eigenvalue {lam.mean():.3f}  (trace is unbiased)   condition number {lam.max()/lam.min():.1f} (truth 1)")

# Compare the histogram with the MP density
edges = np.linspace(lo, hi, 7)
dens = lambda x: np.sqrt(np.maximum((hi - x) * (x - lo), 0)) / (2 * np.pi * q * x)
grid = np.linspace(lo, hi, 20001)
print("bin            sample share   MP share")
for a, b in zip(edges[:-1], edges[1:]):
    g = grid[(grid >= a) & (grid < b)]
    print(f"{a:.2f}-{b:.2f}      {np.mean((lam >= a) & (lam < b)):.3f}         {dens(g).sum() * (grid[1]-grid[0]):.3f}")

# Add a market factor: correlation 0.2 between every pair
rho = 0.2
R = np.sqrt(rho) * rng.standard_normal((T, 1)) + np.sqrt(1 - rho) * rng.standard_normal((T, N))
lam2 = np.linalg.eigvalsh(np.corrcoef(R.T))[::-1]
print(f"\nwith rho={rho}: top eigenvalue {lam2[0]:.2f} (theory 1+(N-1)rho = {1+(N-1)*rho:.1f});"
      f" next {lam2[1]:.2f}, MP upper edge for the rest (1-rho)(1+sqrt q)^2 = {(1-rho)*hi:.2f}")
print(f"eigenvalues above the noise edge: {np.sum(lam2 > (1-rho)*hi)}")'''
CELLS["la3c"] = r'''import numpy as np
rng = np.random.default_rng(43)
# Ledoit-Wolf shrinkage to a scaled identity, by hand, and what it does
# to a minimum-variance portfolio. True Sigma: one-factor model, 100 assets.
N, T = 100, 200
beta = rng.uniform(0.5, 1.5, N); idio = rng.uniform(0.8, 2.0, N)
Sigma = np.outer(beta, beta) + np.diag(idio**2)
L = np.linalg.cholesky(Sigma)
one = np.ones(N)
def gmv(S):
    w = np.linalg.solve(S, one); return w / w.sum()
def ledoit_wolf(X):
    T, N = X.shape; Xc = X - X.mean(0); S = Xc.T @ Xc / T
    m = np.trace(S) / N
    d2 = np.sum((S - m * np.eye(N))**2) / N
    b2bar = sum(np.sum((np.outer(x, x) - S)**2) for x in Xc) / N / T**2
    delta = min(b2bar, d2) / d2
    return delta * m * np.eye(N) + (1 - delta) * S, delta
w_true = gmv(Sigma); v_true = w_true @ Sigma @ w_true
res = {"sample": [], "Ledoit-Wolf": []}; ins = []; deltas = []
for rep in range(40):
    X = rng.standard_normal((T, N)) @ L.T
    S = np.cov(X.T)
    S_lw, dl = ledoit_wolf(X); deltas.append(dl)
    for name, M in [("sample", S), ("Ledoit-Wolf", S_lw)]:
        w = gmv(M); res[name].append(w @ Sigma @ w / v_true)
    w = gmv(S); ins.append((w @ S @ w) / v_true)
print(f"N={N}, T={T}, N/T={N/T}.  Ledoit-Wolf intensity delta = {np.mean(deltas):.3f}")
print(f"cond(true Sigma) = {np.linalg.cond(Sigma):.0f}   cond(sample) = {np.linalg.cond(S):.0f}   cond(LW) = {np.linalg.cond(S_lw):.0f}")
print("true out-of-sample variance of the GMV portfolio, relative to the true optimum:")
for k, v in res.items():
    print(f"  {k:12s} {np.mean(v):.3f}")
print(f"sample GMV in-sample variance / true optimum: {np.mean(ins):.3f}   theory about 1 - N/T = {1 - N/T:.2f}")
print(f"sample GMV true variance / optimum:           {np.mean(res['sample']):.3f}   theory about 1/(1 - N/T) = {1/(1 - N/T):.2f}")'''

CELLS["la4a"] = r'''import numpy as np
rng = np.random.default_rng(51)
# Global minimum-variance portfolio: closed form vs brute force
vols = np.array([0.18, 0.22, 0.15, 0.25])             # IT, banks, FMCG, pharma
Corr = np.array([[1, .5, .3, .4], [.5, 1, .35, .3], [.3, .35, 1, .25], [.4, .3, .25, 1]])
Sigma = np.outer(vols, vols) * Corr
one = np.ones(4)
x = np.linalg.solve(Sigma, one)
w = x / (one @ x); lam = 1 / (one @ x)
print("GMV weights:", np.round(w, 4), "  sum", round(w.sum(), 6))
print(f"GMV vol {np.sqrt(w @ Sigma @ w):.4%}   closed form sqrt(1/(1' S^-1 1)) = {np.sqrt(lam):.4%}")
print("Sigma w (every asset's marginal variance):", np.round(Sigma @ w, 6), " all equal lambda =", round(lam, 6))

W = rng.normal(size=(200_000, 4)); W = W / W.sum(1, keepdims=True)
W = W[np.abs(W).max(1) < 3]
v = np.sqrt(np.einsum('ij,jk,ik->i', W, Sigma, W))
print(f"best of {len(W):,} random fully invested portfolios: vol {v.min():.4%}")

# Envelope theorem: the multiplier is the price of the constraint.
# L = 0.5 w'Sw - lambda (1'w - c). Solve the KKT system for budgets c and c + h.
def solve_budget(c):
    K = np.block([[Sigma, one[:, None]], [one[None, :], np.zeros((1, 1))]])
    sol = np.linalg.solve(K, np.r_[np.zeros(4), c])
    w = sol[:4]; return w @ Sigma @ w, -sol[4]          # variance and the multiplier
h = 1e-5
v_up, _ = solve_budget(1 + h); v_dn, _ = solve_budget(1 - h); _, mult = solve_budget(1.0)
print(f"\nmultiplier from the KKT solve: {mult:.6f}")
print(f"d(0.5 variance)/d(budget), numerically: {0.5 * (v_up - v_dn) / (2*h):.6f}   (the shadow price)")'''
CELLS["la4b"] = r'''import numpy as np
rng = np.random.default_rng(52)
mu = np.array([0.14, 0.12, 0.09, 0.11])               # expected annual returns
vols = np.array([0.18, 0.22, 0.15, 0.25])
Corr = np.array([[1, .5, .3, .4], [.5, 1, .35, .3], [.3, .35, 1, .25], [.4, .3, .25, 1]])
Sigma = np.outer(vols, vols) * Corr
one = np.ones(4); Si = np.linalg.inv(Sigma)
A, B, Cc = one @ Si @ one, one @ Si @ mu, mu @ Si @ mu; D = A * Cc - B**2
print(f"A={A:.3f}  B={B:.3f}  C={Cc:.4f}  D={D:.4f}")

def frontier_kkt(m):
    # Solve the bordered KKT system [[S, 1, mu], [1', 0, 0], [mu', 0, 0]]
    K = np.zeros((6, 6)); K[:4, :4] = Sigma; K[:4, 4] = K[4, :4] = one; K[:4, 5] = K[5, :4] = mu
    sol = np.linalg.solve(K, np.r_[np.zeros(4), 1, m])
    return sol[:4]
for m in [0.10, 0.12, 0.14]:
    w = frontier_kkt(m)
    print(f"target {m:.0%}: weights {np.round(w, 3)}  var {w @ Sigma @ w:.5f}  formula (Am^2-2Bm+C)/D = {(A*m*m - 2*B*m + Cc)/D:.5f}")
print(f"GMV return B/A = {B/A:.4f}, variance 1/A = {1/A:.5f}")

rf = 0.06
wt = Si @ (mu - rf); wt /= wt.sum()
sr = (wt @ mu - rf) / np.sqrt(wt @ Sigma @ wt)
W = rng.normal(size=(200_000, 4)); W = W / W.sum(1, keepdims=True)   # random long-short mixes
W = W[np.abs(W).max(1) < 3]
srs = (W @ mu - rf) / np.sqrt(np.einsum('ij,jk,ik->i', W, Sigma, W))
print(f"\ntangency weights {np.round(wt, 3)}  Sharpe {sr:.4f}")
print(f"max Sharpe formula sqrt((mu-rf)' S^-1 (mu-rf)) = {np.sqrt((mu-rf) @ Si @ (mu-rf)):.4f}")
print(f"best Sharpe among 200,000 random portfolios:      {srs.max():.4f}")

# Two-fund separation: any frontier portfolio is a mix of two others
w1, w2, w3 = frontier_kkt(0.10), frontier_kkt(0.14), frontier_kkt(0.12)
print(f"max |w(12%) - (w(10%) + w(14%))/2| = {np.abs(w3 - (w1 + w2)/2).max():.1e}")'''
CELLS["la4c"] = r'''import numpy as np
from itertools import combinations
# Long-only minimum variance with KKT, solved by checking every active set
vols = np.array([0.20, 0.25, 0.30])
Corr = np.array([[1, 0.9, 0.2], [0.9, 1, 0.3], [0.2, 0.3, 1]])
Sigma = np.outer(vols, vols) * Corr
n = 3; one = np.ones(n)
w_unc = np.linalg.solve(Sigma, one); w_unc /= w_unc.sum()
print("unconstrained GMV:", np.round(w_unc, 4), " (shorts asset 2)")

best = None
for k in range(1, n + 1):
    for S in combinations(range(n), k):          # S = assets allowed to be non-zero
        S = list(S); Ss = Sigma[np.ix_(S, S)]
        x = np.linalg.solve(Ss, np.ones(k)); lam = 1 / x.sum(); w = np.zeros(n); w[S] = x * lam
        mu_kkt = Sigma @ w - lam                   # multipliers on w_i >= 0 (stationarity)
        if np.all(w >= -1e-12) and np.all(mu_kkt >= -1e-12):
            best = (w, lam, mu_kkt)
w, lam, mu_kkt = best
print("long-only GMV:    ", np.round(w, 4), f"  vol {np.sqrt(w @ Sigma @ w):.4%}")
print("KKT multipliers mu_i on w_i >= 0:", np.round(mu_kkt, 5))
print("complementary slackness mu_i * w_i:", np.round(mu_kkt * w, 8))
print(f"stationarity: Sigma w - lambda*1 - mu = {np.abs(Sigma @ w - lam - mu_kkt).max():.1e}")

# Brute-force check on a fine grid of the simplex
g = np.linspace(0, 1, 401); best_v = 9
for a in g:
    b = g[g <= 1 - a + 1e-12]; ww = np.column_stack([np.full_like(b, a), b, 1 - a - b])
    v = np.einsum('ij,jk,ik->i', ww, Sigma, ww).min(); best_v = min(best_v, v)
print(f"grid search over the simplex: vol {np.sqrt(best_v):.4%}")'''

CELLS["la5a"] = r'''import numpy as np
# Gradient descent on f(x) = 0.5 x'Qx with eigenvalues m=1 and L=kappa
def run(kappa, eta_scale=None, momentum=False, tol=1e-6, iters=100_000):
    th = np.radians(30); Rm = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])
    Q = Rm @ np.diag([1.0, kappa]) @ Rm.T
    x = Rm @ np.array([1.0, 1.0]); x0 = np.linalg.norm(x); xp = x.copy()
    if momentum:   # heavy ball with the optimal tuning
        eta = 4 / (1 + np.sqrt(kappa))**2; beta = ((np.sqrt(kappa) - 1) / (np.sqrt(kappa) + 1))**2
    else:
        eta = 2 / (1 + kappa) if eta_scale is None else eta_scale / kappa
    for k in range(1, iters + 1):
        g = Q @ x
        x, xp = x - eta * g + (beta * (x - xp) if momentum else 0), x
        if np.linalg.norm(x) < tol * x0: return k
        if np.linalg.norm(x) > 1e6: return "diverged"
    return "no convergence"
print("kappa   GD steps (eta=2/(m+L))   theory ln(1/tol)/ln((k+1)/(k-1))   heavy-ball momentum")
for kappa in [10, 100, 1000]:
    th = np.log(1e6) / np.log((kappa + 1) / (kappa - 1))
    print(f"{kappa:>5}   {run(kappa):>10}               {th:10.0f}                       {run(kappa, momentum=True):>6}")
print("\nstep size eta as a multiple of 1/L, kappa = 10:")
for s in [0.5, 1.0, 1.9, 2.1]:
    print(f"  eta = {s}/L: {run(10, eta_scale=s)}")

# Backtracking (Armijo) line search on a non-quadratic: f = log-sum-exp plus a quadratic
A = np.array([[1.0, 3.0], [1.0, -3.0], [-1.0, 0.0]]); bb = np.array([-0.1, -0.1, -0.1])
f = lambda x: np.log(np.exp(A @ x + bb).sum()) + 0.05 * x @ x
grad = lambda x: A.T @ (np.exp(A @ x + bb) / np.exp(A @ x + bb).sum()) + 0.1 * x
x = np.array([2.0, 2.0])
for k in range(200):
    g = grad(x); t = 1.0
    while f(x - t * g) > f(x) - 0.5 * t * g @ g: t *= 0.5
    x = x - t * g
    if np.linalg.norm(g) < 1e-8: break
print(f"\nbacktracking GD: {k} steps, x = {np.round(x, 5)}, |grad| = {np.linalg.norm(grad(x)):.1e}")'''
CELLS["la5b"] = r'''import numpy as np
rng = np.random.default_rng(62)
# Newton's method: square root of 2, then logistic regression (IRLS)
x = 1.0
for k in range(1, 6):
    x = x - (x * x - 2) / (2 * x)
    print(f"Newton step {k}: x = {x:.15f}   error {abs(x - np.sqrt(2)):.1e}")

# Logistic regression: does a signal predict tomorrow's up-move?
n = 5000
z1, z2 = rng.normal(size=n), rng.normal(size=n)
# two related signals, the second in bigger units: an ill-conditioned problem
Xf = np.column_stack([np.ones(n), z1, 3 * (0.9 * z1 + np.sqrt(1 - 0.81) * z2)])
p = 1 / (1 + np.exp(-(Xf @ np.array([0.1, 0.8, -0.15]))))
y = (rng.random(n) < p).astype(float)
def nll(b): z = Xf @ b; return np.sum(np.logaddexp(0, z) - y * z) / n
def grad(b): return Xf.T @ (1 / (1 + np.exp(-Xf @ b)) - y) / n
def hess(b): s = 1 / (1 + np.exp(-Xf @ b)); return (Xf * (s * (1 - s))[:, None]).T @ Xf / n

b = np.zeros(3)
print("\nNewton (IRLS) on logistic regression:")
for k in range(1, 8):
    b = b - np.linalg.solve(hess(b), grad(b))
    print(f"  step {k}: b = {np.round(b, 6)}   |grad| = {np.linalg.norm(grad(b)):.1e}")
    if np.linalg.norm(grad(b)) < 1e-12: break
b_newton = b
L = np.linalg.eigvalsh(Xf.T @ Xf / n).max() / 4     # gradient is L-Lipschitz
b = np.zeros(3); k = 0
while np.linalg.norm(grad(b)) > 1e-8 and k < 100_000:
    b = b - grad(b) / L; k += 1
H = hess(b_newton); ev = np.linalg.eigvalsh(H)
print(f"condition number of the Hessian at the optimum: {ev.max()/ev.min():.0f}")
print(f"gradient descent with step 1/L: {k} steps to |grad| < 1e-8, max |b_gd - b_newton| = {np.abs(b - b_newton).max():.1e}")'''
CELLS["la5c"] = r'''import numpy as np
rng = np.random.default_rng(63)
# Why Markowitz weights are unstable, and how constraints regularise them
N = 20
beta = rng.uniform(0.8, 1.2, N)
Sigma = 0.04 * np.outer(beta, beta) * 0.5 + np.diag(rng.uniform(0.02, 0.06, N))
mu = 0.06 + 0.02 * rng.standard_normal(N)                 # true expected returns
gamma = 5.0
lam = np.linalg.eigvalsh(Sigma)
print(f"eigenvalues of Sigma: {lam.min():.4f} .. {lam.max():.4f}   condition number {lam.max()/lam.min():.0f}")

def proj_simplex(v):                                      # Euclidean projection onto {w >= 0, sum w = 1}
    u = np.sort(v)[::-1]; css = np.cumsum(u)
    r = np.nonzero(u * np.arange(1, len(v) + 1) > css - 1)[0][-1]
    return np.maximum(v - (css[r] - 1) / (r + 1), 0)
def long_only(m):                                         # projected gradient on the QP
    w = np.ones(N) / N; eta = 1 / (gamma * lam.max())
    for _ in range(3000):
        w = proj_simplex(w - eta * (gamma * Sigma @ w - m))
    return w
unc = lambda m: np.linalg.solve(gamma * Sigma, m)
ridge = lambda m: np.linalg.solve(gamma * Sigma + 0.5 * np.eye(N), m)

rows = {"unconstrained": [], "ridge (tau=0.5)": [], "long-only": []}
utils = {k: [] for k in rows}
for rep in range(30):
    mu_hat = mu + 0.04 * rng.standard_normal(N)           # estimation error: 4% a year per asset
    for name, fn in [("unconstrained", unc), ("ridge (tau=0.5)", ridge), ("long-only", long_only)]:
        w = fn(mu_hat); rows[name].append(w)
        utils[name].append(w @ mu - gamma / 2 * w @ Sigma @ w)   # true certainty equivalent
w_star = unc(mu)
print(f"true-optimal certainty equivalent {w_star @ mu - gamma/2 * w_star @ Sigma @ w_star:.4f}")
print("method             avg |w| sum   sd of a weight across samples   true certainty equivalent")
for k, W in rows.items():
    W = np.array(W)
    print(f"{k:18s} {np.abs(W).sum(1).mean():8.2f}      {W.std(0).mean():10.3f}                     {np.mean(utils[k]):+.4f}")
w = long_only(mu)
g = gamma * Sigma @ w - mu; act = w > 1e-8
print(f"\nKKT check (long-only, true mu): gradient on held assets spans {np.ptp(g[act]):.1e}; "
      f"on zero-weight assets it is at least that level: {np.all(g[~act] >= g[act].mean() - 1e-6)}")'''
