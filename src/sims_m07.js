/* ---------- Module 7: Black–Scholes and the Greeks ---------- */

/* Black–Scholes helpers (no dividends unless stated), prefixed m7 to stay out of other modules' way */
function m7d1(S,K,T,r,s){return(Math.log(S/K)+(r+s*s/2)*T)/(s*Math.sqrt(T))}
function m7call(S,K,T,r,s){if(T<=0||s<=0)return Math.max(S-K*Math.exp(-r*Math.max(T,0)),0);const d=m7d1(S,K,T,r,s);return S*Phi(d)-K*Math.exp(-r*T)*Phi(d-s*Math.sqrt(T))}
function m7put(S,K,T,r,s){return m7call(S,K,T,r,s)-S+K*Math.exp(-r*T)}
function m7greeks(S,K,T,r,s){const q=Math.sqrt(T),d=m7d1(S,K,T,r,s),d2=d-s*q,nd=phi(d),df=Math.exp(-r*T);
 return{price:S*Phi(d)-K*df*Phi(d2),delta:Phi(d),gamma:nd/(S*s*q),vega:S*nd*q,theta:-S*nd*s/(2*q)-r*K*df*Phi(d2),d1:d,d2}}
/* down-and-in call, continuous barrier H below spot and at or below strike, no dividends (reflection principle) */
function m7di(S,K,H,T,r,s){if(S<=H)return m7call(S,K,T,r,s);const q=s*Math.sqrt(T),lam=(r+s*s/2)/(s*s),y=Math.log(H*H/(S*K))/q+lam*q;
 return S*Math.pow(H/S,2*lam)*Phi(y)-K*Math.exp(-r*T)*Math.pow(H/S,2*lam-2)*Phi(y-q)}
function m7hit(S,H,T,r,s){if(S<=H)return 1;const nu=r-s*s/2,b=Math.log(H/S),q=s*Math.sqrt(T);return Phi((b-nu*T)/q)+Math.exp(2*nu*b/(s*s))*Phi((b+nu*T)/q)}

