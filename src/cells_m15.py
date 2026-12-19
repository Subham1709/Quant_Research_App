CELLS = {}
CELLS["dl1a"] = r'''import numpy as np
rng = np.random.default_rng(1501)
# Two interleaved spirals: no straight line separates them.
n = 400; t = np.sqrt(rng.uniform(0, 1, n)) * 3 * np.pi
X = np.vstack([np.c_[t * np.cos(t), t * np.sin(t)], np.c_[-t * np.cos(t), -t * np.sin(t)]]) / 10
X += rng.normal(0, 0.03, X.shape); y = np.r_[np.zeros(n), np.ones(n)]
idx = rng.permutation(2 * n); X, y = X[idx], y[idx]; Xtr, ytr, Xte, yte = X[:600], y[:600], X[600:], y[600:]
sig = lambda z: 1 / (1 + np.exp(-z))
def train(H, epochs=3000, lr=0.5):
    W1 = rng.normal(0, 1, (2, H)); b1 = np.zeros(H); W2 = rng.normal(0, 1 / np.sqrt(H), H); b2 = 0.0
    for e in range(epochs):
        Z = Xtr @ W1 + b1; A = np.tanh(Z)                  # forward: hidden layer
        p = sig(A @ W2 + b2)                               # output probability
        g = (p - ytr) / len(ytr)                           # d(cross-entropy)/d(logit)
        gW2 = A.T @ g; gb2 = g.sum()                       # backward: output layer
        gA = np.outer(g, W2) * (1 - A ** 2)                # through tanh
        gW1 = Xtr.T @ gA; gb1 = gA.sum(0)
        W1 -= lr * gW1; b1 -= lr * gb1; W2 -= lr * gW2; b2 -= lr * gb2
    acc = lambda Xs, ys: np.mean((sig(np.tanh(Xs @ W1 + b1) @ W2 + b2) > 0.5) == ys)
    return acc(Xtr, ytr), acc(Xte, yte)
# Logistic regression = a network with no hidden layer
w = np.zeros(2); b = 0.0
for _ in range(3000):
    p = sig(Xtr @ w + b); w -= 0.5 * Xtr.T @ (p - ytr) / len(ytr); b -= 0.5 * np.mean(p - ytr)
print(f"logistic regression (linear boundary): test accuracy {np.mean((sig(Xte @ w + b) > 0.5) == yte):.1%}")
for H in [2, 8, 32, 64]:
    tr, te = train(H)
    print(f"one hidden layer, {H:2d} tanh units: train {tr:.1%}  test {te:.1%}")
print("Each hidden unit adds one bend to the boundary; enough of them trace the spirals.")
'''

CELLS["dl1b"] = r'''import numpy as np
rng = np.random.default_rng(1502)
# Gradient check: compare backpropagation with finite differences on a 2-hidden-layer network.
X = rng.normal(size=(20, 3)); y = rng.normal(size=20)
shapes = [(3, 5), (5,), (5, 4), (4,), (4,), ()]
params = [rng.normal(0, 0.5, s) for s in shapes]
def loss_and_grads(P):
    W1, b1, W2, b2, w3, b3 = P
    Z1 = X @ W1 + b1; A1 = np.tanh(Z1); Z2 = A1 @ W2 + b2; A2 = np.maximum(Z2, 0); out = A2 @ w3 + b3
    r = out - y; L = 0.5 * np.mean(r ** 2)
    g = r / len(y)
    gw3 = A2.T @ g; gb3 = g.sum()
    gA2 = np.outer(g, w3); gZ2 = gA2 * (Z2 > 0)
    gW2 = A1.T @ gZ2; gb2 = gZ2.sum(0)
    gA1 = gZ2 @ W2.T; gZ1 = gA1 * (1 - A1 ** 2)
    gW1 = X.T @ gZ1; gb1 = gZ1.sum(0)
    return L, [gW1, gb1, gW2, gb2, gw3, np.array(gb3)]
L, G = loss_and_grads(params)
names = ["W1", "b1", "W2", "b2", "w3", "b3"]; h = 1e-6
for name, P, g in zip(names, params, G):
    num = np.zeros_like(P, dtype=float)
    it = np.nditer(P, flags=["multi_index"])
    for _ in it:
        i = it.multi_index; old = P[i] if P.ndim else float(P)
        if P.ndim: P[i] = old + h
        else: params[5] = np.array(old + h)
        Lp, _ = loss_and_grads(params)
        if P.ndim: P[i] = old - h
        else: params[5] = np.array(old - h)
        Lm, _ = loss_and_grads(params)
        if P.ndim: P[i] = old
        else: params[5] = np.array(old)
        num[i] = (Lp - Lm) / (2 * h)
    rel = np.linalg.norm(num - g) / max(np.linalg.norm(num) + np.linalg.norm(g), 1e-12)
    print(f"{name}: relative difference between backprop and finite differences {rel:.1e}")
print("Anything below about 1e-7 means the hand-written backward pass is right. Always check before trusting a new layer.")
'''

