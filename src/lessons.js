const R=String.raw;
const ST110="https://www.youtube.com/playlist?list=PL2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo";
const LESSONS=[
{id:"p1",n:1,title:"Counting, conditioning and Bayes",hours:6,
hook:"Probability starts as careful counting, and Bayes is how a trader changes their mind.",
goal:"Count outcomes without double counting, condition on what you know, and update a belief with Bayes' rule in odds form, fast enough to do it out loud in an interview.",
intu:R`<p>When every outcome is equally likely, a probability is a count: favourable outcomes over all outcomes. Most interview puzzles are counting problems in disguise, and most mistakes are counting the same outcome twice or forgetting that order matters.</p>
<p>Conditioning means shrinking the world. Once you learn that event \(B\) happened, every outcome outside \(B\) is gone, and you re-weigh what's left. That's all \(P(A\mid B)=P(A\cap B)/P(B)\) says.</p>
<p>Bayes' rule turns this around. A test for a rare disease is 99% accurate and you test positive. Your chance of being ill is not 99%. If only 1 in 1,000 people have it, the false positives from the healthy 999 swamp the true positives, and the answer is about 9%. Traders make this mistake with signals: a signal that's "right 90% of the time" about a rare event is mostly wrong when it fires.</p>`,
dia:R`<svg viewBox="0 0 360 230" role="img" aria-label="Unit square split into sick and healthy columns, with positive-test areas shaded" class="dia">
<rect x="20" y="20" width="320" height="170" fill="none" stroke="currentColor" stroke-opacity=".4"/>
<rect x="20" y="20" width="60" height="170" fill="#e0115f" fill-opacity=".18"/>
<rect x="20" y="30" width="60" height="160" fill="#e0115f" fill-opacity=".75"/>
<rect x="80" y="150" width="260" height="40" fill="#5b7fe0" fill-opacity=".75"/>
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<text x="50" y="14" text-anchor="middle">sick (prior)</text><text x="210" y="14" text-anchor="middle">healthy</text>
<text x="50" y="112" text-anchor="middle" fill="#fff">true +</text><text x="210" y="174" text-anchor="middle" fill="#fff">false +</text>
<text x="20" y="214">P(sick | +) = teal area ÷ (teal + amber)</text></g></svg>
<p class="small">Widths are the prior, heights are the test's hit rates. Drag the sliders below to see how the posterior depends on the base rate.</p>`,
mathsL:R`<p><b>Counting.</b> Choosing \(k\) from \(n\): with order and repeats \(n^k\); with order, no repeats \(n!/(n-k)!\); without order \(\binom nk\). Putting \(k\) identical balls into \(n\) boxes ("stars and bars") gives \(\binom{n+k-1}{k}\).</p>
<p><b>Inclusion–exclusion.</b> For unions, add singles, subtract pairs, add triples:</p>
<div class="math">$$P\Big(\bigcup_{i=1}^n A_i\Big)=\sum_i P(A_i)-\sum_{i&lt;j}P(A_iA_j)+\dots+(-1)^{n+1}P(A_1\cdots A_n).$$</div>
<p>Applied to "nobody gets their own hat", it gives \(\sum_{k=0}^n (-1)^k/k!\to 1/e\approx 0.368\).</p>
<p><b>Complements.</b> "At least one" is almost always easier as one minus "none". The birthday problem: \(P(\text{no match among } n)=\prod_{i=0}^{n-1}\frac{365-i}{365}\), which drops below ½ at \(n=23\).</p>`,
mathsR:R`<p><b>Total probability and Bayes.</b> If \(B_1,\dots,B_k\) split the world,</p>
<div class="math">$$P(A)=\sum_i P(A\mid B_i)P(B_i),\qquad P(B_j\mid A)=\frac{P(A\mid B_j)P(B_j)}{\sum_i P(A\mid B_i)P(B_i)}.$$</div>
<p><b>Odds form, the version to use in your head.</b></p>
<div class="math">$$\underbrace{\frac{P(H\mid E)}{P(H^c\mid E)}}_{\text{posterior odds}}=\underbrace{\frac{P(H)}{P(H^c)}}_{\text{prior odds}}\times\underbrace{\frac{P(E\mid H)}{P(E\mid H^c)}}_{\text{likelihood ratio}}.$$</div>
<p>Each new independent piece of evidence multiplies the odds by its likelihood ratio, so in log-odds the evidence simply adds. That one line is the core of logistic regression and naive Bayes.</p>
<p><b>Independence.</b> \(A,B\) independent means \(P(AB)=P(A)P(B)\). Conditional independence given \(C\) is a different property, and neither implies the other.</p>`,
sim:"bayes",
simIntro:"Set the base rate and the test's accuracy. The square is the whole population; the posterior is the share of the coloured area that is teal.",
cells:{p1a:["1. Birthdays and Monty Hall","Check two famous answers by simulation: 23 people give a better-than-even chance of a shared birthday, and switching doors wins two-thirds of the time."],
p1b:["2. Bayes, one flip at a time","Is a coin fair or biased towards heads? Each flip multiplies the odds by a likelihood ratio, so the log-odds just add up. Notice how slowly a weak edge reveals itself, and how the belief swings."]},
logicL:R`<p><b>Base rates in research.</b> Most ideas a quant tests don't work, so the prior that a new signal is real is low. A backtest that "passes at 5%" is a positive test for a rare condition. Run the Bayes calculation and most passing signals are false. Module 3 makes this exact with multiple-testing corrections.</p>
<p><b>Naive Bayes.</b> Assume features are independent given the class, then multiply likelihood ratios. It's crude, but it's the honest baseline for text classifiers on news and filings (Module 15).</p>`,
logicR:R`<p><b>Logistic regression is Bayes in log-odds.</b> If each feature adds a fixed amount of evidence, the log posterior odds are linear in the features: \(\log\frac{p}{1-p}=\beta_0+\beta^\top x\). Fitting \(\beta\) by maximum likelihood is what <code>LogisticRegression</code> does.</p>
<p><b>Updating on a fill.</b> A market maker who gets lifted on their offer learns the buyer may know something. Bayes on that event is the idea behind the bid–ask spread (Lesson 10).</p>`,
qs:[["A family has two children and at least one is a boy. What's the chance both are boys? What if you know the older one is a boy?","<b>1/3, then 1/2.</b> The equally likely cases are BB, BG, GB; only one of the three is BB. Knowing the older is a boy leaves BB and BG."],
["How many people do you need in a room for a better-than-even chance that two share a birthday?","<b>23.</b> P(no match) = ∏(365−i)/365 falls to 0.493 at n = 23. There are 253 pairs, so lots of chances for a match."],
["Monty Hall with 100 doors. You pick one; the host, who knows where the car is, opens 98 empty doors. Switch?","<b>Yes, switching wins 99/100.</b> Your first pick is right 1% of the time, and the host's choice carries all the remaining probability to the one closed door."],
["A disease has prevalence 1 in 1,000. A test is 99% sensitive and 99% specific. You test positive. Chance you're ill?","<b>About 9%.</b> 0.99 × 0.001 ÷ (0.99 × 0.001 + 0.01 × 0.999) = 0.00099 ÷ 0.01098 ≈ 0.090. In odds: prior 1:999, likelihood ratio 99, posterior 99:999."],
["A bag has 99 fair coins and one double-headed coin. You draw one and flip it 10 times: all heads. Chance it's the double-headed one?","<b>About 91%.</b> Prior odds 1:99, likelihood ratio 2¹⁰ = 1024, posterior odds 1024:99, so 1024/1123 ≈ 0.912."],
["How many ways can you put 10 identical balls into 4 distinct boxes?","<b>286.</b> Stars and bars: C(13, 3) = 286."],
["Shuffle a deck. What's the chance no card is in its original position?","<b>About 1/e ≈ 0.368.</b> Inclusion–exclusion gives Σ(−1)ᵏ/k! for k = 0..52, which equals 1/e to many decimals."],
["Draw two cards. What's the chance they're the same suit?","<b>4/17.</b> Whatever the first card, 12 of the remaining 51 match its suit: 12/51 = 4/17."]],
vids:[["Harvard Stat 110, lecture 4: Conditional probability","https://www.youtube.com/watch?v=P7NE4WF8j-Q&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Conditional probability and Bayes' rule built from the definition, with worked examples.",50,true],
["3Blue1Brown: Bayes' theorem, the geometry of changing beliefs","https://3blue1brown.com/lessons/bayes-theorem","The area picture of Bayes' rule. Watch it before the lecture.",15,true],
["Harvard Stat 110, lecture 1: Probability and counting","https://www.youtube.com/watch?v=KbB0FjPg0mw&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Sample spaces, the naive definition and counting with and without order.",46,false],
["Harvard Stat 110, lecture 6: Monty Hall, Simpson's paradox","https://www.youtube.com/watch?v=fDcjhAKuhqQ&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Monty Hall done by conditioning, and how aggregation can reverse a comparison.",49,false],
["MIT 6.041, lecture 2: Conditioning and Bayes' rule","https://ocw.mit.edu/courses/6-041-probabilistic-systems-analysis-and-applied-probability-fall-2010/resources/lecture-2-conditioning-and-bayes-rule/","Tsitsiklis on conditioning, total probability and Bayes, with tree diagrams.",51,false]],
read:["<b>Blitzstein and Hwang, Introduction to Probability,</b> chapters 1 and 2.","<b>Zhou, A Practical Guide to Quantitative Finance Interviews,</b> chapter 4 on probability theory.","<b>Mosteller, Fifty Challenging Problems in Probability:</b> short, classic, still asked."]},

{id:"p2",n:2,title:"Random variables and the distributions quants use",hours:7,
hook:"Each distribution is a story. Learn the stories and you'll know which one to reach for.",
goal:"Know the main distributions by their story, mean and variance; use the Poisson process for arrivals; and turn uniforms into anything with the inverse CDF.",
intu:R`<p>A random variable is a number attached to each outcome: P&L, the number of trades in a second, the time until the next default. Its distribution says how likely each value is.</p>
<p>Don't memorise formulas, learn stories. One trade wins or loses: <b>Bernoulli</b>. Count the winners in \(n\) trades: <b>Binomial</b>. Wait for the first winner: <b>Geometric</b>. Count rare events in a window, like trades per second or defaults per year: <b>Poisson</b>. Time between those events: <b>Exponential</b>. Sum lots of small independent shocks: <b>Normal</b>.</p>
<p>The exponential is memoryless: if no trade has arrived for 5 seconds, the wait from now looks exactly like a fresh wait. That's why order arrivals are first modelled as a Poisson process, and why a market that suddenly clusters orders (it does) needs something richer.</p>`,
dia:R`<svg viewBox="0 0 360 150" role="img" aria-label="A timeline with random arrival dots, gaps labelled exponential, and one-second windows labelled with Poisson counts" class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<line x1="15" y1="70" x2="345" y2="70" stroke="currentColor" stroke-opacity=".5"/>
<g fill="#e0115f"><circle cx="38" cy="70" r="5"/><circle cx="61" cy="70" r="5"/><circle cx="131" cy="70" r="5"/><circle cx="146" cy="70" r="5"/><circle cx="152" cy="70" r="5"/><circle cx="232" cy="70" r="5"/><circle cx="300" cy="70" r="5"/><circle cx="322" cy="70" r="5"/></g>
<g stroke="#5b7fe0" stroke-width="2"><line x1="15" y1="95" x2="15" y2="105"/><line x1="125" y1="95" x2="125" y2="105"/><line x1="235" y1="95" x2="235" y2="105"/><line x1="345" y1="95" x2="345" y2="105"/><line x1="15" y1="100" x2="345" y2="100" stroke-opacity=".5"/></g>
<text x="70" y="122" text-anchor="middle">2 arrivals</text><text x="180" y="122" text-anchor="middle">4 arrivals</text><text x="290" y="122" text-anchor="middle">2 arrivals</text>
<path d="M61 55 Q96 30 131 55" fill="none" stroke="currentColor" stroke-opacity=".6"/><text x="96" y="28" text-anchor="middle">gap ~ Exponential(λ)</text>
<text x="180" y="145" text-anchor="middle" opacity=".8">count in each window ~ Poisson(λ × length)</text></g></svg>`,
mathsL:R`<p><b>The table to know cold.</b></p>
<div class="scroll"><table class="tbl"><tr><th>Distribution</th><th>Story</th><th>Mean</th><th>Variance</th></tr>
<tr><td>Bernoulli(\(p\))</td><td>one trial</td><td>\(p\)</td><td>\(p(1-p)\)</td></tr>
<tr><td>Binomial(\(n,p\))</td><td>wins in \(n\) trials</td><td>\(np\)</td><td>\(np(1-p)\)</td></tr>
<tr><td>Geometric(\(p\))</td><td>trials to first win</td><td>\(1/p\)</td><td>\((1-p)/p^2\)</td></tr>
<tr><td>Poisson(\(\lambda\))</td><td>rare events in a window</td><td>\(\lambda\)</td><td>\(\lambda\)</td></tr>
<tr><td>Exponential(\(\lambda\))</td><td>waiting time</td><td>\(1/\lambda\)</td><td>\(1/\lambda^2\)</td></tr>
<tr><td>Uniform(\(a,b\))</td><td>no preference</td><td>\(\tfrac{a+b}2\)</td><td>\(\tfrac{(b-a)^2}{12}\)</td></tr>
<tr><td>Normal(\(\mu,\sigma^2\))</td><td>sum of many shocks</td><td>\(\mu\)</td><td>\(\sigma^2\)</td></tr></table></div>
<p><b>Poisson as a limit.</b> Binomial(\(n,\lambda/n\)) \(\to\) Poisson(\(\lambda\)) as \(n\to\infty\): \(\binom nk(\tfrac\lambda n)^k(1-\tfrac\lambda n)^{n-k}\to e^{-\lambda}\lambda^k/k!\).</p>`,
mathsR:R`<p><b>Memorylessness.</b> \(P(T>s+t\mid T>s)=e^{-\lambda(s+t)}/e^{-\lambda s}=P(T>t)\). The exponential is the only continuous distribution with this property.</p>
<p><b>Competing exponentials.</b> If \(X\sim\text{Exp}(\lambda_1)\), \(Y\sim\text{Exp}(\lambda_2)\) are independent, \(\min(X,Y)\sim\text{Exp}(\lambda_1+\lambda_2)\) and \(P(X&lt;Y)=\lambda_1/(\lambda_1+\lambda_2)\). It's the maths of "which order arrives first" and of default intensities in credit (Module 11).</p>
<p><b>Poisson process.</b> Counts in disjoint windows are independent, \(N(t)\sim\text{Pois}(\lambda t)\), and gaps are i.i.d. Exp(\(\lambda\)). Split each arrival into buys with probability \(p\) (thinning) and you get two independent Poisson processes with rates \(p\lambda\) and \((1-p)\lambda\).</p>
<p><b>Universality of the uniform.</b> If \(U\sim\text{Unif}(0,1)\) and \(F\) is a CDF, then \(F^{-1}(U)\) has CDF \(F\). Every random number generator relies on this, and Lesson 9 builds on it.</p>`,
sim:"poisson",
simIntro:"Arrivals at rate λ per second over 60 seconds. The bars count how many seconds had 0, 1, 2… arrivals; the dots are the Poisson formula.",
cells:{p2a:["1. A Poisson process of trades","Generate trades with exponential gaps, count them per second, and check the Poisson fingerprint: mean equals variance. Then thin them into buys."],
p2b:["2. Two limits worth seeing","Watch the binomial converge to the Poisson, then turn uniform numbers into exponential ones with the inverse CDF."]},
logicL:R`<p><b>Every distribution is a loss function.</b> The negative log-likelihood of a Poisson model is the Poisson deviance that a GLM minimises; of a Bernoulli model, log-loss; of a normal, squared error. Choosing a distribution is choosing what your model calls a big mistake.</p>
<p><b>Counts with a check.</b> Real trade counts have variance far above the mean (overdispersion), because activity clusters. That's the signal to move to negative binomial models or Hawkes processes, where each trade raises the rate of the next ones.</p>`,
logicR:R`<p><b>Durations.</b> Microstructure models the time between trades with exponential-family duration models (ACD). If gaps aren't memoryless, the process has state worth modelling.</p>
<p><b>Credit.</b> Reduced-form credit models treat default as the first arrival of a Poisson process with intensity \(\lambda\). Survival to time \(t\) is \(e^{-\lambda t}\), and a credit spread is roughly \(\lambda\times\) loss given default.</p>`,
qs:[["Buses arrive as a Poisson process, one every 10 minutes on average. You turn up at a random time. How long do you expect to wait? How long is the gap you land in, on average?","<b>10 minutes, and 20.</b> Memorylessness gives the wait. You're more likely to land in a long gap (the inspection paradox): length-biased sampling doubles the expected gap for exponentials."],
["X ~ Exp(1) and Y ~ Exp(2), independent. Find P(X < Y) and E[min(X, Y)].","<b>1/3 and 1/3.</b> P(X &lt; Y) = λ₁/(λ₁+λ₂) = 1/3. The minimum is Exp(3), with mean 1/3."],
["How many rolls of a fair die until the first 6, on average? What's the variance?","<b>6 and 30.</b> Geometric with p = 1/6: mean 1/p, variance (1−p)/p² = (5/6)/(1/36) = 30."],
["Trades arrive at 3 a second. What's the chance of a full second with no trades?","<b>e⁻³ ≈ 5%.</b>"],
["U is uniform on (0,1). What's the distribution of −ln U?","<b>Exponential(1).</b> P(−ln U > x) = P(U < e⁻ˣ) = e⁻ˣ."],
["Break a stick at two uniformly random points. What's the chance the three pieces form a triangle?","<b>1/4.</b> No piece may exceed half the stick. Each piece is too long with probability 1/4, these events are disjoint, so 1 − 3/4."],
["Show that a Poisson(λ) variable has variance λ.","<b>Use E[X(X−1)] = λ².</b> Then Var = E[X(X−1)] + E[X] − E[X]² = λ² + λ − λ² = λ."]],
vids:[["Harvard Stat 110, lecture 11: The Poisson distribution","https://www.youtube.com/watch?v=TD1N4hxqMzY&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","The Poisson distribution and the Poisson approximation to rare events.",43,true],
["Harvard Stat 110, lecture 13: Normal distribution","https://www.youtube.com/watch?v=72QjzHnYvL0&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","The standard Normal and why its normalising constant is root two pi.",51,true],
["Harvard Stat 110, lecture 24: Gamma distribution and Poisson process","https://www.youtube.com/watch?v=Qjeswpm0cWY&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","The Gamma as a sum of Exponentials and the Poisson process of arrivals.",49,false],
["Harvard Stat 110, lecture 14: Location, scale and LOTUS","https://www.youtube.com/watch?v=9vp1Ll2NpRw&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Standardising a Normal and computing expectations with LOTUS.",49,false],
["MIT 6.041, lecture 8: Continuous random variables","https://ocw.mit.edu/courses/6-041-probabilistic-systems-analysis-and-applied-probability-fall-2010/resources/lecture-8-continuous-random-variables/","Densities, CDFs, the Exponential and the Normal.",50,false]],
read:["<b>Blitzstein and Hwang,</b> chapters 3 to 5, and 13 on Poisson processes.","<b>Ross, A First Course in Probability:</b> more worked examples per distribution.","<b>Zhou,</b> chapter 4 sections on distributions and the Poisson process."]},

{id:"p3",n:3,title:"The expectation toolkit",hours:7,
hook:"Five tricks answer most 'what's the expected…' questions: linearity, indicators, first-step analysis, conditioning and symmetry.",
goal:"Compute expectations quickly with linearity and indicators, solve waiting-time puzzles with first-step analysis, and split variance with the law of total variance.",
intu:R`<p>Interviewers love expected values because there's usually a slow way and a fast way. The fast way is almost always one of five tricks.</p>
<p><b>Linearity</b> works even when things are dependent. The expected number of people who get their own hat back is 1, however many people there are, because each has a 1/n chance and there are n of them.</p>
<p><b>First-step analysis</b>: write the answer in terms of itself after one step. Waiting for HH: after a tail you're back at the start, after a head you're halfway. Two equations, done.</p>
<p>Why does HH take 6 flips on average but HT only 4? After you get H, a wrong flip for HT (another H) keeps you halfway. A wrong flip for HH (a T) sends you back to zero. Patterns that overlap with themselves take longer.</p>`,
dia:R`<svg viewBox="0 0 360 150" role="img" aria-label="State diagram for waiting for HH: start, H, HH with transition probabilities one half" class="dia">
<defs><marker id="ar3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="currentColor"/></marker></defs>
<g font-family="Red Hat Text,sans-serif" font-size="13" fill="currentColor">
<circle cx="60" cy="80" r="26" fill="none" stroke="currentColor"/><text x="60" y="85" text-anchor="middle">start</text>
<circle cx="180" cy="80" r="26" fill="none" stroke="currentColor"/><text x="180" y="85" text-anchor="middle">H</text>
<circle cx="300" cy="80" r="26" fill="#e0115f" fill-opacity=".25" stroke="#e0115f"/><text x="300" y="85" text-anchor="middle">HH</text>
<path d="M88 74 L150 74" stroke="currentColor" marker-end="url(#ar3)"/><text x="120" y="66" text-anchor="middle">H ½</text>
<path d="M208 74 L270 74" stroke="currentColor" marker-end="url(#ar3)"/><text x="240" y="66" text-anchor="middle">H ½</text>
<path d="M165 103 Q120 140 75 103" fill="none" stroke="currentColor" marker-end="url(#ar3)"/><text x="120" y="142" text-anchor="middle">T ½</text>
<path d="M40 60 Q60 10 80 60" fill="none" stroke="currentColor" marker-end="url(#ar3)"/><text x="60" y="24" text-anchor="middle">T ½</text></g></svg>
<p class="small">\(a = 1 + \tfrac12 b + \tfrac12 a\) and \(b = 1 + \tfrac12\cdot 0 + \tfrac12 a\) give \(b=4\), \(a=6\).</p>`,
mathsL:R`<p><b>Linearity and indicators.</b> \(\mathbb E[\sum X_i]=\sum\mathbb E[X_i]\) always. Write a count as a sum of indicators, \(N=\sum 1_{A_i}\), then \(\mathbb E[N]=\sum P(A_i)\).</p>
<p><b>Coupon collector.</b> Waiting for all \(n\) faces: after \(k\) are seen, the next new one takes Geometric(\((n-k)/n\)) rolls, so</p>
<div class="math">$$\mathbb E[T]=\sum_{k=0}^{n-1}\frac{n}{n-k}=nH_n\approx n\ln n.$$</div>
<p><b>Tail sum.</b> For \(X\ge0\): \(\mathbb E[X]=\int_0^\infty P(X>x)\,dx\), or \(\sum_{k\ge1}P(X\ge k)\) for integers. Great for expected maxima.</p>
<p><b>Moment generating functions.</b> \(M_X(t)=\mathbb E[e^{tX}]\); derivatives at 0 give moments, and for independent \(X,Y\), \(M_{X+Y}=M_XM_Y\). For a normal, \(M(t)=e^{\mu t+\sigma^2t^2/2}\), the identity behind Lesson 5.</p>`,
mathsR:R`<p><b>Conditioning.</b> \(\mathbb E[X]=\mathbb E[\mathbb E[X\mid Y]]\) (tower property), and</p>
<div class="math">$$\operatorname{Var}(X)=\underbrace{\mathbb E[\operatorname{Var}(X\mid Y)]}_{\text{within}}+\underbrace{\operatorname{Var}(\mathbb E[X\mid Y])}_{\text{between}}.$$</div>
<p><b>Random sums (Wald).</b> If \(N\) is independent of i.i.d. \(X_i\), then \(\mathbb E[\sum_{i\le N}X_i]=\mathbb E[N]\mathbb E[X]\) and</p>
<div class="math">$$\operatorname{Var}\Big(\sum_{i\le N}X_i\Big)=\mathbb E[N]\operatorname{Var}(X)+\operatorname{Var}(N)\,\mathbb E[X]^2.$$</div>
<p>For Poisson \(N\) this is \(\lambda\,\mathbb E[X^2]\), the variance of a compound Poisson P&L.</p>
<p><b>Symmetry.</b> If nothing distinguishes the labels, the answer must be the same for each. The expected position of the first ace in a deck is \(53/5\), since four aces split 48 cards into 5 equal-expected gaps.</p>`,
sim:"race",
simIntro:"Race HH against HT. Each run flips coins until the pattern appears; the chart shows how long each one took.",
cells:{p3a:["1. Waiting for patterns, and the coupon collector","Simulate the waits for HT, HH and HHH, then the rolls needed to see every face of a die."],
p3b:["2. A day's P&L as a random sum","A random number of trades, each with random P&L. Check Wald's identity and the law of total variance."]},
logicL:R`<p><b>Regression estimates a conditional expectation.</b> Under squared loss, the best predictor of \(Y\) from \(X\) is \(\mathbb E[Y\mid X]\). Every regression and every neural net trained on MSE is trying to learn that function.</p>
<p><b>Bias–variance is the law of total variance.</b> Prediction error splits into noise you can't remove, variance from the training sample, and squared bias. Bagging and random forests average away the variance term.</p>`,
logicR:R`<p><b>Risk aggregation.</b> Desk P&L is a random sum of trade P&Ls. Total variance says the risk has two parts: the size of each trade's outcome, and how many trades you do. A busy day is riskier even with no edge change.</p>
<p><b>Indicator thinking in backtests.</b> "How many of my 50 signals will look significant by chance?" is a sum of indicators: \(50\times 0.05=2.5\) on average, whatever their correlation.</p>`,
qs:[["Expected number of fair-coin flips to see HH? To see HT? Why do they differ?","<b>6 and 4.</b> A miss while waiting for HT (another H) keeps your progress; a miss while waiting for HH (a T) wipes it out."],
["n people throw their hats in a pile and each takes one at random. Expected number who get their own hat?","<b>1.</b> n indicators, each with probability 1/n."],
["Expected rolls of a fair die to see all six faces?","<b>14.7.</b> 6 × (1 + 1/2 + … + 1/6) = 14.7."],
["You roll a die until you get a 6. What's the expected sum of all the rolls, including the 6?","<b>21.</b> You expect 6 rolls: five non-sixes, each averaging 3, plus the 6. So 15 + 6 = 21."],
["Expected value of the larger of two dice?","<b>161/36 ≈ 4.47.</b> P(max ≥ k) = 1 − ((k−1)/6)², summed over k = 1..6."],
["A stick is broken at a uniformly random point. Expected length of the longer piece?","<b>3/4.</b> The longer piece is uniform on (1/2, 1)."],
["Trades per day N ~ Poisson(λ); each trade's P&L has mean μ and variance σ². What's the variance of daily P&L?","<b>λ(σ² + μ²).</b> From total variance: λσ² + λμ²."],
["Expected number of distinct faces in n rolls of a die?","<b>6(1 − (5/6)ⁿ).</b> Indicator for each face appearing at least once."],
["Expected number of flips to get HHH?","<b>14.</b> First-step analysis on states 0, 1, 2 heads in a row; Lesson 7 solves it with a matrix."]],
vids:[["Harvard Stat 110, lecture 9: Expectation, indicator random variables, linearity","https://www.youtube.com/watch?v=LX2q356N2rU&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Indicators and linearity of expectation, the main trick for counting-style expectation questions.",50,true],
["Harvard Stat 110, lecture 26: Conditional expectation (cont.)","https://www.youtube.com/watch?v=PgawcWisb0I&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","The two-envelope paradox and waiting for HT vs HH, a classic interview puzzle.",50,true],
["Harvard Stat 110, lecture 17: Moment generating functions","https://www.youtube.com/watch?v=N8O6zd6vTZ8&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","MGFs and how they give moments, plus Laplace's rule of succession.",51,false],
["Harvard Stat 110, lecture 27: Conditional expectation given a random variable","https://www.youtube.com/watch?v=gjBvCiRt8QA&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Adam's law and Eve's law (tower property and total variance).",51,false],
["MIT 6.041, lecture 12: Iterated expectations; sum of a random number of random variables","https://ocw.mit.edu/courses/6-041-probabilistic-systems-analysis-and-applied-probability-fall-2010/resources/lecture-12-iterated-expectations-sum-of-a-random-number-of-random-variables/","The law of iterated expectations and total variance, worked on random sums.",48,false]],
read:["<b>Blitzstein and Hwang,</b> chapters 4, 6 and 9.","<b>Zhou,</b> chapter 4, the expected-value problems.","<b>Joshi, Denson and Downes, Quant Job Interview Questions and Answers:</b> the probability chapter."]},

{id:"p4",n:4,title:"Joint distributions and the multivariate normal",hours:7,
hook:"Portfolios are sums of correlated returns. The multivariate normal is the language, and conditioning on it is regression.",
goal:"Work with covariance and correlation, compute portfolio variance, condition a bivariate normal, generate correlated draws with Cholesky, and know where correlation fails to describe dependence.",
intu:R`<p>Two stocks rarely move independently. Correlation measures how much of their movement is shared. If both depend on the market, they're correlated through that common factor.</p>
<p>The multivariate normal is the workhorse because linear operations keep it normal: portfolios, hedges and factor exposures are all linear. And conditioning is simple. If you know one stock moved 1.5 standard deviations, your best guess for the other is \(\rho\times1.5\) standard deviations, which is exactly a regression line.</p>
<p>The catch: correlation only measures linear dependence. Two assets can be uncorrelated in calm times and crash together. The 2008 CDO losses came from models that got this joint-tail behaviour wrong.</p>`,
dia:R`<svg viewBox="0 0 360 230" role="img" aria-label="Ellipse of a correlated cloud with the regression line flatter than the ellipse's main axis" class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<line x1="20" y1="115" x2="340" y2="115" stroke="currentColor" stroke-opacity=".3"/><line x1="180" y1="10" x2="180" y2="220" stroke="currentColor" stroke-opacity=".3"/>
<ellipse cx="180" cy="115" rx="140" ry="45" transform="rotate(-35 180 115)" fill="#5b7fe0" fill-opacity=".18" stroke="#5b7fe0"/>
<line x1="40" y1="213" x2="320" y2="17" stroke="#5b7fe0" stroke-dasharray="5 4"/>
<line x1="30" y1="190" x2="330" y2="40" stroke="#e0115f" stroke-width="2.5"/>
<text x="330" y="34" text-anchor="end" fill="#e0115f">E[Y | X] (regression)</text>
<text x="250" y="16">main axis</text><text x="335" y="132" text-anchor="end">X</text><text x="188" y="22">Y</text></g></svg>
<p class="small">The regression line is flatter than the cloud's long axis: regression to the mean.</p>`,
mathsL:R`<p><b>Covariance.</b> \(\operatorname{Cov}(X,Y)=\mathbb E[XY]-\mathbb E X\,\mathbb E Y\), \(\rho=\operatorname{Cov}/(\sigma_X\sigma_Y)\in[-1,1]\). For weights \(w\) and covariance \(\Sigma\):</p>
<div class="math">$$\operatorname{Var}(w^\top R)=w^\top\Sigma w.$$</div>
<p>A valid \(\Sigma\) must be positive semidefinite, so \(n\) assets can't all have pairwise correlation below \(-1/(n-1)\).</p>
<p><b>Sums.</b> The density of \(X+Y\) for independent \(X,Y\) is the convolution \(f_{X+Y}(z)=\int f_X(t)f_Y(z-t)\,dt\). Normals convolve to normals: means add, variances add.</p>
<p><b>Cholesky.</b> Factor \(\Sigma=LL^\top\) with \(L\) lower triangular. If \(Z\) is a vector of independent standard normals, \(X=\mu+LZ\sim N(\mu,\Sigma)\). This is how every Monte Carlo engine makes correlated scenarios.</p>`,
mathsR:R`<p><b>Conditioning a normal.</b> For a bivariate normal,</p>
<div class="math">$$\mathbb E[Y\mid X=x]=\mu_Y+\rho\frac{\sigma_Y}{\sigma_X}(x-\mu_X),\qquad \operatorname{Var}(Y\mid X)=\sigma_Y^2(1-\rho^2).$$</div>
<p>In general, partition \(\Sigma\) into blocks: \(\mathbb E[Y\mid X=x]=\mu_Y+\Sigma_{YX}\Sigma_{XX}^{-1}(x-\mu_X)\). This one formula gives linear regression, the Kalman filter and Gaussian-process regression.</p>
<p><b>Uncorrelated isn't independent.</b> Let \(X\sim N(0,1)\) and \(Y=SX\) with an independent random sign \(S\). Then \(Y\) is normal and \(\operatorname{Cov}(X,Y)=0\), but \(|Y|=|X|\). The pair isn't jointly normal, which is the only case where zero correlation means independence.</p>
<p><b>Orthant probability.</b> For a standard bivariate normal, \(P(X>0,Y>0)=\tfrac14+\tfrac{\arcsin\rho}{2\pi}\).</p>`,
sim:"corr",
simIntro:"1,000 draws from a bivariate normal. Move ρ and the conditioning point. The amber band shows Y for draws with X near that point; its centre follows the regression line.",
cells:{p4a:["1. Correlated returns with Cholesky","Build three correlated assets from independent normals, check the sample correlations and the portfolio volatility, then test whether a correlation matrix is even possible."],
p4b:["2. Conditioning is regression","Simulate a bivariate normal and check that the conditional mean and variance, and the OLS slope, match the formulas."]},
logicL:R`<p><b>PCA is the eigen-decomposition of \(\Sigma\).</b> On yield curves, three components (level, slope, curvature) explain almost all the movement. On equities, the first component is the market. Module 2 builds this, and Module 16 turns it into factor models.</p>
<p><b>Shrinkage.</b> With 500 stocks and 3 years of data, the sample covariance has 125,250 parameters and is badly estimated. Ledoit–Wolf shrinkage pulls it towards a simple target and makes optimisers usable.</p>`,
logicR:R`<p><b>Hedging.</b> The variance-minimising hedge of \(Y\) with \(X\) is \(h=\rho\sigma_Y/\sigma_X\), and it leaves \(1-\rho^2\) of the variance. A 0.9 correlation removes only 81% of the risk.</p>
<p><b>Copulas.</b> Split a joint distribution into its marginals and a copula that holds the dependence. The Gaussian copula has no tail dependence, so it says joint crashes are rarer than they are. A t-copula fixes part of that.</p>`,
qs:[["Can three assets all have pairwise correlation −0.6? What's the lowest common correlation possible for three?","<b>No; −1/2.</b> The matrix needs non-negative eigenvalues; the smallest is 1 + 2ρ, so ρ ≥ −1/2. In general ρ ≥ −1/(n−1)."],
["(X, Y) is bivariate normal with ρ = 0.8, σ_X = 1, σ_Y = 2, means 0. You see X = 1.5. Best guess for Y, and its uncertainty?","<b>2.4, with variance 1.44.</b> E = 0.8 × 2/1 × 1.5; Var = 4 × (1 − 0.64). Standard deviation 1.2."],
["Two stocks each have 20% volatility and correlation 0.5. Volatility of a 50/50 portfolio?","<b>About 17.3%.</b> Variance = 0.25(0.04) + 0.25(0.04) + 2(0.25)(0.5)(0.04) = 0.03."],
["X ~ N(0,1) and Y = SX, where S = ±1 with equal chance, independent of X. Is Y normal? Are X and Y correlated? Independent?","<b>Normal, uncorrelated, not independent.</b> |Y| = |X| always. (X, Y) isn't bivariate normal, so zero correlation doesn't imply independence."],
["For a standard bivariate normal with correlation ρ, what is P(X > 0, Y > 0)?","<b>1/4 + arcsin(ρ)/(2π).</b> At ρ = 0 it's 1/4, at ρ = 1 it's 1/2."],
["X and Y are independent standard normals. What's P(X² + Y² ≤ 1)? What's the distribution of X/Y?","<b>1 − e^(−1/2) ≈ 0.39, and Cauchy.</b> X² + Y² is Exp with mean 2; the ratio of independent normals is standard Cauchy, with no mean."],
["You hedge a position Y with an instrument X. Correlation is 0.9. What hedge ratio minimises variance, and how much risk is left?","<b>h = 0.9 σ_Y/σ_X, leaving 19% of the variance</b> (about 44% of the volatility)."]],
vids:[["Harvard Stat 110, lecture 21: Covariance and correlation","https://www.youtube.com/watch?v=IujCYxtpszU&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Covariance, correlation and the variance of a sum, the algebra behind portfolio variance.",49,true],
["Harvard Stat 110, lecture 30: Chi-square, Student-t, multivariate Normal","https://www.youtube.com/watch?v=MF-XSJOsGqw&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","The multivariate Normal and the distributions behind t-tests.",47,true],
["Harvard Stat 110, lecture 19: Joint, conditional and marginal distributions","https://www.youtube.com/watch?v=J70dP_AECzQ&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Joint, marginal and conditional distributions, and 2D LOTUS.",50,false],
["MIT 6.041, lecture 11: Derived distributions, convolution, covariance and correlation","https://ocw.mit.edu/courses/6-041-probabilistic-systems-analysis-and-applied-probability-fall-2010/resources/lecture-11-derived-distributions-convolution-correlation/","Why the density of a sum is a convolution, then covariance and correlation.",52,false],
["MIT 18.06 (Strang), lecture 25: Symmetric matrices and positive definiteness","https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/resources/lecture-25-symmetric-matrices-and-positive-definiteness/index.html","Symmetric matrices, orthogonal eigenvectors and positive definiteness: why a covariance matrix has a Cholesky factor.",44,false]],
read:["<b>Blitzstein and Hwang,</b> chapters 7 and 8.","<b>Ruppert and Matteson, Statistics and Data Analysis for Financial Engineering:</b> chapters on multivariate models and copulas.","<b>MacKenzie, The Formula That Killed Wall Street</b> (Wired, 2009) for the Gaussian copula story."]},

{id:"p5",n:5,title:"Returns, the lognormal and fat tails",hours:6,static:true,
hook:"A price is a distribution, not a number. This was Module 1's first lesson.",
goal:"Say what a future price looks like as a distribution, why its mean and median differ, why real returns break the normal model, and how much error sits in any estimate from data.",
vids:[["Harvard Stat 110, lecture 22: Transformations and convolutions","https://www.youtube.com/watch?v=yXwPUAIvFyg&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Change of variables and the LogNormal, the model for prices in this lesson.",48,true],
["Maths Partner: Geometric Brownian motion","https://www.youtube.com/watch?v=sIKD1tQryHg","How log-returns being normal makes prices lognormal, with simulated paths.",10,true],
["3Blue1Brown: But what is the central limit theorem?","https://www.3blue1brown.com/lessons/clt","Why sums turn normal, and why daily log-returns that are sums of many small moves look roughly normal.",31,false],
["Ernest Chan: The peculiarities of volatility (QuantCon)","https://www.youtube.com/watch?v=zO_6GcKpRJ0","Fat tails, volatility clustering and what they mean for trading.",43,false]]},

{id:"p6",n:6,title:"Order statistics, extremes and the best-of-N trap",hours:5,
hook:"Risk lives in the worst day, and false discoveries live in the best backtest. Both are order statistics.",
goal:"Find distributions of maxima and minima, know how the maximum of n draws grows, estimate a tail index, compute VaR and expected shortfall, and correct for picking the best of many strategies.",
intu:R`<p>Sort a sample and look at its ends. The smallest value is your worst day; the largest is your best strategy out of the hundred you tried. These sorted values are order statistics, and they behave very differently from averages.</p>
<p>Here is the trap. Test 100 strategies that have no edge at all on a year of data. Each one's measured Sharpe ratio is noise with a standard deviation of about 1. The best of the 100 will show a Sharpe near 2.5 and look brilliant. Picking the maximum guarantees you'll be fooled unless you account for how many things you tried.</p>
<p>For tails, the question is how fast the probability of a loss bigger than \(x\) falls. For a normal it falls faster than any power; for returns it falls like \(x^{-\alpha}\) with \(\alpha\) around 3 to 5. That exponent, the tail index, is what extreme value theory estimates.</p>`,
dia:R`<svg viewBox="0 0 360 200" role="img" aria-label="Histogram of strategy Sharpe ratios with the best one far to the right" class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<line x1="15" y1="160" x2="345" y2="160" stroke="currentColor" stroke-opacity=".5"/>
<g fill="#5b7fe0" fill-opacity=".8"><rect x="60" y="150" width="22" height="10"/><rect x="84" y="134" width="22" height="26"/><rect x="108" y="104" width="22" height="56"/><rect x="132" y="70" width="22" height="90"/><rect x="156" y="52" width="22" height="108"/><rect x="180" y="60" width="22" height="100"/><rect x="204" y="92" width="22" height="68"/><rect x="228" y="124" width="22" height="36"/><rect x="252" y="146" width="22" height="14"/></g>
<rect x="300" y="154" width="22" height="6" fill="#e0115f"/>
<text x="311" y="146" text-anchor="middle" fill="#e0115f">best</text>
<text x="167" y="180" text-anchor="middle">0</text><text x="311" y="180" text-anchor="middle">≈2.5</text>
<text x="180" y="196" text-anchor="middle" opacity=".8">measured Sharpe of 100 zero-edge strategies</text></g></svg>`,
mathsL:R`<p><b>Max and min.</b> For i.i.d. draws with CDF \(F\):</p>
<div class="math">$$P(X_{(n)}\le x)=F(x)^n,\qquad P(X_{(1)}>x)=(1-F(x))^n.$$</div>
<p><b>Uniform order statistics.</b> The \(k\)-th smallest of \(n\) uniforms is Beta(\(k,n-k+1\)) with mean \(k/(n+1)\): the \(n\) points cut \([0,1]\) into \(n+1\) gaps of equal expected size.</p>
<p><b>Maximum of normals.</b> \(\mathbb E[\max_{i\le n}Z_i]\approx\sqrt{2\ln n}\) to leading order (about 2.51 for \(n=100\)). It grows very slowly, so huge \(n\) is needed to fake a big Sharpe, but people try huge \(n\).</p>
<p><b>Extreme value theory.</b> Suitably rescaled, the maximum of i.i.d. draws converges to one of three shapes (Fisher–Tippett–Gnedenko): Gumbel (thin tails like the normal), Fréchet (power tails like returns), Weibull (bounded).</p>`,
mathsR:R`<p><b>Tail index.</b> If \(P(X>x)\sim Cx^{-\alpha}\), the Hill estimator from the top \(k\) values is</p>
<div class="math">$$\hat\alpha^{-1}=\frac1k\sum_{i=1}^{k}\ln\frac{X_{(n-i+1)}}{X_{(n-k)}}.$$</div>
<p>Moments of order \(\ge\alpha\) are infinite, so with \(\alpha\approx3\) the kurtosis of returns isn't even finite.</p>
<p><b>VaR and expected shortfall.</b> For a loss \(L\), \(\text{VaR}_q=\inf\{x:P(L\le x)\ge q\}\) and \(\text{ES}_q=\mathbb E[L\mid L\ge\text{VaR}_q]\). For a normal at 99%: VaR \(=2.326\sigma\), ES \(=\varphi(2.326)\sigma/0.01=2.665\sigma\).</p>
<p>ES is subadditive (diversification never raises it); VaR isn't. That's why Basel moved trading-book capital from VaR to ES.</p>`,
sim:"bestof",
simIntro:"Each 'strategy' has zero true edge. Choose how many you test and how many years of data each gets. The histogram shows the best measured Sharpe ratio across 2,000 repeats of that research process.",
cells:{p6a:["1. How big is the biggest, and how fat is the tail?","Watch the maximum of n normals creep up like √(2 ln n), then estimate a tail index with the Hill estimator."],
p6b:["2. VaR and expected shortfall, normal vs fat-tailed","Same volatility, very different tails: compare 99% VaR, expected shortfall and the worst day."]},
logicL:R`<p><b>The deflated Sharpe ratio.</b> Bailey and López de Prado correct a measured Sharpe for the number of trials, using the expected maximum of the trials' Sharpe ratios as the bar to beat. Always report how many things you tried.</p>
<p><b>Ranks are robust.</b> Spearman correlation and rank-based signals (cross-sectional ranks of a factor) are order statistics too. They ignore outliers, which is why most equity factors are ranked before they're used.</p>`,
logicR:R`<p><b>Quantile regression</b> fits conditional quantiles instead of the mean: the model behind forecasting VaR directly. Its loss is the asymmetric "pinball" loss.</p>
<p><b>Peaks over threshold.</b> Losses above a high threshold follow a generalised Pareto distribution (Pickands–Balkema–de Haan). Risk teams fit it to estimate 99.9% losses that history has seen only a few times.</p>`,
qs:[["Three numbers are uniform on (0,1). Expected minimum and maximum?","<b>1/4 and 3/4.</b> k/(n+1) with n = 3."],
["Two independent uniforms on (0,1). Expected distance between them?","<b>1/3.</b> The two points make three gaps with equal expected length."],
["100 zero-edge strategies, each tested on a year of daily data. Roughly how good does the best annual Sharpe look?","<b>About 2.5.</b> Each estimate has a standard error near 1 after one year; the expected maximum of 100 normals is 2.51."],
["In a sequence of n i.i.d. continuous values, what's the chance the last one is the largest? Expected number of record highs?","<b>1/n, and 1 + 1/2 + … + 1/n.</b> By symmetry each position is equally likely to hold the max; sum the record indicators."],
["Daily returns are normal with 1% volatility. 99% one-day VaR and expected shortfall on a ₹1 crore book?","<b>About ₹2.33 lakh and ₹2.67 lakh.</b> 2.326σ and 2.665σ."],
["Why do regulators prefer expected shortfall to VaR?","<b>ES looks inside the tail and is subadditive.</b> VaR ignores how bad losses beyond it are and can rise when you diversify."],
["What's the distribution of the k-th smallest of n uniform draws?","<b>Beta(k, n − k + 1).</b>"]],
vids:[["Harvard Stat 110, lecture 25: Order statistics and conditional expectation","https://www.youtube.com/watch?v=2LR5JYbhyjg&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Order statistics of Uniforms and their Beta distributions, the core of this lesson.",48,true],
["Harvard Stat 110, lecture 23: Beta distribution","https://www.youtube.com/watch?v=UZjlBQbV1KU&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","The Beta distribution, Bayes' billiards and the Beta as a prior for a probability.",50,false],
["David Bailey: Why financial research is prone to false statistical discoveries","https://www.youtube.com/watch?v=e3h9xf3p1DE","Selection bias under many trials: why the best of N backtests looks good by chance.",52,false],
["Expected shortfall (FRTB)","https://www.youtube.com/watch?v=zb28BF4OAeU","Measuring the tail beyond VaR: the average loss in the worst cases.",6,false]],
read:["<b>McNeil, Frey and Embrechts, Quantitative Risk Management:</b> chapter on extreme value theory.","<b>Bailey and López de Prado, The Deflated Sharpe Ratio</b> (Journal of Portfolio Management, 2014).","<b>Harvey, Liu and Zhu, …and the Cross-Section of Expected Returns</b> (Review of Financial Studies, 2016) on multiple testing in factor research."]},

{id:"p7",n:7,title:"Markov chains, random walks and martingales",hours:8,
hook:"Most 'how long until…' puzzles are Markov chains, and a fair game can't be beaten by clever stopping.",
goal:"Solve absorbing Markov chains, derive gambler's ruin probabilities and durations, use martingales and optional stopping as a shortcut, and apply the reflection principle.",
intu:R`<p>A Markov chain is a process whose future depends only on where it is now. Many puzzles have this shape: the number of heads in a row, a gambler's bankroll, a market's regime. Write down the states, write one equation per state, solve.</p>
<p>A martingale is a fair game: given everything so far, your expected wealth tomorrow equals your wealth today. The optional stopping theorem says that no stopping rule changes that, as long as you can't play forever with unlimited money. That's why "double your bet after each loss" fails: it wins small often and loses everything occasionally, and the average stays at zero.</p>
<p>Martingales are also a shortcut. In a fair walk from \(k\) that stops at 0 or \(N\), the expected end value is still \(k\), so \(N\cdot P(\text{hit }N)=k\). No equations needed.</p>`,
dia:R`<svg viewBox="0 0 360 200" role="img" aria-label="A random walk path between a lower barrier at zero and an upper barrier at N" class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<line x1="20" y1="30" x2="345" y2="30" stroke="#e0115f" stroke-width="2"/><line x1="20" y1="170" x2="345" y2="170" stroke="#5b7fe0" stroke-width="2"/>
<text x="345" y="24" text-anchor="end" fill="#e0115f">N (win)</text><text x="345" y="188" text-anchor="end" fill="#5b7fe0">0 (ruin)</text>
<polyline fill="none" stroke="currentColor" stroke-width="2" points="20,100 34,86 48,100 62,114 76,100 90,86 104,72 118,86 132,72 146,58 160,72 174,86 188,100 202,86 216,72 230,58 244,44 258,58 272,44 286,30"/>
<circle cx="20" cy="100" r="4"/><text x="26" y="118">start k</text><circle cx="286" cy="30" r="5" fill="#e0115f"/></g></svg>
<p class="small">Fair game: \(P(\text{hit }N)=k/N\), expected time \(k(N-k)\).</p>`,
mathsL:R`<p><b>Chains.</b> Transition matrix \(P_{ij}=P(X_{t+1}=j\mid X_t=i)\); \(n\)-step probabilities are \(P^n\). A stationary distribution solves \(\pi=\pi P\). For a two-state chain with switching probabilities \(a\) (from 1) and \(b\) (from 2), \(\pi_1=b/(a+b)\).</p>
<p><b>Absorbing chains.</b> Order states as transient then absorbing, with transient block \(Q\). The expected steps before absorption are</p>
<div class="math">$$t=(I-Q)^{-1}\mathbf 1.$$</div>
<p><b>Gambler's ruin.</b> Win ₹1 with probability \(p\), lose with \(q=1-p\), start at \(k\), stop at 0 or \(N\). With \(r=q/p\ne1\):</p>
<div class="math">$$P_k(\text{hit }N)=\frac{1-r^k}{1-r^N}.$$</div>
<p>A tiny edge against you is brutal over long games: at \(p=0.49\), \(k=10,N=20\) the chance falls from 0.5 to 0.40.</p>`,
mathsR:R`<p><b>Martingales.</b> \(M_t\) is a martingale if \(\mathbb E[M_{t+1}\mid\mathcal F_t]=M_t\). For a fair ±1 walk \(S_t\), both \(S_t\) and \(S_t^2-t\) are martingales. For a biased one, \(r^{S_t}\) is.</p>
<p><b>Optional stopping.</b> If \(\tau\) is a stopping time and (for example) \(\tau\) is bounded, or \(\mathbb E\tau<\infty\) with bounded steps, then \(\mathbb E[M_\tau]=\mathbb E[M_0]\). Apply it to \(S_t^2-t\): \(\mathbb E[\tau]=\mathbb E[S_\tau^2]-k^2=k(N-k)\).</p>
<p><b>Wald.</b> \(\mathbb E[S_\tau]=\mathbb E[\tau]\,\mathbb E[X]\) for i.i.d. steps and a stopping time with finite mean.</p>
<p><b>Reflection principle.</b> For Brownian motion (and approximately a long walk),</p>
<div class="math">$$P\Big(\max_{s\le T}B_s\ge a\Big)=2P(B_T\ge a).$$</div>
<p>Reflect every path after it first touches \(a\): each path that ends below \(a\) after touching pairs with one ending above. Barrier options are priced with this.</p>`,
sim:"ruin",
simIntro:"A gambler starts with k and stops at 0 or N, winning each ₹1 bet with probability p. Thirty paths are drawn; the numbers use 5,000.",
cells:{p7a:["1. Absorbing chains and gambler's ruin","Solve 'expected flips to HHH' with the fundamental matrix, then check the ruin formula by simulation."],
p7b:["2. Reflection and optional stopping","Check the reflection principle on a random walk, then try to beat a fair game by quitting while ahead."]},
logicL:R`<p><b>Hidden Markov models</b> treat market regimes (calm, stressed) as a hidden chain and returns as noisy readings of it. Fitting one is the textbook use of the EM algorithm.</p>
<p><b>Reinforcement learning</b> is decision-making on a Markov chain you control. Optimal execution, splitting a large order to reduce impact, is a Markov decision process (Module 17).</p>`,
logicR:R`<p><b>Pricing is about martingales.</b> The fundamental theorem of asset pricing says no arbitrage means there's a probability under which discounted prices are martingales. Module 5 finds it on a binomial tree; Module 6 does it in continuous time.</p>
<p><b>MCMC</b> builds a Markov chain whose stationary distribution is the posterior you want, then runs it. It's how Bayesian models with many parameters are fitted.</p>`,
qs:[["Expected flips to get three heads in a row?","<b>14.</b> In general, n heads in a row takes 2ⁿ⁺¹ − 2."],
["You have ₹10 and bet ₹1 at a time on fair coin flips until you have ₹20 or nothing. Chance you reach ₹20? Expected number of bets?","<b>1/2, and 100.</b> S is a martingale (gives k/N); S² − t is a martingale (gives k(N − k))."],
["Same, but each bet wins with probability 0.49. Chance of reaching ₹20?","<b>About 0.40.</b> With r = 0.51/0.49: (1 − r¹⁰)/(1 − r²⁰) ≈ 0.40."],
["A fair random walk starts at 0. Does it ever reach +1? What's the expected time to get there?","<b>With probability 1, but the expected time is infinite.</b> This is why optional stopping needs conditions."],
["A market is 'bull' or 'bear'. Bull stays bull with probability 0.9, bear stays bear with 0.8. Long-run share of bull days?","<b>2/3.</b> π_bull = 0.2/(0.1 + 0.2)."],
["Why does the doubling strategy fail?","<b>You need unlimited money and time.</b> With a cap, the rare long losing streak costs exactly what the frequent small wins earn: E[final] = start."],
["A walk goes up with probability 2/3 and down with 1/3. Starting at 0, what's the chance it ever hits −1?","<b>1/2.</b> The chance is q/p, since r^S is a martingale or by first-step analysis."],
["Expected rolls of a die until two sixes in a row?","<b>42.</b> a = 1 + (5/6)a + (1/6)b and b = 1 + (5/6)a, so a = 42."],
["For standard Brownian motion, what's P(max over [0,1] ≥ 1)?","<b>About 0.317.</b> 2P(B₁ ≥ 1) = 2(1 − Φ(1))."]],
vids:[["Harvard Stat 110, lecture 7: Gambler's ruin and random variables","https://www.youtube.com/watch?v=PNrqCdslGi4&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Gambler's ruin by first-step analysis, the exact method used in this lesson.",52,true],
["Harvard Stat 110, lecture 31: Markov chains","https://www.youtube.com/watch?v=8AJPs3gvNlY&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Transition matrices and stationary distributions.",47,true],
["Harvard Stat 110, lecture 32: Markov chains (cont.)","https://www.youtube.com/watch?v=aBGOyZv2pZE&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Irreducibility, reversibility and random walks on graphs.",48,false],
["Quant Interviews: Drunkard on a cliff","https://www.youtube.com/watch?v=V7wAwqUm4wo","A classic interview random-walk puzzle, solved by first-step analysis.",9,false],
["Maths Partner: Building Brownian motion from a random walk","https://www.youtube.com/watch?v=6VqBCt5PiPY","Scaling a simple random walk down to Brownian motion, step by step.",29,false]],
read:["<b>Blitzstein and Hwang,</b> chapters 11 and 12.","<b>Shreve, Stochastic Calculus for Finance I,</b> chapter 2 (conditional expectation and martingales on trees).","<b>Norris, Markov Chains:</b> the rigorous reference.","<b>Zhou,</b> chapter 5 on stochastic processes."]},

{id:"p8",n:8,title:"Limit theorems, inequalities and how sure you can be",hours:6,
hook:"How many trades until your edge is real? Concentration inequalities and the CLT answer it.",
goal:"Use Markov, Chebyshev, Chernoff and Hoeffding bounds, apply the CLT and the delta method to get standard errors for anything, and size a test before running it.",
intu:R`<p>Averages settle down. The law of large numbers says they converge; the central limit theorem says the error is roughly normal with size \(\sigma/\sqrt n\). Together they tell you how many observations you need.</p>
<p>That number is often depressing. A strategy that wins 51% of even bets needs about 6,800 trades before you can be 95% sure it's better than a coin. Edge is small and noise is large, which is the central fact of quant trading.</p>
<p>Inequalities give guarantees without assuming a shape. Hoeffding says the average of bounded things concentrates exponentially fast, for any distribution and any \(n\). The CLT is sharper but only approximate. Fat tails slow everything down, and with infinite variance the CLT fails outright.</p>`,
dia:R`<svg viewBox="0 0 360 190" role="img" aria-label="Three bell curves of the sample mean, narrowing as n grows" class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<line x1="15" y1="160" x2="345" y2="160" stroke="currentColor" stroke-opacity=".5"/>
<path d="M20 158 C110 150 140 110 180 110 C220 110 250 150 340 158" fill="none" stroke="#5b7fe0" stroke-width="2"/>
<path d="M60 159 C130 155 150 70 180 70 C210 70 230 155 300 159" fill="none" stroke="#9b6fe0" stroke-width="2"/>
<path d="M110 159.5 C150 158 165 25 180 25 C195 25 210 158 250 159.5" fill="none" stroke="#e0115f" stroke-width="2.5"/>
<text x="40" y="146" fill="#5b7fe0">n = 25</text><text x="240" y="120" fill="#9b6fe0">n = 100</text><text x="196" y="30" fill="#e0115f">n = 400</text>
<text x="180" y="178" text-anchor="middle">true mean</text></g></svg>
<p class="small">Four times the data halves the width: error shrinks like \(1/\sqrt n\).</p>`,
mathsL:R`<p><b>The chain of bounds.</b> For \(X\ge0\), Markov: \(P(X\ge a)\le\mathbb E X/a\). Applied to \((X-\mu)^2\), Chebyshev: \(P(|X-\mu|\ge k\sigma)\le1/k^2\). Applied to \(e^{tX}\) and optimised, Chernoff:</p>
<div class="math">$$P(X\ge a)\le\min_{t>0}e^{-ta}M_X(t).$$</div>
<p><b>Hoeffding.</b> For i.i.d. \(X_i\in[a,b]\),</p>
<div class="math">$$P\big(|\bar X_n-\mu|\ge\varepsilon\big)\le2\exp\Big(-\frac{2n\varepsilon^2}{(b-a)^2}\Big).$$</div>
<p><b>Limits.</b> LLN: \(\bar X_n\to\mu\). CLT: \(\sqrt n(\bar X_n-\mu)/\sigma\Rightarrow N(0,1)\). Berry–Esseen: the error in the normal approximation is at most about \(\rho/(\sigma^3\sqrt n)\) with \(\rho=\mathbb E|X-\mu|^3\), so skewed, heavy-tailed data needs much larger \(n\).</p>`,
mathsR:R`<p><b>Delta method.</b> If \(\sqrt n(\hat\theta-\theta)\Rightarrow N(0,\sigma^2)\) and \(g\) is smooth,</p>
<div class="math">$$\sqrt n\big(g(\hat\theta)-g(\theta)\big)\Rightarrow N\big(0,\,g'(\theta)^2\sigma^2\big).$$</div>
<p>Applied to the Sharpe ratio \(\hat\mu/\hat\sigma\) with i.i.d. normal returns (Lo, 2002):</p>
<div class="math">$$\operatorname{SE}(\widehat{\mathrm{SR}})\approx\sqrt{\frac{1+\mathrm{SR}^2/2}{T}}.$$</div>
<p><b>Sample size.</b> To detect a mean \(\varepsilon\) with one-sided 95% confidence: \(n\approx(1.645\,\sigma/\varepsilon)^2\). Halve the edge and you need four times the data.</p>
<p><b>When the CLT breaks.</b> The mean of \(n\) standard Cauchy draws is again standard Cauchy. With power-law tails of index \(\alpha&lt;2\), sums converge to stable laws instead of the normal.</p>`,
sim:"clt",
simIntro:"Pick a source distribution and a sample size n. Each bar counts standardised sample means from 4,000 samples; the curve is the standard normal.",
cells:{p8a:["1. Bounds against reality","How likely is a 5-point deviation in 1,000 coin flips? Compare the truth with the CLT, Hoeffding and Chebyshev. Then size a test for a small trading edge."],
p8b:["2. Standard error of a Sharpe ratio","Ten years of monthly returns: the delta-method formula against a bootstrap, and the honest confidence interval."]},
logicL:R`<p><b>Generalisation bounds.</b> Learning theory bounds the gap between training and test error with Hoeffding plus a union bound over the models you could have picked. More models, wider bound: the same lesson as multiple testing.</p>
<p><b>A/B tests and signal tests</b> are sample-size calculations. Decide in advance how much data you need to see the effect you care about; otherwise you'll stop when the noise looks good.</p>`,
logicR:R`<p><b>Robust statistics.</b> With fat tails, the median, trimmed means and rank methods converge far faster than the mean. Many production risk models winsorise returns before anything else.</p>
<p><b>Bootstrap vs delta method.</b> The delta method needs a formula and a derivative; the bootstrap needs neither, just resampling. For dependent data such as returns, use a block bootstrap (Lesson 9).</p>`,
qs:[["You flip a fair coin 10,000 times. Give a 95% range for the number of heads.","<b>About 4,900 to 5,100.</b> Mean 5,000, standard deviation 50, ±1.96 × 50."],
["A strategy wins ₹1 or loses ₹1 per trade, winning 52% of the time. How many trades until you're 95% sure (one-sided) the edge is real?","<b>About 1,700.</b> Mean 0.04 per trade, standard deviation about 1: n ≈ (1.645/0.04)²."],
["What does Chebyshev say about a 3-standard-deviation move, and what's the truth for a normal?","<b>At most 1/9 ≈ 11%; the normal gives 0.27%.</b> Chebyshev holds for every distribution, so it must allow the worst one."],
["Sum of 100 independent uniform(0,1) draws. Approximate chance it exceeds 55?","<b>About 4%.</b> Mean 50, sd = √(100/12) ≈ 2.89, z ≈ 1.73."],
["You average n independent standard Cauchy draws. What's the distribution of the average?","<b>Standard Cauchy, for every n.</b> No finite mean, so the LLN and CLT don't apply."],
["Use the delta method to find the standard error of log(X̄).","<b>σ/(μ√n).</b> g(x) = log x has g′(μ) = 1/μ."],
["Why might you prefer Hoeffding's bound to the CLT?","<b>It's a guarantee for every n,</b> not an approximation that's only good for large n, and it needs no variance estimate."]],
vids:[["Harvard Stat 110, lecture 28: Inequalities","https://www.youtube.com/watch?v=UtXK_EQ3Pow&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Cauchy-Schwarz, Jensen, Markov and Chebyshev, with the proofs you should know.",47,true],
["3Blue1Brown: But what is the central limit theorem?","https://www.3blue1brown.com/lessons/clt","Why sums turn normal, and which assumptions that needs.",31,true],
["Harvard Stat 110, lecture 29: Law of large numbers and central limit theorem","https://www.youtube.com/watch?v=OprNqnHsVIA&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Statements and proofs of the LLN and CLT.",50,false],
["MIT 6.041, lecture 19: Weak law of large numbers","https://ocw.mit.edu/courses/6-041-probabilistic-systems-analysis-and-applied-probability-fall-2010/resources/lecture-19-weak-law-of-large-numbers/","Markov and Chebyshev used to prove the weak law.",50,false]],
read:["<b>Blitzstein and Hwang,</b> chapter 10.","<b>Lo, The Statistics of Sharpe Ratios</b> (Financial Analysts Journal, 2002).","<b>Wasserman, All of Statistics:</b> chapters 4 and 5, compact and rigorous."]},

{id:"p9",n:9,title:"Simulation and Monte Carlo",hours:5,
hook:"When there's no formula, simulate. Then make the simulation ten times cheaper.",
goal:"Generate any distribution from uniforms, estimate an expectation by Monte Carlo with a correct error bar, and reduce variance with antithetic variates, control variates and importance sampling.",
intu:R`<p>A Monte Carlo estimate is an average of simulated outcomes, so Lesson 8 already tells you its error: \(\sigma/\sqrt n\). To be ten times more accurate you need a hundred times more paths. That's why variance reduction matters: it shrinks \(\sigma\) instead of growing \(n\).</p>
<p>Every random draw starts as a uniform number. Push it through an inverse CDF and you get any distribution you like. When the inverse is hard, propose from something easy and accept with the right probability.</p>
<p>Rare events need special care. Estimating a 1-in-30,000 loss with plain sampling wastes almost every path. Importance sampling draws from where the action is and reweights each draw so the answer stays unbiased.</p>`,
dia:R`<svg viewBox="0 0 360 200" role="img" aria-label="An S-shaped CDF; a uniform value on the vertical axis maps across and down to a sample on the horizontal axis" class="dia">
<defs><marker id="ar9" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#e0115f"/></marker></defs>
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<line x1="40" y1="170" x2="340" y2="170" stroke="currentColor" stroke-opacity=".5"/><line x1="40" y1="20" x2="40" y2="170" stroke="currentColor" stroke-opacity=".5"/>
<path d="M40 168 C150 166 160 30 340 22" fill="none" stroke="#5b7fe0" stroke-width="2.5"/>
<path d="M40 70 L196 70" stroke="#e0115f" stroke-dasharray="4 3" marker-end="url(#ar9)"/><path d="M200 72 L200 166" stroke="#e0115f" stroke-dasharray="4 3" marker-end="url(#ar9)"/>
<text x="34" y="74" text-anchor="end">u</text><text x="200" y="188" text-anchor="middle">x = F⁻¹(u)</text><text x="300" y="44">F(x)</text><text x="34" y="26" text-anchor="end">1</text></g></svg>`,
mathsL:R`<p><b>Inverse transform.</b> \(X=F^{-1}(U)\). Exponential: \(X=-\ln U/\lambda\). Normal: Box–Muller, \(Z=\sqrt{-2\ln U_1}\cos(2\pi U_2)\).</p>
<p><b>Acceptance–rejection.</b> To sample density \(f\), find an easy \(g\) and \(c\) with \(f\le cg\). Draw \(Y\sim g\) and \(U\); accept \(Y\) if \(U\le f(Y)/(cg(Y))\). The acceptance rate is \(1/c\).</p>
<p><b>Monte Carlo.</b> \(\hat\theta_n=\frac1n\sum h(X_i)\), with standard error \(\hat\sigma/\sqrt n\). Report \(\hat\theta\pm1.96\,\hat\sigma/\sqrt n\), always.</p>
<p><b>Bootstrap.</b> Resample your data with replacement, recompute the statistic, repeat. The spread of the results estimates the statistic's sampling error. For time series, resample blocks to keep the dependence.</p>`,
mathsR:R`<p><b>Antithetic variates.</b> Pair each \(Z\) with \(-Z\). If the payoff is monotone in \(Z\), the pair is negatively correlated and the average's variance drops.</p>
<p><b>Control variates.</b> If \(C\) has a known mean and correlates with the payoff \(Y\), use \(Y-\beta(C-\mathbb EC)\) with \(\beta^*=\operatorname{Cov}(Y,C)/\operatorname{Var}(C)\). The variance falls by a factor \(1-\rho^2\).</p>
<p><b>Importance sampling.</b> For a density \(g\) that covers the region you care about,</p>
<div class="math">$$\mathbb E_f[h(X)]=\mathbb E_g\Big[h(X)\frac{f(X)}{g(X)}\Big].$$</div>
<p>Shifting a normal by \(m\) gives weight \(e^{-mX+m^2/2}\). It's the standard tool for deep out-of-the-money options and tail risk.</p>`,
sim:"",
cells:{p9a:["1. Rejection sampling and importance sampling","Make normal draws from exponential ones and check the acceptance rate, then estimate P(Z > 4) with and without importance sampling."],
p9b:["2. Variance reduction on an option price","Price a call three ways with the same 100,000 draws. Compare the error bars."]},
logicL:R`<p><b>Bagging is the bootstrap.</b> A random forest fits trees on bootstrap resamples and averages them, the same move as estimating a standard error by resampling.</p>
<p><b>Simulation-based backtests.</b> Simulate the market under "no edge" and run your strategy on it. If it still looks good, your backtest has a bug or a look-ahead.</p>`,
logicR:R`<p><b>Quasi-Monte Carlo.</b> Low-discrepancy sequences (Sobol) fill space more evenly than random draws and give errors close to \(1/n\) for smooth problems. Module 8 uses them.</p>
<p><b>Reproducibility.</b> Fix and record seeds. A result that changes with the seed is noise, so rerun with several seeds before believing it.</p>`,
qs:[["How do you generate an exponential(λ) draw from a uniform?","<b>−ln(U)/λ.</b> Inverse CDF."],
["You have a biased coin with unknown p. How do you make a fair coin flip?","<b>Flip twice: HT means heads, TH means tails, otherwise repeat.</b> HT and TH both have probability p(1 − p). This is von Neumann's trick."],
["Estimate π by throwing 10⁶ random points in a square. Standard error?","<b>About 0.0016.</b> The hit rate p = π/4 has variance p(1 − p)/n; multiply by 4 for π."],
["Rejection sampling with c = 1.32. What share of proposals is accepted?","<b>About 76%</b>, since the rate is 1/c."],
["When do antithetic variates help most, and when can they hurt?","<b>They help when the payoff is monotone in the shock.</b> For a symmetric payoff such as a straddle, the pair moves together and nothing is gained."],
["How do you sample a point uniformly in a unit disc?","<b>r = √U, θ = 2πV.</b> Using r = U crowds points at the centre, because area grows like r²."],
["When does the plain bootstrap fail?","<b>Extremes (like the maximum), very heavy tails, and dependent data.</b> Use a block bootstrap for time series."]],
vids:[["MIT 6.0002, lecture 6: Monte Carlo simulation","https://ocw.mit.edu/courses/6-0002-introduction-to-computational-thinking-and-data-science-fall-2016/resources/lecture-6-monte-carlo-simulation/","How Monte Carlo works, how many samples you need and estimating pi by simulation.",50,true],
["Harvard Stat 110, lecture 12: Discrete vs. continuous, the Uniform","https://www.youtube.com/watch?v=Tci---bVs60&list=EC2SOU6wwxB0uwwH80KTQ6ht66KWxbzTIo","Universality of the Uniform, the idea behind inverse transform sampling.",50,false],
["MIT 6.0002, lecture 7: Confidence intervals","https://ocw.mit.edu/courses/6-0002-introduction-to-computational-thinking-and-data-science-fall-2016/resources/lecture-7-confidence-intervals/","Error bars for simulation results and when the normal approximation is safe.",50,false],
["MIT 6.0002, lecture 5: Random walks","https://ocw.mit.edu/courses/6-0002-introduction-to-computational-thinking-and-data-science-fall-2016/resources/lecture-5-random-walks/","Simulating random walks in Python and checking the root-n spread.",49,false]],
read:["<b>Glasserman, Monte Carlo Methods in Financial Engineering,</b> chapters 2 and 4. The reference text.","<b>Efron and Tibshirani, An Introduction to the Bootstrap.</b>","<b>Jäckel, Monte Carlo Methods in Finance:</b> practical and code-minded."]},

{id:"p10",n:10,title:"Betting, Kelly and trading games",hours:7,
hook:"Trading is making many positive-EV bets, sized so you survive to make the next one.",
goal:"Price simple games by expected value, size bets with the Kelly criterion and its fractions, make a two-sided market, and explain adverse selection, the way trading interviews test it.",
intu:R`<p>Expected value tells you whether to bet. It doesn't tell you how much. Bet everything on a 60% coin and you're broke within a few flips. Bet nothing and you never grow. Kelly finds the fraction that maximises long-run growth of your money.</p>
<p>Full Kelly is aggressive: big swings, and if you overestimate your edge you're over-betting. Betting twice Kelly gives zero growth; more than that loses money even with an edge. Most practitioners use half Kelly or less, which keeps about three-quarters of the growth.</p>
<p>Trading interviews at firms like Jane Street and Optiver turn this into games: "Make me a market on the sum of two dice." You quote a bid and an ask around your fair value. If the counterparty might know more than you, every trade they choose to make tells you something, and your spread has to cover that. That's adverse selection, the core idea of market making.</p>`,
dia:R`<svg viewBox="0 0 360 200" role="img" aria-label="Kelly growth curve rising to a peak at f star and crossing zero at twice f star" class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12.5" fill="currentColor">
<line x1="30" y1="120" x2="345" y2="120" stroke="currentColor" stroke-opacity=".5"/><line x1="30" y1="20" x2="30" y2="185" stroke="currentColor" stroke-opacity=".5"/>
<path d="M30 120 Q120 -10 210 120 T330 180" fill="none" stroke="#5b7fe0" stroke-width="2.5"/>
<line x1="120" y1="55" x2="120" y2="120" stroke="#e0115f" stroke-dasharray="4 3"/><circle cx="120" cy="55" r="5" fill="#e0115f"/>
<text x="120" y="138" text-anchor="middle" fill="#e0115f">f*</text><text x="210" y="138" text-anchor="middle">2f*</text><text x="75" y="138" text-anchor="middle">½f*</text>
<text x="38" y="30">growth rate g(f)</text><text x="340" y="112" text-anchor="end">fraction bet f</text></g></svg>`,
mathsL:R`<p><b>Kelly for a simple bet.</b> Win \(b\) per unit staked with probability \(p\), lose the stake with \(q=1-p\). Betting a fraction \(f\) gives growth per bet</p>
<div class="math">$$g(f)=p\ln(1+bf)+q\ln(1-f),\qquad f^*=\frac{bp-q}{b}.$$</div>
<p>For even money, \(f^*=2p-1\). Near the optimum \(g\) is roughly a parabola, so \(g(f^*/2)\approx\tfrac34 g(f^*)\) and \(g(2f^*)\approx0\).</p>
<p><b>Continuous version.</b> For an asset with excess return \(\mu\) and volatility \(\sigma\), the growth-optimal leverage is \(f^*=\mu/\sigma^2\) and the growth rate is \(\mathrm{SR}^2/2\). Kelly is mean–variance with log utility.</p>
<p><b>Risk of ruin.</b> With fixed-size bets, Lesson 7's ruin formula applies. Fractional betting never hits zero exactly, but drawdowns of 50% are common at full Kelly.</p>`,
mathsR:R`<p><b>Market making.</b> Quote bid \(B\) and ask \(A\) around fair value \(V\). Against noise traders you earn half the spread per trade. Against an informed trader you lose.</p>
<p><b>Glosten–Milgrom.</b> A competitive dealer sets quotes equal to the asset's expected value given the order:</p>
<div class="math">$$A=\mathbb E[V\mid\text{buy}],\qquad B=\mathbb E[V\mid\text{sell}].$$</div>
<p>The spread exists because orders carry information. More informed traders mean a wider spread; each trade moves your estimate, which is how prices absorb information.</p>
<p><b>Game toolkit.</b> Compute fair value, quote a width you can defend, update after each trade (Bayes from Lesson 1), and size so a bad run doesn't end the game (Kelly).</p>`,
sim:"kelly",
simIntro:"Even-money bets that win with probability p. The curve is the growth rate for each bet size; the paths show 1,000 bets at half, full and double Kelly, all with the same coin flips.",
cells:{p10a:["1. Kelly and its fractions","1,000 bets at 55%: compare growth, median outcome and the chance of ending down 50% for several bet sizes."],
p10b:["2. Market making against informed traders","A toy Glosten–Milgrom market: see how the spread you need depends on the share of informed traders."]},
logicL:R`<p><b>Log loss is Kelly.</b> A forecaster paid by the log of the probability they assigned to what happened is rewarded exactly as a Kelly bettor's wealth grows. Proper scoring rules and cross-entropy training are the same idea.</p>
<p><b>Estimation error.</b> \(f^*=\mu/\sigma^2\) uses \(\mu\), the quantity Lesson 5 showed is hardest to estimate. Over-estimating it by 2× puts you at 2× Kelly with zero growth. That's the statistical case for fractional Kelly.</p>`,
logicR:R`<p><b>Bandits.</b> Choosing which strategy to fund while still learning which is best is a multi-armed bandit: explore against exploit. Thompson sampling is Bayes from Lesson 1 applied to it.</p>
<p><b>Adverse selection in data.</b> The fills you get aren't random: you get filled more when you're wrong. Backtests that assume every quote fills overstate profit, and Module 17 models this.</p>`,
qs:[["Make me a market on the sum of two dice.","<b>Fair value is 7.</b> A sensible quote is 6.5 bid, 7.5 offer, or tighter. If they keep buying, think about whether they know something (loaded dice?) before you just widen."],
["A coin lands heads 60% of the time and pays even money. What fraction do you bet? What's the growth per flip?","<b>20%, and about 2% a flip.</b> f* = 2p − 1; g = 0.6 ln 1.2 + 0.4 ln 0.8 ≈ 0.020."],
["Same coin, but you bet 40% each time. What happens?","<b>Your money slowly shrinks.</b> g(0.4) = 0.6 ln 1.4 + 0.4 ln 0.6 ≈ −0.002, despite the edge."],
["A stock has 8% expected excess return and 20% volatility. What leverage does Kelly suggest?","<b>2×.</b> μ/σ² = 0.08/0.04. Most would run a fraction of that."],
["I'll pay you the square of the number of heads in three fair flips. Fair price?","<b>3.</b> E[X²] = Var + mean² = 0.75 + 2.25."],
["You quote 40 bid, 60 offer on something worth 30 or 70 with equal chance. Half your counterparties know the value; half trade at random. Expected P&L per trade?","<b>Zero.</b> Informed trades lose you 10 each; random trades earn you 10 on average. Fewer informed traders and you profit; more and you must widen."],
["Why does a market maker's price move after a trade?","<b>The trade is evidence.</b> A buy raises the chance the asset is worth more, so the new fair value is E[V | buy]."],
["You're offered 3-to-1 odds on an event you think has a 30% chance. Kelly fraction?","<b>About 6.7%.</b> f* = (bp − q)/b = (3 × 0.3 − 0.7)/3 = 0.2/3."]],
vids:[["N. N. Taleb: How you will go bust on a favorable bet (Kelly, Shannon, Thorp)","https://www.youtube.com/watch?v=91IOwS0gf3g","Why betting too much of your bankroll ruins you even with an edge.",8,true],
["Akuna Capital: options market-maker simulator","https://www.youtube.com/watch?v=CQyqhhUI9eM","What a market-making game looks like: quoting, inventory and updating on fills.",17,true],
["Quant trading explained by a Jane Street intern","https://www.youtube.com/watch?v=l-CTe4IHWdw","A short overview of what trading interviews and the trader's job involve.",8,false],
["Jane Street: How to build an exchange","https://www.youtube.com/watch?v=b1e4t2k2KJY","How an exchange matches orders, the setting behind every market-making game.",38,false]],
read:["<b>Poundstone, Fortune's Formula:</b> the story of Kelly, Shannon and Thorp.","<b>MacLean, Thorp and Ziemba (eds.), The Kelly Capital Growth Investment Criterion.</b>","<b>Glosten and Milgrom, Bid, ask and transaction prices in a specialist market</b> (Journal of Financial Economics, 1985).","<b>Crack, Heard on the Street:</b> trading and probability interview questions."]}
];