/* Lesson bs1: risk-neutral paths, the formula, and what N(d1) and N(d2) mean */
SIMS.bs_mc={html:()=>panel(slider("bs_m_k","Strike K (spot is ₹100)",60,150,1,105)+slider("bs_m_s","Volatility σ",5,80,1,25)+slider("bs_m_t","Time to expiry",0.1,3,0.05,0.5)+slider("bs_m_r","Interest rate r",0,10,0.5,5)+seg("bs_m_w","Simulate under",[["q","Risk-neutral (drift r)"],["p","Real world (drift 15%)"]],"q")+redraw),
init(root){const st={bs_m_w:"q",seed:4};return wire(root,c=>{
 const K=c.get("bs_m_k"),s=c.get("bs_m_s")/100,T=c.get("bs_m_t"),r=c.get("bs_m_r")/100,S=100,mu=st.bs_m_w==="q"?r:0.15;
 c.set("bs_m_k","₹"+K);c.set("bs_m_s",Math.round(s*100)+"%");c.set("bs_m_t",f1(T,2)+" yr");c.set("bs_m_r",f1(r*100,1)+"%");
 const nz=gauss(rngF(st.seed)),M=20000,ST=new Float64Array(M),dr=(mu-s*s/2)*T,v=s*Math.sqrt(T),df=Math.exp(-r*T);
 let pc=0,pp=0,itm=0,sh=0,sm=0;
 for(let i=0;i<M;i+=2){const z=nz();for(const e of[z,-z]){const x=S*Math.exp(dr+v*e);ST[i+(e===z?0:1)]=x;pc+=Math.max(x-K,0);pp+=Math.max(K-x,0);if(x>K){itm++;sh+=x}sm+=x}}
 const C=m7call(S,K,T,r,s),d=m7d1(S,K,T,r,s),d2=d-v,mcC=df*pc/M,mcP=df*pp/M;
 const steps=60,dt=T/steps,paths=[];for(let p=0;p<30;p++){let x=S;const pts=[[0,S]];for(let k=1;k<=steps;k++){x*=Math.exp((mu-s*s/2)*dt+s*Math.sqrt(dt)*nz());pts.push([k*dt,x])}paths.push(pts)}
 const all=paths.flat().map(q=>q[1]),lo=Math.min(...all,K)*0.95,hi=Math.max(...all,K)*1.05;
 chart(c.svg(0),{xr:[0,T],yr:[lo,hi],lines:paths.map(p=>({p,c:p[steps][1]>K?"#ff5c97":"#9fb4ea",w:1.3,o:.75})).concat([{p:[[0,K],[T,K]],c:"#ffffff",w:1.5,dash:1}]),yt:ticks(lo,hi,4),yf:t=>"₹"+Math.round(t),xt:[0,T],xf:t=>t?f1(T,2)+" yr":"today",title:"30 paths: amber end above the strike (dashed)"});
 const so=Float64Array.from(ST).sort(),a=so[Math.floor(M*.003)],b=so[Math.floor(M*.99)],bars=histBars(Array.from(ST),a,b,45,true);
 const dens=Array.from({length:120},(_,i)=>{const x=a+(b-a)*i/119,z=(Math.log(x/S)-dr)/v;return[x,phi(z)/(x*v)]});
 chart(c.svg(1),{L:12,xr:[a,b],yr:[0,Math.max(...bars.map(q=>q.y),...dens.map(q=>q[1]))*1.12],bars:bars.map(q=>({...q,c:q.a>=K?"#ff5c97":"#6f8fe0"})),lines:[{p:dens,c:"#ffffff",w:2}],marks:[{x:K,c:"#ffffff",t:"K",end:1}],xt:[a,K,b].filter((t,i,A)=>i!==1||(t-a>(b-a)*.12&&b-t>(b-a)*.12)),xf:t=>"₹"+Math.round(t),xlab:"price at expiry",title:"Where S_T lands, lognormal density in white"});
 const q=st.bs_m_w==="q";
 c.stats(stat("Call price, Monte Carlo","₹"+f1(mcC,3),(q?"formula ₹":"formula still says ₹")+f1(C,3),1)+stat("Share ending above K",pct(itm/M),"N(d2) = "+pct(Phi(d2))+(q?"":" under Q only"))+stat("Share-weighted chance above K",pct(sh/sm),"N(d1) = delta = "+pct(Phi(d)))+stat("Put–call parity, simulated","₹"+f1(mcC-mcP,3),"S − Ke^(−rT) = ₹"+f1(S-K*df,3)));
 c.note(q?"10,000 antithetic pairs. Under the risk-neutral measure the discounted average payoff is the Black–Scholes price, and the fraction of paths finishing in the money is N(d2).":"With the real 15% drift more paths finish in the money and the discounted average payoff overshoots. The price doesn't change: the hedge removes the drift.");
},st)}};