CELLS["dl1c"] = r'''import numpy as np, math
rng = np.random.default_rng(1503)
# Learn the Black-Scholes call price as a function of moneyness and volatility (T = 1, r = 0).
N_ = np.vectorize(lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2))))
def bs(m, v):                      # price per unit strike, m = S/K
    d1 = (np.log(m) + 0.5 * v * v) / v; return m * N_(d1) - N_(d1 - v)
def make(n):
    m = rng.uniform(0.7, 1.3, n); v = rng.uniform(0.1, 0.5, n)
    return np.c_[(m - 1) / 0.3, (v - 0.3) / 0.2], bs(m, v)
Xtr, ytr = make(3000); Xte, yte = make(2000)
def fit(H, epochs=4000, lr=0.01):
    W1 = rng.normal(0, 1, (2, H)); b1 = rng.normal(0, 1, H); W2 = rng.normal(0, 1 / np.sqrt(H), H); b2 = 0.0
    m = [np.zeros_like(p) for p in (W1, b1, W2)] + [0.0]; s = [np.zeros_like(p) for p in (W1, b1, W2)] + [0.0]
    for e in range(1, epochs + 1):
        A = np.tanh(Xtr @ W1 + b1); r = A @ W2 + b2 - ytr; g = r / len(r)
        gW2 = A.T @ g; gb2 = g.sum(); gZ = np.outer(g, W2) * (1 - A * A); gW1 = Xtr.T @ gZ; gb1 = gZ.sum(0)
        P = [W1, b1, W2, b2]; Gs = [gW1, gb1, gW2, gb2]
        for i in range(4):                                  # Adam
            m[i] = 0.9 * m[i] + 0.1 * Gs[i]; s[i] = 0.999 * s[i] + 0.001 * Gs[i] ** 2
            step = lr * (m[i] / (1 - 0.9 ** e)) / (np.sqrt(s[i] / (1 - 0.999 ** e)) + 1e-8)
            P[i] = P[i] - step
        W1, b1, W2, b2 = P
    pred = np.tanh(Xte @ W1 + b1) @ W2 + b2
    return np.sqrt(np.mean((pred - yte) ** 2)), np.max(np.abs(pred - yte))
print(f"call prices range {yte.min():.3f} to {yte.max():.3f} (per 1 of strike)")
for H in [2, 8, 32]:
    rmse, mx = fit(H)
    print(f"{H:2d} hidden units: test RMSE {rmse:.5f}, worst error {mx:.4f}")
print("More units fit the smooth price surface more closely: the universal approximation theorem at work.")
'''

CELLS["dl2a"] = r'''import numpy as np
np.seterr(all="ignore")
# Optimisers on a narrow, curved valley: the Rosenbrock function f = (1-x)^2 + 100 (y - x^2)^2, minimum at (1, 1).
f = lambda p: (1 - p[0]) ** 2 + 100 * (p[1] - p[0] ** 2) ** 2
grad = lambda p: np.array([-2 * (1 - p[0]) - 400 * p[0] * (p[1] - p[0] ** 2), 200 * (p[1] - p[0] ** 2)])
def run(kind, lr, steps=20000):
    p = np.array([-1.5, 2.0]); v = np.zeros(2); m = np.zeros(2); s = np.zeros(2)
    for t in range(1, steps + 1):
        g = grad(p)
        if kind == "sgd": p = p - lr * g
        elif kind == "momentum": v = 0.9 * v - lr * g; p = p + v
        elif kind == "adam":
            m = 0.9 * m + 0.1 * g; s = 0.999 * s + 0.001 * g * g
            p = p - lr * (m / (1 - 0.9 ** t)) / (np.sqrt(s / (1 - 0.999 ** t)) + 1e-8)
        if not np.all(np.isfinite(p)): return t, np.inf
        if np.linalg.norm(p - 1) < 1e-3: return t, f(p)
    return steps, f(p)
for kind, lrs in [("sgd", [1e-4, 1e-3, 2e-3, 4e-3]), ("momentum", [1e-4, 5e-4]), ("adam", [0.01, 0.05])]:
    for lr in lrs:
        t, val = run(kind, lr)
        status = "diverged" if not np.isfinite(val) else ("reached (1,1)" if val < 1e-5 else "not yet")
        print(f"{kind:9s} lr {lr:<7g} steps {t:6d}  f = {val:.2e}  {status}")
print("Plain gradient descent crawls along the valley floor; too big a step blows up. Momentum and Adam adapt and get there far faster.")
'''

