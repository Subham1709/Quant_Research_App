/* ---------- Module 8: Numerical methods ---------- */

/* Helpers, prefixed m8 to stay out of other modules' way */
function m8Phi(x){const a=Math.abs(x),e=Math.exp(-a*a/2);let c;   /* Hart's algorithm (West 2005), double precision */
 if(a<7.07106781186547){const n=((((((0.0352624965998911*a+0.700383064443688)*a+6.37396220353165)*a+33.912866078383)*a+112.079291497871)*a+221.213596169931)*a+220.206867912376);
  const d=(((((((0.0883883476483184*a+1.75566716318264)*a+16.064177579207)*a+86.7807322029461)*a+296.564248779674)*a+637.333633378831)*a+793.826512519948)*a+440.413735824752);c=e*n/d}
 else if(a<37)c=e/(a+1/(a+2/(a+3/(a+4/(a+0.65)))))/2.506628274631;else c=0;
 return x>0?1-c:c}
function m8call(S,K,T,r,s){if(T<=0||s<=0)return Math.max(S-K*Math.exp(-r*Math.max(T,0)),0);const q=s*Math.sqrt(T),d=(Math.log(S/K)+(r+s*s/2)*T)/q;return S*m8Phi(d)-K*Math.exp(-r*T)*m8Phi(d-q)}
function m8put(S,K,T,r,s){return m8call(S,K,T,r,s)-S+K*Math.exp(-r*T)}
function m8gamma(S,K,T,r,s){const q=s*Math.sqrt(T),d=(Math.log(S/K)+(r+s*s/2)*T)/q;return phi(d)/(S*q)}
function m8rad(i,b){let f=1,x=0;while(i>0){f/=b;x+=f*(i%b);i=Math.floor(i/b)}return x}
const m8pw=t=>{const v=10**t;return v>=1?fmt(v):v>=0.01?(+v.toPrecision(1)).toString():v.toExponential(0)};
function m8slope(xs,ys){const n=xs.length,mx=mean(xs),my=mean(ys);let a=0,b=0;for(let i=0;i<n;i++){a+=(xs[i]-mx)*(ys[i]-my);b+=(xs[i]-mx)**2}return a/b}
/* tridiagonal solve: a[i]x[i-1]+b[i]x[i]+c[i]x[i+1]=d[i], i=0..n-1 (Thomas) */
function m8thomas(a,b,c,d,x){const n=d.length,cp=new Float64Array(n),dp=new Float64Array(n);cp[0]=c[0]/b[0];dp[0]=d[0]/b[0];
 for(let i=1;i<n;i++){const m=b[i]-a[i]*cp[i-1];cp[i]=c[i]/m;dp[i]=(d[i]-a[i]*dp[i-1])/m}
 x[n-1]=dp[n-1];for(let i=n-2;i>=0;i--)x[i]=dp[i]-cp[i]*x[i+1];return x}
/* small dense solve with partial pivoting */
function m8solve(A,b){const n=b.length,M=A.map((r,i)=>r.concat([b[i]]));
 for(let k=0;k<n;k++){let p=k;for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[p][k]))p=i;[M[k],M[p]]=[M[p],M[k]];
  for(let i=k+1;i<n;i++){const f=M[i][k]/M[k][k];for(let j=k;j<=n;j++)M[i][j]-=f*M[k][j]}}
 const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let j=i+1;j<n;j++)s-=M[i][j]*x[j];x[i]=s/M[i][i]}return x}

