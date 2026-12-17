CELLS = {}
CELLS["nm1a"] = r'''import numpy as np, math
rng = np.random.default_rng(81)
S0, K, r, sig, T = 100.0, 100.0, 0.05, 0.2, 1.0
N = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
d1 = (math.log(S0 / K) + (r + sig**2 / 2) * T) / (sig * math.sqrt(T)); d2 = d1 - sig * math.sqrt(T)
C = S0 * N(d1) - K * math.exp(-r * T) * N(d2)
disc = math.exp(-r * T)
ST = lambda z: S0 * np.exp((r - sig**2 / 2) * T + sig * math.sqrt(T) * z)
call = lambda z: disc * np.maximum(ST(z) - K, 0)
print(f"Black-Scholes call {C:.4f}\n")
print("     n     RMSE plain   sigma/sqrt(n)   RMSE antithetic (same n draws)")
ns, rp, ra = [100, 1000, 10_000, 100_000], [], []
for n in ns:
    reps = 200
    Z = rng.standard_normal((reps, n))
    est_p = call(Z).mean(axis=1)
    Zh = Z[:, : n // 2]
    est_a = (0.5 * (call(Zh) + call(-Zh))).mean(axis=1)
    rp.append(np.sqrt(np.mean((est_p - C) ** 2))); ra.append(np.sqrt(np.mean((est_a - C) ** 2)))
    sd = call(Z[0]).std(ddof=1)
    print(f"{n:>7}    {rp[-1]:.4f}       {sd/np.sqrt(n):.4f}          {ra[-1]:.4f}")
slope = np.polyfit(np.log(ns), np.log(rp), 1)[0]
print(f"\nlog-log slope of RMSE against n: {slope:.3f}   (theory -0.5)")
print(f"to cut the error 10x you need {10**(-1/slope):.0f}x the paths")

# why antithetic works: the pair's correlation
z = rng.standard_normal(500_000)
for name, f in [("call", call), ("straddle", lambda z: disc * np.abs(ST(z) - K))]:
    a, b = f(z), f(-z)
    rho = np.corrcoef(a, b)[0, 1]
    gain = a.var() / (2 * (0.5 * (a + b)).var())      # per draw: one antithetic pair costs two draws
    print(f"{name:>9}: corr(f(Z), f(-Z)) = {rho:+.3f}   variance gain per draw {gain:.2f}   theory 1/(1+rho) = {1/(1+rho):.2f}")'''

CELLS["nm1b"] = r'''import numpy as np, math
rng = np.random.default_rng(82)
# Arithmetic-average Asian call, 12 monthly fixings. No closed form.
S0, K, r, sig, T, m = 100.0, 100.0, 0.05, 0.2, 1.0, 12
N = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
t = np.arange(1, m + 1) * T / m
# Geometric average is lognormal: closed form (Kemna and Vorst, 1990, discrete version)
muG = math.log(S0) + (r - sig**2 / 2) * t.mean()
vG = sig**2 * np.minimum.outer(t, t).sum() / m**2
sG = math.sqrt(vG)
d1 = (muG - math.log(K) + vG) / sG
geo = math.exp(-r * T) * (math.exp(muG + vG / 2) * N(d1) - K * N(d1 - sG))
print(f"geometric Asian call, closed form: {geo:.4f}")

def paths(n):
    Z = rng.standard_normal((n, m))
    logS = math.log(S0) + np.cumsum((r - sig**2 / 2) * T / m + sig * math.sqrt(T / m) * Z, axis=1)
    return np.exp(logS)
n = 100_000
S = paths(n)
disc = math.exp(-r * T)
Y = disc * np.maximum(S.mean(axis=1) - K, 0)                 # arithmetic payoff
G = disc * np.maximum(np.exp(np.log(S).mean(axis=1)) - K, 0)  # geometric payoff, known mean
X = disc * S[:, -1]                                           # discounted S_T, known mean S0
print(f"geometric Asian by the same paths: {G.mean():.4f} +- {G.std(ddof=1)/np.sqrt(n):.4f}  (checks the simulator)")
print(f"\nplain Monte Carlo, arithmetic:    {Y.mean():.4f} +- {Y.std(ddof=1)/np.sqrt(n):.4f}")
for name, Cv, EC in [("S_T as control", X, S0), ("geometric Asian as control", G, geo)]:
    b = np.cov(Y, Cv)[0, 1] / Cv.var(ddof=1)
    rho = np.corrcoef(Y, Cv)[0, 1]
    Ycv = Y - b * (Cv - EC)
    vrf = Y.var(ddof=1) / Ycv.var(ddof=1)
    print(f"{name:>27}: {Ycv.mean():.4f} +- {Ycv.std(ddof=1)/np.sqrt(n):.5f}   beta {b:.3f}  rho {rho:.4f}"
          f"  variance reduction {vrf:7.1f}x  theory 1/(1-rho^2) = {1/(1-rho**2):7.1f}x")
# a pilot-sample beta, then a fresh run: no bias from estimating beta on the same paths
Sp = paths(5_000); Yp = disc*np.maximum(Sp.mean(1)-K,0); Gp = disc*np.maximum(np.exp(np.log(Sp).mean(1))-K,0)
bp = np.cov(Yp, Gp)[0, 1] / Gp.var(ddof=1)
S2 = paths(n); Y2 = disc*np.maximum(S2.mean(1)-K,0); G2 = disc*np.maximum(np.exp(np.log(S2).mean(1))-K,0)
Z2 = Y2 - bp * (G2 - geo)
print(f"\npilot beta {bp:.4f} (5,000 paths), fresh 100,000 paths: {Z2.mean():.4f} +- {Z2.std(ddof=1)/np.sqrt(n):.5f}")
print(f"arithmetic minus geometric price: {Z2.mean()-geo:.4f}  (positive, as AM >= GM says)")
print(f"equal-accuracy cost: plain MC needs about {Y.var()/Z2.var():.0f}x as many paths")'''

