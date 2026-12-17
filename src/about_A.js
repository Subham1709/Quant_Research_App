const ABOUT_A={
m01:{
 why: R`<p>Every number a quant produces is a statement about a random variable. A price is a discounted expectation. A P&amp;L is a sum of random increments. A risk number is a quantile of a distribution. If you can't compute an expectation, condition on new information, or say how a sum of random terms behaves, you can't read any model that comes later in this course.</p><p>Probability is also the language of edge. A trade is worth doing when its expected value is positive after costs, and it is worth sizing up when you know how much the outcome varies. Fat tails, volatility drag and the gap between the mean and the median of a lognormal return are all probability facts that cost real money when you ignore them.</p><p>Finally, probability is how most quant interviews open. Dice, coins, cards, random walks and betting games test whether you think in expectations and conditional probabilities quickly and without errors.</p>`,
 uses: [
  ["Market making and trading desks", R`Quoting a price is pricing a bet: you estimate the expected value of the asset given everything you know, then add a spread for the risk. Conditional expectation and Bayes are used every time new order flow arrives.`],
  ["Option pricing", R`An option price is an expectation of a payoff under a pricing measure. The lognormal distribution, change of measure and Monte Carlo all start here.`],
  ["Risk management", R`VaR and expected shortfall are quantiles and tail expectations of a loss distribution. Getting the tails right (Student-t rather than normal) changes the capital you hold.`],
  ["Systematic and quantitative research", R`Signals are random variables. Correlation, the law of large numbers and the central limit theorem tell you how many trades you need before a result means anything.`],
  ["Bet sizing", R`The Kelly criterion and its fractional versions turn an edge and a variance into a position size, and they explain why overbetting a positive-edge game still ruins you.`]
 ],
 interview: R`<p>Probability is the most common first-round topic at trading firms and a staple at quant research interviews. Expect mental-maths questions on dice, cards and coins, expected waiting times, conditional probability traps (Bayes with a rare event), linearity of expectation, symmetry arguments, gambler's ruin and simple Markov chains, plus a market-making or betting game where you must state a fair price and update it. The expected level is fluency, not proofs: set up the right random variable, condition on the first step, and get an exact answer in a few minutes while explaining your reasoning out loud. Research roles add continuous distributions, the CLT and order statistics.</p>`,
 books: [
  ["Introduction to Probability (Blitzstein and Hwang, 2nd ed. 2019)", "Read the chapters on conditional probability, expectation, joint distributions and conditional expectation first; the strategic practice problems are interview-grade."],
  ["A Practical Guide to Quantitative Finance Interviews (Xinfeng Zhou, 2008)", "The brainteaser and probability chapters are the standard drill set; time yourself on each problem."],
  ["Heard on the Street (Timothy Falcon Crack, revised regularly)", "Quantitative interview questions with worked answers; use the probability and brainteaser sections for timed practice."],
  ["Fifty Challenging Problems in Probability with Solutions (Frederick Mosteller, 1965)", "Short classic puzzles (dueling, coupon collecting, random walks) that sharpen conditioning and symmetry arguments."]
 ],
 links: [
  ["Harvard Stat 110: Probability (Joe Blitzstein)", "https://stat110.hsites.harvard.edu/", "Free lecture videos, handouts and practice problems with solutions; the site also links a free online edition of the textbook. Watch a lecture, then do its strategic practice."],
  ["MIT 18.600 Probability and Random Variables (OCW, Fall 2019)", "https://ocw.mit.edu/courses/18-600-probability-and-random-variables-fall-2019", "Scott Sheffield's lecture notes, problem sets and exams with solutions; good for a second pass at a faster pace."],
  ["MIT 6.041 Probabilistic Systems Analysis (OCW, Fall 2010)", "https://ocw.mit.edu/6-041F10", "John Tsitsiklis's video lectures, recitations and solved problem sets; very clear on conditioning and derived distributions."],
  ["Introduction to Probability (Grinstead and Snell, free book)", "https://chance.dartmouth.edu/teaching_aids/books_articles/probability_book/book.html", "A complete free textbook under the GNU FDL; its Markov chain and random walk chapters fit the brainteaser material."],
  ["Jane Street puzzles", "https://www.janestreet.com/puzzles/", "A new puzzle every month or two plus an archive; a good weekly habit for the style of thinking trading firms test."]
 ],
 notebooks: [
  ["Python code for Blitzstein and Hwang", "https://github.com/environmental-data-science/IntroductionToProbabilityPy", "Jupyter notebooks that redo the book's R examples in NumPy and SciPy, chapter by chapter."],
  ["Peter Norvig: A Concrete Introduction to Probability", "https://nbviewer.org/github/norvig/pytudes/blob/HEAD/ipynb/Probability.ipynb", "Build a tiny probability toolkit in Python and solve dice, card, urn and Bayes problems by exact counting and by simulation."],
  ["QuantEcon: Probability Distributions", "https://intro.quantecon.org/prob_dist.html", "Work with discrete and continuous distributions in SciPy; launch it in Colab and add the Student-t and lognormal yourself."]
 ]
},
m02:{
 why: R`<p>A portfolio is a vector of weights and its risk is a quadratic form in a covariance matrix. Factor models, principal components of the yield curve and correlated Monte Carlo draws are all linear algebra. If you understand eigenvalues, positive semidefiniteness and projections, most of portfolio and risk mathematics becomes short.</p><p>Optimisation is the other half. Every model has parameters, and you set them by minimising an error: least squares for a regression, a calibration error for a volatility surface, a risk-adjusted objective for a portfolio. Knowing when a problem is convex tells you whether the solver's answer can be trusted.</p><p>The practical lesson is numerical: sample covariance matrices are noisy and badly conditioned, so naive mean-variance weights swing wildly. Shrinkage, constraints and good solvers are what make optimisation usable on real data.</p>`,
 uses: [
  ["Portfolio construction", R`Mean-variance and risk-budgeting portfolios are quadratic programs with budget, leverage, sector and turnover constraints, solved daily by systematic funds.`],
  ["Factor risk models", R`Commercial and in-house equity risk models describe returns through a small set of factors plus residuals. PCA and regression build them, and the covariance they imply drives hedging and attribution.`],
  ["Rates and curve trading", R`PCA on daily changes of the yield curve gives the familiar level, slope and curvature factors, which traders use to hedge and to build curve trades.`],
  ["Model calibration", R`Fitting a volatility model or a rates model to market quotes is a nonlinear least-squares problem, usually solved with Gauss-Newton or Levenberg-Marquardt.`],
  ["Monte Carlo risk engines", R`Cholesky or eigen-decomposition of a correlation matrix turns independent normals into correlated scenarios; a matrix that isn't positive semidefinite has to be repaired first.`]
 ],
 interview: R`<p>Expect short derivations at the board: the minimum-variance weights for two assets, the global minimum-variance portfolio with a Lagrange multiplier, the OLS normal equations as a projection, or the eigenvalues of a simple 2x2 or equicorrelation matrix. A classic trading-firm question asks for the range of a third correlation that keeps a 3x3 correlation matrix valid, which is a positive semidefiniteness check. Research roles may ask why sample covariance matrices need shrinkage or what the condition number does to a solve. You should be able to do the algebra by hand and then write the NumPy version in a few lines.</p>`,
 books: [
  ["Introduction to Linear Algebra (Gilbert Strang, 6th ed. 2023)", "The chapters on orthogonality, least squares, eigenvalues and the SVD; pair them with the MIT 18.06 videos."],
  ["Convex Optimization (Boyd and Vandenberghe, 2004)", "Read convex sets and functions, duality and the applications chapters on approximation and statistical estimation; free PDF from the authors."],
  ["Numerical Optimization (Nocedal and Wright, 2nd ed. 2006)", "Line search, Newton and quasi-Newton methods and nonlinear least squares, for when your calibration fails to converge."],
  ["Optimization Methods in Finance (Cornuejols, Pena and Tutuncu, 2nd ed. 2018)", "Quadratic programming for mean-variance, robust optimisation and other finance applications of each solver class."]
 ],
 links: [
  ["MIT 18.06SC Linear Algebra (Gilbert Strang)", "https://ocw.mit.edu/18-06SCF11", "Lecture videos, recitation videos and problem sets with solutions; the standard free course."],
  ["Introduction to Applied Linear Algebra (Boyd and Vandenberghe)", "https://web.stanford.edu/~boyd/vmls/", "Free book on vectors, matrices and least squares with a Python companion and notebooks; very applied, with a portfolio chapter."],
  ["Convex Optimization book (free PDF)", "https://web.stanford.edu/~boyd/cvxbook/", "The authors' page for the full book and exercises; use it as the reference for duality and KKT conditions."],
  ["Stanford EE364a: Convex Optimization I", "https://web.stanford.edu/class/ee364a/", "Public lecture slides and homework from Boyd's course; work the portfolio and regression examples."]
 ],
 notebooks: [
  ["QuantEcon: Linear Algebra", "https://python.quantecon.org/linear_algebra.html", "Solve linear systems, compute eigenvalues and work with positive definite matrices in NumPy and SciPy; launch it in Colab."],
  ["PyPortfolioOpt: Mean-Variance Optimization", "https://pyportfolioopt.readthedocs.io/en/stable/MeanVariance.html", "A cvxpy-based library: compute minimum-variance and maximum-Sharpe portfolios with constraints and L2 regularisation, then compare with your own Lagrange solution."],
  ["Financial Models Numerical Methods (Nicola Cantarutti)", "https://github.com/cantaro86/Financial-Models-Numerical-Methods", "Notebooks on solving linear equations and classical mean-variance optimisation, in a repo you will reuse for pricing later."]
 ]
},
m03:{
 why: R`<p>Every number you get from data is an estimate with an error bar. A Sharpe ratio from three years of daily returns, a beta, a factor premium, a volatility forecast: each has a sampling distribution, and the job is to know how wide it is before you put money behind it.</p><p>Finance makes this hard. Signal-to-noise is low, returns are fat-tailed and autocorrelated, regimes change, and researchers try many ideas on the same history. Testing a hundred signals and keeping the best one almost guarantees a false discovery, which is why robust standard errors, the bootstrap and multiple-testing corrections matter so much here.</p><p>Statistics is also the bridge to machine learning. Maximum likelihood, regularisation and Bayesian shrinkage are the same ideas that sit under the models in later modules.</p>`,
 uses: [
  ["Alpha research", R`Deciding whether a signal is real means regressions with robust (Newey-West) standard errors, out-of-sample tests and corrections for how many variants you tried.`],
  ["Backtest evaluation", R`Confidence intervals for a Sharpe ratio, the deflated Sharpe ratio and bootstrap resampling of returns separate skill from luck before a strategy gets capital.`],
  ["Model estimation", R`GARCH, term-structure and credit models are fitted by maximum likelihood; Fisher information gives the standard errors on the fitted parameters.`],
  ["Portfolio inputs", R`Expected returns and covariances are estimated, not known. Bayesian shrinkage (Ledoit-Wolf, Black-Litterman) makes the optimiser's inputs less noisy.`]
 ],
 interview: R`<p>Quant research interviews test whether you can reason about estimation error, not recite formulas. Typical questions: derive the MLE for a simple distribution, state the OLS assumptions and what breaks when errors are autocorrelated, explain a p-value precisely, say what happens when you test many signals, compute the standard error of a Sharpe ratio, or explain overfitting and how you would detect it. You may be handed a small dataset and asked to find a relationship and defend it. Trading roles ask lighter versions, usually framed as "how confident are you, and why?".</p>`,
 books: [
  ["All of Statistics (Larry Wasserman, 2004)", "A fast, rigorous tour of estimation, the bootstrap, testing and regression; ideal for an engineer who already knows probability."],
  ["Statistical Inference (Casella and Berger, 2nd ed. 2002)", "The reference for sufficiency, likelihood, the Cramer-Rao bound and hypothesis testing when you need the full derivations."],
  ["Statistics and Data Analysis for Financial Engineering (Ruppert and Matteson, 2nd ed. 2015)", "Returns, fat tails, regression, time series and resampling, all on financial data with R code."],
  ["Advances in Financial Machine Learning (Marcos Lopez de Prado, 2018)", "Read the chapters on cross-validation in finance, backtest overfitting and backtest statistics."]
 ],
 links: [
  ["MIT 18.650 Statistics for Applications (OCW, Fall 2016)", "https://ocw.mit.edu/courses/18-650-statistics-for-applications-fall-2016", "Philippe Rigollet's video lectures and slides on estimation, MLE, testing and regression."],
  ["Stanford Stats 200: Introduction to Statistical Inference (2016)", "https://web.stanford.edu/class/archive/stats/stats200/stats200.1172/lectures.html", "Lecture notes covering the MLE, Fisher information, the bootstrap, multiple testing and Bayesian analysis."],
  ["An Introduction to Statistical Learning (free PDF)", "https://statlearning.com", "Free R and Python editions; read the chapters on linear regression, resampling and model selection."],
  ["Computer Age Statistical Inference (Efron and Hastie, free PDF)", "https://web.stanford.edu/~hastie/CASI_files/PDF/casi_corrected_11102017.pdf", "The authors' free PDF; the jackknife, bootstrap and empirical Bayes chapters are the ones to read."],
  ["Harvey, Liu and Zhu: ...and the Cross-Section of Expected Returns", "https://papers.ssrn.com/abstract=2513152", "Argues that a new factor should clear a t-ratio above 3.0 because of multiple testing; read it before you trust any backtest."],
  ["Bailey and Lopez de Prado: The Deflated Sharpe Ratio", "https://papers.ssrn.com/abstract=2460551", "Corrects a Sharpe ratio for the number of trials and for non-normal returns; implement it in your project."],
  ["Andrew Lo: The Statistics of Sharpe Ratios (2002)", "https://traders.studentorg.berkeley.edu/papers/The-Statistics-of-Sharpe-Ratios.pdf", "Derives the standard error of the Sharpe ratio and shows how autocorrelation distorts annualised values."]
 ],
 notebooks: [
  ["ISLP labs (Python)", "https://intro-stat-learning.github.io/ISLP/labs.html", "Download or launch the book's Python labs; do the regression and resampling labs."],
  ["statsmodels examples", "https://www.statsmodels.org/stable/examples/", "Example notebooks for OLS, robust regression and time series; rerun the OLS example with heteroskedasticity-robust errors."],
  ["scipy.stats.bootstrap", "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html", "The official bootstrap function with percentile, basic and BCa intervals; use it for a Sharpe ratio confidence interval."]
 ]
},
m04:{
 why: R`<p>At most quant firms your ideas only count once they run as correct, readable code. Research means loading messy market data, aligning it in time without peeking into the future, simulating millions of paths and testing the result. Python with NumPy and pandas is the common language for that work, with C++ underneath where speed matters.</p><p>Vectorised thinking is the core skill. A Monte Carlo pricer written as a Python loop can be a hundred times slower than the same maths written on arrays. Knowing broadcasting, how pandas aligns on its index and when to reach for Numba turns an overnight job into a coffee break.</p><p>Correctness matters even more than speed. Look-ahead bias, off-by-one errors in a rolling window and unseeded random numbers produce backtests that look brilliant and lose money. Tests, fixed seeds and small reusable classes are how professionals avoid that.</p>`,
 uses: [
  ["Quant research", R`Signal research is mostly pandas: joining prices, fundamentals and events on dates, computing rolling statistics and making sure each value only uses data available at that time.`],
  ["Pricing and risk libraries", R`Payoffs, models and engines as small tested classes; the same design scales from a toy Monte Carlo to a desk library.`],
  ["Backtesting", R`An event-driven or vectorised backtester that applies signals with the right lag, includes costs and can't see future data.`],
  ["Coding interviews", R`Most quant roles include a coding round on data structures and algorithms, plus a practical task in NumPy or pandas.`]
 ],
 interview: R`<p>Expect two kinds of coding test. The first is a standard algorithms round (arrays, hashing, heaps, dynamic programming, sometimes on a timed online platform). The second is practical: write a vectorised function, compute rolling statistics on a price series, simulate a process, or find the bug in a backtest. Interviewers look for clean, correct code, sensible complexity, and awareness of pitfalls such as look-ahead bias, floating-point comparisons and random seeds. Some firms prefer C++ for developer or low-latency roles; for research roles Python fluency is the baseline.</p>`,
 books: [
  ["Python for Data Analysis (Wes McKinney, 3rd ed. 2022)", "Written by pandas' creator; read the NumPy, pandas, data wrangling and time series chapters."],
  ["Python for Finance (Yves Hilpisch, 2nd ed. 2018)", "Financial time series, performance Python, stochastics and a small derivatives library; the code is on GitHub."],
  ["High Performance Python (Gorelick and Ozsvald, 2nd ed. 2020)", "Profiling, NumPy internals, Numba and parallelism, for when your simulation is too slow."],
  ["Elements of Programming Interviews in Python (Aziz, Lee and Prakash, 2016)", "Structured algorithm practice for the coding round."]
 ],
 links: [
  ["Python Data Science Handbook (Jake VanderPlas, full text online)", "https://jakevdp.github.io/PythonDataScienceHandbook/index.html", "The NumPy and pandas chapters are the fastest route to vectorised thinking."],
  ["QuantEcon: Python Programming for Economics and Finance", "https://python-programming.quantecon.org/intro.html", "Free lectures on Python, OOP, NumPy, Numba, JAX and pandas, each runnable as a notebook."],
  ["NumPy: Broadcasting", "https://numpy.org/doc/stable/user/basics.broadcasting", "The official rules for operating on arrays of different shapes; read it until you can predict every result shape."],
  ["pandas: Time series / date functionality", "https://pandas.pydata.org/docs/user_guide/timeseries.html", "Official guide to date indexes, resampling, shifting and time zones for market data."],
  ["Numba User Manual", "https://numba.readthedocs.io/en/stable/user/", "Start with the 5-minute guide, then JIT-compile a Monte Carlo loop and time it against NumPy."],
  ["pytest: Get Started", "https://docs.pytest.org/en/9.0.x/getting-started.html", "Write your first tests, including pytest.approx for floating-point prices."]
 ],
 notebooks: [
  ["Python for Finance, 2nd ed. (Yves Hilpisch)", "https://github.com/yhilpisch/py4fi2nd", "The book's notebooks and code, including a small derivatives library; rerun the financial time series and performance chapters."],
  ["Python Data Science Handbook notebooks", "https://github.com/jakevdp/PythonDataScienceHandbook", "The whole book as Jupyter notebooks that open in Colab; do the NumPy and pandas exercises."],
  ["Financial Models Numerical Methods (Nicola Cantarutti)", "https://github.com/cantaro86/Financial-Models-Numerical-Methods", "See the notebook on optimising and speeding up code (Cython and C) for a worked speed-up of a numerical solver."]
 ]
},
m05:{
 why: R`<p>Before any model, prices are tied together by one rule: there is no free lunch. If two portfolios pay the same in every future state, they must cost the same today. That single idea gives you forward prices, put-call parity, the bounds every option price must respect, and the replication argument under every pricing formula you will meet later.</p><p>It also tells you what a price is. In a one-period binomial model you can replicate an option with stock and cash, and the cost of that replica can be written as an expectation under "risk-neutral" probabilities. Those probabilities are not anyone's forecast. They are prices in disguise, and seeing that clearly is the key step from engineering to derivatives pricing.</p><p>Finally, you need to know the products themselves: how a future differs from a forward, how a swap is a strip of forwards, and what each payoff looks like. Traders and structurers assume this vocabulary from day one.</p>`,
 uses: [
  ["Delta-one and futures desks", R`Futures, forwards and index arbitrage are priced by cost of carry: spot, financing, dividends and storage. Basis trades exploit small breaks in that relationship.`],
  ["Options market making", R`Put-call parity and the static arbitrage bounds are checked continuously: a quote that violates them is free money for someone else.`],
  ["Structuring", R`Structured notes are built by static replication: a bond plus a strip of options, priced by summing the parts.`],
  ["Rates and FX desks", R`Swaps are valued as portfolios of forwards, and covered interest parity sets FX forward points.`],
  ["Pricing libraries", R`Binomial and trinomial trees are still the default for American exercise and a standard test case for any new model.`]
 ],
 interview: R`<p>Expect questions you can answer with no-arbitrage logic and no formulas: prove put-call parity, explain why an American call on a non-dividend stock should not be exercised early, bound a call price, price a forward with dividends, or value a one-step binomial option and explain why the real-world probability doesn't matter. Trading firms like quick arbitrage spotting: here are four option quotes, where is the free money? Research roles may push on to the fundamental theorem of asset pricing and change of measure. The expected level is clean replication arguments stated in a few sentences.</p>`,
 books: [
  ["Options, Futures, and Other Derivatives (John Hull, 11th ed. 2021)", "The chapters on forwards and futures pricing, swaps, option properties, trading strategies and binomial trees; the standard reference for products."],
  ["Stochastic Calculus for Finance I: The Binomial Asset Pricing Model (Steven Shreve, 2004)", "All of it: no-arbitrage, risk-neutral pricing, martingales and American options in discrete time, with exercises."],
  ["Financial Calculus (Baxter and Rennie, 1996)", "Short and intuitive; the discrete-time chapters explain why risk-neutral pricing works before any continuous-time maths."],
  ["The Concepts and Practice of Mathematical Finance (Mark Joshi, 2nd ed. 2008)", "Read the early chapters on risk-neutral pricing and replication from a practitioner's angle."]
 ],
 links: [
  ["Columbia IEOR E4706: Foundations of Financial Engineering (Martin Haugh)", "https://martin-haugh.github.io/teaching/foundations-fe", "Free lecture notes on forwards, swaps, futures and options and on martingale pricing; start with these two notes."],
  ["MIT 15.401 Finance Theory I: Options lectures (Andrew Lo)", "https://www.ocw.mit.edu/courses/15-401-finance-theory-i-fall-2008/pages/video-lectures-and-slides/options/", "Three video lectures with slides: payoffs, option strategies and a binomial pricing model."],
  ["CME Group: Introduction to Futures", "https://www.cmegroup.com/education/courses/introduction-to-futures", "The exchange's own lessons on contract specs, margin, mark to market, rolls and forwards versus futures."],
  ["MIT 18.S096 Topics in Mathematics with Applications in Finance (OCW, Fall 2013)", "https://ocw.mit.edu/courses/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/", "Lectures by practitioners; see the Black-Scholes and risk-neutral valuation lecture and the option price and probability duality lecture."]
 ],
 notebooks: [
  ["QuantLib example: European option, many engines", "https://github.com/lballabio/QuantLib-SWIG/blob/master/Python/examples/european-option.py", "Official QuantLib script that prices one option analytically, on seven binomial tree variants, by finite differences and by Monte Carlo; compare with your own tree."],
  ["QuantLib-Python documentation: Options", "https://quantlib-python-docs.readthedocs.io/en/latest/instruments/options.html", "How to set up vanilla, American, Asian and barrier options in QuantLib's Python bindings."],
  ["Financial Models Numerical Methods (Nicola Cantarutti)", "https://github.com/cantaro86/Financial-Models-Numerical-Methods", "Use the American options notebook to check your binomial prices for early exercise."]
 ]
},
m06:{
 why: R`<p>Continuous-time finance is written in the language of stochastic calculus. Black-Scholes, Heston, Hull-White and almost every model on a derivatives desk is a stochastic differential equation, and you can't read the papers or the code without Brownian motion, Itô's lemma and change of measure.</p><p>The key surprise is that ordinary calculus fails for random paths. Brownian motion has quadratic variation, so (dW)² behaves like dt and Itô's lemma gains an extra second-derivative term. That term is where volatility drag, the gamma P&amp;L of an option and the drift change under a new measure all come from.</p><p>Two tools then connect everything. Girsanov's theorem moves you between the real-world and pricing measures, and Feynman-Kac turns an expected payoff into a PDE. Together they explain why the same price can be computed by simulation, by a tree or by a finite-difference grid.</p>`,
 uses: [
  ["Derivatives pricing and model development", R`Every new model starts as an SDE. Quants derive its dynamics under the pricing measure with Itô and Girsanov, then choose a PDE or Monte Carlo method to price with it.`],
  ["Rates and FX modelling", R`Short-rate models, forward measures and quanto adjustments are change-of-numeraire calculations built on these tools.`],
  ["Volatility and statistical arbitrage", R`Ornstein-Uhlenbeck processes model mean-reverting spreads and variance; their closed-form moments give half-lives and trading bands.`],
  ["Simulation engines", R`Euler-Maruyama and exact schemes for GBM, OU and square-root processes power desk Monte Carlo and risk scenario generation.`]
 ],
 interview: R`<p>Quant research and derivatives roles test fluency rather than measure theory. Expect to apply Itô's lemma to functions like S², log S or W³, find the distribution of a GBM at time T, show that a process is a martingale, compute E[W_t W_s], explain quadratic variation, or state Girsanov and use it to change the drift. Harder questions ask for the expected hitting time of a barrier or the PDE that a given expectation satisfies (Feynman-Kac). Trading firms rarely go deep here, but MFE-level interviews and bank quant roles do. Practise deriving each result on paper in a few lines.</p>`,
 books: [
  ["Stochastic Calculus for Finance II: Continuous-Time Models (Steven Shreve, 2004)", "The core text of most MFE programmes; read the chapters on Brownian motion, stochastic calculus, risk-neutral pricing and the PDE connection."],
  ["Stochastic Differential Equations (Bernt Øksendal, 6th ed. 2003)", "A rigorous but readable treatment of the Itô integral, SDEs and Feynman-Kac."],
  ["Introduction to Stochastic Calculus with Applications (Fima Klebaner, 3rd ed. 2012)", "Clear proofs and worked finance applications; good for exercises."],
  ["Elementary Stochastic Calculus with Finance in View (Thomas Mikosch, 1998)", "A gentle first pass at Brownian motion and the Itô integral before Shreve."]
 ],
 links: [
  ["Stochastic Calculus for Finance: brief lecture notes (Gautam Iyer, CMU MSCF)", "https://www.math.cmu.edu/~gautam/sj/teaching/2019-20/944-scalc-finance1/pdfs/notes-tablet.pdf", "Notes for the CMU computational finance course: Brownian motion, martingales, the Itô integral and formula, Black-Scholes and Girsanov."],
  ["Columbia IEOR E4707: Continuous-Time Models (Martin Haugh)", "https://martin-haugh.github.io/teaching/cts-time-models", "Free notes, including an introduction to stochastic calculus for diffusions and martingale pricing."],
  ["NYU Courant: Stochastic Calculus (Jonathan Goodman)", "https://math.nyu.edu/~goodman/teaching/StochCalc2019/StochCalc.html", "Course pages for the Courant MS in Mathematics in Finance course: Brownian motion, Itô calculus, SDEs, Girsanov and Feynman-Kac."],
  ["MIT 18.S096: lecture notes", "https://ocw.mit.edu/courses/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/pages/lecture-notes/", "Read the stochastic processes, Itô calculus and stochastic differential equations lectures."],
  ["Higham: An Algorithmic Introduction to Numerical Simulation of SDEs", "https://webhomes.maths.ed.ac.uk/~dhigham/Publications/P42.pdf", "SIAM Review (2001) paper built around ten short programs: Brownian paths, Itô versus Stratonovich integrals, Euler-Maruyama and convergence. Port them to Python."]
 ],
 notebooks: [
  ["Financial Models Numerical Methods (Nicola Cantarutti)", "https://github.com/cantaro86/Financial-Models-Numerical-Methods", "Work through the SDE simulations and statistics notebook and the Ornstein-Uhlenbeck notebook."],
  ["Python for Finance, 2nd ed. (Yves Hilpisch)", "https://github.com/yhilpisch/py4fi2nd", "The stochastics chapter simulates GBM, square-root diffusions, jump diffusion and stochastic volatility."],
  ["Mike Giles: Monte Carlo methods course (Oxford)", "https://people.maths.ox.ac.uk/gilesm/mc/", "Lecture slides and practicals with Python and MATLAB code, including path simulation and weak and strong convergence."]
 ]
},
m07:{
 why: R`<p>Black-Scholes is the model everyone uses and everyone knows is wrong. It assumes constant volatility and continuous, costless hedging, and real markets break both. It survives because it is the common language: options are quoted in implied volatility, and risk is described by its Greeks.</p><p>The deep lesson is about hedging. If you sell an option and delta-hedge it, your P&amp;L over each small step is roughly half the option's gamma times the squared price move, minus the theta you collect. Over the life of the trade that adds up to the difference between realised and implied variance, weighted by gamma. Every options trader thinks in these terms.</p><p>Once you see the model as a quoting and hedging tool, the smile follows naturally: the market sets a different implied volatility for each strike and maturity, and later modules model that surface directly.</p>`,
 uses: [
  ["Options market making", R`Market makers quote in implied vol, manage books by aggregate delta, gamma and vega, and decide whether realised vol will beat implied.`],
  ["Volatility trading", R`Delta-hedged options, straddles and variance swaps are bets on realised versus implied volatility; the gamma-theta trade-off sets their P&amp;L.`],
  ["Risk management", R`Greeks feed sensitivities-based risk reports and limits, such as vega by expiry bucket.`],
  ["Exotics and structuring", R`Digitals and barriers are priced and hedged with Black-Scholes tools; static hedges with vanillas reduce the risk of their discontinuous payoffs.`]
 ],
 interview: R`<p>This is core material for both trading and research interviews. Expect to state the Black-Scholes formula and its assumptions, derive the PDE by delta hedging, sketch delta, gamma, vega and theta against spot and time, explain why a long option is long gamma and short theta, approximate an at-the-money option price (about 0.4 times sigma times root T times S), and explain what happens to the P&amp;L of a delta-hedged option when realised vol differs from implied. Trading firms ask quick intuition questions about Greeks of spreads and straddles; research roles add implied vol root-finding and the price of a digital as a derivative of a call.</p>`,
 books: [
  ["Options, Futures, and Other Derivatives (John Hull, 11th ed. 2021)", "The Black-Scholes-Merton, Greeks and volatility smile chapters; read them first for the standard results."],
  ["Option Volatility and Pricing (Sheldon Natenberg, 2nd ed. 2015)", "The trader's view of Greeks, volatility spreads and position management; widely read on options desks."],
  ["Dynamic Hedging (Nassim Taleb, 1997)", "Practical hedging of vanillas and exotics, and what breaks the textbook assumptions."],
  ["Volatility Trading (Euan Sinclair, 2nd ed. 2013)", "Hedging P&L, volatility forecasting and sizing for someone who wants to trade the gap between realised and implied."],
  ["Paul Wilmott Introduces Quantitative Finance (Paul Wilmott, 2nd ed. 2007)", "Clear derivations of the Black-Scholes equation, Greeks and simple finite-difference pricing."]
 ],
 links: [
  ["Columbia IEOR E4707: Black-Scholes and the Volatility Surface (Martin Haugh)", "https://martin-haugh.github.io/teaching/cts-time-models", "Free notes on Black-Scholes, the volatility surface, and local and stochastic volatility models."],
  ["Columbia IEOR E4706: Black-Scholes notes (Martin Haugh)", "https://martin-haugh.github.io/teaching/foundations-fe", "A shorter Black-Scholes note alongside the stochastic calculus note; good for a first derivation."],
  ["MIT 18.S096: Black-Scholes formula and risk-neutral valuation", "https://ocw.mit.edu/courses/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/pages/lecture-notes/", "Practitioner lectures on Black-Scholes, risk-neutral valuation and the option price and probability duality."],
  ["Carr and Madan: Towards a Theory of Volatility Trading (1997)", "https://www.next-finance.net/IMG/pdf/Towardsvoltrading.pdf", "Shows the P&L of delta hedging at the wrong volatility and how to build a pure variance exposure; read it with your hedging simulation."]
 ],
 notebooks: [
  ["vollib (py_vollib)", "https://github.com/vollib/py_vollib", "Black, Black-Scholes and Black-Scholes-Merton prices, analytical and numerical Greeks, and fast implied volatility using Jaeckel's Let's Be Rational; test your own solver against it."],
  ["Financial Models Numerical Methods (Nicola Cantarutti)", "https://github.com/cantaro86/Financial-Models-Numerical-Methods", "The Black-Scholes numerical methods notebook and the volatility smile and calibration notebook."],
  ["Python for Finance, 2nd ed. (Yves Hilpisch)", "https://github.com/yhilpisch/py4fi2nd", "Includes a Black-Scholes-Merton option class with value, vega and implied volatility; extend it with the other Greeks."]
 ]
},
m08:{
 why: R`<p>Black-Scholes has a formula. Almost nothing else does. An Asian option, an American put, a barrier under stochastic volatility or a callable bond has to be priced numerically, on a tree, on a PDE grid or by simulation. Numerical methods are where most pricing-quant work actually happens.</p><p>Each method has a niche. Monte Carlo handles many risk factors and path dependence, and its error shrinks like one over the square root of the number of paths, so variance reduction and quasi-random numbers matter a lot. Finite differences are fast and accurate in one or two dimensions and handle early exercise naturally. Regression methods such as Longstaff-Schwartz bring early exercise into Monte Carlo.</p><p>A price alone is not enough. Desks need Greeks for every position every day, so you also need stable ways to differentiate a numerical price: bumping, pathwise derivatives and likelihood-ratio methods, and in large systems algorithmic differentiation.</p>`,
 uses: [
  ["Exotic derivatives desks", R`Path-dependent and multi-asset payoffs are priced and risk-managed with Monte Carlo engines; variance reduction decides whether a risk run finishes overnight.`],
  ["Pricing library development", R`Quant developers build and test PDE solvers, trees and simulation engines; convergence and stability tests are part of every release.`],
  ["Risk and XVA systems", R`Counterparty exposure and XVA need simulated paths of the whole portfolio, often with regression-based estimates of future values inside the simulation.`],
  ["Model calibration", R`Root finding and optimisation fit model parameters to market prices, and they call the pricer many times, so its speed sets the calibration speed.`]
 ],
 interview: R`<p>For bank and pricing-quant roles, expect to explain how the Monte Carlo standard error scales, name and justify variance reduction techniques (antithetic variates, control variates, importance sampling), compare explicit, implicit and Crank-Nicolson schemes and their stability, describe the Longstaff-Schwartz algorithm, and say how you would compute a gamma for a digital option without noise. You may be asked to code a Monte Carlo pricer or a binomial tree live, or a root finder for implied volatility. Trading firms ask less of this, but a quick simulation in Python to check a probability answer is a common follow-up.</p>`,
 books: [
  ["Monte Carlo Methods in Financial Engineering (Paul Glasserman, 2003)", "The standard reference: random number generation, path simulation, variance reduction, quasi-Monte Carlo, Greeks and American options."],
  ["Finite Difference Methods in Financial Engineering (Daniel Duffy, 2006)", "Schemes, stability and boundary conditions for option PDEs in depth."],
  ["C++ Design Patterns and Derivatives Pricing (Mark Joshi, 2nd ed. 2008)", "How to structure a Monte Carlo pricer as reusable code; useful even if you write it in Python."],
  ["Tools for Computational Finance (Rüdiger Seydel, 6th ed. 2017)", "Compact coverage of trees, Monte Carlo and finite differences for option pricing, with exercises."]
 ],
 links: [
  ["Columbia IEOR E4703: Monte-Carlo Simulation (Martin Haugh)", "https://martin-haugh.github.io/teaching/monte-carlo", "Free notes and slides on generating random variables, variance reduction, simulating SDEs and estimating Greeks."],
  ["Mike Giles: Monte Carlo methods course (Oxford)", "https://people.maths.ox.ac.uk/gilesm/mc/", "Slides, problem sheets and Python or MATLAB code, including American options, quasi-Monte Carlo and Greeks."],
  ["Numerical Methods in Finance (Antoine Jacquier, Imperial College)", "https://www.ma.imperial.ac.uk/~ajacquie/IC_Num_Methods/IC_Num_Methods_Docs/NMImperial.pdf", "MSc lecture notes on trees, Monte Carlo, finite differences, Fourier methods and calibration in one document."],
  ["HKUST MAFS5250: Finite Difference Methods (lecture notes)", "https://www.math.hkust.edu.hk/~maykwok/courses/MAFS5250/lecture%20notes/MAFS5250_Topic_3.pdf", "Explicit and Crank-Nicolson schemes, the Thomas algorithm, American options and von Neumann stability for option PDEs."],
  ["Longstaff and Schwartz: Valuing American Options by Simulation (2001)", "https://ideas.repec.org/p/cdl/anderf/qt43n1k4jb.html", "Abstract page with a free full-text download of the least-squares Monte Carlo paper; implement its worked example first."],
  ["SciPy: Quasi-Monte Carlo tutorial", "https://docs.scipy.org/doc/scipy/tutorial/stats/quasi_monte_carlo.html", "Sobol and Halton sequences, scrambling and discrepancy, with the rules for using them correctly."]
 ],
 notebooks: [
  ["Financial Models Numerical Methods (Nicola Cantarutti)", "https://github.com/cantaro86/Financial-Models-Numerical-Methods", "Black-Scholes PDE with sparse matrices, exotic options and American options notebooks: compare your Crank-Nicolson and LSM prices with these."],
  ["QuantLib example: European option, many engines", "https://github.com/lballabio/QuantLib-SWIG/blob/master/Python/examples/european-option.py", "One option priced by formula, trees, finite differences, and pseudo- and quasi-random Monte Carlo; a ready-made convergence test."],
  ["Python for Finance, 2nd ed. (Yves Hilpisch)", "https://github.com/yhilpisch/py4fi2nd", "The stochastics chapter values European and American options by Monte Carlo, the latter with least-squares regression."]
 ]
},
m09:{
 why: R`<p>Options are really trades on volatility. Once you hedge the delta, what is left is a bet on how much the underlying will move, compared with the volatility the market charged you. That makes volatility, not price, the central quantity on any options desk.</p><p>There are two sides to it. Realised volatility clusters and mean-reverts, and models like GARCH forecast it from returns. Implied volatility varies by strike and maturity, forming a smile or skew and a term structure, and models like local volatility, Heston and SABR exist to price consistently with that surface.</p><p>Volatility is also traded directly through variance swaps, VIX futures and options. Their pricing rests on a neat result: a variance swap can be replicated with a strip of out-of-the-money options, which is also how the VIX is computed.</p>`,
 uses: [
  ["Index and single-stock options desks", R`Traders mark and manage an implied vol surface daily; the fitted surface prices every option and exotic on the book.`],
  ["Volatility arbitrage and relative value", R`Funds compare forecast realised vol with implied, and trade skew, term structure and dispersion between an index and its members.`],
  ["Exotics pricing", R`Local and stochastic volatility models, calibrated to the surface, price barriers, cliquets and other smile-sensitive products.`],
  ["Risk management", R`GARCH-type forecasts feed VaR and margin models, and vol-targeting strategies scale positions by forecast volatility.`]
 ],
 interview: R`<p>Expect conceptual questions: why does equity index skew slope downward, what does a variance swap pay and how is it replicated, how does the VIX relate to S&amp;P 500 options, what is volatility clustering and how does GARCH capture it, and how local volatility differs from stochastic volatility in the dynamics it implies. Options trading interviews test intuition for how the smile moves with spot and how vega and skew exposure behave. Research and pricing roles may ask you to write down Dupire's formula, the Heston SDEs or the GARCH(1,1) recursion and its long-run variance.</p>`,
 books: [
  ["The Volatility Surface (Jim Gatheral, 2006)", "The practitioner's guide: stochastic and local volatility, Heston, jumps and variance swaps; read it end to end."],
  ["Stochastic Volatility Modeling (Lorenzo Bergomi, 2016)", "How smile models behave dynamically, written from long desk experience; for after Gatheral."],
  ["Analysis of Financial Time Series (Ruey Tsay, 3rd ed. 2010)", "The conditional heteroskedasticity chapters cover ARCH, GARCH and their extensions with real data."],
  ["Volatility and Correlation (Riccardo Rebonato, 2nd ed. 2004)", "Smile modelling and correlation from a practitioner's angle, with emphasis on what the market implies."]
 ],
 links: [
  ["Jim Gatheral: Stochastic Volatility and Local Volatility (Courant lecture notes, 2004)", "https://www.maths.univ-evry.fr/pages_perso/crepey/Finance/lecture1_2004.pdf", "Lecture from Gatheral's NYU Courant case studies course: the Dupire equation, the Heston model and its simulation."],
  ["Columbia IEOR E4707: Local and Stochastic Volatility notes (Martin Haugh)", "https://martin-haugh.github.io/teaching/cts-time-models", "Free notes on Black-Scholes and the volatility surface, and on local volatility, stochastic volatility and jump-diffusion models."],
  ["Demeterfi, Derman, Kamal and Zou: More Than You Ever Wanted to Know About Volatility Swaps", "https://emanuelderman.com/?p=5675", "Derman's page for the classic Goldman Sachs note on replicating variance swaps with options, with a PDF link."],
  ["Cboe: VIX methodology", "https://cdn.cboe.com/resources/vix/VIX_Methodology.pdf", "The official calculation from out-of-the-money SPX options, with a worked example; reproduce it from option quotes."],
  ["Engle: GARCH 101 (Journal of Economic Perspectives, 2001)", "https://www.bauer.uh.edu/rsusmel/phd/garch101(ENGLE).pdf", "A short, readable introduction to ARCH and GARCH by the Nobel laureate who created ARCH."],
  ["Heston: A Closed-Form Solution for Options with Stochastic Volatility (1993)", "https://www.ma.imperial.ac.uk/~ajacquie/IC_Num_Methods/IC_Num_Methods_Docs/Literature/Heston.pdf", "The original Heston paper; derive the characteristic function yourself and compare."]
 ],
 notebooks: [
  ["arch: ARCH Modeling", "https://arch.readthedocs.io/en/latest/univariate/univariate_volatility_modeling.html", "Fit GARCH(1,1), GJR-GARCH and TARCH with Student-t errors to S&P 500 returns."],
  ["arch: Volatility Forecasting", "https://arch.readthedocs.io/en/stable/univariate/univariate_volatility_forecasting.html", "Produce multi-step variance forecasts, then compare them with realised volatility for your project."],
  ["Financial Models Numerical Methods (Nicola Cantarutti)", "https://github.com/cantaro86/Financial-Models-Numerical-Methods", "Heston simulation, volatility smile and model calibration, and volatility tracking with a Kalman filter."],
  ["Listed Volatility and Variance Derivatives (Yves Hilpisch)", "https://github.com/yhilpisch/lvvd", "Notebooks and code for the book on listed volatility indices and variance derivatives; use them to rebuild a volatility index from option prices."]
 ]
},
m10:{
 why: R`<p>Interest rates are the largest derivatives market and the backbone of all discounting. Every future cash flow, in every asset class, is valued off a yield curve, so building that curve correctly from deposits, futures and swaps is one of the most basic jobs in quant finance.</p><p>Rates also need their own modelling. A rates option depends on a whole curve that moves, not a single price. Short-rate models such as Vasicek, CIR and Hull-White, and later HJM and market models, describe how the curve evolves, and change of numeraire to the forward measure keeps the pricing of caps and swaptions tractable.</p><p>The market has also changed recently: LIBOR has been replaced by risk-free rates such as SOFR, and curves are now built in a multi-curve framework. Knowing the current conventions is part of being useful on a rates desk.</p>`,
 uses: [
  ["Rates trading and curve building", R`Desks bootstrap discount and forward curves from market instruments several times a day; every swap, bond and future is priced off them.`],
  ["Interest rate derivatives", R`Caps, floors, swaptions and callable structures are priced with Black or Bachelier formulas, SABR smiles and short-rate or market models.`],
  ["Fixed income portfolio management", R`Duration, convexity, DV01 and key-rate risks drive hedging and positioning for bond funds and insurers.`],
  ["Treasury and asset-liability management", R`Banks and insurers measure how their balance sheets respond to curve shifts, using the same curve and PCA tools.`]
 ],
 interview: R`<p>Bank quant and fixed income roles ask you to price a bond from a curve, compute duration and convexity, explain DV01, bootstrap a zero rate from par swap rates, and explain why a forward rate is implied by two zero rates. Model questions include writing the Vasicek or Hull-White SDE and its mean-reversion behaviour, explaining why the forward measure helps, and describing the move from LIBOR to SOFR. Trading-firm interviews touch this less, but expect basic bond maths and the PCA story of level, slope and curvature.</p>`,
 books: [
  ["Fixed Income Securities (Bruce Tuckman and Angel Serrat, 4th ed. 2022)", "The practitioner standard for bond maths, curves, swaps and risk measures."],
  ["Fixed Income Securities: Valuation, Risk, and Risk Management (Pietro Veronesi, 2010)", "Clear treatment of term-structure models and fixed income derivatives with many worked examples."],
  ["Interest Rate Models: Theory and Practice (Brigo and Mercurio, 2nd ed. 2006)", "Short-rate models, HJM and the LIBOR market model in depth; the reference for calibration."],
  ["Interest Rate Modeling (Andersen and Piterbarg, 2010)", "Three volumes on numerical methods, term-structure models and products, written for practitioners."]
 ],
 links: [
  ["Baruch MFE: Interest Rate and Credit Models slides (Andrew Lesniewski)", "https://mfe.baruch.cuny.edu/alesniewski/", "Fifteen lecture slide decks from the Baruch course, starting with rates, swaps, OIS and multi-curve building."],
  ["Columbia IEOR E4706: Term Structure Models (Martin Haugh)", "https://martin-haugh.github.io/teaching/foundations-fe", "Free notes on term structure models and fixed income derivatives in discrete time."],
  ["MIT 15.401 Finance Theory I: Fixed-Income Securities lectures", "https://ocw.mit.edu/courses/15-401-finance-theory-i-fall-2008/pages/video-lectures-and-slides/fixed-income-securities", "Four video lectures on bond valuation, spot and forward rates, the yield curve and interest-rate risk."],
  ["MIT 18.S096: HJM Model for Interest Rates and Credit", "https://ocw.mit.edu/courses/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/resources/mit18_s096f13_lecnote24", "Practitioner lecture notes on the Heath-Jarrow-Morton framework."],
  ["Hagan and West: Interpolation Methods for Curve Construction (2006)", "https://bank.uni-hohenheim.de/uploads/media/Hagan_and_West__2006__-_Interpolation_Methods_for_Curve_Construction.pdf", "Why interpolation choices matter for forward rates and hedges; read it before you build your curve."],
  ["New York Fed: SOFR data", "https://www.newyorkfed.org/markets/reference-rates/sofr", "The official page for the Secured Overnight Financing Rate, the US benchmark that replaced USD LIBOR."],
  ["US Treasury: Interest Rate Statistics", "https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics?data=yield", "Official daily par yield curve rates, with archives and XML feeds; pull a few years and run PCA on the daily changes."]
 ],
 notebooks: [
  ["QuantLib example: bonds and curves", "https://github.com/lballabio/QuantLib-SWIG/blob/master/Python/examples/bonds.py", "Bootstrap discount and forecasting curves from deposits, bonds and swaps, then price fixed and floating bonds."],
  ["QuantLib-Python documentation: Yield Term Structures", "https://quantlib-python-docs.readthedocs.io/en/latest/termstructures/yield.html", "Piecewise bootstrapped curves, rate helpers and fitted Nelson-Siegel and Svensson curves."],
  ["rateslib: Get Started", "https://rateslib.readthedocs.io/en/stable/i_get_started.html", "A Python fixed income library for instruments, curve solving against market prices and risk; compare its curves with yours."]
 ]
},
m11:{
 why: R`<p>Every position a firm holds carries a risk number, and someone has to compute it, check it and explain it. Value at Risk and expected shortfall summarise the tail of a portfolio's loss distribution; stress tests ask what happens in a specific bad scenario. These numbers set limits for traders and capital for the firm, and regulators set the rules for how banks compute them.</p><p>The hard part is the tail. Normal assumptions underestimate large losses, correlations rise in a crisis, and a VaR model that looked fine in calm markets can fail badly in 2008 or March 2020. Backtesting, fat-tailed models and extreme value theory are how you keep a risk model honest.</p><p>Credit risk adds default. Structural models like Merton's treat equity as an option on a firm's assets; reduced-form models use hazard rates calibrated to CDS spreads; copulas link defaults across names. Counterparty risk and XVA bring all of this into derivatives pricing. Risk is also a common entry point for quants at banks.</p>`,
 uses: [
  ["Market risk management", R`Daily VaR and expected shortfall, stress tests and limit monitoring for every trading desk; the Basel market risk standard of January 2019 bases its internal models approach on expected shortfall.`],
  ["Model validation", R`Independent teams test pricing and risk models, backtest VaR exceptions and challenge assumptions before a model is approved.`],
  ["Credit trading and CDS desks", R`Hazard-rate curves stripped from CDS spreads price single-name and index credit; copula models price tranches.`],
  ["Counterparty risk and XVA desks", R`Simulated exposures feed CVA, FVA and related adjustments to the price of every uncollateralised derivative.`],
  ["Buy-side risk", R`Funds use factor models, VaR and drawdown limits to size positions and keep strategies within risk budgets.`]
 ],
 interview: R`<p>Expect to define VaR and expected shortfall, compute a parametric VaR for a simple portfolio, explain why VaR is not subadditive and what coherence means, describe how to backtest a VaR model (counting exceptions), and discuss why correlations break in crises. Credit questions include the Merton model (equity as a call on assets), the link between a hazard rate, default probability and a CDS spread (spread is roughly hazard rate times loss given default), and what a Gaussian copula assumes. Risk and validation roles go deeper; trading roles mostly want sound intuition about tails and correlation.</p>`,
 books: [
  ["Quantitative Risk Management (McNeil, Frey and Embrechts, revised ed. 2015)", "The standard graduate text: risk measures, multivariate models, copulas, extreme value theory and credit risk."],
  ["Risk Management and Financial Institutions (John Hull, 6th ed. 2023)", "Readable coverage of VaR, expected shortfall, stress testing, credit risk, XVA and the regulatory framework."],
  ["Value at Risk (Philippe Jorion, 3rd ed. 2006)", "The classic on VaR methods, backtesting and risk systems."],
  ["Modelling Single-name and Multi-name Credit Derivatives (Dominic O'Kane, 2008)", "Hazard-rate curves, CDS pricing and copula models from a practitioner's perspective."],
  ["The xVA Challenge (Jon Gregory, 4th ed. 2020)", "Counterparty risk, exposure simulation and the valuation adjustments banks now charge."]
 ],
 links: [
  ["Columbia IEOR E4602: Quantitative Risk Management (Martin Haugh)", "https://martin-haugh.github.io/teaching/qrm", "Free notes and slides on risk measures, multivariate distributions, copulas, model risk and Monte Carlo for risk."],
  ["Basel Committee: Minimum capital requirements for market risk (2019)", "https://bis.org/bcbs/publ/d457.htm", "The current market risk standard for banks; skim how the internal models and standardised approaches work."],
  ["MIT 18.S096: lecture notes (VaR models, counterparty credit risk)", "https://ocw.mit.edu/courses/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/pages/lecture-notes/", "Read the Value at Risk models lecture and the introduction to counterparty credit risk."],
  ["Columbia IEOR E4706: Credit Modeling notes (Martin Haugh)", "https://martin-haugh.github.io/teaching/foundations-fe", "A free introduction to structural and reduced-form credit models."],
  ["Merton: On the Pricing of Corporate Debt (MIT working paper)", "https://dspace.mit.edu/handle/1721.1/1874", "The working-paper version of the structural credit model, free from MIT's repository."],
  ["Li: On Default Correlation: A Copula Function Approach (1999)", "https://papers.ssrn.com/abstract=189908", "The paper that popularised the Gaussian copula for default correlation; read it with its later criticism in mind."]
 ],
 notebooks: [
  ["arch: Volatility Forecasting (Value-at-Risk section)", "https://arch.readthedocs.io/en/stable/univariate/univariate_volatility_forecasting.html", "Forecast VaR with a GARCH model, parametrically and by filtered historical simulation, then backtest it."],
  ["R Notes for QRM (Shih-Sheng Chang)", "https://bookdown.org/shihshengch/r_notes_for_qrm/", "R code following McNeil, Frey and Embrechts: VaR and ES estimators, copulas, EVT and backtesting; translate the parts you need into Python."],
  ["Python for Finance, 2nd ed. (Yves Hilpisch)", "https://github.com/yhilpisch/py4fi2nd", "The stochastics chapter includes Monte Carlo value-at-risk and credit valuation adjustment examples."]
 ]
},
};
