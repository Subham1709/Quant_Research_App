// Module overview pages, modules m12 to m21. R is String.raw (defined in app).
const ABOUT_B={
m12:{
 why: R`<p>Prices are a path, not a pile of independent draws. Today's volatility tells you a lot about tomorrow's, spreads between related assets drift back, and markets switch between calm and stressed regimes. Time series econometrics is the toolkit for modelling that structure without fooling yourself.</p><p>The first trap it guards against is spurious regression: regress one random walk on another and you get a big t-statistic and a high R² from pure noise. Unit root tests, cointegration and working in returns rather than prices are how you avoid building a strategy on that illusion.</p><p>The second payoff is forecasting what can be forecast. Returns are close to unpredictable, but volatility, spreads, volumes and many macro series are not. GARCH, ARMA, VAR and the Kalman filter turn that persistence into forecasts you can size, hedge and price with.</p>`,
 uses: [
  ["Statistical arbitrage and pairs trading", R`Cointegration tests pick pairs or baskets whose spread mean-reverts, and a Kalman filter tracks the hedge ratio as it drifts.`],
  ["Volatility forecasting for options and risk", R`GARCH and realised-volatility models feed option desks' view of future volatility and risk systems' VaR and margin numbers.`],
  ["Macro and rates trading", R`VARs and impulse responses show how yields, inflation and currencies react to a shock, which is how a macro desk reasons about a policy surprise.`],
  ["Regime-aware allocation", R`Hidden Markov models label calm and turbulent regimes so a portfolio can cut leverage or change its mix when the regime turns.`],
  ["Signal research hygiene", R`Autocorrelation checks, stationarity tests and the right standard errors stop you reading noise as an edge in any backtest.`]
 ],
 interview: R`<p>Quant researcher interviews at systematic funds and statistical arbitrage shops ask about this often, and trading firms touch it in their statistics questions. Expect to explain why regressing one random walk on another is invalid, how an ADF or Engle–Granger test works, what an AR(1) coefficient means as a half-life, and what one Kalman filter step does. At Master's level you should derive the AR(1) autocorrelation function, write a GARCH(1,1) and its persistence, and say why volatility clusters while returns barely autocorrelate.</p>`,
 books: [
  ["Analysis of Financial Time Series (Ruey Tsay, 3rd ed. 2010)", "Chapters 2 to 4 (ARMA, volatility models), 8 (multivariate and cointegration) and 11 (state space and Kalman): the standard text for this module."],
  ["Time Series Analysis (James Hamilton, 1994)", "The graduate reference: chapters 3 to 5 on ARMA, 13 on the Kalman filter, 17 to 19 on unit roots and cointegration, 22 on regime switching."],
  ["Forecasting: Principles and Practice (Hyndman and Athanasopoulos, 3rd ed. 2021)", "Chapters 9 and 10 on ARIMA and dynamic regression, for clean intuition before Tsay."],
  ["Algorithmic Trading: Winning Strategies and Their Rationale (Ernest Chan, 2013)", "Chapters 2 and 3: mean reversion, cointegration and a Kalman-filter hedge ratio for pairs, in trading terms."],
  ["Time Series Analysis by State Space Methods (Durbin and Koopman, 2nd ed. 2012)", "Part I if you want the Kalman filter and smoother done properly."]
 ],
 links: [
  ["MIT 14.384 Time Series Analysis (Anna Mikusheva, Fall 2013)", "https://ocw.mit.edu/courses/14-384-time-series-analysis-fall-2013/pages/syllabus/", "Graduate lecture notes and problem sets on ARMA, unit roots, VARs, cointegration and state space. Use the notes as your theory reference."],
  ["Forecasting: Principles and Practice, 3rd edition (free online)", "https://OTexts.com/fpp3/", "Free textbook. Read chapters 9 and 10 for ARIMA and regression with ARMA errors."],
  ["Robert Nau, Statistical forecasting notes (Duke)", "https://people.duke.edu/~rnau/411home.htm", "Short, practical notes on regression and ARIMA, with good advice on reading ACF and PACF plots."],
  ["QuantEcon: A First Look at the Kalman Filter", "https://python.quantecon.org/kalman.html", "A clear derivation of the filter's predict and update steps, with Python code you can run."],
  ["statsmodels: Time Series analysis (tsa) documentation", "https://www.statsmodels.org/stable/tsa", "The reference for ARIMA, VAR, state space, Markov switching and unit root tests in Python. Keep it open while you code."]
 ],
 notebooks: [
  ["statsmodels example: Autoregressions", "https://statsmodels.org/stable/examples/notebooks/generated/autoregressions.html", "Fit and select AR models, forecast, and check residuals; the gallery around it has ARIMA, VAR and Markov switching notebooks too."],
  ["arch (Kevin Sheppard) on GitHub", "https://github.com/bashtage/arch", "Example notebooks for GARCH-type volatility models, unit root tests and bootstrap; fit a GARCH(1,1) to index returns."],
  ["Machine Learning for Trading (Stefan Jansen) on GitHub", "https://github.com/stefan-jansen/machine-learning-for-trading", "Notebooks for the book; use the time series chapters to build features and forecasts on real market data."]
 ]
},
m13:{
 why: R`<p>Most of what a backtest finds is correlation. Causal inference asks whether a variable actually moves prices, or just travels with something that does. That question decides whether an edge lasts once you trade it, and whether a story about why it works is true.</p><p>Finance is full of natural experiments: index additions, rule changes, earnings dates, forced fund flows. Event studies, difference-in-differences, instrumental variables and regression discontinuity turn those into clean estimates of cause and effect. Double machine learning lets you control for many variables without letting the model's flexibility bias the answer.</p><p>Many famous anomalies and market facts were established this way, which is why academic finance papers read like this module. If you want to read them critically, or write your own research memo, you need these tools.</p>`,
 uses: [
  ["Event-driven trading", R`Event studies measure how prices react to earnings, index changes, rating cuts or policy news, and whether the reaction drifts on after the event.`],
  ["Index rebalancing and flow research", R`Index cutoffs work as a regression discontinuity, isolating what index membership does to prices, volume and liquidity.`],
  ["Signal validation in quant research", R`Asking what causes a signal to work, and testing that mechanism directly, separates a lasting edge from a data-mined coincidence.`],
  ["Policy and regulation analysis", R`Difference-in-differences compares assets hit by a rule change, such as a short-sale ban, with similar assets that were not.`],
  ["Economic research teams at funds and banks", R`Instrumental variables and double ML estimate effects such as flows on prices when everything causes everything else.`]
 ],
 interview: R`<p>Few trading-firm interviews test causal inference by name, but quant research interviews at systematic and fundamental-quant funds often probe it through research questions: why might a signal work in a backtest and fail live, how would you test whether news is already priced in, what would confound this result. You should be able to explain confounding, run through an event study's estimation window and abnormal returns, state the parallel-trends assumption, and say what makes an instrument valid. Being able to defend an identification strategy aloud is the level expected.</p>`,
 books: [
  ["Mostly Harmless Econometrics (Angrist and Pischke, 2009)", "Chapters 3 to 6: regression, instrumental variables, difference-in-differences and regression discontinuity, the core of applied causal work."],
  ["Causal Inference: The Mixtape (Scott Cunningham, 2021)", "The friendliest full treatment, with code; read the potential outcomes, IV, RDD and DiD chapters."],
  ["The Econometrics of Financial Markets (Campbell, Lo and MacKinlay, 1997)", "Chapter 4 on event-study analysis, the finance version of this module."],
  ["Causal Inference in Python (Matheus Facure, 2023)", "The practical Python companion, including orthogonal (double) machine learning."],
  ["The Effect (Nick Huntington-Klein, 2021)", "Good on research design and causal diagrams before the estimators."]
 ],
 links: [
  ["Causal Inference: The Mixtape (online edition)", "https://mixtape.scunning.com/", "Scott Cunningham's book online: potential outcomes, DAGs, RDD, IV, panel methods, DiD and synthetic control. Read chapter by chapter alongside the module."],
  ["Causal Inference for the Brave and True (Matheus Facure)", "https://matheusfacure.github.io/python-causality-handbook/landing-page.html", "Free online book in Python covering IV, matching, DiD, RDD and debiased or orthogonal ML."],
  ["Causal Inference: What If (Hernán and Robins)", "https://miguelhernan.org/whatifbook", "Free book download with code and data; the cleanest statement of potential outcomes and confounding."],
  ["MacKinlay, Event Studies in Economics and Finance (JEL 1997)", "https://www.bu.edu/econ/files/2011/01/MacKinlay-1996-Event-Studies-in-Economics-and-Finance.pdf", "The standard paper on event-study design: estimation window, normal-return model, abnormal returns and tests."],
  ["Chernozhukov et al., Double/Debiased Machine Learning (arXiv)", "https://www.arxiv.org/pdf/1608.00060v6", "The paper behind double ML. Read the introduction and the partially linear model section."],
  ["MIT 14.387 Applied Econometrics: Mostly Harmless Big Data (Fall 2014)", "https://ocw.mit.edu/courses/14-387-applied-econometrics-mostly-harmless-big-data-fall-2014/", "Angrist and Chernozhukov's graduate course: lecture notes and problem sets linking causal designs with machine learning."]
 ],
 notebooks: [
  ["python-causality-handbook on GitHub", "https://www.github.com/matheusfacure/python-causality-handbook", "The notebooks behind Brave and True; rerun each chapter and swap in a finance dataset."],
  ["EconML (PyWhy, Microsoft Research) on GitHub", "https://github.com/py-why/EconML", "Library for double ML and heterogeneous treatment effects, with a notebooks folder of worked examples."],
  ["Python code for Causal Inference: What If (James Fiedler)", "https://github.com/jrfiedler/causal_inference_python_code", "Jupyter notebooks for chapters 11 to 17 of Hernán and Robins: outcome regression, IP weighting, standardisation and g-estimation."]
 ]
},
m14:{
 why: R`<p>Machine learning in finance is a different game from image or text tasks. The signal is tiny, the data are few and overlapping, and the market changes as soon as many people trade the same pattern. A model that scores well in a careless backtest usually loses money live.</p><p>So this module is mostly about discipline: regularised and tree models that cope with noisy features, validation that respects time (walk-forward, purging, embargo), labels that match how you would really trade, and tests that ask how much of your result is luck from trying many ideas.</p><p>Done well, ML is now a standard part of buy-side research. Gu, Kelly and Xiu's widely cited study, for example, found that trees and neural networks forecast US stock returns better than linear models, with the gains coming from nonlinear interactions between predictors.</p>`,
 uses: [
  ["Systematic equity research", R`Gradient boosting and regularised regression combine hundreds of weak signals into one return or risk forecast per stock.`],
  ["Volatility and risk forecasting", R`ML models predict next-day volatility or the chance of a large move, which feeds option pricing views and position limits.`],
  ["Execution and market making", R`Short-horizon models forecast order flow and price moves over seconds to minutes to decide when and where to trade.`],
  ["Strategy validation", R`Purged cross-validation, the deflated Sharpe ratio and the probability of backtest overfitting decide which research results deserve capital.`],
  ["Alternative data teams", R`ML turns messy data such as card spending, web traffic or satellite counts into features a portfolio model can use.`]
 ],
 interview: R`<p>Quant researcher interviews at systematic funds go deep here; trading-firm interviews ask the core statistics. Expect: why plain k-fold cross-validation leaks on financial time series, the bias and variance trade-off, what ridge and lasso do to coefficients, how a random forest differs from boosting, why a 55% hit rate can be great or useless depending on payoffs and costs, and how you would spot an overfit backtest. Strong candidates talk about leakage, overlapping labels and multiple testing without being prompted.</p>`,
 books: [
  ["Advances in Financial Machine Learning (Marcos López de Prado, 2018)", "Chapters 3, 4, 7, 8, 11 and 14: labelling, sample weights, purged CV, feature importance and backtest statistics. The finance-specific core."],
  ["An Introduction to Statistical Learning with Python (James, Witten, Hastie, Tibshirani, Taylor, 2023)", "Chapters 5, 6 and 8 for resampling, ridge and lasso, and trees. The clearest first pass."],
  ["The Elements of Statistical Learning (Hastie, Tibshirani, Friedman, 2nd ed. 2009)", "Chapters 3, 7, 10 and 15 when you want the theory behind shrinkage, model assessment, boosting and random forests."],
  ["Machine Learning for Algorithmic Trading (Stefan Jansen, 2nd ed. 2020)", "Hands-on companion with code for factor research, boosting and backtests."]
 ],
 links: [
  ["Gu, Kelly and Xiu, Empirical Asset Pricing via Machine Learning (NBER)", "https://nber.org/papers/w25398", "The benchmark study comparing linear models, trees and neural nets for predicting stock returns. Read it to see how the field sets up an honest comparison."],
  ["Bailey and López de Prado, The Deflated Sharpe Ratio (SSRN)", "https://papers.ssrn.com/abstract=2460551", "How to correct a Sharpe ratio for the number of strategies you tried and for fat tails."],
  ["Bailey, Borwein, López de Prado and Zhu, The Probability of Backtest Overfitting (SSRN)", "https://papers.ssrn.com/abstract=2326253", "A method to estimate how likely your best backtest is a fluke of selection."],
  ["An Introduction to Statistical Learning (free book site)", "https://statlearning.com", "Download the R or Python edition and slides; use it for the general ML theory behind the module."],
  ["scikit-learn user guide: Cross-validation", "https://scikit-learn.org/stable//modules/cross_validation.html", "Read the time series section on TimeSeriesSplit, then extend it with purging and an embargo yourself."]
 ],
 notebooks: [
  ["Machine Learning for Trading (Stefan Jansen) on GitHub", "https://github.com/stefan-jansen/machine-learning-for-trading", "End-to-end notebooks: feature engineering, linear baselines, gradient boosting and walk-forward evaluation on market data."],
  ["ISLP labs (Python labs for ISL)", "https://intro-stat-learning.github.io/ISLP/labs.html", "Download or run in Binder the chapter labs on resampling, regularisation and trees."],
  ["Kaggle: Jane Street Real-Time Market Data Forecasting", "https://www.kaggle.com/competitions/jane-street-real-time-market-data-forecasting", "A real anonymised market dataset with public notebooks; practise time-aware validation on noisy financial targets."]
 ]
},
m15:{
 why: R`<p>Deep learning earns its place in finance where the inputs are rich and unstructured: news, filings, earnings calls, order book snapshots, and very large datasets. For a typical table of stock features, gradient boosting is often as good or better, and knowing when that is true is part of the skill.</p><p>The newer quant uses are worth knowing too. Neural networks can learn a fast approximation of a slow pricing model so a desk can calibrate or run risk in milliseconds. Deep hedging, introduced by Bühler, Gonon, Teichmann and Wood, trains a network to hedge a derivative under costs and constraints that classical formulas ignore.</p><p>Text is the biggest practical area. Language models score sentiment and extract facts from documents faster than any analyst can read, and the hard part is avoiding look-ahead: using only text that was public at the time you claim to trade.</p>`,
 uses: [
  ["News and text signals", R`Embeddings and language models turn headlines, filings and call transcripts into sentiment and topic features for return forecasts.`],
  ["Derivatives pricing and calibration", R`A network trained on a slow model's prices becomes a fast surrogate pricer, so calibration and risk runs take milliseconds.`],
  ["Hedging under frictions", R`Deep hedging learns a hedging strategy directly under transaction costs and risk limits.`],
  ["High-frequency forecasting", R`Sequence models on limit order book data forecast short-term price moves for execution and market-making systems.`],
  ["Factor and curve models", R`Autoencoders compress many asset returns or yield-curve points into a few latent factors, a nonlinear cousin of PCA.`]
 ],
 interview: R`<p>Most quant trading interviews do not test deep learning directly. Quant research roles with an ML focus, and data or NLP teams at funds, do: expect backpropagation and the chain rule, why networks overfit and how dropout, weight decay and early stopping help, what attention does in a transformer, and how you would stop look-ahead leakage in a text dataset. A good answer also says when you would not use a neural network.</p>`,
 books: [
  ["Deep Learning (Goodfellow, Bengio and Courville, 2016)", "Chapters 6 to 8 and 10: feedforward nets, regularisation, optimisation and sequence models. The standard reference."],
  ["Understanding Deep Learning (Simon Prince, 2023)", "A modern, clearly illustrated account, including transformers."],
  ["Natural Language Processing with Transformers (Tunstall, von Werra and Wolf, 2022)", "Practical text classification and fine-tuning with Hugging Face, the tools used in the project."],
  ["Machine Learning in Finance: From Theory to Practice (Dixon, Halperin and Bilokon, 2020)", "Chapters on neural networks and sequence models applied to financial data."]
 ],
 links: [
  ["Dive into Deep Learning (free interactive book)", "https://d2l.ai/", "Free book by Zhang, Lipton, Li and Smola with runnable PyTorch notebooks for every section, from MLPs to transformers."],
  ["Stanford CS224N: NLP with Deep Learning", "https://web.stanford.edu/class/cs224n/index.html", "Lecture slides, notes and assignments on word vectors, sequence models and transformers."],
  ["Hugging Face LLM Course", "https://huggingface.co/learn/llm-course/chapter1/1", "Free course on transformers, tokenizers and fine-tuning, with Colab links for each section."],
  ["Bühler, Gonon, Teichmann and Wood, Deep Hedging (arXiv)", "https://www.arxiv.org/abs/1802.03042", "The paper that trains networks to hedge derivatives under transaction costs. Read the setup and the numerical examples."],
  ["FinBERT model card (ProsusAI)", "https://huggingface.co/ProsusAI/finbert", "A BERT model fine-tuned for financial sentiment, with usage code and the paper it comes from."]
 ],
 notebooks: [
  ["Neural Networks: Zero to Hero (Andrej Karpathy) on GitHub", "https://github.com/karpathy/nn-zero-to-hero", "Build backprop from scratch (micrograd), then small language models (makemore), notebook by notebook."],
  ["d2l-en on GitHub", "https://github.com/d2l-ai/d2l-en", "Source of Dive into Deep Learning; run the PyTorch notebooks for MLPs, RNNs and attention."],
  ["Machine Learning for Trading (Stefan Jansen) on GitHub", "https://github.com/stefan-jansen/machine-learning-for-trading", "Use the text and deep learning chapters to score financial text and fit sequence models to market data."]
 ]
},
m16:{
 why: R`<p>A forecast makes no money until it becomes a position. Portfolio construction decides how much of each asset to hold given your signals, your risk model, your costs and your limits. On the buy side, this is where most of a quant's day goes.</p><p>The textbook answer, mean-variance optimisation, is famously fragile: small errors in expected returns or covariances swing the weights wildly. Most of practice is about taming that, with factor risk models, shrinkage of the covariance matrix, constraints, and methods such as risk parity and hierarchical risk parity that lean less on noisy return forecasts.</p><p>Factor models tie it together. They explain returns with a few common drivers (market, size, value, momentum, industries), give you a stable covariance matrix, and let you check that your profit comes from your signal and not from a hidden market or sector bet.</p>`,
 uses: [
  ["Systematic equity funds", R`Optimisers turn many stock-level forecasts into a market-neutral, sector-neutral book under turnover and position limits.`],
  ["Risk models and risk teams", R`Factor covariance models, in the style of the commercial Barra and Axioma products, measure a portfolio's exposures and predicted volatility.`],
  ["Multi-asset and risk-parity allocation", R`Risk parity and its cousins size bond, equity and commodity sleeves by risk contribution rather than by capital.`],
  ["Performance attribution", R`Attribution splits returns into factor bets and stock-specific alpha so a manager knows what actually made money.`],
  ["Signal research", R`The fundamental law, IR roughly equal to IC times the square root of breadth, tells a researcher whether a weak signal across many assets is worth trading.`]
 ],
 interview: R`<p>Buy-side quant researcher interviews ask this directly: derive the minimum-variance or tangency portfolio with Lagrange multipliers, explain why mean-variance weights blow up when the covariance matrix is near singular, describe shrinkage, state the fundamental law of active management, and explain how you would make a portfolio market and sector neutral. Trading firms ask less of it, but a clean two-asset minimum-variance derivation is a common warm-up question.</p>`,
 books: [
  ["Active Portfolio Management (Grinold and Kahn, 2nd ed. 2000)", "Chapters on risk models, the fundamental law, forecasting and portfolio construction. The classic quant-equity text."],
  ["Quantitative Equity Portfolio Management (Chincarini and Kim, 2006)", "Factor models, risk models and portfolio construction worked through step by step."],
  ["Advanced Portfolio Management (Giuseppe Paleologo, 2021)", "Short and practical: how a fundamental or systematic manager sizes positions and reads a factor risk model."],
  ["Machine Learning for Asset Managers (Marcos López de Prado, 2020)", "Chapters on denoising covariance matrices and hierarchical clustering portfolios, the theory behind HRP."]
 ],
 links: [
  ["MIT 18.S096, Lecture 14: Portfolio Theory (Fall 2013)", "https://ocw.mit.edu/courses/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/resources/lecture-14-portfolio-theory/", "Video lecture on Markowitz mean-variance theory and the efficient frontier, from MIT's maths-for-finance course."],
  ["Kenneth French Data Library", "https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html", "Free Fama–French factor returns (3 and 5 factor, momentum) and sorted portfolios. The standard data for factor exercises."],
  ["Ledoit and Wolf, Honey, I Shrunk the Sample Covariance Matrix", "https://econ-papers.upf.edu/papers/691.pdf", "The paper behind covariance shrinkage, written for portfolio managers. Read sections 1 to 3."],
  ["López de Prado, Building Diversified Portfolios that Outperform Out-of-Sample (SSRN)", "https://papers.ssrn.com/abstract=2708678", "The original hierarchical risk parity paper, with the full algorithm."],
  ["Boyd et al., Multi-Period Trading via Convex Optimization", "https://web.stanford.edu/~boyd/papers/cvx_portfolio.html", "How to write portfolio construction with costs, limits and risk as a convex problem, with the cvxportfolio library."]
 ],
 notebooks: [
  ["PyPortfolioOpt on GitHub", "https://github.com/PyPortfolio/PyPortfolioOpt", "Cookbook notebooks for mean-variance, Ledoit–Wolf shrinkage, Black–Litterman and HRP; rebuild each from scratch after running it."],
  ["Riskfolio-Lib on GitHub", "https://github.com/dcajasn/Riskfolio-Lib", "An examples folder of tutorials on risk parity, hierarchical clustering portfolios and many risk measures."],
  ["Machine Learning for Trading (Stefan Jansen) on GitHub", "https://github.com/stefan-jansen/machine-learning-for-trading", "Use the portfolio construction chapter to turn model forecasts into weights and evaluate them out of sample."]
 ]
},
m17:{
 why: R`<p>Every price you see is set by orders meeting in a limit order book. Microstructure studies how that happens: why a bid–ask spread exists, how informed traders move prices, how your own orders push the price against you, and how quickly that push fades.</p><p>This is the home ground of high-frequency trading, market making and execution desks. A market maker earns the spread but loses to better-informed traders and carries inventory risk. An execution desk breaks a large order into small pieces to balance market impact against the risk of waiting. Both are problems this module gives you models for: Kyle and Glosten–Milgrom for information, Almgren–Chriss for execution, Avellaneda–Stoikov for quoting.</p><p>It matters to slower funds too. Transaction costs often decide whether a backtested strategy survives, and the empirical square-root law of impact sets how much capital a strategy can carry.</p>`,
 uses: [
  ["Electronic market making", R`Market makers set quotes around a fair value and skew them with inventory, in the spirit of Avellaneda–Stoikov, while watching for adverse selection.`],
  ["Execution algorithms at banks and brokers", R`VWAP, TWAP and implementation-shortfall algorithms schedule large orders using impact models in the Almgren–Chriss tradition.`],
  ["High-frequency trading", R`Short-horizon signals from order book imbalance and queue position decide when to place, move or cancel orders.`],
  ["Transaction cost analysis", R`TCA measures what each trade really cost against arrival price or VWAP and feeds cost models back into portfolio construction.`],
  ["Strategy capacity estimates", R`Impact models tell a fund how large a strategy can grow before its own trading eats the edge.`]
 ],
 interview: R`<p>This is central for trader and researcher roles at electronic market makers and HFT firms, and for execution quant roles at banks and brokers. Expect to explain why a spread exists, what adverse selection is, how you would quote a two-sided market and adjust after a fill, and how you would sell a large block by the close. Quant researcher interviews may ask you to derive the Almgren–Chriss trajectory or discuss why impact grows roughly with the square root of order size. Market-making games in interviews test the same instincts live.</p>`,
 books: [
  ["Trading and Exchanges (Larry Harris, 2003)", "Parts on order types, traders and market makers: the best plain-English map of how markets work."],
  ["Trades, Quotes and Prices (Bouchaud, Bonart, Donier and Gould, 2018)", "The empirical facts of order books and impact, including the square-root law, with physics-style models."],
  ["Algorithmic and High-Frequency Trading (Cartea, Jaimungal and Penalva, 2015)", "Stochastic control for optimal execution and market making; the mathematical core of this module."],
  ["Empirical Market Microstructure (Joel Hasbrouck, 2007)", "The Roll model, sequential and strategic trade models and measuring trading costs, with an econometric lens."],
  ["Market Microstructure Theory (Maureen O'Hara, 1995)", "The theory of Kyle, Glosten–Milgrom and inventory models, if you want the original arguments."]
 ],
 links: [
  ["Avellaneda and Stoikov, High-frequency trading in a limit order book", "https://math.nyu.edu/%7Eavellane/HighFrequencyTrading.pdf", "The standard market-making model: reservation price, optimal spread and inventory skew. Reproduce its figures in the project."],
  ["Robert Almgren, PIMS 2016 lecture 3: market impact", "https://www.math.ualberta.ca/~cfrei/PIMS/Almgren3.pdf", "Slides on what impact is, temporary versus permanent impact, and how to separate impact from alpha."],
  ["Robert Almgren, PIMS 2016 lecture 4: optimal trajectories", "https://www.math.ualberta.ca/~cfrei/PIMS/Almgren4.pdf", "Mean-variance optimal execution and its exponential trading curve, from the co-author of Almgren–Chriss."],
  ["Gould et al., Limit Order Books (arXiv survey)", "https://arxiv.org/abs/1012.0349v4", "A survey of how order books work, their empirical regularities and the models built for them."],
  ["Tóth, Bouchaud et al., Anomalous price impact and the critical nature of liquidity (arXiv)", "https://www.arxiv.org/pdf/1105.1694", "Evidence for and a model of the square-root impact law."],
  ["Hasbrouck, Empirical Market Microstructure (book site)", "https://pages.stern.nyu.edu/~jhasbrou/EMM%20Book/TOC%20Dream.htm", "Table of contents and supplements for Hasbrouck's book; use it as a reading map."]
 ],
 notebooks: [
  ["hftbacktest on GitHub", "https://www.Github.com/nkaz001/hftbacktest", "A backtester that models queue position and latency, with market-making tutorials (GLFT and queue-based quoting) on order book data."],
  ["Kaggle: Optiver, Trading at the Close", "https://www.kaggle.com/competitions/optiver-trading-at-the-close", "Order book and auction data for US stocks into the closing auction; public notebooks show imbalance features and short-horizon models."]
 ]
},
m18:{
 why: R`<p>This is where the course turns into the job. A quant researcher's work is a loop: form a hypothesis about why some assets will outperform, get clean point-in-time data, measure the signal, turn it into a portfolio with realistic costs, and decide whether the result is real. Every earlier module feeds one step of that loop.</p><p>The hard part is honesty. Survivorship bias, look-ahead in the data, too many parameter tweaks and ignored costs can make almost anything look profitable. Harvey, Liu and Zhu argue that, because so many factors have been tried, a new one should clear a t-statistic of about 3 rather than 2. Your capstone should be built to survive that kind of scrutiny.</p><p>The written memo matters as much as the code. In interviews, a strategy you built, can defend line by line, and can say when you would stop trading is the strongest evidence you can bring.</p>`,
 uses: [
  ["Quant researcher at a systematic fund", R`The daily work: generate ideas, test signals for IC, decay and turnover, and hand the robust ones to portfolio construction.`],
  ["Factor and smart-beta products", R`Asset managers package well-tested signals such as value, momentum and quality into products, using the same evaluation steps.`],
  ["Research review and risk", R`Senior researchers and risk teams use subperiod tests, parameter stability and the deflated Sharpe ratio to decide what gets capital.`],
  ["Strategy capacity and costs", R`Capacity estimates from turnover and impact decide how much money a signal can run before costs eat it.`],
  ["Interviews and research presentations", R`A clear memo and a reproducible notebook are what you present in research rounds and super-days.`]
 ],
 interview: R`<p>Research rounds at systematic funds often ask you to walk through a project end to end, and the follow-ups test judgement: how you avoided look-ahead and survivorship bias, how you chose parameters, what costs you assumed, how the Sharpe ratio held up across subperiods, and why the edge should persist. Some firms set a take-home dataset and ask for a short write-up. The expected level is a defensible, honest memo rather than a spectacular backtest; candidates who volunteer the weaknesses of their own result do well.</p>`,
 books: [
  ["Advances in Financial Machine Learning (Marcos López de Prado, 2018)", "Chapters 11 to 16 on backtesting, its dangers and backtest statistics."],
  ["Quantitative Portfolio Management: The Art and Science of Statistical Arbitrage (Michael Isichenko, 2021)", "A practitioner's account of the whole research loop, from data to forecasts to portfolio and costs."],
  ["Active Portfolio Management (Grinold and Kahn, 2nd ed. 2000)", "The chapters on information analysis and the information coefficient, for evaluating a signal properly."],
  ["Quantitative Trading (Ernest Chan, 2nd ed. 2021)", "A short guide to running a one-person research process: backtests, costs, sizing and common pitfalls."],
  ["151 Trading Strategies (Kakushadze and Serur, 2018)", "A catalogue of strategies across asset classes to pick a capstone idea from."]
 ],
 links: [
  ["Harvey, Liu and Zhu, ...and the Cross-Section of Expected Returns (NBER)", "https://www.nber.org/papers/w20592", "Why most published factors are likely false and why a new one should clear a t-statistic near 3. Read before you trust your own result."],
  ["Chen and Zimmermann, Open Source Cross-Sectional Asset Pricing (Fed)", "https://www.federalreserve.gov/econres/feds/open-source-cross-sectional-asset-pricing.htm", "Code and data reproducing about 200 published stock return predictors; use it as a benchmark and idea source."],
  ["Kakushadze, 101 Formulaic Alphas (arXiv)", "https://www.arxiv.org/abs/1601.00991", "101 real short-horizon alpha formulas with holding periods of about 0.6 to 6.4 days. Implement a few and test them."],
  ["Kenneth French Data Library", "https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html", "Free factor returns to regress your strategy on, so you know whether it is new or just a known factor."],
  ["Bailey and López de Prado, The Deflated Sharpe Ratio (SSRN)", "https://papers.ssrn.com/abstract=2460551", "Compute this for your final strategy and report it in the memo."]
 ],
 notebooks: [
  ["alphalens-reloaded on GitHub", "https://github.com/stefan-jansen/alphalens-reloaded", "Factor tear sheets: IC, quantile returns, turnover and decay for any signal. Example notebooks included."],
  ["vectorbt on GitHub", "https://github.com/polakowo/vectorbt", "Fast vectorised backtesting for sweeping many parameter sets; use it, then deflate the best Sharpe you find."],
  ["Machine Learning for Trading (Stefan Jansen) on GitHub", "https://github.com/stefan-jansen/machine-learning-for-trading", "End-to-end strategy notebooks, from features to backtest, to compare your capstone pipeline against."]
 ]
},
m19:{
 why: R`<p>Trading firms test how you think before they test what you know. Fast, accurate arithmetic, a quick expected-value estimate, and a clear way to update when new information arrives are the raw skills of a trader, and they are easy to observe in a 30-minute call.</p><p>Jane Street's public Probability and Markets guide, for example, introduces probability, expected value and market making as concepts tested in its trading and research interviews. Puzzles, betting games and market-making games are how firms see those skills under time pressure.</p><p>The good news is that this module is the most trainable one in the course. A little daily practice in mental maths, a steady diet of probability puzzles, and some played market-making games move your performance more than anything else you can do in the same hours.</p>`,
 uses: [
  ["Online assessments and phone screens", R`Timed arithmetic tests and short probability questions often form the first filter, especially for trader roles.`],
  ["Trader and quant trader interviews", R`Market-making games, betting games and expected-value puzzles test how you price, size and update under uncertainty.`],
  ["Quant researcher interviews", R`Brainteasers on symmetry, recursion and conditional probability test clean reasoning before research questions start.`],
  ["Real trading decisions", R`Kelly-style sizing, fast fair-value estimates and adverse-selection instincts are the same skills a trader uses on the desk.`]
 ],
 interview: R`<p>This module is the core of interviews at proprietary trading and market-making firms, and it appears in early rounds at most quant funds. Expect timed mental arithmetic (products, fractions, percentages), expected-value and dice or card questions, betting and bankroll questions such as the Kelly fraction, and a live market-making game where you quote a two-sided price on an unknown quantity and adjust after trades. Jane Street's public page on trading interviews lists problem solving, probability and statistics, coding, data analysis and general interests among what final rounds may include. Interviewers care about clear thinking out loud, quick sanity checks, and changing your mind cleanly when given new information.</p>`,
 books: [
  ["A Practical Guide to Quantitative Finance Interviews (Xinfeng Zhou, 2008)", "The green book: brainteasers, probability, calculus and finance questions with solutions. Work every chapter."],
  ["Heard on the Street (Timothy Falcon Crack, latest edition)", "Classic quantitative and brainteaser questions from real interviews, with answers."],
  ["Quant Job Interview Questions and Answers (Joshi, Denson and Downes, 2nd ed. 2013)", "Harder probability, stochastic calculus and coding questions, closer to research-role interviews."],
  ["Fifty Challenging Problems in Probability (Frederick Mosteller, 1965)", "Short, elegant problems that build the symmetry and recursion instincts interviews reward."],
  ["The Mathematics of Poker (Chen and Ankenman, 2006)", "Expected value, betting and game theory in a setting close to trading games."]
 ],
 links: [
  ["Jane Street: Probability and Markets guide", "https://www.janestreet.com/probability-markets/", "Jane Street's own introduction to the probability, expected value and market-making ideas its interviews test. Read it first."],
  ["Jane Street: Trading interviews", "https://www.janestreet.com/trading-interviews/", "What the firm says its trading interview process covers and how it runs."],
  ["MacLean, Thorp and Ziemba, Good and bad properties of the Kelly criterion", "https://www.stat.berkeley.edu/~aldous/157/Papers/Good_Bad_Kelly.pdf", "Short paper on why Kelly maximises long-run growth, why it is risky short term, and why fractional Kelly is used."],
  ["Thorp, The Kelly Criterion in Blackjack, Sports Betting and the Stock Market", "https://sites.oxy.edu/lengyel/M330/thorp/paper.htm", "Abstract and PDF chapters of Thorp's classic paper on bet sizing with an edge."],
  ["Open Yale Courses: Game Theory (ECON 159, Ben Polak)", "https://oyc.yale.edu/node/668", "Free recorded lectures on equilibrium, auctions and sequential games, for the game theory questions."]
 ],
 notebooks: [
  ["Jane Street puzzle archive", "https://www.janestreet.com/puzzles/archive/", "Years of monthly puzzles with solutions. Attempt one a week; check your reasoning against the published solution."],
  ["Figgie (Jane Street's trading card game)", "https://figgie.com/how-to-play", "Rules for a trading game invented at Jane Street, playable on the web and in an app. Play it to practise quoting and updating."],
  ["Dirk Bester, An Interview Primer for Quantitative Finance (free PDF)", "https://ananyapam7.github.io/resources/Quant_Finance/QuantitativePrimer.pdf", "Real interview questions with worked answers across probability, statistics and coding, released under a Creative Commons licence."]
 ]
},
m20:{
 why: R`<p>Most quant interview loops include at least one coding round, and for quant developer and many researcher roles it is the main hurdle. You are judged on writing correct code quickly, choosing the right data structure, and stating time and space complexity without being asked.</p><p>The content overlaps with quant work more than it seems. A limit order book is a set of priority queues keyed by price. A running median is two heaps. Many probability puzzles are dynamic programming in disguise, and backtests over millions of rows need algorithms that do not go quadratic.</p><p>The topics are finite and the practice is well mapped. A focused list of around 150 problems, done in patterns rather than at random, covers most of what interviews ask.</p>`,
 uses: [
  ["Coding rounds for quant researchers and traders", R`Arrays, hash maps, heaps and dynamic programming problems in Python or C++ test whether you can turn an idea into working code fast.`],
  ["Quant developer and trading systems roles", R`Order books, matching engines and market data handlers are built on priority queues, hash maps and careful complexity reasoning.`],
  ["Research infrastructure", R`Efficient joins, rolling windows and sorting decide whether a backtest over years of tick data runs in minutes or days.`],
  ["Probability via computation", R`Dynamic programming and recursion compute exact answers to dice, card and random-walk questions you can then check by simulation.`]
 ],
 interview: R`<p>Expect one or more 45 to 60 minute rounds of standard algorithm problems at medium difficulty, often in a language of your choice; Jane Street's public trading-interview page, for instance, lists coding in any language among final-round topics. HFT and quant developer roles push harder on data structures, complexity and sometimes C++ details. Typical prompts: best time to buy and sell a stock, running median of a stream, top-k with a heap, LRU cache, BFS on a grid, and an order book or matching engine. Interviewers expect you to clarify, state complexity, test edge cases and talk through trade-offs.</p>`,
 books: [
  ["Introduction to Algorithms (Cormen, Leiserson, Rivest and Stein, 4th ed. 2022)", "Chapters on heaps, hash tables, binary search trees, graph search and dynamic programming. The reference."],
  ["Algorithms (Jeff Erickson, 2019)", "Free and very readable on recursion, dynamic programming and graphs."],
  ["Cracking the Coding Interview (Gayle Laakmann McDowell, 6th ed. 2015)", "How coding interviews run, plus a large set of practice problems with hints."],
  ["Elements of Programming Interviews in Python (Aziz, Lee and Prakash, 2016)", "Harder, well-organised problems by data structure, closer to quant-firm level."]
 ],
 links: [
  ["MIT 6.006 Introduction to Algorithms (Spring 2020)", "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/pages/lecture-notes", "Lecture and recitation notes from Demaine, Ku and Solomon. Your theory backbone."],
  ["Jeff Erickson, Algorithms (free textbook)", "https://jeffe.cs.illinois.edu/teaching/algorithms/?", "Free PDF of a full algorithms textbook; read the recursion, backtracking and dynamic programming chapters."],
  ["Tech Interview Handbook: coding interview study plan", "https://www.techinterviewhandbook.org/coding-interview-study-plan/", "A week-by-week plan with the Grind 75 problem list, plus advice on how to run the interview itself."],
  ["Python docs: heapq", "https://docs.python.org/3/library/heapq.html", "The heap module you will use for top-k, running medians and order books; read the priority queue notes."]
 ],
 notebooks: [
  ["NeetCode 150", "https://neetcode.io/practice/practice/neetcode150", "150 problems in 18 pattern groups with free video solutions. Do them by pattern, then redo the ones you missed."],
  ["LeetCode Top Interview 150", "https://leetcode.com/studyplan/top-interview-150/", "LeetCode's own 150-problem study plan grouped by topic; use it as a second pass and for timed practice."],
  ["MIT 6.006 problem sets (Spring 2020)", "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/pages/assignments/", "Problem sets 0 to 8 with code templates and solutions; they build the complexity reasoning interviewers ask you to state."]
 ]
},
m21:{
 why: R`<p>Markets price the economy. Interest rates, inflation, growth, currencies and central-bank decisions move every asset class, and traders are expected to explain those moves in plain terms. Why does the rupee often weaken when the US Fed hikes? What does an inverted yield curve say? Why did a bond rally on a weak jobs number?</p><p>The most useful ideas are few. Central banks set short rates and guide expectations; the yield curve stores the market's forecast of those rates plus a premium. Interest rate parity links currencies to rate differentials, and its covered form is an arbitrage relation that, as the BIS has documented, has failed persistently since the 2008 crisis. Markets react to the surprise in a data release, not to its level.</p><p>Behavioural finance and information economics complete the picture: when prices are hard to beat, when they are not, and why the person on the other side of your trade might know more than you.</p>`,
 uses: [
  ["Rates and FX trading", R`Traders position for central-bank decisions and data releases, and price carry, forwards and the cross-currency basis.`],
  ["Global macro funds", R`Views on growth, inflation and policy across countries become trades in bonds, currencies, equity indices and commodities.`],
  ["Event-driven and news trading", R`Systematic desks measure how prices react to the surprise component of releases and policy statements.`],
  ["Risk and scenario analysis", R`Risk teams translate a rate shock or a currency move into P&amp;L across a portfolio, using these economic links.`],
  ["Bond auctions and new issues", R`Bond auctions and IPOs follow auction theory, and the winner's curse explains why bidders shade their bids.`]
 ],
 interview: R`<p>Trader interviews at banks, macro funds and many trading firms ask market-awareness questions: why the rupee or another emerging currency falls when the Fed raises rates, what an inverted yield curve signals, what covered interest parity says and why it can fail, how you would trade a surprise rate cut. Quant researcher roles ask less macro but may ask about market efficiency and adverse selection. The expected level is a clear causal chain in a few sentences, plus awareness of what markets are currently pricing.</p>`,
 books: [
  ["Macroeconomics (Olivier Blanchard, latest edition)", "The chapters on financial markets, expectations, the IS-LM-PC model and the open economy. Clear and policy-focused."],
  ["The Economics of Money, Banking and Financial Markets (Frederic Mishkin, latest edition)", "Interest rates, the term structure, central banks and monetary policy from a markets angle."],
  ["International Economics: Theory and Policy (Krugman, Obstfeld and Melitz, latest edition)", "The exchange rate chapters: interest parity, purchasing power parity and money in the open economy."],
  ["Misbehaving: The Making of Behavioral Economics (Richard Thaler, 2015)", "A readable tour of the behavioural evidence against perfectly rational markets."]
 ],
 links: [
  ["MIT 14.02 Principles of Macroeconomics (Spring 2023, Ricardo Caballero)", "https://ocw.mit.edu/courses/14-02-principles-of-macroeconomics-spring-2023", "Video lectures, problem sets and exams with solutions; a full first course in macro with a financial-markets slant."],
  ["Borio, McCauley, McGuire and Sushko, Covered interest parity lost (BIS Quarterly Review, 2016)", "https://www.bis.org/publ/qtrpdf/r_qt1609e.htm", "Why the cross-currency basis opened after the crisis and has not closed: hedging demand and limits to arbitrage."],
  ["Engstrom and Sharpe, (Don't Fear) The Yield Curve (Federal Reserve FEDS Notes, 2018)", "https://www.federalreserve.gov/econres/notes/feds-notes/dont-fear-the-yield-curve-20180628.htm", "Which yield spread actually predicts recessions, and why: a careful read on the inverted-curve signal."],
  ["RBI: Monetary Policy Statements and MPC resolutions", "https://www.rbi.org.in/Scripts/AnnualPolicy.aspx", "Dates, statements and minutes of every RBI policy meeting: the event list for your project."],
  ["FRED (Federal Reserve Bank of St. Louis)", "https://fred.stlouisfed.org/help/about/about-fred/what-is-fred", "Free economic and financial time series: yields, inflation, exchange rates and more, for charts and event studies."]
 ],
 notebooks: [
  ["pandas-datareader: Remote Data Access", "https://pandas-datareader.readthedocs.io/en/latest/remote_data.html", "Pull FRED series and Fama–French factors into pandas in one line; start the RBI event study here."],
  ["QuantEcon: A First Course in Quantitative Economics with Python", "https://intro.quantecon.org/intro.html", "Lectures with runnable code on inflation, money, price levels, business cycles and present values."]
 ]
}
};
