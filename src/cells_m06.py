CELLS = {}
CELLS["sc1a"] = r'''import numpy as np
from math import erf, sqrt, exp
rng = np.random.default_rng(1)
Phi = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

# 1. A coin-flip walk with steps of size sqrt(dt) every dt. As dt -> 0 it becomes Brownian motion (Donsker).
paths = 20_000
for n in [4, 16, 256]:                          # steps per unit of time
    steps = rng.choice([-1.0, 1.0], size=(paths, n)) / np.sqrt(n)
    S = steps.cumsum(axis=1)
    W1 = S[:, -1]
    kurt = np.mean(W1**4) / np.mean(W1**2)**2
    print(f"n={n:>3} steps: Var(W_1) = {W1.var():.3f} (1), kurtosis {kurt:.3f} (walk 3 - 2/n = {3-2/n:.3f}, BM 3),  "
          f"P(max W >= 1) = {np.mean(S.max(axis=1) >= 1 - 1e-12):.4f} (BM {2*(1-Phi(1)):.4f})")
print("the end point is Gaussian quickly (CLT); path functionals like the maximum converge more slowly")

# 2. Moments of W_t from exact Gaussian increments at t = 0.5, 1, 2
t = np.array([0.5, 1.0, 2.0])
dW = rng.normal(0, np.sqrt(np.diff(np.r_[0, t])), size=(400_000, 3))
W = dW.cumsum(axis=1)
print("\n  t    E[W^2] (t)   E[W^4] (3t^2)   E[e^W] (e^(t/2))")
for j, tj in enumerate(t):
    print(f"{tj:>4}   {np.mean(W[:, j]**2):.4f} ({tj:.4f})   {np.mean(W[:, j]**4):.4f} ({3*tj**2:.4f})"
          f"      {np.mean(np.exp(W[:, j])):.4f} ({exp(tj/2):.4f})")
print(f"\nE[W_0.5 W_2] = {np.mean(W[:,0]*W[:,2]):.4f}   theory min(s,t) = 0.5")
print(f"E[W_1 W_2]   = {np.mean(W[:,1]*W[:,2]):.4f}   theory 1.0")
print(f"P(W_1 > 0 and W_2 > 0) = {np.mean((W[:,1] > 0) & (W[:,2] > 0)):.4f}   theory 1/4 + arcsin(1/sqrt2)/(2 pi) = 3/8 = 0.375")

# 3. Scaling: c^(-1/2) W_(ct) is again a Brownian motion. Check its variance at time 1 for c = 4 (uses W at time 2 and c = 2)
print(f"\nVar(W_2 / sqrt 2) = {np.var(W[:, 2] / np.sqrt(2)):.4f}   theory 1 (Brownian scaling)")
# A fake: X_t = sqrt(t) Z has the right marginals but the wrong increments
Z = rng.normal(size=400_000)
inc = (np.sqrt(2) - 1) * Z                       # X_2 - X_1
print(f"fake X_t = sqrt(t) Z: Var(X_2 - X_1) = {inc.var():.4f}, but Brownian motion needs t - s = 1")'''
CELLS["sc1b"] = r'''import numpy as np
rng = np.random.default_rng(2)
T, nmax = 1.0, 2**16
dW = rng.normal(0, np.sqrt(T / nmax), nmax)     # one path on a fine grid of 65,536 steps
W = np.r_[0, dW.cumsum()]

print(" steps n   quadratic variation   total variation   theory E[TV] = sqrt(2nT/pi)")
for k in [2, 4, 6, 8, 10, 12, 14, 16]:
    n = 2**k
    inc = np.diff(W[:: nmax // n])               # the same path, sampled on a coarser grid
    print(f"{n:>8}   {np.sum(inc**2):>12.4f}        {np.sum(np.abs(inc)):>10.2f}        {np.sqrt(2*n*T/np.pi):>8.2f}")
print("quadratic variation settles at T = 1; total variation doubles every time n quadruples")

# Theory: Var(sum of squared increments) = 2 T^2 / n. Check across many paths at n = 64 and n = 1024
for n in [64, 1024]:
    inc = rng.normal(0, np.sqrt(T / n), size=(4000, n))
    qv = (inc**2).sum(axis=1)
    print(f"\nn = {n:>4}: mean QV {qv.mean():.4f} (T = 1),  sd of QV {qv.std():.4f}  (theory sqrt(2/n) = {np.sqrt(2/n):.4f})")

# Cross variation of W with t, and of two independent Brownian motions, both vanish
n = nmax
B = rng.normal(0, np.sqrt(T / n), n)
print(f"\nsum dW dt = {np.sum(dW * (T/n)):.2e},   sum dW dB = {np.sum(dW * B):+.4f}  (both -> 0: dW dt = 0, dW dB = 0)")

# Realised variance of a 20%-vol stock: sampling daily or every minute gives the same answer
sigma = 0.20
for n, name in [(252, "daily"), (252*375, "1-minute")]:
    r = sigma * rng.normal(0, np.sqrt(1 / n), n)
    print(f"{name:>9} returns: sum r^2 = {np.sum(r**2):.4f} (sigma^2 T = 0.04),  sum |r| = {np.sum(np.abs(r)):.2f}"
          f"  (theory {sigma*np.sqrt(2*n/np.pi):.2f})")'''