CELLS["dl2b"] = r'''import numpy as np
rng = np.random.default_rng(1505)
# Push data through 20 layers of width 256 and watch the activations' size, for different starting weights.
X = rng.normal(size=(500, 256))
def depth_stats(act, scale_fn):
    A = X; out = []
    for l in range(20):
        W = rng.normal(0, 1, (256, 256)) * scale_fn(256)
        Z = A @ W; A = np.tanh(Z) if act == "tanh" else np.maximum(Z, 0)
        out.append(A.std())
    return out
cases = [("tanh", "weights N(0,1)", lambda n: 1.0), ("tanh", "weights N(0, 0.01)", lambda n: 0.01),
         ("tanh", "Xavier 1/sqrt(n)", lambda n: 1 / np.sqrt(n)), ("relu", "Xavier 1/sqrt(n)", lambda n: 1 / np.sqrt(n)),
         ("relu", "He sqrt(2/n)", lambda n: np.sqrt(2 / n))]
print("activation sd after layers 1, 5, 10, 20")
for act, name, fn in cases:
    s = depth_stats(act, fn)
    print(f"{act:4s} {name:20s} " + "  ".join(f"{s[i]:9.2e}" for i in [0, 4, 9, 19]))
print("Too large saturates tanh (gradients near zero); too small shrinks signals to nothing.")
print("With N(0,1) weights the tanh units sit near +1 or -1, where their slope is almost zero. Xavier shrinks only slowly;")
print("ReLU zeroes half its inputs, so it needs He's extra factor of sqrt(2) to hold its scale.")
'''

CELLS["dl2c"] = r'''import numpy as np
rng = np.random.default_rng(1506)
# 25 noisy points and a 100-unit network: it can memorise the noise. Compare no penalty, L2 penalties and early stopping.
f = lambda x: np.sin(3 * x) * 0.5
xtr = rng.uniform(-1, 1, 25); ytr = f(xtr) + rng.normal(0, 0.25, 25)
xva = rng.uniform(-1, 1, 400); yva = f(xva) + rng.normal(0, 0.25, 400)
def train(lam, epochs=8000, H=100, lr=0.01, seed=0):
    r = np.random.default_rng(seed)
    P = [r.normal(0, 4, H), r.normal(0, 4, H), r.normal(0, 1 / np.sqrt(H), H), np.zeros(1)]
    M = [np.zeros_like(p) for p in P]; S = [np.zeros_like(p) for p in P]; hist = []
    for e in range(1, epochs + 1):
        W1, b1, W2, b2 = P
        A = np.tanh(np.outer(xtr, W1) + b1); res = A @ W2 + b2 - ytr; g = 2 * res / len(res)
        gZ = np.outer(g, W2) * (1 - A * A)
        G = [xtr @ gZ + 2 * lam * W1, gZ.sum(0), A.T @ g + 2 * lam * W2, np.array([g.sum()])]
        for i in range(4):                                      # Adam
            M[i] = 0.9 * M[i] + 0.1 * G[i]; S[i] = 0.999 * S[i] + 0.001 * G[i] ** 2
            P[i] = P[i] - lr * (M[i] / (1 - 0.9 ** e)) / (np.sqrt(S[i] / (1 - 0.999 ** e)) + 1e-8)
        if e % 25 == 0:
            W1, b1, W2, b2 = P
            va = np.mean((np.tanh(np.outer(xva, W1) + b1) @ W2 + b2 - yva) ** 2)
            hist.append((e, np.mean(res ** 2), va))
    return hist
print("noise variance, the best possible validation error: 0.0625")
for lam in [0.0, 1e-4, 1e-3, 1e-2]:
    h = train(lam); best = min(h, key=lambda r: r[2])
    print(f"L2 penalty {lam:<6g}: final train {h[-1][1]:.4f}  final validation {h[-1][2]:.4f}  | best validation {best[2]:.4f} at epoch {best[0]}")
print("With no penalty the network drives training error far below the noise and validation error explodes: it memorised the noise.")
print("Early stopping or a moderate penalty stays near 0.065; too strong a penalty underfits.")
'''