/* Lesson nm1: Monte Carlo error against paths, with and without variance reduction */
SIMS.nm_vr={html:()=>panel(slider("nm_v_k","Strike K (spot ₹100)",80,200,5,130)+seg("nm_v_m","Variance reduction",[["anti","Antithetic"],["cv","Control: S_T"],["is","Importance sampling"]],"is")+redraw),
init(root){const st={nm_v_m:"is",seed:3};return wire(root,c=>{
 const K=c.get("nm_v_k"),S0=100,r=0.05,s=0.2,T=1,n=20000,v=s*Math.sqrt(T),dr=(r-s*s/2)*T,df=Math.exp(-r*T),m=st.nm_v_m;c.set("nm_v_k","₹"+K);
 const nz=gauss(rngF(st.seed)),z=new Float64Array(n);for(let i=0;i<n;i++)z[i]=nz();
 const pay=x=>df*Math.max(S0*Math.exp(dr+v*x)-K,0);
 const C=m8call(S0,K,T,r,s),q=v,d1=(Math.log(S0/K)+(r+s*s/2)*T)/q;
 const EY2=S0*S0*Math.exp((2*r+s*s)*T)*m8Phi(d1+q)-2*K*S0*Math.exp(r*T)*m8Phi(d1)+K*K*m8Phi(d1-q),varT=Math.max(df*df*EY2-C*C,0);
 const Y=new Float64Array(n);for(let i=0;i<n;i++)Y[i]=pay(z[i]);
 let W,per=1,name;  /* W: one sample per unit of 'per' evaluations */
 if(m==="anti"){name="Antithetic pairs";per=2;W=new Float64Array(n/2);for(let j=0;j<n/2;j++)W[j]=(Y[j]+pay(-z[j]))/2}
 else if(m==="cv"){name="Control variate S_T";const X=new Float64Array(n);let sx=0,sy=0;for(let i=0;i<n;i++){X[i]=df*S0*Math.exp(dr+v*z[i])-S0;sx+=X[i];sy+=Y[i]}
  const mx=sx/n,my=sy/n;let cxy=0,cxx=0;for(let i=0;i<n;i++){cxy+=(X[i]-mx)*(Y[i]-my);cxx+=(X[i]-mx)**2}const be=cxy/cxx;W=new Float64Array(n);for(let i=0;i<n;i++)W[i]=Y[i]-be*X[i]}
 else{const mu=Math.max(0,(Math.log(K/S0)-dr)/v);name="Importance sampling, shift "+f1(mu,2);W=new Float64Array(n);for(let i=0;i<n;i++){const x=z[i]+mu;W[i]=pay(x)*Math.exp(-mu*x+mu*mu/2)}}
 const run=(A,k)=>{const cps=[];let s1=0,s2=0,j=0;for(let c2=0;c2<60;c2++){const ne=Math.round(100*Math.pow(200,c2/59)),mm=Math.floor(ne/k);while(j<mm){s1+=A[j];s2+=A[j]*A[j];j++}
  const mu=s1/mm,va=Math.max(s2/mm-mu*mu,0)*mm/(mm-1);cps.push([Math.log10(ne),mu,Math.sqrt(va/mm)])}return cps};
 const P=run(Y,1),Mt=run(W,per),last=a=>a[a.length-1];
 const sdP=Math.sqrt(varT),y0=Math.max(C-3*sdP/Math.sqrt(300),C<0.05?-C:-Infinity),y1=C+3*sdP/Math.sqrt(300);
 const xr=[2,Math.log10(n)],xt=[2,3,4],xf=t=>fmt(10**t);
 chart(c.svg(0),{L:50,xr,yr:[y0,y1],lines:[{p:[[2,C],[xr[1],C]],c:"#ffffff",w:1.5},
  {p:P.map(a=>[a[0],a[1]+2*a[2]]),c:"#f6c768",w:1,dash:1,o:.7},{p:P.map(a=>[a[0],a[1]-2*a[2]]),c:"#f6c768",w:1,dash:1,o:.7},
  {p:Mt.map(a=>[a[0],a[1]+2*a[2]]),c:"#9cc9c4",w:1,dash:1,o:.8},{p:Mt.map(a=>[a[0],a[1]-2*a[2]]),c:"#9cc9c4",w:1,dash:1,o:.8},
  {p:P.map(a=>[a[0],a[1]]),c:"#f6c768",w:2.2},{p:Mt.map(a=>[a[0],a[1]]),c:"#9cc9c4",w:2.4}],
  yt:ticks(y0,y1,4),yf:t=>"₹"+fmt(t),xt,xf,xlab:"paths (log scale)",title:"Running estimate ± 2 SE: plain amber, reduced teal"});
 const lg=a=>a.filter(p=>p[2]>0).map(p=>[p[0],Math.log10(p[2])]),Lp=lg(P),Lm=lg(Mt),th=P.map(a=>[a[0],Math.log10(sdP/Math.sqrt(10**a[0]))]);
 const ys=[...Lp,...Lm,...th].map(p=>p[1]).filter(isFinite),lo=Math.min(...ys)-0.1,hi=Math.max(...ys)+0.1;
 chart(c.svg(1),{L:50,xr,yr:[lo,hi],lines:[{p:th,c:"#ffffff",w:1.5,dash:1},{p:Lp,c:"#f6c768",w:2.2},{p:Lm,c:"#9cc9c4",w:2.4}],yt:ticks(lo,hi,4),yf:t=>"₹"+m8pw(t),xt,xf,xlab:"paths (log scale)",title:"Standard error, log scales: slope −½ for both"});
 const vP=last(P)[2]**2*n,vM=last(Mt)[2]**2*n,vrf=vP/vM,need=sd=>Math.ceil((1.96*sd/(0.01*C))**2);
 c.stats(stat("Black–Scholes price","₹"+(C<0.1?C.toPrecision(4):f1(C,4)),"what both estimates aim at",1)
  +stat("Plain Monte Carlo, 20,000 paths","₹"+(C<0.1?last(P)[1].toPrecision(4):f1(last(P)[1],4)),"SE ₹"+last(P)[2].toPrecision(2)+"; theory ₹"+(sdP/Math.sqrt(n)).toPrecision(2))
  +stat(name,"₹"+(C<0.1?last(Mt)[1].toPrecision(4):f1(last(Mt)[1],4)),"SE ₹"+last(Mt)[2].toPrecision(2)+", off by "+f1((last(Mt)[1]-C)/last(Mt)[2],1)+" SE")
  +stat("Variance reduction",isFinite(vrf)?f1(vrf,1)+"×":"no hits","per path, at equal cost")
  +stat("Paths for ±1% (95%)",isFinite(vrf)?fmt(need(Math.sqrt(vM))):"–","plain needs "+fmt(need(sdP))));
 c.note(m==="anti"?"Pairing Z with −Z helps by 1/(1+ρ): about 2× for a call near the money, little for deep out-of-the-money strikes where one of each pair pays nothing."
  :m==="cv"?"Subtracting β(S_T − its known mean) removes the part of the payoff that moves with the stock: a big gain in the money, almost none far out of the money."
  :"Shifting the draws to the strike makes every path count and reweights by the likelihood ratio: the further out of the money, the bigger the gain.");
},st)}};