CELLS["nm1c"] = r'''import numpy as np, math
rng = np.random.default_rng(83)
N = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
def bs_call(S, K, r, s, T):
    d1 = (math.log(S / K) + (r + s * s / 2) * T) / (s * math.sqrt(T)); return S * N(d1) - K * math.exp(-r * T) * N(d1 - s * math.sqrt(T))
S0, r, sig, T = 100.0, 0.05, 0.2, 1.0
K = 200.0                                    # deep out of the money
C = bs_call(S0, K, r, sig, T)
zK = (math.log(K / S0) - (r - sig**2 / 2) * T) / (sig * math.sqrt(T))   # Z needed to finish at the strike
print(f"deep OTM call K={K:.0f}: Black-Scholes {C:.6f};  P(finish ITM) = {1-N(zK):.5f};  strike sits at Z = {zK:.3f}\n")
n = 100_000
print(" shift mu   estimate     rel. std error   share of paths ITM   variance reduction")
base = None
for mu in [0.0, 1.0, 2.0, 3.0, zK, zK + 0.3, 4.5]:
    Z = rng.standard_normal(n) + mu                  # draw from N(mu, 1)
    w = np.exp(-mu * Z + mu * mu / 2)                # likelihood ratio phi(Z)/phi(Z - mu)
    Y = math.exp(-r * T) * np.maximum(S0 * np.exp((r - sig**2 / 2) * T + sig * math.sqrt(T) * Z) - K, 0) * w
    v = Y.var(ddof=1)
    if base is None: base = v
    print(f"  {mu:5.2f}    {Y.mean():.6f}     {np.sqrt(v/n)/C:7.2%}         {np.mean(Y>0):6.1%}           {base/v:9.0f}x")

# Stratified sampling for an at-the-money call: one draw in each of n equal-probability strata of U
def inv_norm(p):   # Acklam's rational approximation, |rel err| < 1.2e-9
    a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00]
    b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01]
    c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00]
    d=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00]
    p=np.asarray(p,float); x=np.empty_like(p); lo=p<0.02425; hi=p>1-0.02425; mid=~(lo|hi)
    q=np.sqrt(-2*np.log(p[lo])); x[lo]=(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)
    q=np.sqrt(-2*np.log(1-p[hi])); x[hi]=-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)
    q=p[mid]-0.5; t=q*q; x[mid]=(((((a[0]*t+a[1])*t+a[2])*t+a[3])*t+a[4])*t+a[5])*q/(((((b[0]*t+b[1])*t+b[2])*t+b[3])*t+b[4])*t+1)
    return x
Katm = 100.0; Ca = bs_call(S0, Katm, r, sig, T)
pay = lambda z: math.exp(-r*T)*np.maximum(S0*np.exp((r-sig**2/2)*T+sig*math.sqrt(T)*z)-Katm,0)
reps, n = 200, 1000
plain = [pay(rng.standard_normal(n)).mean() for _ in range(reps)]
strat = [pay(inv_norm((np.arange(n) + rng.random(n)) / n)).mean() for _ in range(reps)]
rp, rs = np.sqrt(np.mean((np.array(plain)-Ca)**2)), np.sqrt(np.mean((np.array(strat)-Ca)**2))
print(f"\nATM call {Ca:.4f}, n = {n}: RMSE plain {rp:.4f}, stratified {rs:.5f}, variance reduction {(rp/rs)**2:.0f}x")'''
CELLS["nm2a"] = r'''import numpy as np, math
rng = np.random.default_rng(84)
def halton(n, d, start=1):
    # radical inverse of start..start+n-1 in the first d prime bases
    primes = [2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53][:d]
    idx = np.arange(start, start + n)
    out = np.empty((n, d))
    for j, b in enumerate(primes):
        x, f, k = np.zeros(n), 1.0 / b, idx.copy()
        while k.any():
            x += f * (k % b); k //= b; f /= b
        out[:, j] = x
    return out
print("first 6 Halton points in bases 2 and 3:")
print(np.round(halton(6, 2), 4).tolist())

# 1. A smooth 5-dimensional integral with a known answer: prod (1 + (x_j - 1/2)) has integral 1
d = 5
f = lambda U: np.prod(1 + (U - 0.5), axis=1)
ns = [2**k for k in range(8, 16, 2)]
print("\n     n     RMSE random   |error| Halton   RMSE random-shift Halton")
er, eh, es = [], [], []
for n in ns:
    er.append(np.sqrt(np.mean([(f(rng.random((n, d))).mean() - 1) ** 2 for _ in range(30)])))
    H = halton(n, d)
    eh.append(abs(f(H).mean() - 1))
    es.append(np.sqrt(np.mean([(f((H + rng.random(d)) % 1).mean() - 1) ** 2 for _ in range(30)])))
    print(f"{n:>7}    {er[-1]:.2e}      {eh[-1]:.2e}        {es[-1]:.2e}")
sl = lambda e: np.polyfit(np.log(ns), np.log(e), 1)[0]
print(f"error slopes in n: random {sl(er):.2f}, Halton {sl(eh):.2f}, shifted Halton {sl(es):.2f}  (MC theory -0.5; QMC close to -1)")

# 2. Geometric Asian call, 16 fixings (a 16-dimensional integral) with a closed form
def inv_norm(p):   # Acklam's approximation
    a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00]
    b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01]
    c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00]
    dd=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00]
    p=np.asarray(p,float); x=np.empty_like(p); lo=p<0.02425; hi=p>1-0.02425; mid=~(lo|hi)
    q=np.sqrt(-2*np.log(p[lo])); x[lo]=(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((dd[0]*q+dd[1])*q+dd[2])*q+dd[3])*q+1)
    q=np.sqrt(-2*np.log(1-p[hi])); x[hi]=-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((dd[0]*q+dd[1])*q+dd[2])*q+dd[3])*q+1)
    q=p[mid]-0.5; t=q*q; x[mid]=(((((a[0]*t+a[1])*t+a[2])*t+a[3])*t+a[4])*t+a[5])*q/(((((b[0]*t+b[1])*t+b[2])*t+b[3])*t+b[4])*t+1)
    return x
S0, K, r, sig, T, m = 100.0, 100.0, 0.05, 0.2, 1.0, 16
Nc = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
t = np.arange(1, m + 1) * T / m
muG = math.log(S0) + (r - sig**2/2) * t.mean(); vG = sig**2 * np.minimum.outer(t, t).sum() / m**2; sG = math.sqrt(vG)
d1 = (muG - math.log(K) + vG) / sG
geo = math.exp(-r*T) * (math.exp(muG + vG/2) * Nc(d1) - K * Nc(d1 - sG))
def bridge(Z):   # Brownian bridge: first normal sets W(T), the next ones fill midpoints
    n = Z.shape[0]; W = np.zeros((n, m + 1)); h = T / m
    W[:, m] = math.sqrt(T) * Z[:, 0]; k = 1; step = m
    while step > 1:
        half = step // 2
        for left in range(0, m, step):
            mid, right = left + half, left + step
            W[:, mid] = 0.5 * (W[:, left] + W[:, right]) + math.sqrt(half * h / 2) * Z[:, k]; k += 1
        step = half
    return W[:, 1:]
def price(Z, how):
    W = np.cumsum(math.sqrt(T/m) * Z, axis=1) if how == "incr" else bridge(Z)
    logS = math.log(S0) + (r - sig**2/2) * t + sig * W
    return math.exp(-r*T) * np.maximum(np.exp(logS.mean(axis=1)) - K, 0).mean()
print(f"\ngeometric Asian, 16 fixings: closed form {geo:.5f}")
print("     n     RMSE pseudo-random   RMSE shifted Halton (time order)   (Brownian bridge order)")
for n in [1024, 4096, 16384]:
    H = halton(n, m)
    e_mc = np.sqrt(np.mean([(price(rng.standard_normal((n, m)), "incr") - geo) ** 2 for _ in range(20)]))
    sh = [rng.random(m) for _ in range(20)]
    e_i = np.sqrt(np.mean([(price(inv_norm((H + s) % 1), "incr") - geo) ** 2 for s in sh]))
    e_b = np.sqrt(np.mean([(price(inv_norm((H + s) % 1), "bb") - geo) ** 2 for s in sh]))
    print(f"{n:>7}       {e_mc:.4f}                   {e_i:.4f}                          {e_b:.4f}")
print("\ncorrelation between Halton coordinates in bases 47 and 53 (should be about 0):")
for n in [50, 100, 1000]:
    H = halton(n, 16); print(f"  first {n:>4} points: {np.corrcoef(H[:,14], H[:,15])[0,1]:+.3f}")'''