CELLS["sc1c"] = r'''import numpy as np
from math import erf, sqrt, pi
rng = np.random.default_rng(3)
Phi = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
T, a, paths = 1.0, 1.0, 20_000

print("Running maximum: P(max W_t over [0,1] >= 1). Exact 2(1 - Phi(1)) =", f"{2*(1-Phi(a/sqrt(T))):.4f}", " (each estimate +/- 0.003)")
for n in [16, 64, 256, 1024]:
    dt = T / n
    W = rng.normal(0, sqrt(dt), size=(paths, n)).cumsum(axis=1)
    M = np.maximum(W.max(axis=1), 0)
    shift = 0.5826 * sqrt(dt)                     # Broadie-Glasserman-Kou continuity correction
    print(f"  monitored {n:>4} times: {np.mean(M >= a):.4f}   with barrier moved down by 0.5826 sqrt(dt): {np.mean(M >= a - shift):.4f}")

# Brownian-bridge correction: between grid points, P(cross a | W_i = x, W_(i+1) = y) = exp(-2(a-x)(a-y)/dt)
n = 64; dt = T / n
W = np.c_[np.zeros(paths), rng.normal(0, sqrt(dt), size=(paths, n)).cumsum(axis=1)]
x, y = W[:, :-1], W[:, 1:]
p_cross = np.where((x < a) & (y < a), np.exp(-2 * (a - x) * (a - y) / dt), 1.0)
p_hit = 1 - np.prod(1 - p_cross, axis=1)
print(f"  64 steps plus the bridge crossing formula: {p_hit.mean():.4f}   (no bias left)")

# Max has the law of |W_T|; joint reflection: P(max >= a, W_T <= b) = P(W_T >= 2a - b)
n = 1024; dt = T / n
W = rng.normal(0, sqrt(dt), size=(paths, n)).cumsum(axis=1)
M, WT = np.maximum(W.max(axis=1), 0), W[:, -1]
print(f"\nE[max] = {M.mean():.4f}  (exact sqrt(2T/pi) = {sqrt(2*T/pi):.4f}; a grid of 1024 steps misses about 0.5826 sqrt(dt) = {0.5826/32:.4f})")
print(f"P(max >= 1 and W_1 <= 0) = {np.mean((M >= 1) & (WT <= 0)):.4f}   exact P(W_1 >= 2) = {1-Phi(2):.4f}")

# First passage time to a = 1: tau = a^2 / Z^2 has the same law (from P(tau <= t) = 2(1 - Phi(a/sqrt t)))
Z = rng.normal(size=1_000_000)
tau = a**2 / Z**2
print(f"\nfirst passage to 1: median {np.median(tau):.3f}  (exact 1/0.6745^2 = {1/0.67449**2:.3f}),  "
      f"P(tau <= 1) = {np.mean(tau <= 1):.4f} (exact {2*(1-Phi(1)):.4f})")
for N in [10**3, 10**4, 10**5, 10**6]:
    print(f"  sample mean of tau from {N:>7} draws: {tau[:N].mean():>10.1f}   (E[tau] is infinite, so this never settles)")'''

CELLS["sc2a"] = r'''import numpy as np
rng = np.random.default_rng(4)
s, t, paths = 1.0, 3.0, 400_000
Ws = rng.normal(0, np.sqrt(s), paths)
Wt = Ws + rng.normal(0, np.sqrt(t - s), paths)

# Check E[M_t | F_s] = M_s by grouping paths on W_s (a Markov process, so W_s carries all of F_s that matters)
theta = 0.8
mart = {
    "W_t":                    (lambda w, u: w),
    "W_t^2 - t":              (lambda w, u: w**2 - u),
    "W_t^3 - 3t W_t":         (lambda w, u: w**3 - 3 * u * w),
    "exp(0.8 W_t - 0.32 t)":  (lambda w, u: np.exp(theta * w - theta**2 * u / 2)),
    "W_t^2 (not a martingale)": (lambda w, u: w**2),
}
bins = np.array([-2.0, -1.0, 0.0, 1.0, 2.0])
idx = np.digitize(Ws, bins)
print("average of M_t over paths with W_s in each bin, minus the average of M_s in that bin (should be ~0)")
print(f"{'process':>26}" + "".join(f"{lab:>10}" for lab in ["<-2", "-2..-1", "-1..0", "0..1", "1..2", ">2"]))
for name, f in mart.items():
    Mt, Ms = f(Wt, t), f(Ws, s)
    gaps = [Mt[idx == k].mean() - Ms[idx == k].mean() for k in range(6)]
    print(f"{name:>26}" + "".join(f"{g:>10.3f}" for g in gaps))
print("W_t^2 drifts up by t - s = 2 in every bin: that drift is exactly what subtracting t removes")

# Conditional expectation as regression: E[W_s | W_t] = (s/t) W_t (Brownian bridge), residual variance s(t-s)/t
b = np.sum(Ws * Wt) / np.sum(Wt**2)
res = Ws - b * Wt
print(f"\nregress W_s on W_t: slope {b:.4f} (s/t = {s/t:.4f}), residual variance {res.var():.4f} (s(t-s)/t = {s*(t-s)/t:.4f})")
print(f"residual is uncorrelated with W_t and W_t^2: {np.corrcoef(res, Wt)[0,1]:+.4f}, {np.corrcoef(res, Wt**2)[0,1]:+.4f}")'''
CELLS["sc2b"] = r'''import numpy as np
rng = np.random.default_rng(5)

def exit_corridor(a, b, mu=0.0, paths=8000, dt=1e-3, tmax=60.0):
    """Simulate X = mu t + W until it leaves (-b, a). Returns hit-a-first flags and exit times."""
    x = np.zeros(paths); tau = np.full(paths, np.nan); up = np.zeros(paths, bool)
    alive = np.ones(paths, bool); t = 0.0; sd = np.sqrt(dt)
    while alive.any() and t < tmax:
        k = np.flatnonzero(alive)
        x[k] += mu * dt + sd * rng.standard_normal(k.size)
        t += dt
        out_hi, out_lo = x[k] >= a, x[k] <= -b
        done = out_hi | out_lo
        tau[k[done]] = t; up[k[out_hi]] = True; alive[k[done]] = False
    return up, tau

a, b = 1.0, 2.0
up, tau = exit_corridor(a, b)
print(f"no drift, corridor (-{b}, {a}):")
print(f"  P(hit {a} first) = {up.mean():.4f}   optional stopping on W:        b/(a+b) = {b/(a+b):.4f}")
print(f"  E[tau]          = {tau.mean():.4f}   optional stopping on W^2 - t:  ab      = {a*b:.4f}")
ac, bc = a + 0.5826 * np.sqrt(1e-3), b + 0.5826 * np.sqrt(1e-3)
print(f"  (checking only every dt lets the path overshoot; widening both barriers by 0.5826 sqrt(dt) gives ab = {ac*bc:.4f})")

mu = 0.5
up, tau = exit_corridor(a, b, mu)
p = (1 - np.exp(2 * mu * b)) / (np.exp(-2 * mu * a) - np.exp(2 * mu * b))
ET = (p * a - (1 - p) * b) / mu
print(f"\ndrift mu = {mu}:")
print(f"  P(hit {a} first) = {up.mean():.4f}   martingale exp(-2 mu X): {p:.4f}")
print(f"  E[tau]          = {tau.mean():.4f}   Wald, E[X_tau] = mu E[tau]: {ET:.4f}")
pc = (1 - np.exp(2 * mu * bc)) / (np.exp(-2 * mu * ac) - np.exp(2 * mu * bc))
print(f"  same formulas with the widened barriers: P {pc:.4f}, E[tau] {(pc*ac - (1-pc)*bc)/mu:.4f}")

# Laplace transform of the first passage time to a: E[exp(-lam tau_a)] = exp(-a sqrt(2 lam)), from exp(theta W - theta^2 t/2)
Z = rng.normal(size=2_000_000)
tau_a = a**2 / Z**2                               # exact law of the first passage time to a
for lam in [0.5, 1.0, 2.0]:
    print(f"E[exp(-{lam} tau_1)] = {np.mean(np.exp(-lam * tau_a)):.4f}   theory exp(-sqrt(2 lam)) = {np.exp(-np.sqrt(2*lam)):.4f}")'''