/* Lesson nm2: Halton points against random points */
let m8H=null;
function m8halton(){if(m8H)return m8H;const N=8192,B=[2,3,5,7,11];m8H=B.map(b=>{const a=new Float64Array(N);for(let i=0;i<N;i++)a[i]=m8rad(i+1,b);return a});return m8H}
function m8disc(xs,ys){const G=32,n=xs.length,cnt=new Float64Array((G+1)*(G+1));
 for(let i=0;i<n;i++){const a=Math.min(G-1,Math.floor(xs[i]*G)),b=Math.min(G-1,Math.floor(ys[i]*G));cnt[(a+1)*(G+1)+b+1]++}
 for(let a=1;a<=G;a++)for(let b=1;b<=G;b++)cnt[a*(G+1)+b]+=cnt[(a-1)*(G+1)+b]+cnt[a*(G+1)+b-1]-cnt[(a-1)*(G+1)+b-1];
 let D=0;for(let a=1;a<=G;a++)for(let b=1;b<=G;b++)D=Math.max(D,Math.abs(cnt[a*(G+1)+b]/n-a*b/(G*G)));return D}
function m8corr(x,y){const mx=mean(x),my=mean(y);let a=0,b=0,c=0;for(let i=0;i<x.length;i++){a+=(x[i]-mx)*(y[i]-my);b+=(x[i]-mx)**2;c+=(y[i]-my)**2}return a/Math.sqrt(b*c)}
SIMS.nm_qmc={html:()=>panel(slider("nm_q_n","Points shown",16,1024,16,256)+seg("nm_q_s","Point set",[["rand","Pseudo-random"],["h23","Halton, bases 2 and 3"],["h4753","Halton, bases 47 and 53"]],"h23")+redraw),
init(root){const st={nm_q_s:"h23",seed:5};return wire(root,c=>{
 const n=c.get("nm_q_n"),set=st.nm_q_s;c.set("nm_q_n",String(n));const H=m8halton();
 const R0=rngF(st.seed*7919),rx=[],ry=[];for(let i=0;i<n;i++){rx.push(R0());ry.push(R0())}
 let xs,ys;if(set==="rand"){xs=rx;ys=ry}else if(set==="h23"){xs=Array.from(H[0].subarray(0,n));ys=Array.from(H[1].subarray(0,n))}else{xs=[];ys=[];for(let i=1;i<=n;i++){xs.push(m8rad(i,47));ys.push(m8rad(i,53))}}
 chart(c.svg(0),{L:34,xr:[0,1],yr:[0,1],dots:xs.map((x,i)=>[x,ys[i],"#f6c768",n>500?1.6:2.4,.9]),yt:[0,0.5,1],xt:[0,0.5,1],title:{rand:"Pseudo-random: clumps and gaps",h23:"Halton (2, 3): evenly spread",h4753:"Halton (47, 53): lines until n is large"}[set]});
 /* 5-dimensional test integral: product of (1 + (u_j - 1/2)), exact value 1, variance (13/12)^5 - 1; cached per draw */
 const N=8192,R=6,ks=[4,5,6,7,8,9,10,11,12,13],varf=Math.pow(13/12,5)-1;
 if(!st.cache||st.cache.seed!==st.seed){const er=ks.map(()=>0),eh=ks.map(()=>0);
  for(let rep=0;rep<R;rep++){const g=rngF(st.seed*131+rep),sh=[g(),g(),g(),g(),g()];let sr=0,shs=0,k=0;
   for(let i=0;i<N;i++){let fr=1,fh=1;for(let j=0;j<5;j++){fr*=0.5+g();let u=H[j][i]+sh[j];if(u>=1)u-=1;fh*=0.5+u}sr+=fr;shs+=fh;
    if(i+1===1<<ks[k]){er[k]+=(sr/(i+1)-1)**2;eh[k]+=(shs/(i+1)-1)**2;k++}}}
  st.cache={seed:st.seed,er,eh}}
 const er=st.cache.er,eh=st.cache.eh;
 const lx=ks.map(k=>k*Math.log10(2)),Lr=er.map(e=>Math.log10(Math.sqrt(e/R))),Lh=eh.map(e=>Math.log10(Math.sqrt(e/R)));
 const thr=lx.map(x=>[x,Math.log10(Math.sqrt(varf/10**x))]),ref=lx.map(x=>[x,Lh[2]-(x-lx[2])]);
 const all=[...Lr,...Lh,...thr.map(p=>p[1]),...ref.map(p=>p[1])],lo=Math.min(...all)-0.1,hi=Math.max(...all)+0.1;
 chart(c.svg(1),{L:46,xr:[lx[0],lx[lx.length-1]],yr:[lo,hi],lines:[{p:thr,c:"#ffffff",w:1.5,dash:1},{p:ref,c:"#ff9e7a",w:1.5,dash:1},{p:lx.map((x,i)=>[x,Lr[i]]),c:"#f6c768",w:2.2},{p:lx.map((x,i)=>[x,Lh[i]]),c:"#9cc9c4",w:2.4}],
  yt:ticks(lo,hi,4),yf:m8pw,xt:[Math.log10(16),Math.log10(128),Math.log10(1024),Math.log10(8192)],xf:t=>fmt(Math.round(10**t)),xlab:"points (log scale)",title:"5-D integral, RMS error: random amber, Halton teal"});
 const sr=m8slope(lx.slice(2),Lr.slice(2)),sh2=m8slope(lx.slice(2),Lh.slice(2)),eR=10**Lr[Lr.length-1],eH=10**Lh[Lh.length-1];
 c.stats(stat("Discrepancy, boxes on a 32 × 32 grid",f1(m8disc(xs,ys),4),"random points, same n: "+f1(m8disc(rx,ry),4),1)
  +stat("Correlation of x and y",f1(m8corr(xs,ys),3),"independent: 0 ± "+f1(1/Math.sqrt(n),3))
  +stat("Error slope, random",f1(sr,2),"theory −0.5")
  +stat("Error slope, Halton",f1(sh2,2),"−1 in the limit, less a log factor per dimension")
  +stat("Error at 8,192 points",eH.toExponential(1),"random "+eR.toExponential(1)+" (theory "+Math.sqrt(varf/N).toExponential(1)+"): Halton "+f1(eR/eH,0)+"× smaller"));
 c.note(set==="h4753"?"Large prime bases start in lockstep: the first 47 points lie on a line. Use small bases, scrambling, or Sobol points, and drop the first points.":"Right: 6 random sets against 6 randomly shifted Halton sets. The white dashed line is σ/√n; the coral one has slope −1.");
},st)}};