CELLS["nm2b"] = r'''import numpy as np, math
rng = np.random.default_rng(86)
S0, K, r, sig, T = 100.0, 100.0, 0.05, 0.2, 1.0
Nc = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2))); npdf = lambda x: math.exp(-x * x / 2) / math.sqrt(2 * math.pi)
sq = sig * math.sqrt(T); d1 = (math.log(S0/K) + (r + sig**2/2)*T) / sq; d2 = d1 - sq; disc = math.exp(-r*T)
exact = {"delta": Nc(d1), "gamma": npdf(d1) / (S0 * sq), "vega": S0 * npdf(d1) * math.sqrt(T),
         "digital delta": disc * npdf(d2) / (S0 * sq)}
n = 200_000
Z = rng.standard_normal(n)
ST = lambda s0, z, s=sig: s0 * np.exp((r - s**2/2)*T + s*math.sqrt(T)*z)
call = lambda s0, z, s=sig: disc * np.maximum(ST(s0, z, s) - K, 0)
S = ST(S0, Z); itm = S > K
def show(name, x, key):
    print(f"  {name:<50} {x.mean():10.5f} +- {x.std(ddof=1)/math.sqrt(len(x)):.5f}   exact {exact[key]:.5f}")
print("DELTA")
h = 1.0
show("bump, independent draws (h=1)", (call(S0+h, rng.standard_normal(n)) - call(S0-h, rng.standard_normal(n))) / (2*h), "delta")
show("bump, common random numbers (h=1)", (call(S0+h, Z) - call(S0-h, Z)) / (2*h), "delta")
show("pathwise  e^-rT 1{S_T>K} S_T/S0", disc * itm * S / S0, "delta")
show("likelihood ratio  payoff Z/(S0 sig sqrtT)", call(S0, Z) * Z / (S0 * sq), "delta")
print("GAMMA")
for h in [0.5, 2.0, 5.0]:
    show(f"bump with CRN (h={h})", (call(S0+h, Z) - 2*call(S0, Z) + call(S0-h, Z)) / h**2, "gamma")
show("LR  payoff((Z^2-1)/sq - Z)/(S0^2 sq)", call(S0, Z) * ((Z**2 - 1)/sq - Z) / (S0**2 * sq), "gamma")
show("pathwise then LR  g(S_T)(Z/sq - 1)/S0^2", disc * itm * S * (Z/sq - 1) / S0**2, "gamma")
print("VEGA")
show("bump with CRN (h=0.01)", (call(S0, Z, sig+0.01) - call(S0, Z, sig-0.01)) / 0.02, "vega")
show("pathwise  1{S_T>K} S_T (ln(S_T/S0)-(r+sig^2/2)T)/sig", disc * itm * S * (np.log(S/S0) - (r + sig**2/2)*T) / sig, "vega")
print("DIGITAL CALL DELTA (payoff e^-rT 1{S_T>K})")
dig = lambda s0, z: disc * (ST(s0, z) > K)
show("pathwise (derivative of a step is 0)", np.zeros(n) + 0.0 * Z, "digital delta")
for h in [0.1, 1.0]:
    show(f"bump with CRN (h={h})", (dig(S0+h, Z) - dig(S0-h, Z)) / (2*h), "digital delta")
show("likelihood ratio", dig(S0, Z) * Z / (S0 * sq), "digital delta")'''
CELLS["nm3a"] = r'''import numpy as np, math
# Explicit finite differences for a Black-Scholes put, grid in S, march in tau = T - t
S0, K, r, sig, T = 100.0, 100.0, 0.05, 0.2, 1.0
Nc = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
d1 = (math.log(S0/K) + (r + sig**2/2)*T) / (sig*math.sqrt(T))
P = K*math.exp(-r*T)*Nc(-(d1 - sig*math.sqrt(T))) - S0*Nc(-d1)
Smax, M = 300.0, 200                      # dS = 1.5, S0 sits on node 66.67 -> use interpolation
S = np.linspace(0, Smax, M + 1); i = np.arange(M + 1)
def explicit(Nt, noise=0.0):
    dt = T / Nt
    a = 0.5*dt*(sig**2*i**2 - r*i); b = 1 - dt*(sig**2*i**2 + r); c = 0.5*dt*(sig**2*i**2 + r*i)
    V = np.maximum(K - S, 0.0) + noise*(-1.0)**i; V[-1] = 0.0; big = 0.0
    for n in range(1, Nt + 1):
        V[1:-1] = a[1:-1]*V[:-2] + b[1:-1]*V[1:-1] + c[1:-1]*V[2:]
        V[0] = K*math.exp(-r*n*dt); V[-1] = 0.0
        big = max(big, np.abs(V).max())
    return np.interp(S0, S, V), big, b.min()
def iteration_matrix(Nt):
    dt = T / Nt; j = np.arange(1, M)
    a = 0.5*dt*(sig**2*j**2 - r*j); b = 1 - dt*(sig**2*j**2 + r); c = 0.5*dt*(sig**2*j**2 + r*j)
    return np.diag(b) + np.diag(a[1:], -1) + np.diag(c[:-1], 1)
pos = 1 / (sig**2 * M**2 + r)
# exact stability limit: the most negative eigenvalue of dt*L must stay above -2
mu = np.linalg.eigvals(iteration_matrix(1) - np.eye(M - 1)).real.min()     # eigenvalue of L itself (dt = 1)
print(f"Black-Scholes put {P:.5f};  grid dS = {Smax/M}, M = {M}")
print(f"positivity of the diagonal weight 1 - dt(sig^2 i^2 + r) at every node: dt <= 1/(sig^2 M^2 + r) = {pos:.6f}, i.e. at least {math.ceil(T/pos)} steps")
print(f"(the lower weight at i = 1 is dt(sig^2 - r)/2 < 0 here because r > sig^2: a tiny convection effect, harmless for stability)")
print(f"stability (spectral radius <= 1): dt <= 2/{-mu:.0f} = {2/-mu:.6f}, i.e. at least {math.ceil(-mu*T/2)} steps")
print("A 1e-12 sawtooth is added to the payoff in the last two columns, the size of accumulated round-off.\n")
print("  steps   min diag wt  spectral radius   price, clean start   price, 1e-12 sawtooth   largest |V|, sawtooth")
for Nt in [3000, 1610, 1520, 1450, 1400, 1300, 1200]:
    v, big, bmin = explicit(Nt)
    vn, bign, _ = explicit(Nt, 1e-12)
    rho = np.abs(np.linalg.eigvals(iteration_matrix(Nt))).max()
    print(f"  {Nt:>5}   {bmin:+.4f}      {rho:.5f}       {v:14.5g}       {vn:14.5g}          {bign:.2e}")
print("\nPast the limit the sawtooth mode grows by the spectral radius at every step: 1.059^1450 = "
      f"{np.abs(np.linalg.eigvals(iteration_matrix(1450))).max()**1450:.1e}.")
print("It grows fastest where sig^2 S^2 is largest, at the top of the grid, then spreads down to S0.")
print("With a perfectly clean start the sawtooth begins far smaller than round-off, so the blow-up arrives a little later.")
print("At 1520 steps, between the two limits, the scheme is stable but the diagonal weight is negative: no longer monotone.")
'''