CELLS["dl3a"] = r'''import numpy as np
rng = np.random.default_rng(1507)
# A simple recurrent network trained with backpropagation through time to predict a noisy sine one step ahead.
T = 3000; t = np.arange(T); s = np.sin(2 * np.pi * t / 50) + 0.5 * np.sin(2 * np.pi * t / 17)
x = s + rng.normal(0, 0.2, T)
H, L = 16, 30                                    # hidden size, truncation length
Wx = rng.normal(0, 0.3, H); Wh = rng.normal(0, 1 / np.sqrt(H), (H, H)); b = np.zeros(H); Wo = rng.normal(0, 0.3, H); bo = 0.0
lr = 0.01; split = 2400
for epoch in range(15):
    for st in range(0, split - L - 1, L):
        hs = [np.zeros(H)]; outs = []
        for k in range(L):
            h = np.tanh(Wx * x[st + k] + Wh @ hs[-1] + b); hs.append(h); outs.append(Wo @ h + bo)
        err = np.array(outs) - s[st + 1: st + L + 1]       # target: the clean next value
        gWx = np.zeros(H); gWh = np.zeros((H, H)); gb = np.zeros(H); gWo = np.zeros(H); gbo = 0.0; dh_next = np.zeros(H)
        for k in reversed(range(L)):
            g = 2 * err[k] / L; gWo += g * hs[k + 1]; gbo += g
            dh = g * Wo + dh_next; dz = dh * (1 - hs[k + 1] ** 2)
            gWx += dz * x[st + k]; gWh += np.outer(dz, hs[k]); gb += dz; dh_next = Wh.T @ dz
        for P, G in [(Wx, gWx), (Wh, gWh), (b, gb), (Wo, gWo)]:
            P -= lr * np.clip(G, -1, 1)
        bo -= lr * np.clip(gbo, -1, 1)
h = np.zeros(H); pred = []
for k in range(T - 1):
    h = np.tanh(Wx * x[k] + Wh @ h + b); pred.append(Wo @ h + bo)
pred = np.array(pred); te = slice(split, T - 1)
mse = lambda p: np.mean((p - s[1:][te]) ** 2)
print(f"test error against the clean signal:")
print(f"  last noisy value (persistence)  {mse(x[:-1][te]):.4f}")
lag = 5; X = np.column_stack([x[lag - 1 - j: T - 1 - j] for j in range(lag)]); Y = s[lag:]
w, *_ = np.linalg.lstsq(np.c_[X[:split - lag], np.ones(split - lag)], Y[:split - lag], rcond=None)
ar = np.c_[X, np.ones(len(X))] @ w
print(f"  linear model on 5 lags          {np.mean((ar[split - lag:] - Y[split - lag:]) ** 2):.4f}")
print(f"  recurrent network (16 units)    {mse(pred[te]):.4f}")
print("The network keeps a running memory in its hidden state, filtering the noise; a linear filter does nearly as well here.")
'''

CELLS["dl3b"] = r'''import numpy as np
rng = np.random.default_rng(1508)
# Why plain RNNs forget: the gradient of the last state with respect to a state k steps back.
H = 32
for rho in [0.5, 0.9, 1.0, 1.2]:
    W = rng.normal(0, 1, (H, H)); W *= rho / np.max(np.abs(np.linalg.eigvals(W)))
    h = np.zeros(H); hs = []
    for k in range(60):
        h = np.tanh(W @ h + rng.normal(0, 1, H)); hs.append(h)
    J = np.eye(H); norms = []
    for k in reversed(range(60)):
        J = J @ (np.diag(1 - hs[k] ** 2) @ W); norms.append(np.linalg.norm(J, 2))
    print(f"spectral radius {rho}: gradient size 1, 10, 30, 60 steps back: " + "  ".join(f"{norms[i]:.1e}" for i in [0, 9, 29, 59]))
print("Each step multiplies by the recurrent weights and the tanh slope, so gradients shrink (or explode) geometrically.")
print("LSTMs and GRUs add a cell state updated by addition through gates, so gradients can survive many steps.")
'''