/* Lesson nm3: finite-difference schemes for a European put */
function m8grid(sch,N,s,T){const K=100,M=150,dS=2,r=0.05,dt=T/N;let V=new Float64Array(M+1),W=new Float64Array(M+1);
 for(let i=0;i<=M;i++)V[i]=Math.max(K-i*dS,0)+(i>0&&i<M?(i%2?1e-12:-1e-12):0);
 const al=new Float64Array(M+1),be=new Float64Array(M+1),ga=new Float64Array(M+1);for(let i=1;i<M;i++){al[i]=0.5*(s*s*i*i-r*i);be[i]=-(s*s*i*i+r);ga[i]=0.5*(s*s*i*i+r*i)}
 const n=M-1,a=new Float64Array(n),b=new Float64Array(n),cc=new Float64Array(n),d=new Float64Array(n),x=new Float64Array(n),cp=new Float64Array(n),dp=new Float64Array(n);let tau=0,big=0;
 const step=(th,h)=>{const tn=tau+h;
  if(th===0){for(let i=1;i<M;i++)W[i]=V[i]+h*(al[i]*V[i-1]+be[i]*V[i]+ga[i]*V[i+1])}
  else{for(let i=1;i<M;i++){const j=i-1;a[j]=-th*h*al[i];b[j]=1-th*h*be[i];cc[j]=-th*h*ga[i];d[j]=V[i]+(1-th)*h*(al[i]*V[i-1]+be[i]*V[i]+ga[i]*V[i+1])}
   d[0]+=th*h*al[1]*K*Math.exp(-r*tn);cp[0]=cc[0]/b[0];dp[0]=d[0]/b[0];for(let j=1;j<n;j++){const q=b[j]-a[j]*cp[j-1];cp[j]=cc[j]/q;dp[j]=(d[j]-a[j]*dp[j-1])/q}x[n-1]=dp[n-1];for(let j=n-2;j>=0;j--)x[j]=dp[j]-cp[j]*x[j+1];for(let i=1;i<M;i++)W[i]=x[i-1]}
  W[0]=K*Math.exp(-r*tn);W[M]=0;const t=V;V=W;W=t;tau=tn};
 let k=0;if(sch==="rann"){for(let j=0;j<4&&k<N;j++){step(1,dt/2);if(j%2)k++}}
 const th={exp:0,imp:1,cn:0.5,rann:0.5}[sch];
 for(;k<N;k++){step(th,dt);if(th===0&&k%50===49){let m=0;for(let i=0;i<=M;i++)m=Math.max(m,Math.abs(V[i]));if(!(m<1e100))break}}
 for(let i=0;i<=M;i++){const v=Math.abs(V[i]);big=Math.max(big,v===v?v:Infinity)}return{V,dS,M,big,dt,lim:1/(s*s*M*M+r)}}