CELLS["sc2c"] = r'''import numpy as np
from math import erfc, sqrt
rng = np.random.default_rng(6)

# Where optional stopping fails: wait until W first hits +1. Then W_tau = 1, yet W_0 = 0.
# Stop at min(tau, T) instead and the theorem holds for every T, because the stopping time is bounded.
# Exact simulation: draw W_T, then the running maximum given W_T from the reflection principle,
#   M_T = (W_T + sqrt(W_T^2 - 2 T ln U)) / 2
paths = 2_000_000
for T in [1, 4, 16, 100]:
    WT = rng.normal(0, np.sqrt(T), paths)
    M = 0.5 * (WT + np.sqrt(WT**2 - 2 * T * np.log(rng.random(paths))))
    hit = M >= 1
    xs = np.where(hit, 1.0, WT)                   # W at min(tau, T)
    print(f"T = {T:>3}: P(hit 1 by T) = {hit.mean():.3f} (2(1-Phi(1/sqrt T)) = {erfc(1/sqrt(2*T)):.3f}),"
          f"  E[W at min(tau,T)] = {xs.mean():+.4f} (0),  mean on paths not yet at 1: {xs[~hit].mean():+.2f}")
print("as T grows almost every path wins 1, and the few that haven't carry an ever larger loss: the mean stays 0")

# Doob's maximal inequalities for W on [0, 1]
n = 1000; dt = 1 / n
W = rng.normal(0, np.sqrt(dt), size=(10_000, n)).cumsum(axis=1)
Mabs = np.abs(W).max(axis=1)
for c in [1.5, 2.0, 3.0]:
    print(f"\nP(max |W| >= {c}) = {np.mean(Mabs >= c):.4f}   Doob bound E[W_1^2]/c^2 = {1/c**2:.4f}"
          f"   reflection bound 4(1 - Phi(c)) = {2*erfc(c/sqrt(2)):.4f}")
print(f"\nE[max |W|^2] = {np.mean(Mabs**2):.3f}   Doob L2 bound 4 E[W_1^2] = 4")
print(f"E[(max W)^2] = {np.mean(np.maximum(W.max(axis=1),0)**2):.3f}   exact 1 (max W has the law of |W_1|)")'''