CELLS["dl3c"] = r'''import numpy as np
rng = np.random.default_rng(1509)
# Leakage from shuffling: prices are a pure random walk, so nothing is predictable. The target is the next 20-day return,
# so neighbouring days share 19 of their 20 days, and slow features make neighbouring days look alike.
# A nearest-neighbour model then 'predicts' by copying its neighbours in time.
T = 3000; r = rng.normal(0, 0.01, T)
c = np.r_[0, np.cumsum(r)]; t = np.arange(250, T - 20)        # days with a full year of history and 20 days ahead
feats = [c[t] - c[t - L] for L in (60, 120, 250)]              # slow-moving momentum features
feats.append(np.array([r[i - 60:i].std() for i in t]))         # 60-day volatility
X = np.column_stack([(f_ - f_.mean()) / f_.std() for f_ in feats])
y = c[t + 20] - c[t]                                           # next 20-day return (overlapping target)
def knn_predict(Xtr, ytr, Xte, k=5):
    d = ((Xte[:, None, :] - Xtr[None, :, :]) ** 2).sum(-1); idx = np.argpartition(d, k, axis=1)[:, :k]
    return ytr[idx].mean(1)
r2 = lambda p, yy: 1 - np.mean((p - yy) ** 2) / np.var(yy)
n = len(y); idx = rng.permutation(n); tr, te = idx[:int(0.7 * n)], idx[int(0.7 * n):]
print(f"shuffled split, 5-nearest-neighbour R^2:   {r2(knn_predict(X[tr], y[tr], X[te]), y[te]):+.3f}")
cut = int(0.7 * n)
print(f"time split (train on the past only), R^2:  {r2(knn_predict(X[:cut], y[:cut], X[cut:]), y[cut:]):+.3f}")
gap = 20                                             # purge: drop training rows whose target overlaps the test period
print(f"time split with a 20-day purge, R^2:       {r2(knn_predict(X[:cut - gap], y[:cut - gap], X[cut:]), y[cut:]):+.3f}")
print("The shuffled 'skill' is pure leakage: test days have training neighbours from the next or previous day with almost")
print("the same features and target. Walk forward through time, and purge overlaps (Module 18), before trusting any model.")
'''

CELLS["dl4a"] = r'''import numpy as np
rng = np.random.default_rng(1510)
# Scaled dot-product attention: each query takes a softmax-weighted average of values, weighted by key similarity.
def softmax(z): z = z - z.max(-1, keepdims=True); e = np.exp(z); return e / e.sum(-1, keepdims=True)
def attention(Q, K, V, mask=None):
    S = Q @ K.T / np.sqrt(Q.shape[1])
    if mask is not None: S = np.where(mask, S, -1e9)
    A = softmax(S); return A @ V, A
d = 16; keys = rng.normal(size=(6, d)); vals = np.arange(6.0)[:, None] * np.ones((6, 4))
q = keys[3] + 0.3 * rng.normal(size=d)               # a query that resembles key 3
out, A = attention(q[None, :], keys, vals)
print("attention weights on the 6 keys:", np.round(A[0], 3), "-> output", np.round(out[0, 0], 3), "(value of key 3 is 3)")
# Why divide by sqrt(d): without it, dot products grow with d and the softmax saturates
print("\n   d    entropy of weights (scaled)   (unscaled)   max weight unscaled")
for d in [4, 16, 64, 256]:
    Q = rng.normal(size=(200, d)); K = rng.normal(size=(20, d))
    for scale in [True, False]:
        S = Q @ K.T / (np.sqrt(d) if scale else 1); A = softmax(S)
        ent = -np.mean(np.sum(A * np.log(A + 1e-12), 1))
        if scale: es = ent
        else: eu, mu = ent, A.max(1).mean()
    print(f"{d:4d}    {es:.3f}                        {eu:.3f}        {mu:.3f}")
print(f"maximum possible entropy for 20 keys: {np.log(20):.3f}. Unscaled attention becomes nearly one-hot, and its gradients vanish.")
# Causal mask: position t may only attend to positions <= t (no peeking at the future)
n = 5; X = rng.normal(size=(n, 8)); mask = np.tril(np.ones((n, n), bool))
_, A = attention(X, X, X, mask)
print("\ncausal attention weights (row = position):"); print(np.round(A, 2))
'''