/* Lesson bs2: Greeks against spot and against time to expiry */
SIMS.bs_greeks={html:()=>panel(seg("bs_g_k","Show",[["price","Price"],["delta","Delta"],["gamma","Gamma"],["vega","Vega"],["theta","Theta"]],"gamma")+slider("bs_g_t","Days to expiry",1,365,1,60)+slider("bs_g_v","Implied volatility σ",5,100,1,25)+slider("bs_g_r","Interest rate r",0,10,0.5,0)),
init(root){const st={bs_g_k:"gamma"};return wire(root,c=>{
 const days=c.get("bs_g_t"),T=days/365,s=c.get("bs_g_v")/100,r=c.get("bs_g_r")/100,K=100,g=st.bs_g_k;
 c.set("bs_g_t",days+(days===1?" day":" days"));c.set("bs_g_v",Math.round(s*100)+"%");c.set("bs_g_r",f1(r*100,1)+"%");
 const val=(S,t)=>{const G=m7greeks(S,K,t,r,s);return g==="vega"?G.vega/100:g==="theta"?G.theta/365:G[g]};
 const unit={price:"₹",delta:"",gamma:"per ₹1",vega:"₹ per vol point",theta:"₹ per day"}[g];
 const Ts=[[Math.min(T*4,2),"#6f8fe0",1.6],[T,"#ff5c97",2.6],[Math.max(T/4,0.5/365),"#ffffff",1.6]];
 const xs=Array.from({length:161},(_,i)=>50+i*100/160);
 const L1=Ts.map(([t,col,w])=>({p:xs.map(x=>[x,val(x,t)]),c:col,w}));
 if(g==="price")L1.unshift({p:xs.map(x=>[x,Math.max(x-K,0)]),c:"#7d8fbf",w:1.2,dash:1});
 const ys=L1.flatMap(l=>l.p.map(q=>q[1])),y0=Math.min(0,...ys),y1=Math.max(...ys,1e-6)*1.05;
 chart(c.svg(0),{L:50,xr:[50,150],yr:[y0,y1],lines:L1,yt:ticks(y0,y1,4),xt:[50,75,100,125,150],xf:t=>"₹"+t,xlab:"spot",title:g[0].toUpperCase()+g.slice(1)+" vs spot: 4T teal, T amber, T/4 white"});
 const ts=Array.from({length:120},(_,i)=>(i+0.5)/120),sp=[[90,"#6f8fe0"],[100,"#ff5c97"],[110,"#ffffff"]];
 const L2=sp.map(([S,col])=>({p:ts.map(t=>[t*365,val(S,t)]),c:col,w:S===100?2.6:1.6}));
 const z=L2.flatMap(l=>l.p.map(q=>q[1])),srt=z.slice().sort((a,b)=>a-b),lo2=Math.min(0,srt[Math.floor(z.length*.01)]),hi2=Math.max(srt[Math.floor(z.length*.99)],1e-6)*1.08;
 chart(c.svg(1),{L:50,xr:[0,365],yr:[lo2,hi2],lines:L2,marks:[{x:days,c:"#f6c768",t:"now",end:days>300?1:0}],yt:ticks(lo2,hi2,4),xt:[0,90,180,270,365],xlab:"days to expiry",title:"Against time: S = 90 teal, 100 amber, 110 white"});
 const G=m7greeks(K,K,T,r,s),h=0.05,fdG=(Phi(m7d1(K+h,K,T,r,s))-Phi(m7d1(K-h,K,T,r,s)))/(2*h),x=s*Math.sqrt(T);
 c.stats(stat("ATM call price","₹"+f1(G.price,3),"0.4σ√T·S = ₹"+f1(0.4*x*K,3)+(r?" (r = 0 rule)":""),1)+stat("ATM delta",f1(G.delta,4),"0.5 + 0.2σ√T = "+f1(0.5+0.2*x,4))+stat("ATM gamma",f1(G.gamma,5),"finite difference of delta "+f1(fdG,5))+stat("Theta per day","₹"+f1(G.theta/365,4),"−½σ²S²Γ/365 = ₹"+f1(-0.5*s*s*K*K*G.gamma/365,4))+stat("Vega per vol point","₹"+f1(G.vega/100,4),"0.004·S·√T = ₹"+f1(0.004*K*Math.sqrt(T),4)));
 c.note("Units: "+unit+". Shorten the expiry and watch gamma and theta pile up at the strike while vega drains away. With r = 0, theta is exactly −½σ²S²Γ.");
},st)}};