CELLS["sc3a"] = r'''import numpy as np
rng = np.random.default_rng(7)
T, nmax = 1.0, 2**14
W = np.r_[0, rng.normal(0, np.sqrt(T / nmax), nmax).cumsum()]
WT = W[-1]
print(f"one path: W_T = {WT:.4f}.  Targets: Ito (W_T^2 - T)/2 = {(WT**2-T)/2:.4f},  "
      f"Stratonovich W_T^2/2 = {WT**2/2:.4f},  right point (W_T^2 + T)/2 = {(WT**2+T)/2:.4f}")
print(" steps n     left (Ito)   midpoint avg   right point   right - left = sum dW^2")
for k in [4, 6, 8, 10, 12, 14]:
    n = 2**k
    w = W[:: nmax // n]
    d = np.diff(w)
    left, right, mid = np.sum(w[:-1] * d), np.sum(w[1:] * d), np.sum(0.5 * (w[:-1] + w[1:]) * d)
    print(f"{n:>8}   {left:>10.4f}   {mid:>11.4f}   {right:>11.4f}   {right-left:>10.4f}")
print("left and right sums never meet: they differ by the quadratic variation, which tends to T, not 0.")
print("the endpoint average is exactly W_T^2/2 on any grid, because (w_i + w_(i+1))(w_(i+1) - w_i)/2 telescopes")

# Across paths: the Ito integral has mean 0 and variance E[int W^2 dt] = T^2/2 (isometry)
paths, n = 20_000, 500
dW = rng.normal(0, np.sqrt(T / n), size=(paths, n))
Wl = np.c_[np.zeros(paths), dW.cumsum(axis=1)[:, :-1]]
I = np.sum(Wl * dW, axis=1)
S = np.sum((Wl + 0.5 * dW) * dW, axis=1)
print(f"\nIto sum:          mean {I.mean():+.4f} (0),    variance {I.var():.4f} (T^2/2 = {T**2/2})")
print(f"Stratonovich sum: mean {S.mean():+.4f} (T/2 = 0.5),  so it is not a martingale")
WTs = dW.sum(axis=1)
print(f"max |Ito sum - (W_T^2 - T)/2| over paths with n = 500: {np.abs(I - (WTs**2 - T)/2).max():.3f}  (shrinks like 1/sqrt n)")

# Martingale check: E[I_T | F_(T/2)] = I_(T/2). Group by I at the half-way point
h = n // 2
Ih = np.sum(Wl[:, :h] * dW[:, :h], axis=1)
q = np.quantile(Ih, [0.2, 0.4, 0.6, 0.8])
k = np.digitize(Ih, q)
print("E[I_T - I_(T/2) | I_(T/2) in each quintile]:", " ".join(f"{(I-Ih)[k==j].mean():+.4f}" for j in range(5)))'''
CELLS["sc3b"] = r'''import numpy as np
rng = np.random.default_rng(8)
T, n, paths = 2.0, 400, 20_000
dt = T / n
t = np.arange(n) * dt                               # left end points
dW = rng.normal(0, np.sqrt(dt), size=(paths, n))
W = dW.cumsum(axis=1)
Wl = np.c_[np.zeros(paths), W[:, :-1]]

A = (Wl + 0.5 * dW).sum(axis=1) * dt                # int_0^T W_t dt  (trapezoid)
B = (t * dW).sum(axis=1)                            # int_0^T t dW_t
C = ((T - t) * dW).sum(axis=1)                      # int_0^T (T - t) dW_t
WT = W[:, -1]
print(f"T = {T}")
print(f"int W dt:       mean {A.mean():+.4f}, variance {A.var():.4f}   theory N(0, T^3/3) = {T**3/3:.4f}")
print(f"int t dW:       mean {B.mean():+.4f}, variance {B.var():.4f}   theory int t^2 dt  = {T**3/3:.4f}")
print(f"int (T-t) dW:   variance {C.var():.4f}, and corr with int W dt = {np.corrcoef(A, C)[0,1]:.5f}  (they are the same variable)")
print(f"Ito product rule T W_T = int t dW + int W dt:  max gap {np.abs(T*WT - B - A).max():.2e}")
print(f"Cov(int W dt, W_T) = {np.mean(A*WT):.4f}   theory T^2/2 = {T**2/2:.4f}")
print(f"Cov(int W dt, int t dW) = {np.mean(A*B):.4f}   theory int (T-t) t dt = T^3/6 = {T**3/6:.4f}")
k3 = np.mean(((A - A.mean()) / A.std())**3); k4 = np.mean(((A - A.mean()) / A.std())**4)
print(f"skew {k3:+.3f}, kurtosis {k4:.3f}  (normal: 0 and 3)")

# A random integrand: int_0^T W^2 dW has variance E[int W^4 dt] = int 3t^2 dt = T^3
I2 = (Wl**2 * dW).sum(axis=1)
se_var = np.std((I2 - I2.mean())**2) / np.sqrt(paths)
print(f"\nint W^2 dW: mean {I2.mean():+.4f} (0), variance {I2.var():.3f} +/- {se_var:.2f} (isometry: T^3 = {T**3:.3f})")
print(f"by Ito's lemma it equals W_T^3/3 - int W dt:  root-mean-square gap {np.sqrt(np.mean((I2 - (WT**3/3 - A))**2)):.3f}"
      f" against a typical size {I2.std():.2f} (the gap is discretisation and shrinks as n grows)")'''
CELLS["sc3c"] = r'''import numpy as np
rng = np.random.default_rng(9)
# The 'same' equation dX = X dW read two ways.
# Ito:          X_T = exp(W_T - T/2), a martingale, E[X_T] = 1
# Stratonovich: X_T = exp(W_T),       E[X_T] = e^(T/2)
T, n, paths = 1.0, 1000, 20_000
dt = T / n
dW = rng.normal(0, np.sqrt(dt), size=(paths, n))
x_ito = np.ones(paths); x_str = np.ones(paths)
for k in range(n):
    x_ito = x_ito + x_ito * dW[:, k]                               # left point: Euler-Maruyama
    pred = x_str + x_str * dW[:, k]
    x_str = x_str + 0.5 * (x_str + pred) * dW[:, k]               # midpoint (Heun): Stratonovich
WT = dW.sum(axis=1)
print(f"Ito scheme:          mean X_T = {x_ito.mean():.4f}  (1),        median {np.median(x_ito):.4f}  (e^(-T/2) = {np.exp(-T/2):.4f})")
print(f"Stratonovich scheme: mean X_T = {x_str.mean():.4f}  (e^(1/2) = {np.exp(0.5):.4f}), median {np.median(x_str):.4f}  (1)")
print(f"pathwise: |Ito - exp(W - T/2)| median {np.median(np.abs(x_ito - np.exp(WT - T/2))):.4f},"
      f"  |Strat - exp(W)| median {np.median(np.abs(x_str - np.exp(WT))):.4f}")
print("conversion rule: dX = b(X) o dW  is the Ito SDE  dX = (1/2) b b' dt + b dW; here b(x) = x adds drift x/2")

# Wong-Zakai: drive an ordinary ODE dx/dt = x * (smoothed noise). The result is the Stratonovich solution
m = 10                                            # smooth W by linear interpolation over blocks of m steps
Wc = np.c_[np.zeros(paths), dW.cumsum(axis=1)][:, ::m]
x_ode = np.exp(Wc[:, -1] - Wc[:, 0])              # exact ODE solution along a piecewise-linear W: x = exp(W)
print(f"ODE driven by piecewise-linear W: mean {x_ode.mean():.4f}, the Stratonovich answer e^(1/2)")'''