CELLS["nm3b"] = r'''import numpy as np, math, time
S0, K, r, sig, T = 100.0, 100.0, 0.05, 0.2, 1.0
Nc = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
d1 = (math.log(S0/K) + (r + sig**2/2)*T) / (sig*math.sqrt(T))
P = K*math.exp(-r*T)*Nc(-(d1 - sig*math.sqrt(T))) - S0*Nc(-d1)

def thomas(lo, di, up, R):
    """Solve a tridiagonal system for every column of R. lo, di, up: sub-, main and super-diagonal."""
    n = len(di); cp = np.zeros(n); R = np.array(R, float); R = R.reshape(n, -1)
    dp = np.zeros_like(R); cp[0] = up[0] / di[0]; dp[0] = R[0] / di[0]
    for k in range(1, n):                       # forward elimination
        den = di[k] - lo[k] * cp[k-1]
        cp[k] = up[k] / den if k < n - 1 else 0.0
        dp[k] = (R[k] - lo[k] * dp[k-1]) / den
    x = np.zeros_like(R); x[-1] = dp[-1]
    for k in range(n - 2, -1, -1):              # back substitution
        x[k] = dp[k] - cp[k] * x[k+1]
    return x
rng = np.random.default_rng(87)
n = 7; lo, up = rng.random(n), rng.random(n); di = 3 + rng.random(n); rhs = rng.random(n)
A = np.diag(di) + np.diag(lo[1:], -1) + np.diag(up[:-1], 1)
print(f"Thomas vs dense solve, max difference: {np.abs(thomas(lo, di, up, rhs)[:,0] - np.linalg.solve(A, rhs)).max():.1e}")

def theta_scheme(M, Nt, theta, rannacher=0, Smax=400.0):
    """theta = 0 explicit, 1 implicit, 0.5 Crank-Nicolson. rannacher = number of implicit half steps first."""
    S = np.linspace(0, Smax, M + 1); i = np.arange(1, M)
    al = 0.5*(sig**2*i**2 - r*i); be = -(sig**2*i**2 + r); ga = 0.5*(sig**2*i**2 + r*i)   # L V_i = al V_{i-1} + be V_i + ga V_{i+1}
    V = np.maximum(K - S, 0.0); tau = 0.0
    steps = [(T/Nt/2, 1.0)] * rannacher + [(T/Nt, theta)] * (Nt - rannacher // 2)
    for dt, th in steps:
        tau_new = tau + dt
        u = V[1:-1]
        # right-hand side: (I + (1 - theta) dt L) V_old, applied as a tridiagonal product
        rhs = u + (1 - th)*dt*(al*V[:-2] + be*u + ga*V[2:])
        # left-hand side: (I - theta dt L) V_new; the known boundary V(0) = K e^{-r tau} moves to the right
        rhs[0] += th*dt*al[0]*K*math.exp(-r*tau_new)
        lo = np.r_[0, -th*dt*al[1:]]; di = 1 - th*dt*be; up = np.r_[-th*dt*ga[:-1], 0]
        V[1:-1] = thomas(lo, di, up, rhs)[:, 0]
        V[0] = K*math.exp(-r*tau_new); V[-1] = 0.0; tau = tau_new
    return np.interp(S0, S, V)

print(f"\nBlack-Scholes put {P:.6f}; grid S in [0, 400], S0 = 100 on a node; dS and dt halved together")
print("    M    steps    implicit err   CN err       CN+Rannacher err")
rows = []
for M in [40, 80, 160, 320, 640]:
    Nt = M // 4
    e = [theta_scheme(M, Nt, 1.0) - P, theta_scheme(M, Nt, 0.5) - P, theta_scheme(M, Nt, 0.5, rannacher=4) - P]
    rows.append(e)
    print(f"  {M:>4}  {Nt:>5}     {e[0]:+.2e}    {e[1]:+.2e}     {e[2]:+.2e}")
rows = np.abs(np.array(rows))
print("observed order log2(err_h / err_h/2), last two refinements:")
for j, name in enumerate(["implicit", "Crank-Nicolson", "CN + Rannacher"]):
    o = np.log2(rows[:-1, j] / rows[1:, j])
    print(f"  {name:<16} {o[-2]:.2f}  {o[-1]:.2f}")'''