/* Lesson bs3: delta hedging, realised vs implied, and hedge frequency */
SIMS.bs_hedge={html:()=>panel(slider("bs_h_ri","Realised volatility",5,60,1,25)+slider("bs_h_iv","Implied volatility (price paid, hedge ratio)",5,60,1,20)+seg("bs_h_f","Hedges",[["0.2","weekly"],["1","daily"],["4","4 a day"],["16","16 a day"]],"1")+seg("bs_h_p","Position",[["1","Long the call"],["-1","Short the call"]],"1")+redraw),
init(root){const st={bs_h_f:"1",bs_h_p:"1",seed:6};return wire(root,c=>{
 const sr=c.get("bs_h_ri")/100,si=c.get("bs_h_iv")/100,per=+st.bs_h_f,sgn=+st.bs_h_p;c.set("bs_h_ri",Math.round(sr*100)+"%");c.set("bs_h_iv",Math.round(si*100)+"%");
 const S0=100,K=100,T=0.25,days=63,n=Math.max(1,Math.round(days*per)),dt=T/n,P=300,nz=gauss(rngF(st.seed));
 const V0=m7call(S0,K,T,0,si),Vr=m7call(S0,K,T,0,sr),fin=new Float64Array(P),gts=new Float64Array(P);let p0=null;
 for(let p=0;p<P;p++){let S=S0,hed=0,gt=0;const rec=p===0?{a:[[0,0]],g:[[0,0]],e:[[0,0]]}:null;let ge=0;
  for(let k=0;k<n;k++){const tau=T-k*dt,d=m7d1(S,K,tau,0,si),D=Phi(d),G=phi(d)/(S*si*Math.sqrt(tau));
   const Sn=S*Math.exp(-sr*sr/2*dt+sr*Math.sqrt(dt)*nz()),ret=Sn/S-1;hed+=D*(Sn-S);gt+=0.5*G*S*S*(ret*ret-si*si*dt);ge+=0.5*G*S*S*(sr*sr-si*si)*dt;S=Sn;
   if(rec&&((k+1)%Math.max(1,Math.round(n/90))===0||k===n-1)){const t=(k+1)*dt,mtm=(t<T?m7call(S,K,T-t,0,si):Math.max(S-K,0))-V0-hed;rec.a.push([t*252,sgn*mtm]);rec.g.push([t*252,sgn*gt]);rec.e.push([t*252,sgn*ge])}}
  fin[p]=sgn*(Math.max(S-K,0)-V0-hed);gts[p]=sgn*gt;if(rec)p0=rec}
 const ys=[...p0.a,...p0.g,...p0.e].map(q=>q[1]),lo=Math.min(...ys,-0.2),hi=Math.max(...ys,0.2);
 chart(c.svg(0),{L:44,xr:[0,63],yr:[lo,hi],lines:[{p:[[0,0],[63,0]],c:"#7d8fbf",w:1,dash:1},{p:p0.e,c:"#6f8fe0",w:2},{p:p0.g,c:"#ffffff",w:1.6,dash:1},{p:p0.a,c:"#ff5c97",w:2.4}],yt:ticks(lo,hi,4),yf:t=>"₹"+fmt(t),xt:[0,21,42,63],xlab:"trading days",title:"One path: P&L amber, Σ½ΓS²(r²−σᵢ²dt) white, expected teal"});
 const m=mean(Array.from(fin)),sd=Math.sqrt(vari(Array.from(fin))),so=Array.from(fin).sort((a,b)=>a-b),a=so[3],b=so[P-4],bars=histBars(Array.from(fin),a,b,30);
 const th=sgn*(Vr-V0);
 chart(c.svg(1),{L:12,xr:[a,b],yr:[0,Math.max(...bars.map(q=>q.y))*1.15],bars,marks:[{x:th,c:"#ffffff",t:"theory",end:th>(a+b)/2?1:0},{x:m,c:"#ff5c97",t:"average",dy:16,end:m>(a+b)/2?1:0}],xt:ticks(a,b,4),xf:t=>"₹"+fmt(t),xlab:"final P&L",title:"Final hedged P&L over 300 paths"});
 let cxy=0,cxx=0,cyy=0;const mg=mean(Array.from(gts));for(let p=0;p<P;p++){cxy+=(fin[p]-m)*(gts[p]-mg);cxx+=(fin[p]-m)**2;cyy+=(gts[p]-mg)**2}
 const vega=S0*Math.sqrt(T)*phi(0.5*si*Math.sqrt(T)),noise=Math.sqrt(Math.PI/4)*vega*si/Math.sqrt(n);
 c.stats(stat("Average final P&L","₹"+f1(m,3),"theory ±(V(σ_real) − V(σ_impl)) = ₹"+f1(th,3),1)+stat("Spread of P&L (sd)","₹"+f1(sd,3),"if realised = implied: √(π/4)·vega·σ/√n = ₹"+f1(noise,3))+stat("Corr. with Σ½ΓS²(r²−σᵢ²dt)",f1(cxy/Math.sqrt(cxx*cyy),3),"the gamma–theta formula")+stat("Paths that lost money",pct(so.filter(x=>x<0).length/P,0),n+" rebalances"));
 c.note("Long gamma earns ½ΓS²(σ²realised − σ²implied) per unit of time. Hedging more often shrinks the noise around that, but leaves the average where it is.");
},st)}};