CELLS["dl4b"] = r'''import numpy as np
rng = np.random.default_rng(1511)
# Learn where to attend. Each example is a set of 12 items (value x_i, flag f_i). Target: mean of x over flagged items.
# Model: weights a_i = softmax(w f_i + c), prediction sum_i a_i x_i. Two parameters, trained by gradient descent.
def batch(n):
    x = rng.normal(size=(n, 12)); f = (rng.uniform(size=(n, 12)) < 0.3).astype(float); f[:, 0] = 1
    y = (x * f).sum(1) / f.sum(1); return x, f, y
w, c, lr = 0.0, 0.0, 0.5
for step in range(1, 3001):
    x, f, y = batch(256)
    z = w * f + c; a = np.exp(z - z.max(1, keepdims=True)); a /= a.sum(1, keepdims=True)
    pred = (a * x).sum(1); err = pred - y
    # d pred / d z_i = a_i (x_i - pred); dz_i/dw = f_i
    dz = a * (x - pred[:, None]) * (2 * err[:, None] / len(y))
    w -= lr * (dz * f).sum(); c -= lr * dz.sum()
    if step in (1, 100, 300, 1000, 3000):
        x, f, y = batch(5000); z = w * f; a = np.exp(z - z.max(1, keepdims=True)); a /= a.sum(1, keepdims=True)
        mse = np.mean(((a * x).sum(1) - y) ** 2); share = (a * f).sum(1).mean()
        print(f"step {step:4d}: w = {w:6.2f}  test MSE {mse:.4f}  attention on flagged items {share:.1%}")
x, f, y = batch(5000); print(f"for comparison, a plain average of all items has MSE {np.mean((x.mean(1) - y) ** 2):.4f}")
print("The model learns to put almost all its weight on the flagged items: attention is a learned, soft lookup.")
'''

CELLS["dl4c"] = r'''import numpy as np, time
rng = np.random.default_rng(1512)
# Attention compares every position with every other: cost grows with the square of sequence length.
def softmax(z): z = z - z.max(-1, keepdims=True); e = np.exp(z); return e / e.sum(-1, keepdims=True)
d = 64
print("  length   time (ms)   score matrix size (MB, float64)")
for n in [256, 512, 1024, 2048]:
    X = rng.normal(size=(n, d)); Wq, Wk, Wv = (rng.normal(0, 1 / np.sqrt(d), (d, d)) for _ in range(3))
    t0 = time.perf_counter()
    for _ in range(3):
        Q, K, V = X @ Wq, X @ Wk, X @ Wv; out = softmax(Q @ K.T / np.sqrt(d)) @ V
    ms = (time.perf_counter() - t0) / 3 * 1000
    print(f"{n:8d}   {ms:9.1f}   {n*n*8/1e6:10.1f}")
print("Doubling the length roughly quadruples the time and memory of the score matrix.")
print("A day of 1-second prices (23,400 steps) would need a 4.4 GB score matrix per head, which is why long financial")
print("series are usually pooled into bars, patched, or handled with efficient attention variants.")
'''