CELLS["nm3c"] = r'''import numpy as np, math
# Why Rannacher: CN with a kinked payoff and large time steps leaves a sawtooth in gamma near the strike
S0, K, r, sig, T = 100.0, 100.0, 0.05, 0.2, 0.25
Nc = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2))); npdf = lambda x: np.exp(-x*x/2)/math.sqrt(2*math.pi)
Smax, M, Nt = 200.0, 400, 10                # dS = 0.5, dt = 0.025: dt is large relative to dS^2
S = np.linspace(0, Smax, M + 1); i = np.arange(1, M); dt = T / Nt
al = 0.5*(sig**2*i**2 - r*i); be = -(sig**2*i**2 + r); ga = 0.5*(sig**2*i**2 + r*i)
L = np.diag(be) + np.diag(al[1:], -1) + np.diag(ga[:-1], 1); I = np.eye(M - 1)
def run(n_impl_half):
    V = np.maximum(K - S, 0.0); tau = 0.0
    sched = [(dt/2, 1.0)] * n_impl_half + [(dt, 0.5)] * (Nt - n_impl_half // 2)
    for h, th in sched:
        A = I - th*h*L; B = I + (1 - th)*h*L
        rhs = B @ V[1:-1]
        rhs[0] += h*al[0]*K*((1 - th)*math.exp(-r*tau) + th*math.exp(-r*(tau + h)))
        tau += h; V[1:-1] = np.linalg.solve(A, rhs); V[0] = K*math.exp(-r*tau); V[-1] = 0
    return V
def bs_gamma(s):
    d1 = (np.log(s/K) + (r + sig**2/2)*T)/(sig*math.sqrt(T)); return npdf(d1)/(s*sig*math.sqrt(T))
dS = S[1] - S[0]
print("gamma of a 3-month put near the strike (10 time steps, dS = 0.5)")
print("   S       exact     CN        CN + 4 implicit half steps")
Vc, Vr = run(0), run(4)
G = lambda V: (V[2:] - 2*V[1:-1] + V[:-2]) / dS**2
gc, gr, ge = G(Vc), G(Vr), bs_gamma(S[1:-1])
for s in [97.0, 98.5, 99.5, 100.0, 100.5, 101.5, 103.0]:
    k = int(round(s/dS)) - 1
    print(f"  {s:6.1f}   {ge[k]:.5f}   {gc[k]:+.5f}   {gr[k]:.5f}")
win = (S[1:-1] > 90) & (S[1:-1] < 110)
print(f"\nmax |gamma error| for S in (90, 110): CN {np.abs(gc-ge)[win].max():.4f},  CN + Rannacher {np.abs(gr-ge)[win].max():.5f}")
P = K*math.exp(-r*T)*Nc(-((math.log(S0/K)+(r-sig**2/2)*T)/(sig*math.sqrt(T)))) - S0*Nc(-((math.log(S0/K)+(r+sig**2/2)*T)/(sig*math.sqrt(T))))
print(f"price at S0: exact {P:.5f}, CN {np.interp(S0,S,Vc):.5f}, CN + Rannacher {np.interp(S0,S,Vr):.5f}")
# the reason: CN's amplification factor for a stiff mode, (1 - x/2)/(1 + x/2), tends to -1
x = 2*dt*sig**2*(K/dS)**2   # |eigenvalue| of dt*L for the sawtooth mode (-1)^i near S = K: dt*(2 sig^2 i^2 + r), i = K/dS
print(f"CN damping of the sawtooth mode near the strike: {(1 - x/2)/(1 + x/2):+.3f} per step (implicit Euler: {1/(1 + x):.4f})")'''
CELLS["nm4a"] = r'''import numpy as np, math, time
# American put, Longstaff and Schwartz (2001) test case: S0 = 36, K = 40, r = 6%, sigma = 20%, T = 1
S0, K, r, sig, T = 36.0, 40.0, 0.06, 0.2, 1.0
Nc = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
d1 = (math.log(S0/K) + (r + sig**2/2)*T) / (sig*math.sqrt(T))
euro = K*math.exp(-r*T)*Nc(-(d1 - sig*math.sqrt(T))) - S0*Nc(-d1)
def crr(N, american=True, exercise_every=1):
    dt = T / N; u = math.exp(sig*math.sqrt(dt)); d = 1/u; p = (math.exp(r*dt) - d)/(u - d); df = math.exp(-r*dt)
    S = S0 * u**np.arange(N, -N - 1, -2)                 # terminal prices, highest first
    V = np.maximum(K - S, 0)
    for n in range(N - 1, -1, -1):
        S = S0 * u**np.arange(n, -n - 1, -2)
        V = df*(p*V[:-1] + (1 - p)*V[1:])
        if american and n % exercise_every == 0:
            V = np.maximum(V, K - S)
    return V[0]
print(f"European put (Black-Scholes): {euro:.5f}")
print("\n   steps   CRR American   average of N and N+1")
for N in [50, 100, 200, 500, 1000, 2000]:
    a, b = crr(N), crr(N + 1)
    print(f"  {N:>6}    {a:.5f}       {(a + b)/2:.5f}")
ref = 0.5*(crr(5000) + crr(5001))
print(f"reference (N = 5,000, averaged): {ref:.5f}")
print(f"early-exercise premium: {ref - euro:.5f}")
print(f"European by the same tree (N = 2000): {crr(2000, american=False):.5f}  vs {euro:.5f}")
berm = crr(5000, exercise_every=100)
print(f"Bermudan, 50 exercise dates (tree N = 5000, exercise every 100 steps): {berm:.5f}")'''

CELLS["nm4b"] = r'''import numpy as np, math, time
# American put on a PDE grid: Crank-Nicolson + projected SOR, and the penalty method. Same LS test case.
S0, K, r, sig, T = 36.0, 40.0, 0.06, 0.2, 1.0
ref = 4.48669                           # from the tree cell (N = 5,000, averaged)
def grid_put(M, Nt, method, Smax=160.0, omega=1.5, tol=1e-9):
    S = np.linspace(0, Smax, M + 1); i = np.arange(1, M); dt = T / Nt
    al = 0.5*(sig**2*i**2 - r*i); be = -(sig**2*i**2 + r); ga = 0.5*(sig**2*i**2 + r*i)
    payoff = np.maximum(K - S, 0); V = payoff.copy()
    lo, di, up = -0.5*dt*al, 1 - 0.5*dt*be, -0.5*dt*ga          # CN left-hand side
    g = payoff[1:-1]; iters = 0; boundary = []
    for n in range(Nt):
        rhs = V[1:-1] + 0.5*dt*(al*V[:-2] + be*V[1:-1] + ga*V[2:])
        rhs[0] += -lo[0]*K                                        # V(0) = K for an American put (exercise at once)
        x = V[1:-1].copy()
        if method == "psor":
            while True:
                err = 0.0
                for k in range(M - 1):
                    left = lo[k]*x[k-1] if k > 0 else 0.0
                    right = up[k]*x[k+1] if k < M - 2 else 0.0
                    y = (rhs[k] - left - right) / di[k]
                    new = max(g[k], x[k] + omega*(y - x[k]))
                    err = max(err, abs(new - x[k])); x[k] = new
                iters += 1
                if err < tol: break
        else:   # penalty: (A + P) x = rhs + P g on the set where x < g, iterate until the set stops changing
            rho = 1e8
            for it in range(20):
                P = rho * (x < g)
                d2 = di + P; b2 = rhs + P*g
                cp = np.zeros(M - 1); dp = np.zeros(M - 1)
                cp[0] = up[0]/d2[0]; dp[0] = b2[0]/d2[0]
                for k in range(1, M - 1):
                    den = d2[k] - lo[k]*cp[k-1]; cp[k] = up[k]/den; dp[k] = (b2[k] - lo[k]*dp[k-1])/den
                xn = np.zeros(M - 1); xn[-1] = dp[-1]
                for k in range(M - 3, -1, -1): xn[k] = dp[k] - cp[k]*xn[k+1]
                iters += 1
                if np.array_equal(xn < g, x < g) and it > 0: x = xn; break
                x = xn
        V[1:-1] = x; V[0] = K; V[-1] = 0
        ex = np.where((V[1:-1] - g <= 1e-7) & (S[1:-1] < K))[0]
        boundary.append(S[1:-1][ex].max() if len(ex) else np.nan)
    return np.interp(S0, S, V), iters / Nt, np.array(boundary)
print(f"tree reference {ref:.5f}\n")
print("   M     steps   method    price      error      iterations per step   time")
for M, Nt in [(80, 50), (160, 100), (320, 200), (640, 400)]:
    for meth in ["psor", "penalty"]:
        if meth == "psor" and M > 160: continue
        t0 = time.time(); v, it, bnd = grid_put(M, Nt, meth)
        print(f"  {M:>4}   {Nt:>4}    {meth:<8} {v:.5f}   {v-ref:+.5f}      {it:5.1f}              {time.time()-t0:.2f} s")
v, it, bnd = grid_put(320, 200, "penalty")
print("\nearly-exercise boundary S*(t): exercise if S <= S*")
for frac in [0.0, 0.25, 0.5, 0.75, 0.99]:
    k = min(int(frac * 200), 199)   # k steps of tau = T - t
    print(f"  time to expiry {T*(k+1)/200:.3f} yr:  S* = {bnd[k]:.2f}")
print(f"perpetual put boundary 2rK/(2r + sig^2) = {2*r*K/(2*r + sig**2):.2f} (the limit as time to expiry grows)")'''