CELLS["sc4a"] = r'''import numpy as np
rng = np.random.default_rng(10)
S0, mu, sigma, T = 100.0, 0.08, 0.30, 2.0
n, paths = 500, 20_000
dt = T / n
dW = rng.normal(0, np.sqrt(dt), size=(paths, n))

# Simulate dS = mu S dt + sigma S dW with small Euler steps, then look at ln S
S = np.full(paths, S0)
for k in range(n):
    S = S * (1 + mu * dt + sigma * dW[:, k])
L = np.log(S / S0)
print("Ito's lemma: d ln S = (mu - sigma^2/2) dt + sigma dW")
print(f"  mean of ln(S_T/S_0) = {L.mean():.4f}   (mu - sigma^2/2) T = {(mu - sigma**2/2)*T:.4f}"
      f"     naive calculus would say mu T = {mu*T:.4f}")
print(f"  variance            = {L.var():.4f}   sigma^2 T = {sigma**2*T:.4f}")
print(f"  mean of S_T         = {S.mean():.2f}    S_0 e^(mu T) = {S0*np.exp(mu*T):.2f}")
print(f"  median of S_T       = {np.median(S):.2f}    S_0 e^((mu - sigma^2/2) T) = {S0*np.exp((mu-sigma**2/2)*T):.2f}")
exact = S0 * np.exp((mu - sigma**2/2) * T + sigma * dW.sum(axis=1))
print(f"  pathwise: median |Euler - exact| / exact = {np.median(np.abs(S/exact - 1)):.4f}  (same Brownian path)")

# Ito on S^2: S^2 is a GBM with drift 2 mu + sigma^2
print(f"\nE[S_T^2] = {np.mean(exact**2):,.0f}   S_0^2 e^((2 mu + sigma^2) T) = {S0**2*np.exp((2*mu+sigma**2)*T):,.0f}")

# Leveraged ETF: rebalanced to 3x every day. Log growth 3 mu - 9 sigma^2/2 against mu - sigma^2/2
days = 252 * 10
r = mu / 252 + sigma / np.sqrt(252) * rng.standard_normal((2000, days))
und = np.log1p(r).sum(axis=1) / 10
lev = np.log1p(3 * r).sum(axis=1) / 10
print(f"\n10 years, annual log growth: underlying {und.mean():+.4f} (theory {mu - sigma**2/2:+.4f}),"
      f"  3x daily ETF {lev.mean():+.4f} (theory {3*mu - 9*sigma**2/2:+.4f})")'''
CELLS["sc4b"] = r'''import numpy as np
rng = np.random.default_rng(41)
# Ornstein-Uhlenbeck dX = kappa (theta - X) dt + sigma dW, simulated exactly as an AR(1)
kappa, theta, sigma, x0 = 3.0, 1.0, 0.5, 3.0
dt, n, paths = 0.01, 200, 20_000
a = np.exp(-kappa * dt); sd = sigma * np.sqrt((1 - a**2) / (2 * kappa))
X = np.full(paths, x0); out = {}
for k in range(1, n + 1):
    X = theta + a * (X - theta) + sd * rng.standard_normal(paths)
    if k in (10, 50, 200): out[k * dt] = X.copy()
print("OU, exact AR(1) steps")
for t, x in out.items():
    m = theta + (x0 - theta) * np.exp(-kappa * t); v = sigma**2 * (1 - np.exp(-2 * kappa * t)) / (2 * kappa)
    print(f"  t = {t:>4}: mean {x.mean():.4f} (theory {m:.4f}),  variance {x.var():.5f} (theory {v:.5f})")
print(f"  stationary variance sigma^2/(2 kappa) = {sigma**2/(2*kappa):.5f},  half-life ln2/kappa = {np.log(2)/kappa:.3f}")

# Fit the AR(1) back to one long path and recover kappa, theta, sigma
N = 100_000
z = rng.standard_normal(N); y = np.empty(N); y[0] = theta
for i in range(1, N): y[i] = theta + a * (y[i-1] - theta) + sd * z[i]
b, c = np.polyfit(y[:-1], y[1:], 1)
k_hat = -np.log(b) / dt; th_hat = c / (1 - b)
s_hat = np.std(y[1:] - b * y[:-1] - c) * np.sqrt(2 * k_hat / (1 - b**2))
print(f"\nfit on {N:,} steps ({N*dt:.0f} time units): kappa {k_hat:.3f} (3; standard error about sqrt(2 kappa / {N*dt:.0f}) = {np.sqrt(2*kappa/(N*dt)):.3f}),"
      f" theta {th_hat:.3f} (1), sigma {s_hat:.4f} (0.5)")

# CIR dr = kappa (theta - r) dt + sigma sqrt(r) dW, full-truncation Euler. Mean matches OU's; Feller condition decides zero hits
for sig in [0.10, 0.30]:
    k2, th2, r0, h, m = 0.5, 0.04, 0.04, 1/252, 252 * 5
    r = np.full(10_000, r0); touched = np.zeros(10_000, bool)
    for _ in range(m):
        rp = np.maximum(r, 0)
        r = r + k2 * (th2 - rp) * h + sig * np.sqrt(rp * h) * rng.standard_normal(10_000)
        touched |= r <= 1e-4
    feller = 2 * k2 * th2 / sig**2
    print(f"CIR sigma = {sig}: 2 kappa theta / sigma^2 = {feller:.2f};  mean r_5 = {np.maximum(r,0).mean():.4f} (theta = 0.04);"
          f"  share of paths that reach ~0: {touched.mean():.3f}")'''
CELLS["sc4c"] = r'''import numpy as np
rng = np.random.default_rng(12)
# Strong error E|X_T - exact| for GBM, Euler-Maruyama vs Milstein, on the same Brownian paths
S0, mu, sigma, T = 1.0, 0.05, 0.5, 1.0
paths, nfine = 5000, 2**10
dW = rng.normal(0, np.sqrt(T / nfine), size=(paths, nfine))
exact = S0 * np.exp((mu - sigma**2 / 2) * T + sigma * dW.sum(axis=1))

rows = []
for k in [2, 3, 4, 5, 6, 7, 8]:
    n = 2**k; dt = T / n
    dWc = dW.reshape(paths, n, nfine // n).sum(axis=2)       # coarse increments of the SAME paths
    em = np.full(paths, S0); mil = np.full(paths, S0)
    for j in range(n):
        d = dWc[:, j]
        em = em + mu * em * dt + sigma * em * d
        mil = mil + mu * mil * dt + sigma * mil * d + 0.5 * sigma**2 * mil * (d**2 - dt)
    rows.append((dt, np.mean(np.abs(em - exact)), np.mean(np.abs(mil - exact)),
                 S0 * (np.exp(mu * T) - (1 + mu * dt)**n)))   # exact weak bias of EM: E[S_n] = S_0 (1 + mu dt)^n
print("    dt      EM strong   Milstein strong   EM weak bias (exact)")
for dt, e1, e2, w in rows:
    print(f"{dt:>8.4f}   {e1:.5f}     {e2:.6f}         {w:.5f}")
d = np.log([r[0] for r in rows])
s1 = np.polyfit(d, np.log([r[1] for r in rows]), 1)[0]
s2 = np.polyfit(d, np.log([r[2] for r in rows]), 1)[0]
print(f"\nfitted strong orders (slope of log error on log dt): Euler-Maruyama {s1:.2f} (theory 0.5), Milstein {s2:.2f} (theory 1.0)")
w = [r[3] for r in rows]
print(f"weak bias halves when dt halves (order 1): ratios {w[0]/w[1]:.2f}, {w[3]/w[4]:.2f}. Here it is far smaller than the strong error,")
print("which is why pricing (an expectation) tolerates coarse Euler steps but pathwise hedging and multilevel Monte Carlo do not")'''