SIMS.nm_fd={html:()=>panel(seg("nm_f_s","Scheme",[["exp","Explicit"],["imp","Implicit"],["cn","Crank–Nicolson"],["rann","CN + Rannacher start"]],"cn")+slider("nm_f_n","Time steps N (log scale)",0.5,4,0.02,1)+slider("nm_f_v","Volatility σ",10,60,1,20)),
init(root){const st={nm_f_s:"cn"};return wire(root,c=>{
 const N=Math.round(10**c.get("nm_f_n")),s=c.get("nm_f_v")/100,T=1,K=100,r=0.05,sch=st.nm_f_s;c.set("nm_f_n",fmt(N));c.set("nm_f_v",Math.round(s*100)+"%");
 const G=m8grid(sch,N,s,T),V=G.V,dS=G.dS,ok=G.big<200;
 const pts=[],bsP=[],gm=[],bsG=[];let emax=0,gmax=0;
 for(let i=1;i<G.M;i++){const S=i*dS;if(S>=40&&S<=160){pts.push([S,V[i]]);bsP.push([S,m8put(S,K,T,r,s)])}
  if(S>=50&&S<=150)emax=Math.max(emax,Math.abs(V[i]-m8put(S,K,T,r,s)));
  if(S>=60&&S<=140){const gg=(V[i+1]-2*V[i]+V[i-1])/(dS*dS),gb=m8gamma(S,K,T,r,s);gm.push([S,gg]);bsG.push([S,gb]);if(S>=80&&S<=120)gmax=Math.max(gmax,Math.abs(gg-gb))}}
 chart(c.svg(0),{L:44,xr:[40,160],yr:[-2,62],lines:[{p:bsP,c:"#ffffff",w:1.5},{p:pts,c:"#f6c768",w:2.4}],marks:[{x:K,c:"#9cc9c4",t:"K",end:1}],yt:[0,20,40,60],yf:t=>"₹"+t,xt:[40,70,100,130,160],xf:t=>"₹"+t,xlab:"spot",title:"Put today: grid amber, Black–Scholes white"});
 const g0=m8gamma(K,K,T,r,s),glo=-0.6*g0,ghi=1.8*g0;
 chart(c.svg(1),{L:50,xr:[60,140],yr:[glo,ghi],lines:[{p:[[60,0],[140,0]],c:"#ffffff",w:1,dash:1,o:.5},{p:bsG,c:"#ffffff",w:1.5},{p:gm,c:"#f6c768",w:2.4}],yt:ticks(glo,ghi,4),yf:t=>f1(t,3),xt:[60,80,100,120,140],xf:t=>"₹"+t,xlab:"spot",title:"Gamma from the grid (amber) and the formula"});
 const i0=Math.round(K/dS),p0=V[i0],bs0=m8put(K,K,T,r,s),gg=(V[i0+1]-2*V[i0]+V[i0-1])/(dS*dS),rat=G.dt/G.lim;
 c.stats(stat("Put at S = ₹100",ok&&isFinite(p0)?"₹"+f1(p0,4):"blew up","Black–Scholes ₹"+f1(bs0,4),1)
  +stat("Largest error, S from 50 to 150",ok?"₹"+emax.toExponential(1):"–","N = "+fmt(N)+", Δτ = "+G.dt.toPrecision(2))
  +stat("Δτ against the explicit limit",f1(rat,2)+"×","explicit needs N ≥ "+fmt(Math.ceil(T/G.lim))+" here")
  +stat("Largest gamma error, S from 80 to 120",ok?gmax.toExponential(1):"–","gamma at the strike: grid "+(ok?f1(gg,4):"–")+", formula "+f1(g0,4))
  +stat("Largest |V| on the grid",G.big<1e6?fmt(G.big):G.big<1e100?G.big.toExponential(1):"over 1e100","a put is never worth more than ₹100"));
 c.note(sch==="exp"?(!ok?"Past the stability limit the 1e-12 sawtooth in the start values is amplified every step until it swamps the price.":rat>1?"Just past the positivity limit some weights are negative, but the scheme is still stable; take fewer steps and it blows up.":"Below the limit the explicit scheme is stable and monotone; its error falls like Δτ + ΔS².")
  :sch==="cn"?"Crank–Nicolson is second order, but with large steps it barely damps the kink at the strike: gamma oscillates there.":sch==="imp"?"Implicit is stable for any step and damps the kink, but it is only first order in time.":"Four implicit half-steps first smooth the kink; Crank–Nicolson then keeps second-order accuracy with clean gamma.");
},st)}};