CELLS["nm4c"] = r'''import numpy as np, math, time
# Longstaff-Schwartz least-squares Monte Carlo for the same American put, 50 exercise dates a year
rng = np.random.default_rng(88)
S0, K, r, sig, T, m = 36.0, 40.0, 0.06, 0.2, 1.0, 50
amer_tree = 4.48669                     # tree value from the first cell
dt = T / m; df = math.exp(-r * dt)
def paths(n):
    Z = rng.standard_normal((n // 2, m)); Z = np.vstack([Z, -Z])        # antithetic pairs
    return S0 * np.exp(np.cumsum((r - sig**2/2)*dt + sig*math.sqrt(dt)*Z, axis=1))
def basis(x):   # weighted Laguerre polynomials, as in the paper (x scaled by K)
    x = x / K; e = np.exp(-x/2)
    return np.column_stack([np.ones_like(x), e, e*(1 - x), e*(1 - 2*x + x*x/2)])
def lsm(S, coefs=None, B=basis):
    """Backward induction. If coefs is None, fit the regressions on these paths; otherwise reuse them."""
    n = S.shape[0]; cash = np.maximum(K - S[:, -1], 0); fitted = []
    for j in range(m - 2, -1, -1):
        cash *= df
        itm = K - S[:, j] > 0
        X = B(S[itm, j])
        if coefs is None:
            beta = np.linalg.lstsq(X, cash[itm], rcond=None)[0]; fitted.append(beta)
        else:
            beta = coefs[m - 2 - j]
        cont = X @ beta
        ex = (K - S[itm, j]) > cont
        idx = np.where(itm)[0][ex]
        cash[idx] = K - S[idx, j]
    cash *= df
    return cash.mean(), cash.std(ddof=1)/math.sqrt(n), fitted
t0 = time.time()
Strain = paths(100_000)
v_in, se_in, coefs = lsm(Strain)
v_out, se_out, _ = lsm(paths(100_000), coefs)
print(f"LSM in-sample (regressions fitted on the same paths): {v_in:.4f} +- {se_in:.4f}")
print(f"LSM out-of-sample (fitted rule on fresh paths):       {v_out:.4f} +- {se_out:.4f}   <- a lower bound in expectation")
print(f"Longstaff-Schwartz (2001) Table 1: 4.472 (s.e. 0.010); finite differences 4.478")
# Bermudan tree with the same 50 exercise dates
def crr_berm(N, every):
    dtt = T/N; u = math.exp(sig*math.sqrt(dtt)); d = 1/u; p = (math.exp(r*dtt)-d)/(u-d); dff = math.exp(-r*dtt)
    V = np.maximum(K - S0*u**np.arange(N, -N-1, -2), 0)
    for n in range(N-1, -1, -1):
        V = dff*(p*V[:-1] + (1-p)*V[1:])
        if n % every == 0 and n > 0: V = np.maximum(V, K - S0*u**np.arange(n, -n-1, -2))
    return V[0]
b1, b2 = crr_berm(5000, 100), crr_berm(5050, 101)
print(f"Bermudan tree, 50 dates: {0.5*(b1+b2):.4f};  American (continuous exercise): {amer_tree:.4f}")
# how much the basis matters
print("\nbasis choice (out-of-sample value, 40,000 paths to fit, 40,000 fresh):")
for name, B in [("constant only", lambda x: np.ones((len(x), 1))),
                ("1, S", lambda x: np.column_stack([np.ones_like(x), x/K])),
                ("1, S, S^2", lambda x: np.column_stack([np.ones_like(x), x/K, (x/K)**2])),
                ("Laguerre, 4 terms", basis)]:
    _, _, cf = lsm(paths(40_000), B=B); v, se, _ = lsm(paths(40_000), cf, B=B)
    print(f"  {name:<18} {v:.4f} +- {se:.4f}")'''
CELLS["nm5a"] = r'''import numpy as np, math
# Root finders on implied volatility: recover sigma from a call price
Nc = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2))); npdf = lambda x: math.exp(-x*x/2)/math.sqrt(2*math.pi)
def bs(S, K, T, r, s):
    d1 = (math.log(S/K) + (r + s*s/2)*T)/(s*math.sqrt(T)); return S*Nc(d1) - K*math.exp(-r*T)*Nc(d1 - s*math.sqrt(T))
def vega(S, K, T, r, s):
    d1 = (math.log(S/K) + (r + s*s/2)*T)/(s*math.sqrt(T)); return S*npdf(d1)*math.sqrt(T)
def bisect(f, a, b, tol=1e-12):
    fa, n, hist = f(a), 0, []
    while b - a > tol:
        c = 0.5*(a + b); fc = f(c); n += 1; hist.append(c)
        if (fc > 0) == (fa > 0): a, fa = c, fc
        else: b = c
    return 0.5*(a + b), n, hist
def newton(f, df, x, tol=1e-12, maxit=50):
    hist = []
    for n in range(1, maxit + 1):
        step = f(x)/df(x); x -= step; hist.append(x)
        if not (0 < x < 10): return x, n, hist        # left the sensible range
        if abs(step) < tol: return x, n, hist
    return x, maxit, hist
def secant(f, x0, x1, tol=1e-12, maxit=100):
    f0, f1, hist = f(x0), f(x1), []
    for n in range(1, maxit + 1):
        if f1 == f0: return x1, n - 1, hist
        x2 = x1 - f1*(x1 - x0)/(f1 - f0); hist.append(x2)
        if abs(x2 - x1) < tol: return x2, n, hist
        x0, f0, x1, f1 = x1, f1, x2, f(x2)
    return x1, maxit, hist
def brent(f, a, b, tol=1e-12, maxit=100):
    """Brent (1973): keep a bracket; try inverse quadratic or secant, fall back to bisection when it misbehaves."""
    fa, fb = f(a), f(b)
    if abs(fa) < abs(fb): a, b, fa, fb = b, a, fb, fa
    c, fc, mflag, d, n = a, fa, True, a, 0
    while n < maxit and fb != 0 and abs(b - a) > tol:
        n += 1
        if fa != fc and fb != fc:      # inverse quadratic interpolation through three points
            s = a*fb*fc/((fa-fb)*(fa-fc)) + b*fa*fc/((fb-fa)*(fb-fc)) + c*fa*fb/((fc-fa)*(fc-fb))
        else:                          # secant
            s = b - fb*(b - a)/(fb - fa)
        lo, hi = sorted(((3*a + b)/4, b))
        if (not lo < s < hi or (mflag and abs(s-b) >= abs(b-c)/2) or (not mflag and abs(s-b) >= abs(c-d)/2)
                or (mflag and abs(b-c) < tol) or (not mflag and abs(c-d) < tol)):
            s, mflag = 0.5*(a + b), True
        else:
            mflag = False
        fs = f(s); d, c, fc = c, b, fb
        if fa*fs < 0: b, fb = s, fs
        else: a, fa = s, fs
        if abs(fa) < abs(fb): a, b, fa, fb = b, a, fb, fa
    return b, n, None
S, r, T, true = 100.0, 0.02, 0.5, 0.25
print("iterations to 1e-12 and the result, for three strikes")
for K in [100.0, 130.0, 200.0]:
    C = bs(S, K, T, r, true)
    f = lambda s: bs(S, K, T, r, s) - C; df = lambda s: vega(S, K, T, r, s)
    sc = math.sqrt(2*abs(math.log(S*math.exp(r*T)/K))/T)          # inflection point of C(sigma)
    out = [("bisection [0.01, 3]", bisect(f, 0.01, 3.0)), ("Newton from 0.5", newton(f, df, 0.5)),
           ("Newton from 2.0", newton(f, df, 2.0)), ("Newton from sigma_c", newton(f, df, max(sc, 0.05))),
           ("secant 0.1, 0.5", secant(f, 0.1, 0.5)), ("Brent [0.01, 3]", brent(f, 0.01, 3.0))]
    print(f"\nK = {K:.0f}: price {C:.6g}, vega {vega(S,K,T,r,true):.4g}, sigma_c = {sc:.3f}")
    for name, (x, n, _) in out:
        ok = "ok" if abs(x - true) < 1e-8 else "FAILED"
        print(f"  {name:<26} {n:>3} iterations   sigma = {x:.10f}  {ok}")
# order of convergence from Newton's error sequence
K = 130.0; C = bs(S, K, T, r, true)
_, _, h = newton(lambda s: bs(S,K,T,r,s) - C, lambda s: vega(S,K,T,r,s), 0.5)
e = [abs(x - true) for x in h if abs(x - true) > 0]
print("\nNewton errors at K = 130:", " ".join(f"{x:.1e}" for x in e))
print("ratios e_{n+1}/e_n^2:", " ".join(f"{e[i+1]/e[i]**2:.2f}" for i in range(len(e)-1) if e[i+1] > 1e-15))'''