/* Lesson bs4: implied volatility by Newton and bisection */
SIMS.bs_iv={html:()=>panel(slider("bs_i_k","Strike K (spot ₹100)",60,170,1,100)+slider("bs_i_t","Days to expiry",5,730,5,90)+slider("bs_i_q","Market price of the call",1,99,1,30)+seg("bs_i_s","Newton starts at",[["inf","Inflection point"],["bs","Brenner–Subrahmanyam"],["hi","200%"]],"inf")),
init(root){const st={bs_i_s:"inf"};return wire(root,c=>{
 const S=100,K=c.get("bs_i_k"),days=c.get("bs_i_t"),T=days/365,qq=c.get("bs_i_q")/100,r=0;
 const fl=Math.max(S-K,0),Cm=fl+qq*qq*qq*(S-fl);/* cubed so the low end of the slider gives realistic prices */
 c.set("bs_i_k","₹"+K);c.set("bs_i_t",days+" days");c.set("bs_i_q","₹"+f1(Cm,3));
 let lo=1e-6,hi=10,bis=[];for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(m7call(S,K,T,r,mid)<Cm)lo=mid;else hi=mid;bis.push((lo+hi)/2)}
 const iv=(lo+hi)/2,bsEst=Math.sqrt(2*Math.PI/T)*Cm/S;
 let x=st.bs_i_s==="inf"?Math.sqrt(2*Math.abs(Math.log(S/K))/T)||0.2:st.bs_i_s==="bs"?bsEst:2;
 const nw=[x];let fail=false;for(let i=0;i<30;i++){const G=m7greeks(S,K,T,r,x),nx=x-(G.price-Cm)/G.vega;if(!(nx>0)||!isFinite(nx)){fail=true;break}x=nx;nw.push(x);if(Math.abs(x-iv)<1e-12)break}
 const top=Math.max(1.2,iv*1.6,Math.min(nw[0],3)*1.05),sg=Array.from({length:121},(_,i)=>top*i/120+1e-4),cur=sg.map(v=>[v,m7call(S,K,T,r,v)]);
 const tang=nw.slice(0,5).filter(v=>v<=top).map(v=>{const G=m7greeks(S,K,T,r,v),x2=v-(G.price-Cm)/G.vega;return{p:[[v,G.price],[Math.max(0,Math.min(top,x2)),G.price+G.vega*(Math.max(0,Math.min(top,x2))-v)]],c:"#f6c768",w:1.2,dash:1}});
 const ymax=Math.max(...cur.map(q=>q[1]),Cm)*1.05;
 chart(c.svg(0),{L:44,xr:[0,top],yr:[0,ymax],lines:[{p:cur,c:"#9fb4ea",w:2.4},{p:[[0,Cm],[top,Cm]],c:"#ffffff",w:1.2,dash:1}].concat(tang),dots:nw.filter(v=>v<=top).slice(0,8).map((v,i)=>[v,m7call(S,K,T,r,v),i?"#ff5c97":"#f6c768",4,1]),marks:[{x:iv,c:"#ff5c97",t:"σ*",end:iv>top*.8?1:0}],xt:ticks(0,top,4),xf:t=>pct(t,0),yt:ticks(0,ymax,3),yf:t=>"₹"+fmt(t),xlab:"volatility",title:"Call price vs σ, Newton steps in amber"});
 const err=(v)=>Math.log10(Math.max(Math.abs(v-iv),1e-16));
 const ln=nw.map((v,i)=>[i,err(v)]),lb=bis.slice(0,40).map((v,i)=>[i+1,err(v)]);
 chart(c.svg(1),{L:44,xr:[0,40],yr:[-16,1],lines:[{p:lb,c:"#6f8fe0",w:2},{p:ln,c:"#ff5c97",w:2.6}],yt:[-15,-10,-5,0],yf:t=>"1e"+t,xt:[0,10,20,30,40],xlab:"iteration",title:"Error in σ: Newton amber, bisection teal"});
 const nIt=nw.findIndex(v=>Math.abs(v-iv)<1e-8),G=m7greeks(S,K,T,r,iv);
 c.stats(stat("Implied volatility",pct(iv,2),"bisection to 1e−12",1)+stat("Newton iterations to 1e−8",fail?"left the domain":nIt<0?"not in 30":String(nIt),"start "+pct(nw[0],1))+stat("Brenner–Subrahmanyam",pct(bsEst,2),"√(2π/T)·C/S, for ATM only")+stat("Vega at σ*","₹"+f1(G.vega/100,4)+" per point","₹0.01 of price error = "+f1(0.01/G.vega*100,2)+" vol pts"));
 c.note("Newton converges quadratically from the inflection point of C(σ). From a bad start on a far out-of-the-money option the first step can jump below zero, which is why production solvers keep a bisection bracket.");
},st)}};