/* Lesson nm4: American put on a grid with the exercise constraint (Brennan–Schwartz) */
function m8amer(K,r,s,T,amer){const M=400,Smax=4*K,dS=Smax/M,N=200,dt=T/N,V=new Float64Array(M+1),g=new Float64Array(M+1);
 for(let i=0;i<=M;i++){g[i]=Math.max(K-i*dS,0);V[i]=g[i]}
 const al=new Float64Array(M+1),be=new Float64Array(M+1),ga=new Float64Array(M+1);for(let i=1;i<M;i++){al[i]=0.5*(s*s*i*i-r*i);be[i]=-(s*s*i*i+r);ga[i]=0.5*(s*s*i*i+r*i)}
 const bp=new Float64Array(M+1),dp=new Float64Array(M+1),bnd=[[0,K]];let tau=0;
 const step=(th,h)=>{const tn=tau+h,V0=amer?K:K*Math.exp(-r*tn),d=new Float64Array(M+1);
  for(let i=1;i<M;i++)d[i]=V[i]+(1-th)*h*(al[i]*V[i-1]+be[i]*V[i]+ga[i]*V[i+1]);
  /* eliminate from the top down, substitute from the bottom up, projecting onto V >= payoff (Brennan–Schwartz) */
  bp[M-1]=1-th*h*be[M-1];dp[M-1]=d[M-1];
  for(let i=M-2;i>=1;i--){const ci=-th*h*ga[i],f=ci/bp[i+1];bp[i]=1-th*h*be[i]-f*(-th*h*al[i+1]);dp[i]=d[i]-f*dp[i+1]}
  V[0]=V0;for(let i=1;i<M;i++){let x=(dp[i]-(-th*h*al[i])*V[i-1])/bp[i];if(amer&&x<g[i])x=g[i];V[i]=x}V[M]=0;tau=tn;
  if(amer){let j=0;for(let i=1;i<M;i++)if(g[i]>0&&V[i]-g[i]<1e-10)j=i;bnd.push([tau,j*dS])}};
 for(let j=0;j<4;j++)step(1,dt/2);for(let k=2;k<N;k++)step(0.5,dt);return{V,dS,bnd}}
function m8tree(S,K,r,s,T,N){const dt=T/N,u=Math.exp(s*Math.sqrt(dt)),p=(Math.exp(r*dt)-1/u)/(u-1/u),df=Math.exp(-r*dt),V=new Float64Array(N+1);
 for(let j=0;j<=N;j++)V[j]=Math.max(K-S*Math.pow(u,2*j-N),0);
 const u2=u*u;for(let n=N-1;n>=0;n--){let x=S*Math.pow(u,-n);for(let j=0;j<=n;j++){V[j]=Math.max(K-x,df*(p*V[j+1]+(1-p)*V[j]));x*=u2}}return V[0]}