CELLS["nm5b"] = r'''import numpy as np
# Implied-vol round trip on a whole surface, vectorised: prices from a known smile, then invert every one
def Phi(x):   # West (2005) implementation of Hart's algorithm, double precision
    x = np.asarray(x, float); a = np.abs(x); e = np.exp(-a*a/2)
    num = ((((((3.52624965998911e-02*a + 0.700383064443688)*a + 6.37396220353165)*a + 33.912866078383)*a
            + 112.079291497871)*a + 221.213596169931)*a + 220.206867912376)
    den = (((((((8.83883476483184e-02*a + 1.75566716318264)*a + 16.064177579207)*a + 86.7807322029461)*a
             + 296.564248779674)*a + 637.333633378831)*a + 793.826512519948)*a + 440.413735824752)
    tail = e / (a + 1/(a + 2/(a + 3/(a + 4/(a + 0.65))))) / 2.506628274631
    c = np.where(a < 7.07106781186547, e*num/den, np.where(a < 37, tail, 0.0))
    return np.where(x > 0, 1 - c, c)
import math
print(f"Phi check against math.erf, max abs diff on [-8, 8]: "
      f"{max(abs(Phi(x) - 0.5*(1+math.erf(x/math.sqrt(2)))) for x in np.linspace(-8, 8, 401)):.1e}")
def bs(S, K, T, r, s):
    sq = s*np.sqrt(T); d1 = (np.log(S/K) + (r + s*s/2)*T)/sq; return S*Phi(d1) - K*np.exp(-r*T)*Phi(d1 - sq)
def vega(S, K, T, r, s):
    sq = s*np.sqrt(T); d1 = (np.log(S/K) + (r + s*s/2)*T)/sq; return S*np.exp(-d1*d1/2)/np.sqrt(2*np.pi)*np.sqrt(T)
def implied_vol(C, S, K, T, r, tol=1e-12):
    """Newton safeguarded by a bisection bracket, all options at once."""
    lo, hi = np.full_like(C, 1e-4), np.full_like(C, 5.0)
    x = np.sqrt(2*np.abs(np.log(S*np.exp(r*T)/K))/T).clip(0.05, 2.0)     # start at the inflection point
    for it in range(100):
        f = bs(S, K, T, r, x) - C
        lo = np.where(f < 0, x, lo); hi = np.where(f > 0, x, hi)
        xn = x - f / np.maximum(vega(S, K, T, r, x), 1e-300)
        bad = (xn <= lo) | (xn >= hi) | ~np.isfinite(xn)
        xn = np.where(bad, 0.5*(lo + hi), xn)
        if np.max(np.abs(xn - x)) < tol: return xn, it + 1
        x = xn
    return x, it + 1
S, r = 100.0, 0.03
K = np.linspace(60, 160, 41); Tm = np.array([1/12, 0.25, 0.5, 1.0, 2.0])
KK, TT = np.meshgrid(K, Tm)
k = np.log(KK/(S*np.exp(r*TT)))
sig_true = 0.20 - 0.10*k/np.sqrt(TT)*0.3 + 0.15*k**2                 # a skewed smile, steeper at short expiries
sig_true = np.clip(sig_true, 0.08, 1.0)
C = bs(S, KK, TT, r, sig_true)
iv, its = implied_vol(C, S, KK, TT, r)
V = vega(S, KK, TT, r, sig_true)
print(f"\n{C.size} options, strikes 60 to 160, expiries 1 month to 2 years, {its} vectorised iterations")
print(f"max |implied - true| where vega > 0.01: {np.abs(iv - sig_true)[V > 0.01].max():.1e}")
print(f"max |implied - true| where vega < 0.01 ({np.sum(V < 0.01)} options, price barely depends on vol): {np.abs(iv - sig_true)[V < 0.01].max():.1e}")
# Conditioning: a price error of 0.0001 rupees moves the vol by about 0.0001/vega
dC = 1e-4
iv2, _ = implied_vol(C + dC, S, KK, TT, r)
dv = np.abs(iv2 - iv)
j = 1
print(f"\nvol change from a +{dC} rupee price error, 3-month expiry:")
for Kx in [70, 85, 100, 115, 130, 145]:
    i = np.argmin(np.abs(K - Kx))
    print(f"  K = {Kx:>3}: price {C[j,i]:9.4g}, vega {V[j,i]:9.3g}, vol moves {dv[j,i]*1e4:7.3f} bp   (0.0001/vega = {dC/V[j,i]*1e4:7.3f} bp)")'''