/* Lesson bs5: digitals as call spreads, and down-and-out / down-and-in calls */
SIMS.bs_exotic={html:()=>panel(seg("bs_e_m","Product",[["dig","Digital call"],["bar","Barrier call"]],"dig")+slider("bs_e_t","Days to expiry",1,365,1,30)+slider("bs_e_v","Volatility σ",10,60,1,25)+slider("bs_e_w","Call-spread half-width h (digital)",0.5,10,0.5,2)+slider("bs_e_h","Barrier H (barrier call, strike ₹100)",60,99,1,90)+redraw),
init(root){const st={bs_e_m:"dig",seed:9};return wire(root,c=>{
 const days=c.get("bs_e_t"),T=days/365,s=c.get("bs_e_v")/100,h=c.get("bs_e_w"),H=c.get("bs_e_h"),K=100,r=0,S0=100;
 c.set("bs_e_t",days+(days===1?" day":" days"));c.set("bs_e_v",Math.round(s*100)+"%");c.set("bs_e_w","₹"+f1(h,1)+" → "+fmt(1/(2*h))+" calls each side");c.set("bs_e_h","₹"+H);
 const nz=gauss(rngF(st.seed));
 if(st.bs_e_m==="dig"){
  const dig=S=>Phi(m7d1(S,K,T,r,s)-s*Math.sqrt(T)),ddel=S=>phi(m7d1(S,K,T,r,s)-s*Math.sqrt(T))/(S*s*Math.sqrt(T));
  const spr=S=>(m7call(S,K-h,T,r,s)-m7call(S,K+h,T,r,s))/(2*h),sdel=S=>(Phi(m7d1(S,K-h,T,r,s))-Phi(m7d1(S,K+h,T,r,s)))/(2*h);
  const xs=Array.from({length:241},(_,i)=>70+i*60/240);
  chart(c.svg(0),{L:40,xr:[70,130],yr:[0,1.05],lines:[{p:[[70,0],[K,0],[K,1],[130,1]],c:"#7d8fbf",w:1.2,dash:1},{p:xs.map(x=>[x,spr(x)]),c:"#ffffff",w:1.8,dash:1},{p:xs.map(x=>[x,dig(x)]),c:"#ff5c97",w:2.6}],yt:[0,.5,1],xt:[70,85,100,115,130],xf:t=>"₹"+t,xlab:"spot",title:"Value: digital amber, call spread white, payoff dashed"});
  const dd=xs.map(x=>[x,ddel(x)]),sd=xs.map(x=>[x,sdel(x)]),ym=Math.max(...dd.map(q=>q[1]),...sd.map(q=>q[1]))*1.1;
  chart(c.svg(1),{L:44,xr:[70,130],yr:[0,ym],lines:[{p:sd,c:"#ffffff",w:1.8,dash:1},{p:dd,c:"#ff5c97",w:2.6}],yt:ticks(0,ym,3),xt:[70,85,100,115,130],xf:t=>"₹"+t,xlab:"spot",title:"Delta: shares needed per ₹1 of digital"});
  const M=20000;let hit=0;for(let i=0;i<M;i++)if(S0*Math.exp(-s*s/2*T+s*Math.sqrt(T)*nz())>K)hit++;
  const mx=dd.reduce((a,q)=>q[1]>a[1]?q:a);
  c.stats(stat("Digital price at S = ₹100","₹"+f1(dig(S0),4),"Monte Carlo ₹"+f1(hit/M,4),1)+stat("Call spread approximation","₹"+f1(spr(S0),4),"gap from the digital shrinks like h²")+stat("Peak delta","₹"+f1(mx[1],3)+" per ₹1","at spot ₹"+f1(mx[0],1))+stat("Digital delta at K = vanilla gamma",f1(ddel(K),4),"gamma "+f1(m7greeks(K,K,T,r,s).gamma,4)));
  c.note("A digital is the limit of 1/(2h) long calls at K − h and short calls at K + h. Near expiry its delta spikes at the strike, which is why desks book digitals as call spreads.");
 }else{
  const steps=Math.max(1,Math.min(days,120)),dt=T/steps,P=2000,lh=Math.log(H),U=rngF(st.seed*31+7);let sumO=0,sumI=0,hits=0;const show=[];
  for(let p=0;p<P;p++){let x=Math.log(S0),hit=false;const pts=p<40?[[0,S0]]:null;
   for(let k=0;k<steps;k++){const xn=x-s*s/2*dt+s*Math.sqrt(dt)*nz();if(!hit){if(xn<=lh)hit=true;else if(U()<Math.exp(-2*(x-lh)*(xn-lh)/(s*s*dt)))hit=true}x=xn;if(pts&&(k%Math.max(1,Math.round(steps/60))===0||k===steps-1))pts.push([(k+1)*dt*365,Math.exp(x)])}
   const pay=Math.max(Math.exp(x)-K,0);if(hit){sumI+=pay;hits++}else sumO+=pay;if(pts)show.push({pts,hit})}
  const all=show.flatMap(o=>o.pts.map(q=>q[1])),lo=Math.min(...all,H)*0.97,hi=Math.max(...all,K)*1.03;
  chart(c.svg(0),{L:44,xr:[0,days],yr:[lo,hi],lines:show.map(o=>({p:o.pts,c:o.hit?"#6f8fe0":"#ff5c97",w:1.2,o:o.hit?.6:.85})).concat([{p:[[0,H],[days,H]],c:"#f6c768",w:2},{p:[[0,K],[days,K]],c:"#ffffff",w:1.2,dash:1}]),yt:ticks(lo,hi,4),yf:t=>"₹"+Math.round(t),xt:[0,days],xf:t=>t?days+" d":"today",title:"40 paths: knocked out in teal, barrier amber"});
  const xs=Array.from({length:161},(_,i)=>H+0.01+(150-H)*i/160),van=xs.map(x=>[x,m7call(x,K,T,r,s)]),di=xs.map(x=>[x,m7di(x,K,H,T,r,s)]),dO=xs.map((x,i)=>[x,van[i][1]-di[i][1]]);
  const ym=Math.max(...van.map(q=>q[1]))*1.05;
  chart(c.svg(1),{L:40,xr:[H,150],yr:[0,ym],lines:[{p:van,c:"#ffffff",w:1.6,dash:1},{p:di,c:"#6f8fe0",w:2},{p:dO,c:"#ff5c97",w:2.6}],marks:[{x:H,c:"#f6c768",t:"H"}],yt:ticks(0,ym,3),yf:t=>"₹"+fmt(t),xt:ticks(H,150,3),xf:t=>"₹"+Math.round(t),xlab:"spot",title:"Value: out amber, in teal, vanilla white"});
  const DI=m7di(S0,K,H,T,r,s),V=m7call(S0,K,T,r,s);
  c.stats(stat("Down-and-out call","₹"+f1(V-DI,3),"Monte Carlo ₹"+f1(sumO/P,3),1)+stat("Down-and-in call","₹"+f1(DI,3),"Monte Carlo ₹"+f1(sumI/P,3))+stat("In + out","₹"+f1(V,3),"= vanilla: in–out parity")+stat("Chance of touching H",pct(m7hit(S0,H,T,r,s)),"Monte Carlo "+pct(hits/P)));
  c.note("Continuous barrier, simulated in steps of at least a day plus the Brownian-bridge chance of a touch between steps. Move H up to the strike and the out option's value collapses towards the forward.");
 }
},st)}};