SIMS.nm_amer={html:()=>panel(slider("nm_a_r","Interest rate r",0,15,0.5,6)+slider("nm_a_s","Volatility σ",10,60,1,20)+slider("nm_a_t","Time to expiry (years)",0.25,3,0.25,1)),
init(root){const st={};return wire(root,c=>{
 const r=c.get("nm_a_r")/100,s=c.get("nm_a_s")/100,T=c.get("nm_a_t"),K=40,S0=36;c.set("nm_a_r",f1(r*100,1)+"%");c.set("nm_a_s",Math.round(s*100)+"%");c.set("nm_a_t",f1(T,2)+" yr");
 const A=m8amer(K,r,s,T,true),E=m8amer(K,r,s,T,false),dS=A.dS,i0=Math.round(S0/dS);
 const pa=[],pe=[],pg=[];for(let i=0;i<A.V.length;i++){const S=i*dS;if(S>=20&&S<=60){pa.push([S,A.V[i]]);pe.push([S,E.V[i]]);pg.push([S,Math.max(K-S,0)])}}
 const Sst=r>0?A.bnd[A.bnd.length-1][1]:0,perp=r>0?2*r*K/(2*r+s*s):0;
 chart(c.svg(0),{L:40,xr:[20,60],yr:[0,21],lines:[{p:pg,c:"#ffffff",w:1.5,dash:1},{p:pe,c:"#9cc9c4",w:2},{p:pa,c:"#f6c768",w:2.6}],marks:Sst>0?[{x:Sst,c:"#ff9e7a",t:"S* today"}]:[],yt:[0,5,10,15,20],yf:t=>"₹"+t,xt:[20,30,40,50,60],xf:t=>"₹"+t,xlab:"spot",title:"American amber, European teal, payoff white"});
 const bn=r>0?A.bnd.filter((p,i)=>i===0||p[1]>0):[[0,K]],ylo=Math.max(0,Math.min(perp||K,...bn.map(p=>p[1]))*0.9),yhi=K*1.03;
 chart(c.svg(1),{L:40,xr:[0,T],yr:[ylo,yhi],lines:(perp>ylo?[{p:[[0,perp],[T,perp]],c:"#ffffff",w:1.5,dash:1}]:[]).concat([{p:bn,c:"#f6c768",w:2.6}]),yt:ticks(ylo,yhi,4),yf:t=>"₹"+fmt(t),xt:[0,T/2,T],xf:t=>f1(t,2),xlab:"time to expiry (years)",title:"Exercise boundary S*(τ); perpetual level white"});
 const tr=m8tree(S0,K,r,s,T,500),bsE=m8put(S0,K,T,r,s);
 c.stats(stat("American put at S = ₹36","₹"+f1(A.V[i0],4),"binomial tree, 500 steps: ₹"+f1(tr,4),1)
  +stat("European put","₹"+f1(E.V[i0],4),"Black–Scholes ₹"+f1(bsE,4))
  +stat("Early-exercise premium","₹"+f1(A.V[i0]-E.V[i0],4),r>0?"interest on the strike pays for it":"zero when r = 0")
  +stat("Boundary today S*",Sst>0?"₹"+f1(Sst,1):"none",r>0?"perpetual limit 2rK/(2r+σ²) = ₹"+f1(perp,2):"never exercise early"));
 c.note(r>0?"Grid: 400 spot steps of ₹0.40, 200 time steps, Crank–Nicolson after four implicit half-steps, and V ≥ payoff enforced in one Brennan–Schwartz sweep a step. The boundary starts at K and falls towards the perpetual level.":"With r = 0 there is no interest to earn on the strike, so early exercise never pays and the American put equals the European.");
},st)}};

