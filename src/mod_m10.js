const MOD_m10=[
{id:"fi1",n:1,title:"Bond maths: price, yield, duration and convexity",hours:4,
hook:"Fixed income is the largest market in the world, and every rates desk speaks in yields, durations and DV01s. Learn to price a bond from its cash flows, read its risk from one number, and see why a barbell beats a bullet when rates jump.",
goal:"Price a bond from its cash flows, solve for its yield, compute Macaulay and modified duration, DV01 and convexity, check the second-order price approximation, separate clean and dirty prices, and immunise a liability while seeing what duration matching misses.",
intu:R`<p><b>A bond is a list of cash flows.</b> A 10-year 6% bond paying twice a year pays 3 every six months and 103 at the end. Its price is each cash flow discounted at one rate, the <b>yield to maturity</b>. At a 7% yield the bond is worth 92.89, below 100 because its coupon is below the market rate. Going the other way, from price to yield, has no formula; bisection finds it in a few dozen halvings (Cell 1).</p>
<p><b>Duration is the bond's lever on rates.</b> Modified duration says how much the price moves, in percent, for a 1-point move in yield: 7.30 for this bond, so a 1 basis point rise costs about 0.0678 per 100 face, its <b>DV01</b>. Macaulay duration is the present-value-weighted average time of the cash flows, 7.56 years here, a little under the maturity because coupons arrive earlier.</p>
<p><b>Convexity is the curve in the price-yield line.</b> Duration is the tangent. The true price always sits above it: for a 200 bp fall duration predicts +13.57 and the bond gains +14.90; for a 200 bp rise it predicts −13.57 and the bond loses only −12.41. Adding half the convexity times the squared move gets within 0.1 of the truth for these moves. Convexity is valuable, so the market charges for it in lower yields.</p>
<p><b>Immunisation.</b> A pension fund owing 1 million in 10 years can hold 2-year and 30-year zeros with the same present value and duration. Parallel shifts then leave a surplus whichever way rates move, because the barbell has more convexity than the liability (Cell 2). But if short rates fall and long rates rise, the hedge loses 36,000 on a 100 bp twist. Duration only describes parallel moves; Lesson 3 adds slope.</p>
<p><b>Quoting conventions.</b> Between coupon dates a buyer pays the seller the accrued coupon. The <b>dirty</b> price includes it and drops by the coupon on each payment date; the <b>clean</b> price, the one on screens, removes it and drifts smoothly toward 100 (Cell 3).</p>`,
dia:R`<svg viewBox="0 0 360 220" role="img" aria-label="A convex price-yield curve falling from upper left to lower right, with a straight tangent line at the current yield. The curve lies above the tangent on both sides; the gap is labelled convexity." class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12" fill="currentColor">
<line x1="40" y1="190" x2="340" y2="190" stroke="currentColor" opacity=".5"/><line x1="40" y1="190" x2="40" y2="20" stroke="currentColor" opacity=".5"/>
<text x="340" y="208" text-anchor="end">yield</text><text x="46" y="26">price</text>
<path d="M50 30 C 120 95, 200 145, 330 175" fill="none" stroke="#0f766e" stroke-width="3"/>
<line x1="70" y1="38" x2="300" y2="187" stroke="#d97706" stroke-width="2" stroke-dasharray="6 4"/>
<circle cx="170" cy="117" r="5" fill="#d97706"/><text x="178" y="112">today</text>
<text x="230" y="150" font-size="11">tangent: duration</text>
<text x="74" y="74" font-size="11">curve above the tangent:</text><text x="74" y="88" font-size="11">convexity</text></g></svg>
<p class="small">Duration is the slope of the price-yield curve; convexity is how much it bends. A long bond position gains more when rates fall than it loses when they rise by the same amount.</p>`,
mathsL:R`<p><b>Price.</b> For cash flows \(c_i\) at times \(t_i\), yield \(y\) and \(m\) payments a year,</p>
<div class="math">$$P(y)=\sum_i\frac{c_i}{(1+y/m)^{m t_i}}.$$</div>
<p><b>Duration.</b> Macaulay \(D=\tfrac1P\sum_i t_i\,\mathrm{PV}_i\), modified \(D^*=\dfrac{D}{1+y/m}=-\dfrac1P\dfrac{dP}{dy}\), and \(\mathrm{DV01}=D^*P\times10^{-4}\). A zero-coupon bond's Macaulay duration is its maturity.</p>
<p><b>Convexity.</b> \(C=\dfrac1P\dfrac{d^2P}{dy^2}\). Taylor's theorem gives</p>
<div class="math">$$\frac{\Delta P}{P}\approx-D^*\Delta y+\tfrac12C(\Delta y)^2.$$</div>`,
mathsR:R`<p><b>Continuous compounding.</b> With \(P=\sum c_ie^{-yt_i}\), \(D=D^*=\sum t_iw_i\) and \(C=\sum t_i^2w_i\), where \(w_i=c_ie^{-yt_i}/P\). So convexity is the second moment of cash-flow timing: \(C=D^2+\mathrm{Var}_w(t)\). A barbell and a bullet with equal duration differ in the variance term, which is why the barbell has more convexity.</p>
<p><b>Immunisation (Redington).</b> Match present value and duration of assets and liabilities, and make asset convexity at least the liability's. Then for small parallel shifts the surplus \(S(y)\) has \(S=0\), \(S'=0\) and \(S''\ge0\), a local minimum at today's yield.</p>
<p><b>Accrued interest.</b> With coupon \(c\) per period and a fraction \(a\) of the period elapsed, accrued \(=ac\) and clean \(=\) dirty \(-\) accrued. Day-count rules (actual/actual, 30/360) decide how \(a\) is measured.</p>`,
sim:"fi_price",
simIntro:"The price-yield curve of a bond you choose (teal), with the duration line (amber) and the duration-plus-convexity curve (white, dashed) at today's 5% yield. Move the shift to see how far each approximation is from the true price.",
cells:{fi1a:["1. Price, yield, duration, convexity","A 10-year 6% bond: price at 7%, yield back by bisection, durations, DV01 and convexity by formula and by bumping, then duration and convexity approximations for shifts up to 200 bp."],
fi1b:["2. Immunising a liability","Match a 10-year liability with 2-year and 30-year zeros by value and duration, then shift the curve in parallel and twist it."],
fi1c:["3. Clean and dirty prices","Accrued interest through the life of a 5-year 8% bond, and the pull to par of discount, par and premium bonds."]},
logicL:R`<p><b>Rules of thumb.</b> Longer maturity, lower coupon and lower yield all mean higher duration. A zero has the most duration for its maturity. Convexity grows roughly with duration squared. Callable bonds and mortgages have <b>negative</b> convexity: when rates fall the borrower refinances and the price stops rising.</p>
<p><b>Quant link.</b> Rates desks hedge in DV01 buckets, risk systems report key-rate durations, and portfolio managers express views as duration and curve positions. Duration is also how equity people talk about long-dated cash flows: growth stocks behave like long-duration bonds.</p>`,
logicR:R`<p><b>Common slips.</b> Mixing annual and semi-annual compounding; quoting Macaulay duration where modified is meant; forgetting accrued interest when comparing prices; adding durations of positions without weighting by market value.</p>
<p><b>Practice.</b> Price a 5-year 5% annual bond at 4% by hand. Compute its duration. Estimate the price after a 50 bp rise with duration and with convexity, then reprice exactly. Build the barbell hedge in Cell 2 for a 15-year liability.</p>
<p><b>Interview angle.</b> Expect "what is duration?", "why is convexity good for the holder?", "what is the duration of a floating-rate note?" (about the time to the next reset) and "what is DV01 of a 10-year swap on 10 million?" (about notional × annuity × 1 bp).</p>`,
qs:[["What is the modified duration of a 10-year zero at 5% annual yield?","<b>10 / 1.05 ≈ 9.52.</b> Macaulay duration of a zero is its maturity; modified divides by (1 + y)."],
["Why does a bond's price fall more slowly than duration predicts when yields rise?","<b>Positive convexity: the price-yield curve bends upward, so the true price stays above the tangent line.</b>"],
["Two bonds have the same duration. Which gains more if yields move a lot?","<b>The one with more convexity</b>, usually the barbell with cash flows spread further from its average time."],
["What is the duration of a floating-rate note just after a reset?","<b>About the time to the next reset</b>, because at each reset its price returns to par."],
["What is DV01?","<b>The price change for a 1 bp fall in yield: modified duration × price × 0.0001.</b>"],
["Clean versus dirty price?","<b>Dirty includes accrued interest and is what you pay; clean excludes it and is what is quoted.</b>"],
["Why does duration matching fail to hedge a pension liability fully?","<b>It only protects against small parallel shifts; slope and curvature moves still create gains and losses.</b>"],
["What does negative convexity mean and where does it arise?","<b>The price rises less than duration predicts when rates fall, as in callable bonds and mortgage-backed securities</b>, because borrowers refinance."],
["A bond yields 6% and has duration 8. Rates rise 25 bp. Rough price change?","<b>About −2%</b> (−8 × 0.25%), slightly less after convexity."]],
vids:[["Bionic Turtle: Yield to maturity","https://www.youtube.com/watch?v=NV0S8pKvje8","Solving for a bond's yield to maturity from its price.",9,true]],
read:["<b>Tuckman and Serrat, Fixed Income Securities</b> (3rd edition): chapters 1 to 4 on prices, yields and duration.","<b>Fabozzi, Bond Markets, Analysis and Strategies</b>: chapters on duration, convexity and immunisation.","<b>Hull, Options, Futures, and Other Derivatives</b>: chapter 4 on interest rates."]},

{id:"fi2",n:2,title:"The yield curve: bootstrapping, forwards and interpolation",hours:4,
hook:"No single yield prices every bond. Desks build a curve of discount factors from market quotes, and every swap, cap and bond is priced off it. How you fill the gaps between quotes decides what your forward rates look like.",
goal:"Bootstrap discount factors and zero rates from par yields, compute forward rates, compare interpolation schemes by the forward curves they produce, and fit a Nelson-Siegel curve and read its level, slope and curvature.",
intu:R`<p><b>Discount factors are the curve.</b> D(T) is today's price of 1 paid at T. Everything else, zero rates, par yields and forwards, is a way of re-expressing D. A 2-year par bond with a 3.3% coupon priced at 100 satisfies 3.3 D(1) + 103.3 D(2) = 100; knowing D(1) from the 1-year bond gives D(2). Repeating this up the maturities is <b>bootstrapping</b>; Cell 1 builds ten discount factors and reprices every input bond to within 10⁻¹⁴.</p>
<p><b>Forwards are marginal rates.</b> The 1-year rate starting in 4 years, implied by D(4)/D(5), is the rate you could lock in today. On a rising curve, forward rates sit above zero rates, which sit above par yields: the forward from year 4 to 5 is 4.57% while the 5-year zero is 3.93% and the 5-year par yield 3.90%. Forwards are what swap and cap pricing actually use.</p>
<p><b>Between the quotes.</b> Markets quote a handful of maturities. Linear interpolation on zero rates looks harmless, but its forward curve has a sawtooth with 30 bp jumps at every quote (Cell 2). Linear on log discount factors gives piecewise flat forwards, a common desk choice. A cubic spline gives smooth forwards but can wiggle between quotes. The choice changes the price of anything paying between the quoted dates.</p>
<p><b>Parametric curves.</b> Nelson-Siegel describes the whole curve with three numbers and a decay rate: a long-run level, a short-end slope and a hump. Central banks publish curves this way. For a fixed decay rate it is ordinary least squares, so Cell 3 fits it by scanning the decay rate, recovering the true parameters from noisy quotes with a 3 bp fit error.</p>`,
dia:R`<svg viewBox="0 0 360 220" role="img" aria-label="Three upward curves on a chart of rate against maturity: par yields lowest, zero rates in the middle, and a forward curve above both, rising faster and flattening later." class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12" fill="currentColor">
<line x1="40" y1="190" x2="340" y2="190" stroke="currentColor" opacity=".5"/><line x1="40" y1="190" x2="40" y2="20" stroke="currentColor" opacity=".5"/>
<text x="340" y="208" text-anchor="end">maturity</text><text x="46" y="26">rate</text>
<path d="M50 160 C 110 120, 190 95, 330 85" fill="none" stroke="#0f766e" stroke-width="2.5"/>
<path d="M50 160 C 110 118, 190 92, 330 80" fill="none" stroke="#0f766e" stroke-width="2.5" stroke-dasharray="5 4"/>
<path d="M50 160 C 100 95, 170 60, 330 70" fill="none" stroke="#d97706" stroke-width="3"/>
<text x="250" y="105" font-size="11">par yields</text><text x="250" y="74" font-size="11">zero rates</text><text x="150" y="52" fill="#d97706">forwards</text></g></svg>
<p class="small">On a rising curve the forward rate is above the zero rate, which is above the par yield. The forward is the curve's marginal rate, like marginal cost above average cost.</p>`,
mathsL:R`<p><b>Bootstrapping.</b> For annual par yields \(s_n\),</p>
<div class="math">$$1=s_n\sum_{i=1}^nD_i+D_n\quad\Rightarrow\quad D_n=\frac{1-s_n\sum_{i&lt;n}D_i}{1+s_n}.$$</div>
<p><b>Zero and forward rates.</b> With continuous compounding \(D(T)=e^{-z(T)T}\), the forward from \(T_1\) to \(T_2\) is</p>
<div class="math">$$f(T_1,T_2)=\frac{z_2T_2-z_1T_1}{T_2-T_1},\qquad f(T)=\frac{d}{dT}\big(z(T)T\big)=z(T)+Tz'(T).$$</div>
<p>The instantaneous forward equals the zero rate plus maturity times the zero curve's slope, so forwards are above zeros exactly when the zero curve rises.</p>`,
mathsR:R`<p><b>Par yield.</b> The coupon that prices a bond at par: \(s_n=(1-D_n)/\sum_{i\le n}D_i\). It is a weighted average of the one-period forwards with weights \(D_i\).</p>
<p><b>Interpolation and forwards.</b> Linear zeros make \(z'\) jump at each knot, so \(f=z+Tz'\) jumps by \(T\Delta z'\), larger at long maturities. Linear \(\log D\) makes \(f\) constant between knots. A natural cubic spline has continuous second derivatives, so \(f\) is continuous and smooth.</p>
<p><b>Nelson-Siegel.</b></p>
<div class="math">$$z(T)=\beta_0+\beta_1\frac{1-e^{-T/\lambda}}{T/\lambda}+\beta_2\Big(\frac{1-e^{-T/\lambda}}{T/\lambda}-e^{-T/\lambda}\Big).$$</div>
<p>As \(T\to\infty\), \(z\to\beta_0\); as \(T\to0\), \(z\to\beta_0+\beta_1\). Svensson adds a second hump term for a better fit at long maturities.</p>`,
sim:"fi_curve",
simIntro:"A zero curve built from eight quoted maturities. Choose the interpolation method and steepen the curve; the white line is the zero curve and amber the instantaneous forward curve it implies. Watch the forwards jump with linear interpolation.",
cells:{fi2a:["1. Bootstrapping","Discount factors, zero rates and one-year forwards from ten annual par yields, with every input bond repriced to check."],
fi2b:["2. Interpolation and forwards","Linear on zeros, linear on log discount factors and a natural cubic spline written from scratch, compared by the forward curves they imply."],
fi2c:["3. Nelson-Siegel","Fit level, slope and curvature to noisy quotes by scanning the decay parameter and solving least squares at each value."]},
logicL:R`<p><b>What desks do.</b> Since 2008 desks build several curves: one for discounting (the overnight rate, SOFR in the US, €STR in Europe) and others for projecting floating rates. India's market uses MIBOR and government securities curves. The bootstrapping idea is the same; the instruments are deposits, futures and swaps instead of par bonds.</p>
<p><b>Quant link.</b> Curve construction sits under every rates price and risk number. Errors in interpolation show up as P&L on trades that pay between quoted dates, and as noisy forward curves that make models misbehave.</p>`,
logicR:R`<p><b>Common slips.</b> Bootstrapping with mismatched compounding conventions; interpolating par yields instead of zeros or discount factors; reading a fitted Nelson-Siegel curve as exact (it smooths away real kinks such as on-the-run bonds).</p>
<p><b>Practice.</b> Add an 11th par yield of 4.21% to Cell 1 and see the new forward. Replace the spline in Cell 2 with monotone convex interpolation (Hagan and West). Fit Svensson in Cell 3 with a second decay parameter.</p>
<p><b>Expectations versus term premium.</b> If investors were risk neutral, forwards would equal expected future short rates. In practice forwards include a term premium, so a rising curve partly reflects compensation for holding duration, which is why carry trades on the curve earn money on average (Lesson 3).</p>`,
qs:[["How do you bootstrap a discount curve from par bonds?","<b>Price the shortest bond to get D(1), then use each next bond's price with the known discount factors to solve for its final discount factor.</b>"],
["Why is the forward curve above the zero curve when the curve slopes up?","<b>Because f = z + T z′: the forward is the marginal rate, above the average when the average rises.</b>"],
["What goes wrong with linear interpolation of zero rates?","<b>The implied forward curve has jumps at every knot</b>, which distorts prices of instruments that depend on forwards."],
["What do Nelson-Siegel's parameters mean?","<b>β₀ is the long-run level, β₁ the short-end slope (short rate minus long rate), β₂ a hump, and λ where the hump sits.</b>"],
["What is a par yield?","<b>The coupon rate at which a bond prices at par</b>, a weighted average of forward rates."],
["The 1-year rate is 3% and the 2-year zero is 4%. What is the 1-year rate one year forward?","<b>About 5%:</b> (1.04)² / 1.03 − 1 ≈ 5.01%."],
["Why might forwards differ from expected future rates?","<b>Term premium: investors demand extra yield for holding longer bonds, so forwards are above expected rates on average.</b>"],
["Which rates are used for discounting since 2008?","<b>Overnight rates (OIS, now SOFR in the US)</b>, because collateralised trades earn the overnight rate."],
["What is the price of a zero-coupon bond paying 1 in 5 years at a 4% continuously compounded zero rate?","<b>e^(−0.2) ≈ 0.8187.</b>"]],
vids:[],
read:["<b>Tuckman and Serrat, Fixed Income Securities</b>: chapters 2 and 3 on discount factors, spot and forward rates.","<b>Hagan and West, Interpolation Methods for Curve Construction</b> (Applied Mathematical Finance, 2006).","<b>Nelson and Siegel, Parsimonious Modeling of Yield Curves</b> (Journal of Business, 1987)."]},

{id:"fi3",n:3,title:"Curve risk: PCA, hedging and carry",hours:3,
hook:"Ten maturities move together in three ways: the whole curve shifts, it steepens or flattens, and its middle bends. Find those three with PCA and you can hedge a portfolio with two bonds and measure what you earn just by holding them.",
goal:"Extract level, slope and curvature from yield changes with PCA, build a two-factor hedge and compare it with a DV01 hedge, and compute carry and roll-down along the curve.",
intu:R`<p><b>Three factors.</b> Daily yield changes across maturities are highly correlated. Principal components analysis (Module 4) finds the directions of largest variance. In Cell 1, simulated from level, slope and curvature factors, the first component explains 92% of the variance and is nearly flat across maturities (level); the second rises with maturity (slope, 6.7%); the third bends the middle (curvature, 0.7%). Litterman and Scheinkman (1991) found the same three shapes in US Treasury data, with level around 90%.</p>
<p><b>Hedging with factors.</b> A long 7-year bond can be hedged by selling 10-year bonds with the same DV01. That removes level risk, cutting daily P&L variability from 0.31 to 0.076, but leaves slope risk. Using two hedging bonds, 2-year and 10-year, chosen so the position has zero exposure to both level and slope, cuts it further to 0.044 (Cell 2). Each extra factor needs one extra hedge instrument.</p>
<p><b>Carry and roll-down.</b> Hold a 5-year zero for a year and suppose the curve does not move. You earn its yield, and your bond is now a 4-year bond, priced off the lower 4-year yield on a rising curve: a price gain called <b>roll-down</b>. In Cell 3 roll-down adds about 0.55% a year from 3 to 20 years, while at 30 years, where the curve slopes down, it is slightly negative. Carry is not a free lunch: it pays only if the curve does not move as the forwards predict.</p>`,
dia:R`<svg viewBox="0 0 360 220" role="img" aria-label="Three factor loadings plotted against maturity: a flat line for level, a rising line from negative to positive for slope, and a hump-shaped line for curvature." class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12" fill="currentColor">
<line x1="40" y1="110" x2="340" y2="110" stroke="currentColor" opacity=".4"/>
<text x="340" y="206" text-anchor="end">maturity</text>
<line x1="50" y1="70" x2="330" y2="72" stroke="#0f766e" stroke-width="3"/><text x="300" y="62" fill="#0f766e">level</text>
<path d="M50 150 L330 50" stroke="#d97706" stroke-width="3" fill="none"/><text x="290" y="45" fill="#d97706">slope</text>
<path d="M50 175 C 120 80, 200 80, 330 160" stroke="currentColor" stroke-width="2" fill="none" stroke-dasharray="6 4"/><text x="250" y="175">curvature</text>
<text x="48" y="200" font-size="11">Each line shows how much each maturity moves when one factor moves.</text></g></svg>
<p class="small">Level moves every maturity by the same amount, slope moves the ends in opposite directions, and curvature moves the middle against the ends.</p>`,
mathsL:R`<p><b>PCA.</b> Let \(\Delta y_t\in\mathbb R^m\) be daily yield changes with covariance \(\Sigma=V\Lambda V^\top\). The columns of \(V\) are the factor loadings and \(\Lambda\) their variances. The share explained by factor \(k\) is \(\lambda_k/\sum_j\lambda_j\).</p>
<p><b>Factor exposures.</b> A position with DV01s \(d\in\mathbb R^m\) (per bp at each maturity) has P&L \(\approx-d^\top\Delta y\) and exposure \(d^\top v_k\) to factor \(k\). Hedging \(K\) factors with \(K\) instruments means solving a \(K\times K\) linear system for the hedge weights so all exposures are zero.</p>`,
mathsR:R`<p><b>Residual risk.</b> After hedging the first \(K\) factors, the remaining variance is \(\sum_{k>K}\lambda_k(d^\top v_k)^2\) plus idiosyncratic noise. With level, slope and curvature explaining over 99%, a three-instrument hedge leaves little.</p>
<p><b>Carry and roll-down.</b> For a zero of maturity \(T\) held for \(\Delta t\) with an unchanged curve,</p>
<div class="math">$$\text{return}\approx z(T)\Delta t+\big(z(T)-z(T-\Delta t)\big)(T-\Delta t).$$</div>
<p>The first term is carry, the second roll-down. Holding the curve fixed is a forecast that forwards will <i>not</i> be realised. If forwards were unbiased forecasts, every bond's expected return would equal the short rate.</p>`,
sim:"fi_pca",
simIntro:"Simulated daily yield changes from level, slope and curvature factors with the volatilities you set. The left chart shows the loadings PCA recovers; the right shows the share of variance each component explains. Raise the noise to see the third factor disappear into it.",
cells:{fi3a:["1. PCA of yield changes","2,500 days of simulated changes across ten maturities, the variance each component explains, and the loadings of the first three."],
fi3b:["2. Hedging a 7-year bond","An unhedged position, a DV01 hedge with the 10-year, and a level-and-slope hedge with the 2-year and 10-year, compared by daily P&L variability."],
fi3c:["3. Carry and roll-down","The one-year return of zeros along the curve if nothing moves, split into yield and roll-down."]},
logicL:R`<p><b>Where this is used.</b> Relative-value desks trade curve shapes, such as 2s10s steepeners and butterflies (sell the 5-year, buy the 2-year and 10-year), and hedge out level with PCA weights. Risk systems report exposure by key-rate buckets, which are a finer version of the same idea.</p>
<p><b>Quant link.</b> PCA on yield changes is a standard first interview case study for rates roles, and the same method applies to volatility surfaces (Module 9) and equity factor models (Module 16).</p>`,
logicR:R`<p><b>Common slips.</b> Running PCA on yield levels instead of changes (levels are non-stationary); reading sign flips of eigenvectors as meaningful; assuming loadings are stable through regimes (they shift around zero-rate periods).</p>
<p><b>Practice.</b> Build a PCA-weighted 2s5s10s butterfly in Cell 2 that is neutral to level and slope. Download a public Treasury yield history and repeat Cell 1. Compute roll-down on the curve in Cell 3 for a 6-month horizon.</p>
<p><b>Further idea.</b> Factor premia: the slope of the curve forecasts bond excess returns (Cochrane and Piazzesi, 2005), which is the systematic version of the carry trade.</p>`,
qs:[["What are the first three principal components of yield curve changes?","<b>Level, slope and curvature</b>, explaining roughly 90%, 7% and 2% of variance in Treasury data."],
["Why hedge with two bonds rather than one?","<b>One bond can neutralise only one factor (usually level); a second removes slope risk too.</b>"],
["What is roll-down?","<b>The price gain from a bond's yield falling as it ages along an upward-sloping curve that does not move.</b>"],
["Is carry a forecast of return?","<b>Only if forward rates over-predict future rates</b>, i.e. there is a term premium. Under pure expectations every bond earns the short rate."],
["What is a 2s10s steepener?","<b>Buy the 2-year and sell the 10-year in DV01-neutral amounts</b>, profiting if the curve steepens."],
["Why run PCA on changes not levels?","<b>Levels are highly persistent and non-stationary; their covariance is dominated by trends.</b>"],
["What is a butterfly trade?","<b>A position in three maturities, such as short the 5-year and long the 2-year and 10-year, weighted to be neutral to level and slope</b>, betting on curvature."],
["How many instruments do you need to hedge K factors?","<b>K</b>, solving a K by K system for zero exposure to each factor."],
["What does a negative roll-down at the long end mean?","<b>The curve slopes down there</b>, so as the bond ages its yield rises and its price falls relative to carry."]],
vids:[],
read:["<b>Litterman and Scheinkman, Common Factors Affecting Bond Returns</b> (Journal of Fixed Income, 1991).","<b>Tuckman and Serrat, Fixed Income Securities</b>: chapters on key-rate and factor hedging.","<b>Ilmanen, Expected Returns</b> (2011): chapters on bond term premia and carry."]},

{id:"fi4",n:4,title:"Short-rate models: Vasicek and CIR",hours:4,
hook:"To price anything whose payoff depends on future rates, you need a model of how rates move. Short-rate models start from one random rate and produce a whole yield curve, with closed-form bond prices you can check by simulation.",
goal:"Simulate Vasicek and CIR exactly or with a stable scheme, derive and check closed-form bond prices, understand mean reversion, negative rates and the Feller condition, and fit Vasicek to a market curve.",
intu:R`<p><b>One rate drives everything.</b> The short rate r is the interest earned over the next instant. A zero-coupon bond is worth the expected value of exp(−∫r dt) under the pricing measure (Module 7). Model r, and every bond price, and so the whole curve, follows.</p>
<p><b>Vasicek.</b> r is pulled toward a long-run level θ at speed κ, with normal shocks of size σ. A shock fades with half-life ln 2/κ, 2.3 years for κ = 0.3. The model is Gaussian, so bond prices have a closed form, and Cell 1 matches it with 40,000 simulated paths to within the Monte Carlo error at 1, 5 and 10 years. The catch: rates can go negative. With θ = 5% and σ = 1% that is rare, about 0.01% in the long run, but with today's lower levels it is not.</p>
<p><b>CIR.</b> Making the shock size grow with √r stops rates going below zero: as r approaches zero, the shocks vanish and the pull toward θ wins. If 2κθ ≥ σ² (the Feller condition) r never reaches zero. When the condition fails, paths hit zero often (3% of steps in Cell 2), and simple simulation schemes must be patched, which introduces bias. CIR also has closed-form bond prices.</p>
<p><b>Curve shapes.</b> With r below θ the model curve rises; above θ it falls; volatility bends the long end down because of convexity. Fitting Vasicek's four numbers to a market curve gets close but not exact (Cell 3). Hull-White lets θ vary with time so the model matches today's curve exactly, and is the standard starting point for pricing Bermudan swaptions and callable bonds.</p>`,
dia:R`<svg viewBox="0 0 360 220" role="img" aria-label="Several short-rate paths starting at 2 percent and drifting up toward a dashed long-run level at 5 percent, with a widening but bounded band around it." class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12" fill="currentColor">
<line x1="40" y1="190" x2="340" y2="190" stroke="currentColor" opacity=".5"/><text x="340" y="208" text-anchor="end">time</text><text x="46" y="26">short rate</text>
<line x1="40" y1="80" x2="340" y2="80" stroke="#d97706" stroke-width="2" stroke-dasharray="6 4"/><text x="300" y="72" fill="#d97706">θ</text>
<path d="M45 150 L80 132 L110 128 L140 110 L170 104 L200 92 L230 88 L260 96 L290 78 L330 84" fill="none" stroke="#0f766e" stroke-width="2"/>
<path d="M45 150 L80 145 L110 120 L140 125 L170 98 L200 70 L230 76 L260 64 L290 72 L330 60" fill="none" stroke="#0f766e" stroke-width="2" opacity=".6"/>
<path d="M45 150 L80 140 L110 142 L140 130 L170 120 L200 112 L230 100 L260 106 L290 96 L330 102" fill="none" stroke="#0f766e" stroke-width="2" opacity=".35"/>
<text x="48" y="166" font-size="11">r₀</text><text x="120" y="206" font-size="11">pulled toward θ at speed κ</text></g></svg>
<p class="small">Mean reversion: rates wander but are pulled back toward a long-run level, so long-dated forward rates settle down instead of drifting without limit.</p>`,
mathsL:R`<p><b>Vasicek.</b> \(dr=\kappa(\theta-r)\,dt+\sigma\,dW\). Exactly,</p>
<div class="math">$$r_{t+\Delta}=\theta+(r_t-\theta)e^{-\kappa\Delta}+\sigma\sqrt{\tfrac{1-e^{-2\kappa\Delta}}{2\kappa}}\,Z.$$</div>
<p>Stationary distribution \(N(\theta,\sigma^2/2\kappa)\). Bond price \(P(t,T)=e^{A(\tau)-B(\tau)r_t}\) with \(\tau=T-t\),</p>
<div class="math">$$B=\frac{1-e^{-\kappa\tau}}{\kappa},\quad A=\Big(\theta-\frac{\sigma^2}{2\kappa^2}\Big)(B-\tau)-\frac{\sigma^2B^2}{4\kappa}.$$</div>
<p>Yields are affine in \(r\): \(y(\tau)=(B r-A)/\tau\).</p>`,
mathsR:R`<p><b>CIR.</b> \(dr=\kappa(\theta-r)dt+\sigma\sqrt r\,dW\). With \(\gamma=\sqrt{\kappa^2+2\sigma^2}\),</p>
<div class="math">$$B=\frac{2(e^{\gamma\tau}-1)}{(\gamma+\kappa)(e^{\gamma\tau}-1)+2\gamma},\quad A=\Big(\frac{2\gamma e^{(\kappa+\gamma)\tau/2}}{(\gamma+\kappa)(e^{\gamma\tau}-1)+2\gamma}\Big)^{2\kappa\theta/\sigma^2},$$</div>
<p>and \(P=Ae^{-Br}\). The transition law is a scaled non-central chi-squared, so exact simulation is possible; full-truncation Euler, \(r^+=\max(r,0)\) in drift and diffusion, is the common simple scheme.</p>
<p><b>Feller.</b> If \(2\kappa\theta\ge\sigma^2\), zero is unattainable. <b>Why bonds come out affine:</b> both models have drift and squared volatility linear in \(r\), so the pricing PDE \(P_t+\mu P_r+\tfrac12 s^2P_{rr}-rP=0\) is solved by \(e^{A-Br}\), turning it into ordinary differential equations for \(A\) and \(B\).</p>`,
sim:"fi_shortrate",
simIntro:"Short-rate paths under Vasicek or CIR. Set the reversion speed and volatility; the long-run level is 5% and the start 2%. Left: twenty paths over ten years. Right: the model's yield curve today, with the share of paths that go below zero.",
cells:{fi4a:["1. Vasicek","Exact simulation of 40,000 paths, Monte Carlo bond prices against the closed form at 1, 5 and 10 years, the half-life and the chance of negative rates."],
fi4b:["2. CIR and the Feller condition","Full-truncation Euler against the closed form, once with Feller holding and once failing, and how often rates touch zero."],
fi4c:["3. Fitting Vasicek to a curve","A grid search over speed and volatility with least squares for the starting rate and long-run level, then the curve shapes the model can and cannot make."]},
logicL:R`<p><b>Choosing a model.</b> Vasicek and Hull-White: simple, Gaussian, closed forms, allow negative rates (useful since 2014 in Europe and Japan). CIR: positive rates, closed forms, harder to fit. Black-Karasinski: lognormal short rate, positive, no closed form. Market models (LMM, Lesson 5's Black formula generalised) model forwards directly and fit caps and swaptions better.</p>
<p><b>Quant link.</b> Short-rate models price callable bonds, Bermudan swaptions and mortgages, generate rate scenarios for ALM and stress tests, and appear as Ornstein-Uhlenbeck processes in pairs trading (Module 6) and volatility (Module 9).</p>`,
logicR:R`<p><b>Common slips.</b> Simulating with plain Euler when the exact step is available; confusing the real-world drift with the risk-neutral one; fitting κ and σ to historical rates and then expecting them to price options (option prices need implied, not historical, volatility).</p>
<p><b>Practice.</b> Add Hull-White's θ(t) to fit the curve in Cell 3 exactly. Price a 1-year call on a 5-year zero under Vasicek by Monte Carlo and compare with Jamshidian's closed form. Estimate Vasicek parameters from a simulated path by regressing r(t+Δ) on r(t).</p>
<p><b>Interview angle.</b> "Write down Vasicek and its bond price", "why can Vasicek rates go negative?", "what is the Feller condition?" and "how would you simulate CIR?" are standard rates-quant questions.</p>`,
qs:[["Write down the Vasicek model and say what each parameter does.","<b>dr = κ(θ − r)dt + σ dW: θ is the long-run level, κ the speed of reversion, σ the volatility.</b>"],
["What is the half-life of a shock in Vasicek?","<b>ln 2 / κ.</b>"],
["Why can Vasicek rates go negative and CIR rates not?","<b>Vasicek shocks are normal with constant size; CIR shocks scale with √r and vanish at zero.</b>"],
["What is the Feller condition?","<b>2κθ ≥ σ², under which a CIR rate never reaches zero.</b>"],
["What does affine term structure mean?","<b>Yields are linear in the short rate: y(τ) = (B(τ) r − A(τ))/τ</b>, which follows when drift and variance are linear in r."],
["How do you price a zero-coupon bond by Monte Carlo in a short-rate model?","<b>Simulate r under the risk-neutral measure, integrate it along each path, and average exp(−∫r dt).</b>"],
["What does Hull-White add to Vasicek?","<b>A time-dependent θ(t) chosen so the model fits today's yield curve exactly.</b>"],
["How do you simulate Vasicek without discretisation error?","<b>Use the exact Gaussian transition: r(t+Δ) = θ + (r(t) − θ)e^(−κΔ) + noise with variance σ²(1 − e^(−2κΔ))/(2κ).</b>"],
["Why does volatility pull long yields down in these models?","<b>Convexity: bond prices are convex in rates, so randomness raises expected prices and lowers yields, more at long maturities.</b>"]],
vids:[],
read:["<b>Brigo and Mercurio, Interest Rate Models: Theory and Practice</b>: chapters 3 and 4 on short-rate models.","<b>Shreve, Stochastic Calculus for Finance II</b>: chapter 6 on affine term structure models.","<b>Glasserman, Monte Carlo Methods in Financial Engineering</b>: section 3.4 on simulating square-root diffusions."]},

{id:"fi5",n:5,title:"Swaps, caps and the futures convexity adjustment",hours:3,
hook:"Interest rate swaps are the most traded derivative in the world. Price one from the discount curve in two lines, then price caps with Black's formula and see why a futures rate is not a forward rate.",
goal:"Compute par swap rates and annuities, value a swap after the curve moves and estimate its DV01, price caps and floors with Black's formula and invert for implied volatility, and measure the futures-forward convexity adjustment by simulation.",
intu:R`<p><b>A swap is two bonds.</b> In a payer swap you pay a fixed rate and receive a floating rate on a notional. The floating leg is worth par minus the final discount factor, because a floating-rate note resets to par. The fixed leg is the fixed rate times the <b>annuity</b>, the sum of discount factors. Setting them equal gives the par swap rate: (1 − D(T)) / annuity, 4.24% for 10 years on Cell 1's curve. A payer swap is short a bond, so it gains when rates rise: 83,000 per 10 bp on 10 million notional, close to the rule of thumb notional × annuity × 1 bp = 8,089 per bp.</p>
<p><b>Caps are calls on rates.</b> A caplet pays max(L − K, 0) on a floating rate L set at a future date. Treating each forward rate as lognormal gives Black's formula, the Black-Scholes formula applied to a forward rate and discounted. A cap is a strip of caplets; Cell 2 prices 5-year caps across strikes and backs out the single flat volatility that matches a market price. Cap minus floor equals a swap, the rates version of put-call parity.</p>
<p><b>Futures are not forwards.</b> Interest rate futures settle daily. When rates rise, the short futures holder gains and reinvests at higher rates; when they fall, losses are financed cheaply. That asymmetry makes the futures rate higher than the forward rate. In a simple model the gap is about σ²t₁t₂/2: about 1 bp for a 1-year contract with 1.2% rate volatility, but 75 bp at ten years (Cell 3). Curve builders adjust futures quotes before using them as forwards.</p>`,
dia:R`<svg viewBox="0 0 360 220" role="img" aria-label="A timeline of payment dates. Above the line, arrows labelled fixed go out at each date; below, arrows labelled floating come in. The fixed leg equals the fixed rate times the annuity; the floating leg equals one minus the final discount factor." class="dia">
<g font-family="Red Hat Text,sans-serif" font-size="12" fill="currentColor">
<defs><marker id="fi5a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke"/></marker></defs>
<line x1="30" y1="110" x2="340" y2="110" stroke="currentColor" opacity=".6"/>
<g stroke="#d97706" stroke-width="2" marker-end="url(#fi5a)"><line x1="90" y1="105" x2="90" y2="60"/><line x1="150" y1="105" x2="150" y2="60"/><line x1="210" y1="105" x2="210" y2="60"/><line x1="270" y1="105" x2="270" y2="60"/><line x1="330" y1="105" x2="330" y2="60"/></g>
<g stroke="#0f766e" stroke-width="2" marker-end="url(#fi5a)"><line x1="90" y1="160" x2="90" y2="116"/><line x1="150" y1="150" x2="150" y2="116"/><line x1="210" y1="168" x2="210" y2="116"/><line x1="270" y1="155" x2="270" y2="116"/><line x1="330" y1="172" x2="330" y2="116"/></g>
<text x="30" y="50" fill="#d97706">pay fixed K at each date: K × annuity</text>
<text x="30" y="196" fill="#0f766e">receive floating: worth 1 − D(T)</text></g></svg>
<p class="small">A payer swap: fixed payments out, floating payments in. The par rate sets the two legs equal.</p>`,
mathsL:R`<p><b>Swap.</b> With accrual fractions \(\tau_i\) and annuity \(A=\sum_i\tau_iD(T_i)\),</p>
<div class="math">$$S=\frac{D(T_0)-D(T_n)}{A},\qquad V_{\text{payer}}=N\big[(D(T_0)-D(T_n))-KA\big]=N(S-K)A.$$</div>
<p>DV01 \(\approx NA\times10^{-4}\).</p>
<p><b>Black's caplet.</b> For a caplet on the forward \(F\) for \([T_{i-1},T_i]\), strike \(K\), volatility \(\sigma\),</p>
<div class="math">$$c=D(T_i)\,\tau\,\big[F\Phi(d_1)-K\Phi(d_2)\big],\quad d_{1,2}=\frac{\ln(F/K)\pm\tfrac12\sigma^2T_{i-1}}{\sigma\sqrt{T_{i-1}}}.$$</div>`,
mathsR:R`<p><b>Why Black works.</b> Under the \(T_i\)-forward measure, with \(D(t,T_i)\) as numéraire, the forward rate \(F\) is a martingale. Assuming it is lognormal gives the formula above exactly (Module 7's change of numéraire). Swaptions use the annuity as numéraire and the swap rate as the martingale.</p>
<p><b>Parity.</b> caplet − floorlet \(=D(T_i)\tau(F-K)\), so cap − floor \(=\) payer swap (excluding the first, already fixed period).</p>
<p><b>Convexity adjustment.</b> In the Ho-Lee model \(dr=\theta\,dt+\sigma\,dW\), the futures rate for a deposit from \(t_1\) to \(t_2\) exceeds the forward rate by about</p>
<div class="math">$$\text{futures}-\text{forward}\approx\tfrac12\sigma^2t_1t_2.$$</div>
<p>The futures rate is the plain expectation of the future rate; the forward is its expectation under the \(t_2\)-forward measure, which tilts toward low-rate paths.</p>`,
sim:"fi_cap",
simIntro:"A 5-year cap on 100 notional priced with Black's formula on a rising forward curve. Set the flat volatility and the steepness of the curve. Left: cap and floor prices across strikes. Right: the price of each caplet at the strike you pick.",
cells:{fi5a:["1. Swaps","Par swap rates and annuities from a zero curve, the value of a 10-year payer swap after parallel moves, and its DV01."],
fi5b:["2. Caps and Black's formula","5-year caps across strikes, flat implied volatility by bisection, and the floor from cap-floor parity."],
fi5c:["3. Futures versus forwards","Monte Carlo under Ho-Lee for contracts from 1 to 10 years: futures rate, forward rate, their gap and the σ²t₁t₂/2 approximation."]},
logicL:R`<p><b>Market practice.</b> Swaps are quoted as par rates, caps and swaptions as implied volatilities, nowadays often normal (basis point) volatilities rather than lognormal, because rates near zero made lognormal volatilities explode. The SABR model fits the volatility smile across strikes.</p>
<p><b>Quant link.</b> Rates quants build curves, calibrate models to caps and swaptions, and compute XVA. Rates traders hedge swap books in DV01 and vega buckets. India's OIS market on MIBOR follows the same maths.</p>`,
logicR:R`<p><b>Common slips.</b> Including the first, already fixed caplet in a cap's price; mixing lognormal and normal vol quotes; ignoring the convexity adjustment when building a curve from long-dated futures; confusing payer and receiver swaps.</p>
<p><b>Practice.</b> Price a 5-year into 5-year payer swaption with Black's formula and the annuity numéraire. Switch Cell 2 to Bachelier (normal) caplets. Repeat Cell 3 with mean reversion (Hull-White) and see the adjustment shrink.</p>
<p><b>Interview angle.</b> "How do you price a swap?", "what is a cap?", "why does a futures rate exceed the forward?" and "what is the DV01 of a 10-year swap?" are common in rates and macro interviews.</p>`,
qs:[["How do you price a vanilla interest rate swap?","<b>Floating leg = D(T₀) − D(Tₙ); fixed leg = K × annuity; the par rate sets them equal: S = (D(T₀) − D(Tₙ)) / annuity.</b>"],
["Does a payer swap gain or lose when rates rise?","<b>It gains</b>: it pays a fixed rate and receives a floating rate that rises. It is like being short a bond."],
["What is a caplet and how is it priced?","<b>A call on a future floating rate, priced with Black's formula on the forward rate, discounted to the payment date.</b>"],
["What is cap-floor parity?","<b>Cap − floor = payer swap at the same strike</b> (over the same periods)."],
["Why is a futures rate higher than the forward rate?","<b>Daily settlement: gains are reinvested when rates are high and losses financed when they are low</b>, so the futures holder demands a higher rate."],
["What is the approximate size of the convexity adjustment?","<b>About σ²t₁t₂/2 in the Ho-Lee model</b>: small for short contracts, large at long maturities."],
["What is the DV01 of a 10-year swap on 10 million notional with an annuity of 8?","<b>About 8,000 per bp</b> (10m × 8 × 0.0001)."],
["Why are rates volatilities often quoted as normal rather than lognormal?","<b>Near zero rates, lognormal vols blow up and negative rates are impossible; normal vols stay well behaved.</b>"],
["What numéraire makes the swap rate a martingale?","<b>The annuity</b>, which leads to Black's formula for swaptions."]],
vids:[["Bionic Turtle: Convexity adjustment for Eurodollar futures","https://www.youtube.com/watch?v=okfWmK_eC2M","Why futures rates and forward rates differ.",5,true]],
read:["<b>Hull, Options, Futures, and Other Derivatives</b>: chapters 7 (swaps), 29 (caps and swaptions) and 6 (convexity adjustment).","<b>Brigo and Mercurio, Interest Rate Models</b>: chapter 1 on market formulas.","<b>Andersen and Piterbarg, Interest Rate Modeling</b>, volume 1, for the practitioner's view."]}
];