CELLS["sc5a"] = r'''import numpy as np
from math import erf, sqrt
rng = np.random.default_rng(13)
Phi = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

# Warm-up: Z ~ N(0,1) under P. Weight each draw by exp(theta Z - theta^2/2) and it behaves like N(theta, 1)
theta = 1.5
Z = rng.standard_normal(1_000_000)
w = np.exp(theta * Z - theta**2 / 2)
print(f"E_P[weight] = {w.mean():.4f} (1)")
print(f"reweighted mean {np.mean(w*Z):.4f} (theta = {theta}), reweighted variance {np.mean(w*Z**2) - np.mean(w*Z)**2:.4f} (1)")
print(f"reweighted P(Z > 2) = {np.mean(w*(Z > 2)):.4f}   N(theta,1) gives 1 - Phi(0.5) = {1-Phi(0.5):.4f}")

# Girsanov for paths: under P, W is driftless. With Z_T = exp(theta W_T - theta^2 T/2), W is BM with drift theta under Q.
T, n, paths = 2.0, 200, 50_000
dW = rng.normal(0, np.sqrt(T / n), size=(paths, n))
W = dW.cumsum(axis=1)
th = 0.4
ZT = np.exp(th * W[:, -1] - th**2 * T / 2)
tgrid = np.arange(1, n + 1) * T / n
print(f"\npaths: weighted E[W_t] at t = 0.5, 1, 2: " +
      ", ".join(f"{np.mean(ZT * W[:, int(t*n/T)-1]):.3f} ({th*t:.2f})" for t in [0.5, 1, 2]))
print(f"weighted Var(W_T) = {np.mean(ZT*W[:,-1]**2) - np.mean(ZT*W[:,-1])**2:.3f} (T = {T}): the drift moves, the variance does not")
qv = np.sum(dW**2, axis=1)
print(f"quadratic variation: plain average {qv.mean():.4f}, weighted average {np.mean(ZT*qv):.4f} (T = 2 path by path, so no measure can move it)")
M = np.maximum(W.max(axis=1), 0)
a = 1.5
exact = (1 - Phi((a - th*T)/sqrt(T))) + np.exp(2*th*a) * (1 - Phi((a + th*T)/sqrt(T)))
print(f"P_Q(max W >= {a}) by reweighting driftless paths: {np.mean(ZT*(M >= a)):.4f};  drifted-BM formula {exact:.4f} (grid misses a little)")

# The price of reweighting: Var(Z_T) = exp(theta^2 T) - 1, effective sample size n / exp(theta^2 T)
for th in [0.2, 0.5, 1.0, 1.5]:
    z = np.exp(th * W[:, -1] - th**2 * T / 2)
    ess = z.sum()**2 / np.sum(z**2)
    print(f"theta {th}: Var(Z) {z.var():8.2f} (theory {np.exp(th**2*T)-1:8.2f}),  effective sample {ess:8.0f} of {paths} (theory {paths*np.exp(-th**2*T):8.0f})")'''