/* Lesson nm5: fitting a smile, regularisation and the implied density */
SIMS.nm_cal={html:()=>panel(slider("nm_c_a","Roughness penalty log₁₀ α",-7,1,0.25,-4)+slider("nm_c_e","Quote noise (bp of vol)",0,100,5,40)+redraw),
init(root){const st={seed:4};return wire(root,c=>{
 const la=c.get("nm_c_a"),al=10**la,eb=c.get("nm_c_e"),S=100,T=0.25,deg=8,P=deg+1;c.set("nm_c_a",f1(la,2));c.set("nm_c_e",eb+" bp");
 const kt=K=>Math.log(K/S),tru=K=>{const k=kt(K);return 0.2-0.25*k+0.6*k*k};
 const Ks=Array.from({length:25},(_,i)=>70+2.5*i),km=Math.max(...Ks.map(K=>Math.abs(kt(K)))),xx=K=>kt(K)/km;
 const nz=gauss(rngF(st.seed)),q=Ks.map(K=>tru(K)+eb*1e-4*nz());
 const A=Ks.map(K=>{const x=xx(K);return Array.from({length:P},(_,j)=>x**j)}),m=Ks.length;
 const Rm=(j,l)=>j<2||l<2||(j+l)%2?0:j*(j-1)*l*(l-1)*2/(j+l-3);
 const NtN=Array.from({length:P},(_,j)=>Array.from({length:P},(_,l)=>{let s=0;for(let i=0;i<m;i++)s+=A[i][j]*A[i][l];return s}));
 const Nm=NtN.map((row,j)=>row.map((v,l)=>v+al*m*Rm(j,l)+(j===l?1e-12:0))),rhs=Array.from({length:P},(_,j)=>{let s=0;for(let i=0;i<m;i++)s+=A[i][j]*q[i];return s});
 const cf=m8solve(Nm,rhs),fit=K=>{const x=xx(K);let s=0,p=1;for(let j=0;j<P;j++){s+=cf[j]*p;p*=x}return s};
 let dof=0;for(let l=0;l<P;l++){const col=m8solve(Nm,NtN.map(r=>r[l]));dof+=col[l]}
 const res=Ks.map((K,i)=>fit(K)-q[i]),rmse=Math.sqrt(mean(res.map(e=>e*e))),err=Math.sqrt(mean(Ks.map(K=>(fit(K)-tru(K))**2)));
 const fine=Array.from({length:121},(_,i)=>70+i*0.5);
 chart(c.svg(0),{L:40,xr:[68,132],yr:[12,40],dots:Ks.map((K,i)=>[K,100*q[i],"#f6c768",3,.95]),lines:[{p:fine.map(K=>[K,100*tru(K)]),c:"#ffffff",w:1.5},{p:fine.map(K=>[K,100*fit(K)]),c:"#9cc9c4",w:2.4}],yt:[15,20,25,30,35,40],yf:t=>t+"%",xt:[70,85,100,115,130],xf:t=>"₹"+t,xlab:"strike",title:"Quotes amber, fitted smile teal, true smile white"});
 const h=0.5,dens=f=>fine.map(K=>{const c0=m8call(S,K,T,0,f(K)),cu=m8call(S,K+h,T,0,f(K+h)),cd=m8call(S,K-h,T,0,f(K-h));return[K,(cu-2*c0+cd)/(h*h)]});
 const dF=dens(fit),dT=dens(tru),mn=Math.min(...dF.map(p=>p[1])),top=Math.max(...dT.map(p=>p[1]))*1.6,lo=Math.min(-0.25*top/1.6,mn*1.05);
 let mass=0,massT=0;for(let i=0;i<dF.length-1;i++){mass+=0.5*(dF[i][1]+dF[i+1][1])*h;massT+=0.5*(dT[i][1]+dT[i+1][1])*h}
 chart(c.svg(1),{L:46,xr:[70,130],yr:[lo,top],lines:[{p:[[70,0],[130,0]],c:"#ffffff",w:1,dash:1,o:.6},{p:dT,c:"#ffffff",w:1.5},{p:dF,c:"#9cc9c4",w:2.4}],yt:ticks(lo,top,4),yf:t=>f1(t,3),xt:[70,85,100,115,130],xf:t=>"₹"+t,xlab:"price at expiry",title:"Implied density ∂²C/∂K²: fitted teal, true white"});
 c.stats(stat("Fit RMSE",f1(rmse*1e4,1)+" bp","noise "+eb+" bp; an honest fit leaves about "+f1(eb*Math.sqrt(Math.max(0,1-dof/m)),1))
  +stat("Effective parameters",f1(dof,1),"of 9 coefficients (trace of the hat matrix)")
  +stat("Error against the true smile",f1(err*1e4,1)+" bp","bias when α is large, variance when small",1)
  +stat("Lowest density on 70–130",mn.toExponential(1),mn<0?"negative: a butterfly arbitrage":"no butterfly arbitrage")
  +stat("Mass on 70–130",f1(mass,3),"true smile: "+f1(massT,3)));
 c.note("A degree-8 polynomial in log-strike, fitted by least squares plus α times its squared second derivative: Tikhonov regularisation, ridge regression with a smoothness prior.");
},st)}};