CELLS["dl5a"] = r'''import numpy as np
rng = np.random.default_rng(1513)
# Finance is low signal-to-noise. A weak nonlinear signal buried in noise: what do flexible models learn?
n, p = 5000, 10
X = rng.normal(size=(n, p))
signal = 0.6 * np.tanh(X[:, 0]) * X[:, 1] + 0.4 * X[:, 2]
y = 0.3 * signal + rng.normal(0, 1, n)             # true R^2 around 2 to 3%
tr, va, te = slice(0, 3000), slice(3000, 3800), slice(3800, n)
r2 = lambda p_, s: 1 - np.mean((p_ - y[s]) ** 2) / np.mean((y[s] - y[tr].mean()) ** 2)
print(f"test R^2 of the true signal itself:      {r2(0.3 * signal[te], te):.4f}")
Xa = np.c_[X, np.ones(n)]
w = np.linalg.lstsq(Xa[tr], y[tr], rcond=None)[0]; print(f"linear regression:                       {r2(Xa[te] @ w, te):.4f}")
def mlp(H, epochs, lr=0.05, lam=0.0, seed=0):
    r = np.random.default_rng(seed)
    W1 = r.normal(0, 1 / np.sqrt(p), (p, H)); b1 = np.zeros(H); W2 = r.normal(0, 1 / np.sqrt(H), H); b2 = 0.0
    best = (-9, None)
    for e in range(epochs):
        A = np.tanh(X[tr] @ W1 + b1); res = A @ W2 + b2 - y[tr]; g = 2 * res / 3000
        gW2 = A.T @ g + 2 * lam * W2; gZ = np.outer(g, W2) * (1 - A * A)
        W1 -= lr * (X[tr].T @ gZ + 2 * lam * W1); b1 -= lr * gZ.sum(0); W2 -= lr * gW2; b2 -= lr * g.sum()
        if e % 20 == 0:
            pv = np.tanh(X[va] @ W1 + b1) @ W2 + b2; s = r2(pv, va)
            if s > best[0]: best = (s, (W1.copy(), b1.copy(), W2.copy(), b2))
    last = np.tanh(X[te] @ W1 + b1) @ W2 + b2
    W1b, b1b, W2b, b2b = best[1]
    return r2(last, te), r2(np.tanh(X[te] @ W1b + b1b) @ W2b + b2b, te), lambda Xs: np.tanh(Xs @ W1b + b1b) @ W2b + b2b
full, es, _ = mlp(64, 2000)
print(f"network, 64 units, trained to the end:  {full:.4f}")
print(f"same network, early stopped on validation: {es:.4f}")
ens = np.mean([mlp(64, 2000, seed=s)[2](X[te]) for s in range(5)], axis=0)
print(f"average of 5 early-stopped networks:     {r2(ens, te):.4f}")
print("With R^2 of a few percent, flexible models easily fit noise. Early stopping, ensembles and strong priors matter more than depth.")
'''

CELLS["dl5b"] = r'''import numpy as np, math, time
rng = np.random.default_rng(1514)
# A neural network as a fast surrogate pricer: learn Black-Scholes in (moneyness, vol, maturity), then check prices and deltas.
erf = np.vectorize(math.erf); N_ = lambda x: 0.5 * (1 + erf(x / math.sqrt(2)))
def bs(m, v, T):
    d1 = (np.log(m) + 0.5 * v * v * T) / (v * np.sqrt(T)); return m * N_(d1) - N_(d1 - v * np.sqrt(T)), N_(d1)
def sample(n):
    m = rng.uniform(0.8, 1.2, n); v = rng.uniform(0.1, 0.4, n); T = rng.uniform(0.1, 1.0, n)
    return np.c_[(m - 1) / 0.2, (v - 0.25) / 0.15, (T - 0.55) / 0.45], m, v, T
Xtr, m, v, T = sample(6000); ytr = bs(m, v, T)[0]
H = 48; W1 = rng.normal(0, 1, (3, H)); b1 = rng.normal(0, 1, H); W2 = rng.normal(0, 1 / np.sqrt(H), H); b2 = 0.0
params = [W1, b1, W2, np.array(b2)]; M = [np.zeros_like(q) for q in params]; S = [np.zeros_like(q) for q in params]
sp = lambda z: np.log1p(np.exp(-np.abs(z))) + np.maximum(z, 0)     # softplus: smooth, so deltas are smooth
dsp = lambda z: 1 / (1 + np.exp(-z))
for e in range(1, 3001):
    W1, b1, W2, b2 = params; Z = Xtr @ W1 + b1; A = sp(Z); r = A @ W2 + b2 - ytr; g = r / len(r)
    G = [Xtr.T @ (np.outer(g, W2) * dsp(Z)), (np.outer(g, W2) * dsp(Z)).sum(0), A.T @ g, np.array(g.sum())]
    for i in range(4):
        M[i] = 0.9 * M[i] + 0.1 * G[i]; S[i] = 0.999 * S[i] + 0.001 * G[i] ** 2
        params[i] = params[i] - 0.01 * (M[i] / (1 - 0.9 ** e)) / (np.sqrt(S[i] / (1 - 0.999 ** e)) + 1e-8)
W1, b1, W2, b2 = params
net = lambda Xs: sp(Xs @ W1 + b1) @ W2 + b2
Xte, m2, v2, T2 = sample(20000); price, delta = bs(m2, v2, T2)
t0 = time.perf_counter(); p_net = net(Xte); t_net = time.perf_counter() - t0
t0 = time.perf_counter(); bs(m2, v2, T2); t_bs = time.perf_counter() - t0
h = 1e-3; Xu = Xte.copy(); Xu[:, 0] += h / 0.2; Xd = Xte.copy(); Xd[:, 0] -= h / 0.2
d_net = (net(Xu) - net(Xd)) / (2 * h)
print(f"price error: RMSE {np.sqrt(np.mean((p_net - price) ** 2)):.5f}, worst {np.max(np.abs(p_net - price)):.4f} (prices up to {price.max():.3f})")
print(f"delta from differentiating the network: RMSE {np.sqrt(np.mean((d_net - delta) ** 2)):.4f} against the true delta")
print("Deltas are less accurate than prices: differentiating amplifies small wiggles. Training on deltas too (differential ML) fixes much of this.")
print(f"time for 20,000 prices: network {t_net*1000:.1f} ms, closed form here {t_bs*1000:.1f} ms")
print("For Black-Scholes the formula is already fast; the payoff comes for models with no formula (rough vol, exotics),")
print("where a network trained on slow Monte Carlo prices then prices and calibrates in milliseconds.")
'''