CELLS["sc5b"] = r'''import numpy as np
from math import erf, sqrt, log, exp
rng = np.random.default_rng(14)
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
def bs_call(S, K, r, s, T):
    d1 = (log(S/K) + (r + s*s/2) * T) / (s * sqrt(T)); return S * N(d1) - K * exp(-r*T) * N(d1 - s*sqrt(T))

S0, K, r, mu, sigma, T = 100.0, 110.0, 0.06, 0.14, 0.25, 1.0
theta = (mu - r) / sigma
paths = 1_000_000
W = rng.normal(0, sqrt(T), paths)                          # real-world Brownian motion at T
ST = S0 * np.exp((mu - sigma**2/2) * T + sigma * W)         # real-world stock prices
pay = np.exp(-r * T) * np.maximum(ST - K, 0)
Z = np.exp(-theta * W - theta**2 * T / 2)                   # dQ/dP
print(f"market price of risk theta = (mu - r)/sigma = {theta:.3f}")
print(f"E_P[S_T]            = {ST.mean():.3f}   S_0 e^(mu T) = {S0*exp(mu*T):.3f}")
print(f"E_P[Z S_T]          = {np.mean(Z*ST):.3f}   S_0 e^(r T)  = {S0*exp(r*T):.3f}  (under Q the stock earns r)")
print(f"\ncall K = {K}:")
print(f"  naive real-world average of discounted payoff = {pay.mean():.3f}   (wrong: it prices in the risk premium)")
print(f"  real-world paths weighted by Z (Girsanov)     = {np.mean(Z*pay):.3f}")
STq = S0 * np.exp((r - sigma**2/2) * T + sigma * rng.normal(0, sqrt(T), paths))
print(f"  paths simulated under Q directly              = {np.mean(np.exp(-r*T)*np.maximum(STq - K, 0)):.3f}")
print(f"  Black-Scholes formula                         = {bs_call(S0, K, r, sigma, T):.3f}")
se = np.std(Z*pay) / sqrt(paths)
print(f"  standard error of the weighted estimate: {se:.3f}; plain Q simulation: {np.std(np.exp(-r*T)*np.maximum(STq-K,0))/sqrt(paths):.3f}")

# State-price density xi_T = e^(-rT) Z_T prices every asset: E_P[xi_T S_T] = S_0, E_P[xi_T] = bond price
xi = np.exp(-r * T) * Z
print(f"\nE_P[xi_T S_T] = {np.mean(xi*ST):.3f} (S_0 = 100),  E_P[xi_T] = {xi.mean():.4f} (e^(-rT) = {exp(-r*T):.4f})")
print(f"corr(xi_T, S_T) = {np.corrcoef(xi, ST)[0,1]:.3f}: states where the market is down are expensive")'''
CELLS["sc5c"] = r'''import numpy as np
from math import erf, sqrt, log, exp
rng = np.random.default_rng(15)
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))
S0, K, r, sigma, T = 100.0, 120.0, 0.05, 0.2, 1.0
d1 = (log(S0/K) + (r + sigma**2/2) * T) / (sigma * sqrt(T)); d2 = d1 - sigma * sqrt(T)
paths = 1_000_000
W = rng.normal(0, sqrt(T), paths)
ST = S0 * np.exp((r - sigma**2/2) * T + sigma * W)        # under Q
print("Two probabilities in the Black-Scholes formula:")
print(f"  Q(S_T > K)                       = {np.mean(ST > K):.4f}   N(d2) = {N(d2):.4f}")
print(f"  e^(-rT) E_Q[S_T 1(S_T>K)] / S_0  = {exp(-r*T)*np.mean(ST*(ST > K))/S0:.4f}   N(d1) = {N(d1):.4f}")
# Under the stock measure, dQ^S/dQ = S_T/(S_0 e^(rT)) and S has drift r + sigma^2
STs = S0 * np.exp((r + sigma**2/2) * T + sigma * rng.normal(0, sqrt(T), paths))
print(f"  simulate under Q^S, drift r + sigma^2: Q^S(S_T > K) = {np.mean(STs > K):.4f}   N(d1)")

# Importance sampling by Girsanov: a far out-of-the-money digital pays 1 if S_T > 200 (Q-probability tiny)
K2 = 200.0
p_true = N((log(S0/K2) + (r - sigma**2/2) * T) / (sigma * sqrt(T)))
n = 100_000
plain = (S0 * np.exp((r - sigma**2/2)*T + sigma * rng.normal(0, sqrt(T), n)) > K2).astype(float)
b = (log(K2/S0) - (r - sigma**2/2) * T) / sigma               # shift W so the median path ends at the strike
Wb = rng.normal(b, sqrt(T), n)                                 # sample W with drift b/T ...
w = np.exp(-(b/T) * Wb + (b/T)**2 * T / 2)                     # ... and weight back to Q
isamp = w * (S0 * np.exp((r - sigma**2/2)*T + sigma * Wb) > K2)
print(f"\ndigital paying 1 if S_T > {K2:.0f}: exact Q-probability {p_true:.3e}")
print(f"  plain Monte Carlo, {n:,} paths:   {plain.mean():.3e}  +/- {plain.std()/sqrt(n):.1e}")
print(f"  shifted drift + weights:          {isamp.mean():.3e}  +/- {isamp.std()/sqrt(n):.1e}")
print(f"  variance reduction factor about {(p_true*(1-p_true)) / isamp.var():,.0f}")'''