CELLS["nm5c"] = r'''import numpy as np, math
rng = np.random.default_rng(89)
# Calibrate Merton's jump-diffusion (sigma, lambda, mean jump m, jump vol d) to a smile by least squares
def Phi(x):
    x = np.asarray(x, float); a = np.abs(x); e = np.exp(-a*a/2)
    num = ((((((3.52624965998911e-02*a + 0.700383064443688)*a + 6.37396220353165)*a + 33.912866078383)*a
            + 112.079291497871)*a + 221.213596169931)*a + 220.206867912376)
    den = (((((((8.83883476483184e-02*a + 1.75566716318264)*a + 16.064177579207)*a + 86.7807322029461)*a
             + 296.564248779674)*a + 637.333633378831)*a + 793.826512519948)*a + 440.413735824752)
    tail = e / (a + 1/(a + 2/(a + 3/(a + 4/(a + 0.65))))) / 2.506628274631
    c = np.where(a < 7.07106781186547, e*num/den, np.where(a < 37, tail, 0.0))
    return np.where(x > 0, 1 - c, c)
def bs(S, K, T, r, s):
    sq = s*np.sqrt(T); d1 = (np.log(S/K) + (r + s*s/2)*T)/sq; return S*Phi(d1) - K*np.exp(-r*T)*Phi(d1 - sq)
def vega(S, K, T, r, s):
    sq = s*np.sqrt(T); d1 = (np.log(S/K) + (r + s*s/2)*T)/sq; return S*np.exp(-d1*d1/2)/np.sqrt(2*np.pi)*np.sqrt(T)
def merton(S, K, T, r, sig, lam, m, d, nterms=20):
    """Merton (1976): Poisson-weighted Black-Scholes prices conditional on n jumps, all n at once."""
    kappa = math.exp(m + d*d/2) - 1; lp = max(lam, 1e-12)*(1 + kappa)
    n = np.arange(nterms)[:, None]
    logw = -lp*T + n*np.log(lp*T) - np.cumsum(np.r_[0, np.log(np.arange(1, nterms))])[:, None]
    sn = np.sqrt(sig**2 + n*d*d/T); rn = r - lam*kappa + n*(m + d*d/2)/T
    return (np.exp(logw)*bs(S, K, T, rn, sn)).sum(axis=0)
def iv(C, S, K, T, r):
    lo, hi = np.full_like(C, 1e-4), np.full_like(C, 5.0); x = np.full_like(C, 0.3)
    for _ in range(100):
        f = bs(S, K, T, r, x) - C; lo = np.where(f < 0, x, lo); hi = np.where(f > 0, x, hi)
        xn = x - f/np.maximum(vega(S, K, T, r, x), 1e-300); bad = (xn <= lo) | (xn >= hi) | ~np.isfinite(xn)
        xn = np.where(bad, 0.5*(lo + hi), xn)
        if np.max(np.abs(xn - x)) < 1e-12: break
        x = xn
    return xn
S, r = 100.0, 0.03
K = np.tile(np.linspace(75, 125, 11), 2); T = np.repeat([0.25, 1.0], 11)
true = np.array([0.15, 0.6, -0.12, 0.10])            # sigma, lambda, m, d
names = ["sigma", "lambda", "mean jump", "jump vol"]
vol_true = iv(merton(S, K, T, r, *true), S, K, T, r)
Vg = vega(S, K, T, r, vol_true)                     # market vegas: weight price errors into vol units
def resid(p, mkt_price):
    return (merton(S, K, T, r, *p) - mkt_price) / Vg  # about (model vol - market vol), no inversion needed
def lm(mkt, p0, prior=None, alpha=0.0, iters=40):
    """Levenberg-Marquardt with a finite-difference Jacobian; optional Tikhonov pull towards prior."""
    p = np.array(p0, float); mu = 1e-3
    scale = np.array([0.05, 0.5, 0.1, 0.05])
    def F(q):
        res = resid(q, mkt)
        return res if prior is None else np.r_[res, math.sqrt(alpha)*(q - prior)/scale]
    f = F(p); cost = f @ f
    for _ in range(iters):
        J = np.column_stack([(F(p + h) - f)/1e-6 for h in np.eye(4)*1e-6])
        A = J.T @ J; g = J.T @ f
        step = np.linalg.solve(A + mu*np.diag(np.diag(A)) + 1e-14*np.eye(4), -g)
        q = p + step   # keep parameters in a sensible box
        q = np.clip(q, [0.01, 0.0, -1.0, 0.01], [1.0, 5.0, 0.5, 1.0])
        fq = F(q); cq = fq @ fq
        if cq < cost: p, f, cost, mu = q, fq, cq, mu/3
        else: mu *= 4
        if np.abs(step).max() < 1e-9 or cost < 1e-24: break
    return p, math.sqrt(np.mean(resid(p, mkt)**2)), J
print("true parameters:", ", ".join(f"{n} {v:g}" for n, v in zip(names, true)))
print("smile (3-month):", " ".join(f"{v:.3f}" for v in vol_true[:11]))
price_true = merton(S, K, T, r, *true)
p, rmse, J = lm(price_true, [0.2, 0.3, -0.05, 0.15])
print(f"\nclean data, fit from a rough start: {np.round(p, 4)}   fit RMSE {rmse*1e4:.2f} bp of vol")
sv = np.linalg.svd(J[:22], compute_uv=False)
print(f"singular values of the Jacobian: {np.round(sv, 4)};  condition number {sv[0]/sv[-1]:.0f}")
print("\n20 days of quotes, true parameters fixed, bid-ask noise of 0.3 vol points on each quote:")
plain, reg, r1, r2 = [], [], [], []
for day in range(20):
    mkt = bs(S, K, T, r, vol_true + rng.normal(0, 0.003, len(vol_true)))   # noisy vols, quoted as prices
    a, e1, _ = lm(mkt, [0.2, 0.3, -0.05, 0.15]); plain.append(a); r1.append(e1)
    b, e2, _ = lm(mkt, [0.2, 0.3, -0.05, 0.15], prior=np.array([0.16, 0.5, -0.10, 0.12]), alpha=0.0005); reg.append(b); r2.append(e2)
plain, reg, r1, r2 = np.array(plain), np.array(reg), np.array(r1), np.array(r2)
bad = r1 > 2*0.003
print(f"plain LS failed on {bad.sum()} of 20 days (fit RMSE over 60 bp): e.g. {np.round(plain[bad][0], 3) if bad.any() else '-'}")
print("                     " + "".join(f"{n:>12}" for n in names) + "    fit RMSE (bp)")
print("true                 " + "".join(f"{v:12.3f}" for v in true))
print("plain LS, good days  " + "".join(f"{v:12.3f}" for v in plain[~bad].mean(0)) + f"    {r1[~bad].mean()*1e4:6.1f}")
print("         sd          " + "".join(f"{v:12.3f}" for v in plain[~bad].std(0)))
print("regularised, all     " + "".join(f"{v:12.3f}" for v in reg.mean(0)) + f"    {r2.mean()*1e4:6.1f}")
print("         sd          " + "".join(f"{v:12.3f}" for v in reg.std(0)))
print(f"\nwith 22 quotes, 4 parameters and 30 bp noise, a correct fit leaves about {30*math.sqrt(18/22):.0f} bp: both are at the noise floor.")
print(f"corr(lambda, mean jump) across plain fits: {np.corrcoef(plain[~bad,1], plain[~bad,2])[0,1]:+.2f}  (a valley: fewer, bigger jumps fit as well as more, smaller ones)")
print("the prior (0.16, 0.5, -0.10, 0.12) is deliberately a little wrong: regularisation trades a small bias for a much smaller variance")'''