CELLS["dl5c"] = r'''import numpy as np, math
rng = np.random.default_rng(1515)
# A small taste of deep hedging: learn a hedge rule that trades off risk against transaction costs.
erf = np.vectorize(math.erf); N_ = lambda x: 0.5 * (1 + erf(x / math.sqrt(2)))
S0, K, T, sig, steps, n = 100.0, 100.0, 0.25, 0.2, 25, 4000
dt = T / steps
Z = rng.standard_normal((n, steps)); S = S0 * np.exp(np.cumsum(-0.5 * sig**2 * dt + sig * np.sqrt(dt) * Z, 1)); S = np.c_[np.full(n, S0), S]
tau = T - np.arange(steps) * dt
d1 = (np.log(S[:, :-1] / K) + 0.5 * sig**2 * tau) / (sig * np.sqrt(tau))
c0 = S0 * float(N_(d1[0, 0])) - K * float(N_(d1[0, 0] - sig * np.sqrt(T)))
payoff = np.maximum(S[:, -1] - K, 0)
def pnl(theta, cost):
    a, b = theta                                    # hedge = N(a * d1 + b): BS delta when a = 1, b = 0
    h = N_(a * d1 + b)
    trades = np.diff(np.c_[np.zeros(n), h, np.zeros(n)], axis=1)   # buy in, rebalance, unwind at expiry
    Sx = np.c_[S[:, :-1], S[:, -1]]
    gains = (h * np.diff(S, axis=1)).sum(1); tc = cost * (np.abs(trades) * Sx).sum(1)
    return c0 - payoff + gains - tc
def objective(theta, cost, risk=1.0):
    p = pnl(theta, cost); return -p.mean() + risk * p.std()
for cost in [0.0, 0.002, 0.01]:
    theta = np.array([1.0, 0.0])
    for it in range(60):                            # finite-difference gradient descent on two parameters
        g = np.array([(objective(theta + e, cost) - objective(theta - e, cost)) / 2e-2 for e in np.eye(2) * 1e-2])
        theta -= 0.05 * g
    pb, pl = pnl(np.array([1.0, 0.0]), cost), pnl(theta, cost)
    print(f"cost {cost:.3f}: BS delta P&L mean {pb.mean():+.3f} sd {pb.std():.3f} | learned (a={theta[0]:.2f}, b={theta[1]:+.2f}) mean {pl.mean():+.3f} sd {pl.std():.3f}")
print(f"option premium received: {c0:.3f}. Without costs, BS delta is close to optimal.")
print("With costs, the learned rule hedges less aggressively (smaller a), giving up a little risk control to save on trading.")
print("Deep hedging (Buehler et al., 2019) does the same with a neural network over many inputs and risk measures.")
'''