CELLS["sc6a"] = r'''import numpy as np
rng = np.random.default_rng(16)
# The generator L f(x) = lim (E_x[f(X_h)] - f(x)) / h. For OU dX = kappa(theta - X) dt + sigma dW:
#   L f = kappa (theta - x) f' + (sigma^2 / 2) f''
kappa, theta, sigma, x = 2.0, 0.0, 0.8, 1.0
f, f1, f2 = (lambda y: y**3), (lambda y: 3*y**2), (lambda y: 6*y)
Lf = kappa*(theta - x)*f1(x) + 0.5*sigma**2*f2(x)
print(f"f(x) = x^3 at x = {x}: generator formula Lf = {Lf:.4f}")
Zs = rng.standard_normal(4_000_000)
for h in [0.1, 0.01, 0.001]:
    a = np.exp(-kappa*h); m = theta + (x - theta)*a; v = sigma**2*(1 - a*a)/(2*kappa)
    # exact E[X_h^3] for a normal, so no Monte Carlo noise: m^3 + 3 m v
    exact_diff = ((m**3 + 3*m*v) - f(x)) / h
    mc = (np.mean(f(m + np.sqrt(v)*Zs)) - f(x)) / h
    print(f"  h = {h:<6}: (E[f(X_h)] - f(x))/h = {exact_diff:.4f} exactly,  by simulation {mc:.4f}")
print("the simulated version gets noisier as h shrinks: noise / h. Generators are computed, not simulated")

# Dynkin / exit problems: u(x) = P(BM with drift mu hits a before -b) solves (1/2) u'' + mu u' = 0
mu, a, b = 0.5, 1.0, 2.0
M = 300; xs = np.linspace(-b, a, M + 1); hx = xs[1] - xs[0]
A = np.zeros((M + 1, M + 1)); rhs = np.zeros(M + 1)
A[0, 0] = A[M, M] = 1; rhs[M] = 1
for i in range(1, M):
    A[i, i-1] = 0.5/hx**2 - mu/(2*hx); A[i, i] = -1/hx**2; A[i, i+1] = 0.5/hx**2 + mu/(2*hx)
u = np.linalg.solve(A, rhs)
i0 = np.argmin(np.abs(xs))
p = (1 - np.exp(2*mu*b)) / (np.exp(-2*mu*a) - np.exp(2*mu*b))
print(f"\nboundary value problem (1/2)u'' + mu u' = 0: u(0) = {u[i0]:.4f};  optional stopping formula {p:.4f}")
# Expected exit time: (1/2) u'' + mu u' = -1, u = 0 at both ends
rhs2 = -np.ones(M + 1); rhs2[0] = rhs2[M] = 0
v = np.linalg.solve(A, rhs2)
print(f"expected exit time from the ODE: {v[i0]:.4f};  Wald formula (p a - (1-p) b)/mu = {(p*a - (1-p)*b)/mu:.4f}")
A0 = A.copy()
for i in range(1, M): A0[i, i-1] = A0[i, i+1] = 0.5/hx**2
print(f"no drift: exit time at 0 = {np.linalg.solve(A0, rhs2)[i0]:.4f}  (ab = {a*b})")'''
CELLS["sc6b"] = r'''import numpy as np
from math import erf, sqrt, log, exp, cosh, cos
rng = np.random.default_rng(17)
N = lambda x: 0.5 * (1 + erf(x / sqrt(2)))

# 1. Heat equation: u(t,x) = E[g(x + W_(T-t))] with g = cos solves u_t + (1/2) u_xx = 0, so u = cos(x) e^(-(T-t)/2)
x, tau = 0.3, 1.5
Z = rng.standard_normal(1_000_000)
print(f"heat equation, g = cos: Monte Carlo {np.mean(np.cos(x + sqrt(tau)*Z)):.4f};  closed form cos(x) e^(-tau/2) = {cos(x)*exp(-tau/2):.4f}")

# 2. Black-Scholes PDE: Feynman-Kac with discounting r. Monte Carlo of e^(-rT) (S_T - K)+ under Q vs the formula
S0, K, r, s, T = 100.0, 105.0, 0.05, 0.3, 0.75
Z2 = rng.standard_normal(1_000_000)
ST = S0 * np.exp((r - s*s/2)*T + s*sqrt(T)*Z2)
pay = exp(-r*T) * np.maximum(ST - K, 0)
d1 = (log(S0/K) + (r + s*s/2)*T)/(s*sqrt(T))
bs = S0*N(d1) - K*exp(-r*T)*N(d1 - s*sqrt(T))
print(f"Black-Scholes call: Monte Carlo {pay.mean():.4f} +/- {pay.std()/1000:.4f};  formula {bs:.4f}")

# 3. A potential term (killing): u = E[exp(-(c^2/2) int_0^T W^2 ds)] solves u_t + (1/2)u_xx - (c^2/2) x^2 u = 0.
#    Closed form (Cameron-Martin): (cosh cT)^(-1/2)
paths, n = 20_000, 1000
for c, T2 in [(1.0, 1.0), (np.sqrt(2), 1.0), (1.0, 3.0)]:
    dt = T2 / n
    W = np.zeros(paths); integ = np.zeros(paths)
    for _ in range(n):
        Wn = W + sqrt(dt) * rng.standard_normal(paths)
        integ += 0.5 * (W*W + Wn*Wn) * dt; W = Wn
    est = np.exp(-0.5 * c*c * integ)
    print(f"Cameron-Martin c = {c:.3f}, T = {T2}: Monte Carlo {est.mean():.4f} +/- {est.std()/sqrt(paths):.4f};"
          f"  closed form {cosh(c*T2)**-0.5:.4f}")

# 4. Feynman-Kac for OU: u(x) = E[X_T^2 | X_0 = x] = m^2 + v, the solution of u_t + kappa(theta-x)u_x + (sigma^2/2)u_xx = 0
kappa, theta, sigma, x0, T3 = 1.5, 0.2, 0.6, 1.0, 1.0
a = exp(-kappa*T3); m = theta + (x0 - theta)*a; v = sigma**2*(1 - a*a)/(2*kappa)
X = m + sqrt(v) * Z
print(f"OU, E[X_T^2]: Monte Carlo {np.mean(X**2):.4f};  closed form m^2 + v = {m*m + v:.4f}")'''
CELLS["sc6c"] = r'''import numpy as np
from math import erf, sqrt, log, exp
N = np.vectorize(lambda x: 0.5 * (1 + erf(x / sqrt(2))))
# Solve the Black-Scholes PDE backwards from the payoff on a grid in x = ln S, with an explicit scheme:
#   V_tau = (1/2) s^2 V_xx + (r - s^2/2) V_x - r V,  tau = T - t
K, r, s, T = 100.0, 0.05, 0.3, 1.0
x = np.linspace(np.log(K) - 5*s, np.log(K) + 5*s, 301); dx = x[1] - x[0]
S = np.exp(x)
def solve(dt):
    V = np.maximum(S - K, 0.0); tau = 0.0; steps = int(round(T / dt))
    for k in range(steps):
        Vxx = (V[2:] - 2*V[1:-1] + V[:-2]) / dx**2; Vx = (V[2:] - V[:-2]) / (2*dx)
        V[1:-1] = V[1:-1] + dt * (0.5*s*s*Vxx + (r - s*s/2)*Vx - r*V[1:-1])
        tau += dt
        V[0] = 0.0; V[-1] = S[-1] - K*np.exp(-r*tau)          # boundary values
    return V
d1 = (np.log(S/K) + (r + s*s/2)*T) / (s*sqrt(T)); exact = S*N(d1) - K*exp(-r*T)*N(d1 - s*sqrt(T))
inner = (S > 60) & (S < 160)
limit = dx**2 / s**2                                          # stability: dt <= dx^2 / s^2
print(f"grid dx = {dx:.4f}; explicit scheme is stable for dt <= dx^2/s^2 = {limit:.2e}")
for dt in [0.9*limit, 0.5*limit]:
    V = solve(dt)
    print(f"  dt = {dt:.2e}: max |PDE - Black-Scholes| for S in (60,160) = {np.max(np.abs(V - exact)[inner]):.4f}")
V = solve(1.15*limit)
print(f"  dt = {1.15*limit:.2e} (too big): max error {np.max(np.abs(V - exact)[inner]):.3e}  <- the scheme blows up")

V = solve(0.5*limit)
i = np.argmin(np.abs(S - 100))
print(f"\nat S = {S[i]:.2f}: PDE {V[i]:.4f}, formula {exact[i]:.4f}")
# Greeks come free from the grid
delta = (V[i+1] - V[i-1]) / (S[i+1] - S[i-1])
print(f"delta from the grid {delta:.4f};  N(d1) = {N(d1[i]):.4f}")
# And the same number by Monte Carlo (Feynman-Kac read the other way)
rng = np.random.default_rng(18); Z = rng.standard_normal(1_000_000)
mc = np.exp(-r*T) * np.maximum(S[i]*np.exp((r - s*s/2)*T + s*sqrt(T)*Z) - K, 0)
print(f"Monte Carlo at the same S: {mc.mean():.4f} +/- {mc.std()/1000:.4f}")'''
