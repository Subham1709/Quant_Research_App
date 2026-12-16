/* ---------- Module 6, Stochastic calculus: demos ---------- */
const sc_hline=hb=>hb.map(b=>[(b.a+b.b)/2,b.y]);
/* Brownian path on n steps of size T/n, as a Float64Array of n+1 values starting at 0 */
function sc_path(nz,n,T){const w=new Float64Array(n+1),s=Math.sqrt(T/n);for(let i=1;i<=n;i++)w[i]=w[i-1]+s*nz();return w}
/* thin a long array of [x,y] points to about m points for drawing */
const sc_thin=(p,m)=>{const k=Math.max(1,Math.floor(p.length/m));return p.filter((q,i)=>i%k===0||i===p.length-1)};

/* Lesson sc1: quadratic vs total variation, and the reflection principle */
SIMS.sc_bm={html:()=>panel(slider("sc_b_a","Level a",0.25,2.5,0.05,1)+slider("sc_b_k","Monitoring dates for the maximum",3,10,1,6)+redraw),
init(root){const st={seed:11};return wire(root,c=>{
 const a=c.get("sc_b_a"),k=c.get("sc_b_k"),n=2**k;c.set("sc_b_a",f1(a,2));c.set("sc_b_k",n.toLocaleString("en"));
 const R=rngF(st.seed),nz=gauss(R),N=4096,w=sc_path(nz,N,1);
 /* reflect after the first time the fine path reaches a */
 let tau=-1;for(let i=0;i<=N;i++)if(w[i]>=a){tau=i;break}
 const pts=[],ref=[];for(let i=0;i<=N;i+=4){pts.push([i/N,w[i]]);if(tau>=0&&i>=tau)ref.push([i/N,2*a-w[i]])}
 const lo=Math.min(-2,...pts.map(q=>q[1]),...ref.map(q=>q[1])),hi=Math.max(a+0.3,...pts.map(q=>q[1]),...ref.map(q=>q[1]));
 chart(c.svg(0),{L:34,xr:[0,1],yr:[lo,hi],lines:[{p:[[0,a],[1,a]],c:"#ffffff",w:1.2,dash:1},{p:pts,c:"#9fb4ea",w:1.6}].concat(ref.length?[{p:ref,c:"#ff5c97",w:1.6,o:.9}]:[]),yt:ticks(lo,hi,4),xt:[0,.5,1],xlab:"time",title:tau>=0?"Path (teal) and its mirror image after it hits a (amber)":"This path never reaches a: press New draw"});
 /* quadratic and total variation of the same fine path on coarser grids */
 const qv=[],tv=[],th=[];for(let j=2;j<=12;j++){const m=2**j,st2=N/m;let q=0,t=0;for(let i=0;i<m;i++){const d=w[(i+1)*st2]-w[i*st2];q+=d*d;t+=Math.abs(d)}qv.push([j,Math.log10(q)]);tv.push([j,Math.log10(t)]);th.push([j,Math.log10(Math.sqrt(2*m/Math.PI))])}
 chart(c.svg(1),{L:40,xr:[2,12],yr:[-1,2],lines:[{p:[[2,0],[12,0]],c:"#ffffff",w:1,dash:1},{p:th,c:"#9fb4ea",w:1,dash:1},{p:tv,c:"#9fb4ea",w:2.4},{p:qv,c:"#ff5c97",w:2.6}],yt:[-1,0,1,2],yf:t=>fmt(10**t),xt:[2,4,6,8,10,12],xf:t=>"2"+["²","³","⁴","⁵","⁶","⁷","⁸","⁹","¹⁰","¹¹","¹²"][t-2],xlab:"steps n",title:"Amber: Σ(ΔW)². Teal: Σ|ΔW| (dashed: √(2n/π))"});
 /* running maximum over [0,1], monitored at n dates, 1,500 paths; the Brownian-bridge formula adds the chance of a crossing between dates */
 const P=1500,s=Math.sqrt(1/n),dt=1/n;let hit=0,hitb=0,both=0;
 for(let p=0;p<P;p++){let x=0,m=0,stay=1;for(let i=0;i<n;i++){const y=x+s*nz();if(y>m)m=y;stay*=(x<a&&y<a)?1-Math.exp(-2*(a-x)*(a-y)/dt):0;x=y}if(m>=a)hit++;hitb+=1-stay;if(x<=0)both+=1-stay}
 const ex=2*(1-Phi(a));
 c.stats(stat("Σ(ΔW)² on 4,096 steps",f1(10**qv[10][1],3),"theory: T = 1",1)+stat("Σ|ΔW| on 4,096 steps",f1(10**tv[10][1],1),"theory ≈ "+f1(Math.sqrt(2*4096/Math.PI),1)+", and growing")+stat("P(max ≥ a), checked at "+n+" dates",pct(hit/P),"exact 2(1 − Φ(a)) = "+pct(ex))+stat("Adding bridge crossings between dates",pct(hitb/P),"no monitoring bias left")+stat("P(max ≥ a and W₁ ≤ 0)",pct(both/P),"reflection: P(W₁ ≥ 2a) = "+pct(1-Phi(2*a))));
 c.note("Squared increments add up to the elapsed time however fine you look; absolute increments add up to infinity. Checking the maximum only at "+n+" dates misses crossings between them, so the raw estimate sits below 2(1 − Φ(a)).");
},st)}};

/* Lesson sc2: optional stopping in a corridor (-b, a) */
SIMS.sc_stop={html:()=>panel(slider("sc_s_a","Take-profit level a",0.25,3,0.25,1)+slider("sc_s_b","Stop-loss level −b, b =",0.25,3,0.25,2)+slider("sc_s_m","Drift μ",-1,1,0.1,0)+redraw),
init(root){const st={seed:21};return wire(root,c=>{
 const a=c.get("sc_s_a"),b=c.get("sc_s_b"),mu=c.get("sc_s_m");c.set("sc_s_a",f1(a,2));c.set("sc_s_b",f1(b,2));c.set("sc_s_m",f1(mu,1));
 const R=rngF(st.seed),nz=gauss(R),P=1200,dt=0.01,sd=Math.sqrt(dt),tmax=60,paths=[],taus=[];let up=0,sumX=0,open=0;
 for(let p=0;p<P;p++){let x=0,t=0,done=0;const pts=p<30?[[0,0]]:null;
  while(t<tmax){const y=x+mu*dt+sd*nz();t+=dt;
   /* Brownian-bridge check for a crossing between grid points removes the overshoot bias */
   if(y>=a||(y>-b&&R()<Math.exp(-2*(a-x)*(a-y)/dt))){done=1;x=a}else if(y<=-b||R()<Math.exp(-2*(x+b)*(y+b)/dt)){done=-1;x=-b}else x=y;
   if(pts&&(Math.round(t/dt)%5===0||done))pts.push([t,x]);if(done)break}
  if(pts)paths.push(pts);if(done){taus.push(t);if(done>0)up++;sumX+=x}else open++}
 const pTh=Math.abs(mu)<1e-9?b/(a+b):(1-Math.exp(2*mu*b))/(Math.exp(-2*mu*a)-Math.exp(2*mu*b)),eTh=Math.abs(mu)<1e-9?a*b:(pTh*a-(1-pTh)*b)/mu;
 const tm=mean(taus),tx=Math.min(Math.max(...taus),Math.max(4*eTh,1));
 chart(c.svg(0),{L:34,xr:[0,tx],yr:[-b-0.15,a+0.15],lines:[{p:[[0,a],[tx,a]],c:"#ff5c97",w:2},{p:[[0,-b],[tx,-b]],c:"#9fb4ea",w:2}].concat(paths.map(p=>({p:p.filter(q=>q[0]<=tx),c:p[p.length-1][1]>=a?"#ffb3cc":"#9fb4ea",w:1.1,o:.7}))),yt:[-b,0,a],xt:ticks(0,tx,4),xlab:"time",title:"30 paths, stopped at a (amber) or −b (teal)"});
 const hb=histBars(taus,0,tx,36,true);
 chart(c.svg(1),{L:12,xr:[0,tx],yr:[0,Math.max(...hb.map(q=>q.y))*1.15],bars:hb,marks:[{x:tm,c:"#ffffff",t:"mean",end:1},{x:eTh,c:"#ff5c97",t:"theory"}],xt:ticks(0,tx,4),xlab:"exit time τ",title:"Distribution of the exit time"});
 c.stats(stat("P(hit a before −b)",pct(up/P),"theory "+pct(pTh),1)+stat("E[τ]",f1(tm,3),"theory "+f1(eTh,3))+stat("E[X at exit]",f1(sumX/P,3),"Wald: μ E[τ] = "+f1(mu*eTh,3))+stat("Still inside at t = 60",String(open),"of "+P+" paths"));
 c.note(Math.abs(mu)<1e-9?"No drift: X is a martingale, so a·P − b·(1 − P) = 0 and the stop rule cannot make money; X² − t gives E[τ] = ab.":"With drift, e^(−2μX) is the martingale to stop. The rule still earns only μ per unit of time spent inside the corridor.");
},st)}};

/* Lesson sc3: the stochastic integral of W against itself, three ways */
SIMS.sc_itoint={html:()=>panel(seg("sc_i_r","Evaluate the integrand at",[["l","left end (Itô)"],["m","average of ends (Stratonovich)"],["r","right end"]],"l")+slider("sc_i_k","Steps n",2,12,1,8)+slider("sc_i_T","Horizon T",0.5,2,0.25,1)+redraw),
init(root){const st={sc_i_r:"l",seed:31};return wire(root,c=>{
 const k=c.get("sc_i_k"),n=2**k,T=c.get("sc_i_T"),rule=st.sc_i_r;c.set("sc_i_k",n.toLocaleString("en"));c.set("sc_i_T",f1(T,2));
 const R=rngF(st.seed),nz=gauss(R),N=4096,w=sc_path(nz,N,T),WT=w[N];
 const L=[],M=[],Rt=[];let qvn=0;for(let j=2;j<=12;j++){const m=2**j,s2=N/m;let l=0,r=0,q=0;for(let i=0;i<m;i++){const x=w[i*s2],y=w[(i+1)*s2],d=y-x;l+=x*d;r+=y*d;q+=d*d}L.push([j,l]);Rt.push([j,r]);M.push([j,(l+r)/2]);if(j===k)qvn=q}
 const tg=[(WT*WT-T)/2,WT*WT/2,(WT*WT+T)/2],all=L.concat(Rt).map(q=>q[1]).concat(tg),lo=Math.min(...all)-.1,hi=Math.max(...all)+.1;
 chart(c.svg(0),{L:40,xr:[2,12],yr:[lo,hi],lines:tg.map((v,i)=>({p:[[2,v],[12,v]],c:["#ff5c97","#ffffff","#9fb4ea"][i],w:1,dash:1})).concat([{p:Rt,c:"#9fb4ea",w:2.2},{p:M,c:"#ffffff",w:2.2},{p:L,c:"#ff5c97",w:2.6}]),marks:[{x:k,c:"#7d8fbf",t:"n = "+n}],yt:ticks(lo,hi,4),xt:[2,4,6,8,10,12],xf:t=>"2^"+t,xlab:"steps n",title:"One path: left (amber), average (white), right (teal)"});
 /* across paths, at min(n, 512) steps */
 const P=1500,m=Math.min(n,512),sd=Math.sqrt(T/m),I=[];
 for(let p=0;p<P;p++){let x=0,s=0;for(let i=0;i<m;i++){const d=sd*nz(),y=x+d;s+=(rule==="l"?x:rule==="r"?y:(x+y)/2)*d;x=y}I.push(s)}
 const shift=rule==="l"?-T/2:rule==="r"?T/2:0,x0=shift-0.05,x1=shift+2.6*T,hb=histBars(I,x0,x1,40,true);
 const dens=[];for(let i=1;i<=80;i++){const y=x0+(x1-x0)*i/80,u=(y-shift)/(T/2);if(u>0.02)dens.push([y,Math.exp(-u/2)/Math.sqrt(2*Math.PI*u)/(T/2)])}
 const ym=Math.max(...hb.map(q=>q.y))*1.2;
 chart(c.svg(1),{L:12,xr:[x0,x1],yr:[0,ym],bars:hb,lines:[{p:dens,c:"#ff5c97",w:2.2}],marks:[{x:0,c:"#ffffff",t:"0"}],xt:ticks(x0,x1,4),xlab:"value of the sum",title:"1,500 paths, "+m+" steps; amber: exact law"});
 const mTh=rule==="l"?0:rule==="m"?T/2:T;
 c.stats(stat("Mean over paths",f1(mean(I),3),"theory "+f1(mTh,2)+(rule==="l"?": a martingale starts and stays at 0":": not a martingale"),1)+stat("Variance over paths",f1(vari(I),3),"theory T²/2 = "+f1(T*T/2,3))+stat("Right minus left, this path",f1(Rt[k-2][1]-L[k-2][1],3),"= Σ(ΔW)² → T = "+f1(T,2))+stat("Limit on this path",f1(tg[rule==="l"?0:rule==="m"?1:2],3),rule==="l"?"(W_T² − T)/2":rule==="m"?"W_T²/2":"(W_T² + T)/2"));
 c.note("Ordinary calculus would say ∫W dW = W_T²/2 whatever point you use. Here the choice matters, because the left and right sums differ by the quadratic variation, which does not shrink.");
},st)}};

/* Lesson sc4: Euler-Maruyama vs Milstein on geometric Brownian motion */
SIMS.sc_scheme={html:()=>panel(slider("sc_e_s","Volatility σ",10,120,5,50)+slider("sc_e_k","Steps on the top chart",2,7,1,3)+redraw),
init(root){const st={seed:41};return wire(root,c=>{
 const sg=c.get("sc_e_s")/100,kk=c.get("sc_e_k"),nTop=2**kk,mu=0.05,T=1;c.set("sc_e_s",Math.round(sg*100)+"%");c.set("sc_e_k",nTop);
 const R=rngF(st.seed),nz=gauss(R),F=512,P=400,sq=Math.sqrt(T/F),levels=[2,3,4,5,6,7,8],eE=levels.map(()=>0),eM=levels.map(()=>0);let top=null;
 for(let p=0;p<P;p++){const dW=new Float64Array(F);let s=0;for(let i=0;i<F;i++){dW[i]=sq*nz();s+=dW[i]}const ex=Math.exp((mu-sg*sg/2)*T+sg*s);
  levels.forEach((k,j)=>{const n=2**k,g=F/n,dt=T/n;let e=1,m=1;const pe=p===0&&n===nTop?[[0,1]]:null,pm=pe?[[0,1]]:null;
   for(let i=0;i<n;i++){let d=0;for(let q=0;q<g;q++)d+=dW[i*g+q];e+=mu*e*dt+sg*e*d;m+=mu*m*dt+sg*m*d+0.5*sg*sg*m*(d*d-dt);if(pe){pe.push([(i+1)*dt,e]);pm.push([(i+1)*dt,m])}}
   eE[j]+=Math.abs(e-ex)/P;eM[j]+=Math.abs(m-ex)/P;if(pe)top={pe,pm}});
  if(p===0){const pts=[[0,1]];let x=0;for(let i=0;i<F;i++){x+=dW[i];if((i+1)%4===0)pts.push([(i+1)*T/F,Math.exp((mu-sg*sg/2)*(i+1)*T/F+sg*x)])}top.ex=pts}}
 const all=top.ex.concat(top.pe,top.pm).map(q=>q[1]),lo=Math.min(...all)*0.95,hi=Math.max(...all)*1.05;
 chart(c.svg(0),{L:40,xr:[0,T],yr:[lo,hi],lines:[{p:top.ex,c:"#ffffff",w:1.6},{p:top.pe,c:"#9fb4ea",w:2.2},{p:top.pm,c:"#ff5c97",w:2.2}],dots:top.pe.map(q=>[q[0],q[1],"#9fb4ea",3,1]).concat(top.pm.map(q=>[q[0],q[1],"#ff5c97",3,1])),yt:ticks(lo,hi,4),xt:[0,.5,1],xlab:"time",title:"Exact (white), Euler (teal), Milstein (amber), "+nTop+" steps"});
 const lx=levels.map(k=>Math.log10(T/2**k)),le=eE.map(Math.log10),lm=eM.map(Math.log10);
 const slope=(xs,ys)=>{const mx=mean(xs),my=mean(ys);let a=0,b=0;xs.forEach((x,i)=>{a+=(x-mx)*(ys[i]-my);b+=(x-mx)**2});return a/b};
 const sE=slope(lx,le),sM=slope(lx,lm),y0=Math.min(...lm)-0.3,y1=Math.max(...le)+0.3,x0=lx[lx.length-1],x1=lx[0];
 const ref=(y,s)=>[[x1,y],[x0,y+s*(x0-x1)]];
 chart(c.svg(1),{L:46,xr:[x0,x1],yr:[y0,y1],lines:[{p:ref(le[0],0.5),c:"#9fb4ea",w:1,dash:1},{p:ref(lm[0],1),c:"#ff5c97",w:1,dash:1},{p:lx.map((x,i)=>[x,le[i]]),c:"#9fb4ea",w:2.4},{p:lx.map((x,i)=>[x,lm[i]]),c:"#ff5c97",w:2.4}],dots:lx.map((x,i)=>[x,le[i],"#9fb4ea",3.5,1]).concat(lx.map((x,i)=>[x,lm[i],"#ff5c97",3.5,1])),yt:ticks(y0,y1,4),yf:t=>(10**t).toExponential(0),xt:lx.filter((x,i)=>i%2===0),xf:t=>"1/"+Math.round(10**-t),xlab:"step Δt",title:"Strong error E|S_T − exact| (dashed: slopes ½ and 1)"});
 const j=levels.indexOf(kk);
 c.stats(stat("Euler–Maruyama order",f1(sE,2),"theory 0.5",1)+stat("Milstein order",f1(sM,2),"theory 1.0")+stat("Errors at Δt = 1/"+nTop,(eE[j]).toExponential(1)+" vs "+(eM[j]).toExponential(1),"Euler vs Milstein")+stat("Euler steps for Milstein's error at 1/16",(Math.round(16*(eE[2]/eM[2])**2)).toLocaleString("en"),"error ∝ √Δt, so steps grow with its square"));
 c.note("Both schemes use the same Brownian increments as the exact solution. Milstein's extra term ½σ²S((ΔW)² − Δt) corrects the part of the error that is driven by the quadratic variation.");
},st)}};

/* Lesson sc5: Girsanov, pricing from real-world paths by reweighting */
SIMS.sc_girs={html:()=>panel(slider("sc_g_m","Real-world drift μ",0,40,1,15)+slider("sc_g_r","Interest rate r",0,10,0.5,5)+slider("sc_g_s","Volatility σ",10,60,1,25)+slider("sc_g_k","Strike K",70,160,5,110)+redraw),
init(root){const st={seed:51};return wire(root,c=>{
 const mu=c.get("sc_g_m")/100,r=c.get("sc_g_r")/100,sg=c.get("sc_g_s")/100,K=c.get("sc_g_k"),T=1,S0=100;
 c.set("sc_g_m",Math.round(mu*100)+"%");c.set("sc_g_r",f1(r*100,1)+"%");c.set("sc_g_s",Math.round(sg*100)+"%");c.set("sc_g_k","₹"+K);
 const th=(mu-r)/sg,R=rngF(st.seed),nz=gauss(R),P=10000,S=new Float64Array(P),Z=new Float64Array(P);
 const naive=[],wtd=[];let sn=0,sw=0,sz=0,sz2=0;
 for(let p=0;p<P;p++){const w=nz();S[p]=S0*Math.exp((mu-sg*sg/2)*T+sg*w);Z[p]=Math.exp(-th*w-th*th*T/2);const pay=Math.exp(-r*T)*Math.max(S[p]-K,0);sn+=pay;sw+=Z[p]*pay;sz+=Z[p];sz2+=Z[p]*Z[p];if((p+1)%100===0){naive.push([p+1,sn/(p+1)]);wtd.push([p+1,sw/(p+1)])}}
 const d1=(Math.log(S0/K)+(r+sg*sg/2)*T)/(sg*Math.sqrt(T)),bs=S0*Phi(d1)-K*Math.exp(-r*T)*Phi(d1-sg*Math.sqrt(T));
 const lo=Math.max(1,S0*Math.exp(-3*sg)),hi=S0*Math.exp(mu+3*sg),nb=40,wdt=(hi-lo)/nb,hp=new Array(nb).fill(0),hq=new Array(nb).fill(0);
 for(let p=0;p<P;p++){if(S[p]>=lo&&S[p]<hi){const i=Math.floor((S[p]-lo)/wdt);hp[i]+=1/(P*wdt);hq[i]+=Z[p]/(P*wdt)}}
 const qd=[];for(let i=0;i<=80;i++){const s=lo+(hi-lo)*i/80,z=(Math.log(s/S0)-(r-sg*sg/2)*T)/(sg*Math.sqrt(T));qd.push([s,phi(z)/(s*sg*Math.sqrt(T))])}
 const ym=Math.max(...hp,...qd.map(q=>q[1]))*1.15;
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,ym],bars:hp.map((y,i)=>({a:lo+i*wdt,b:lo+(i+1)*wdt,y})),lines:[{p:hq.map((y,i)=>[lo+(i+.5)*wdt,y]),c:"#ff5c97",w:2.4},{p:qd,c:"#ffffff",w:1.2,dash:1}],marks:[{x:K,c:"#ffb3cc",t:"K"}],xt:ticks(lo,hi,4),xf:t=>"₹"+Math.round(t),xlab:"S_T",title:"Bars: real world. Amber: same paths reweighted. Dashed: risk-neutral"});
 const all=naive.concat(wtd).map(q=>q[1]).concat([bs]),y0=Math.min(...all)*0.9,y1=Math.max(...all)*1.08;
 chart(c.svg(1),{L:40,xr:[0,P],yr:[y0,y1],lines:[{p:[[0,bs],[P,bs]],c:"#ffffff",w:1.2,dash:1},{p:naive,c:"#9fb4ea",w:2},{p:wtd,c:"#ff5c97",w:2.4}],yt:ticks(y0,y1,4),xt:[0,5000,10000],xlab:"paths used",title:"Call price estimate: plain (teal), reweighted (amber)"});
 const ess=sz*sz/sz2;
 c.stats(stat("Market price of risk θ",f1(th,3),"(μ − r)/σ",0)+stat("Reweighted price",f1(sw/P,2),"Black–Scholes "+f1(bs,2),1)+stat("Plain real-world average",f1(sn/P,2),"prices in the risk premium")+stat("Average weight E[Z]",f1(sz/P,3),"theory 1")+stat("Effective sample size",Math.round(ess).toLocaleString("en"),"theory "+Math.round(P*Math.exp(-th*th*T)).toLocaleString("en")+" = n e^(−θ²T)"));
 c.note(ess<P/10?"With θ = "+f1(th,2)+" the weights are degenerate: a few paths carry almost all the weight, so the reweighted estimate is noisy. That is the cost e^(θ²T) of changing measure.":"No path is moved: each real-world path is given the weight Z = exp(−θW_T − θ²T/2). The weighted paths have drift r and the same volatility, so their average payoff is the Black–Scholes price.");
},st)}};

/* Lesson sc6: Feynman-Kac, Monte Carlo vs a PDE grid vs the closed form */
SIMS.sc_fk={html:()=>panel(seg("sc_f_g","Payoff g(x)",[["c","call (x − K)⁺"],["d","digital 1{x > K}"]],"c")+slider("sc_f_s","Volatility σ",0.1,1.5,0.05,0.5)+slider("sc_f_t","Time to maturity τ",0.1,2,0.1,1)+slider("sc_f_m","Drift μ",-1,1,0.1,0)+slider("sc_f_r","Discount rate r",0,20,1,5)+redraw),
init(root){const st={sc_f_g:"c",seed:61};return wire(root,c=>{
 const sg=c.get("sc_f_s"),tau=c.get("sc_f_t"),mu=c.get("sc_f_m"),r=c.get("sc_f_r")/100,K=0,dig=st.sc_f_g==="d";
 c.set("sc_f_s",f1(sg,2));c.set("sc_f_t",f1(tau,1));c.set("sc_f_m",f1(mu,1));c.set("sc_f_r",Math.round(r*100)+"%");
 const g=x=>dig?(x>K?1:0):Math.max(x-K,0);
 const exact=(x,t)=>{if(t<=0)return g(x);const m=x+mu*t,s=sg*Math.sqrt(t),d=(m-K)/s,df=Math.exp(-r*t);return dig?df*Phi(d):df*((m-K)*Phi(d)+s*phi(d))};
 /* explicit finite differences for u_tau = (1/2) s^2 u_xx + mu u_x - r u, from the payoff (central drift where the grid resolves it, upwind otherwise) */
 const Lx=6*sg*Math.sqrt(tau)+Math.abs(mu)*tau+1,M=240,dx=2*Lx/M,xs=Array.from({length:M+1},(_,i)=>-Lx+i*dx),dt=0.8/(sg*sg/(dx*dx)+Math.abs(mu)/dx+r),steps=Math.ceil(tau/dt),h=tau/steps,cen=Math.abs(mu)*dx<=sg*sg;
 let u=xs.map(x=>dig&&Math.abs(x-K)<1e-9?0.5:g(x));const snaps=[[0,u.slice()]],want=[0.25,0.5,1].map(f=>Math.round(f*steps));
 for(let k=1;k<=steps;k++){const v=u.slice();for(let i=1;i<M;i++){v[i]=u[i]+h*(0.5*sg*sg*(u[i+1]-2*u[i]+u[i-1])/(dx*dx)+(cen?mu*(u[i+1]-u[i-1])/2:mu>0?mu*(u[i+1]-u[i]):mu*(u[i]-u[i-1]))/dx-r*u[i])}v[0]=2*v[1]-v[2];v[M]=2*v[M-1]-v[M-2];if(dig){v[0]=0;v[M]=Math.exp(-r*k*h)}u=v;if(want.includes(k))snaps.push([k*h,u.slice()])}
 const win=xs.map((x,i)=>i).filter(i=>Math.abs(xs[i])<=3*sg*Math.sqrt(tau)+0.5);
 const R=rngF(st.seed),nz=gauss(R),Pm=600,mcx=[-1.5,-1,-0.5,0,0.5,1,1.5].map(f=>f*sg*Math.sqrt(tau)),mc=[];let se0=0;
 mcx.forEach(x=>{let s=0,s2=0;for(let p=0;p<Pm;p++){const v=Math.exp(-r*tau)*g(x+mu*tau+sg*Math.sqrt(tau)*nz());s+=v;s2+=v*v}const m=s/Pm;mc.push([x,m]);if(x===0)se0=Math.sqrt(Math.max(0,s2/Pm-m*m)/Pm)});
 const xa=xs[win[0]],xb=xs[win[win.length-1]],ex=win.map(i=>[xs[i],exact(xs[i],tau)]),pde=win.map(i=>[xs[i],u[i]]),yv=ex.map(q=>q[1]).concat(mc.map(q=>q[1])),yhi=Math.max(...yv)*1.1+.02;
 chart(c.svg(0),{L:40,xr:[xa,xb],yr:[0,yhi],lines:[{p:win.map(i=>[xs[i],g(xs[i])]),c:"#7d8fbf",w:1,dash:1},{p:ex,c:"#ffffff",w:2},{p:pde,c:"#ff5c97",w:2,dash:1}],dots:mc.map(q=>[q[0],q[1],"#9fb4ea",4.5,1]),yt:ticks(0,yhi,4),xt:ticks(xa,xb,4),xlab:"x today (K = 0)",title:"u(x): formula (white), PDE grid (amber), Monte Carlo (dots)"});
 chart(c.svg(1),{L:40,xr:[xa,xb],yr:[0,yhi],lines:snaps.map(([t,v],j)=>({p:win.map(i=>[xs[i],v[i]]),c:["#7d8fbf","#9fb4ea","#ffb3cc","#ff5c97"][j],w:j===3?2.4:1.6})),yt:ticks(0,yhi,4),xt:ticks(xa,xb,4),xlab:"x",title:"Solving backwards: payoff, then τ/4, τ/2, τ"});
 const i0=Math.round(Lx/dx);let mx=0;win.forEach(i=>{mx=Math.max(mx,Math.abs(u[i]-exact(xs[i],tau)))});
 c.stats(stat("Formula at x = K",f1(exact(0,tau),4),dig?"e^(−rτ)Φ(μτ/(σ√τ))":"Bachelier with drift",1)+stat("PDE grid at x = K",f1(u[i0],4),M+" × "+steps+" grid")+stat("Monte Carlo at x = K",f1(mc[3][1],4),"± "+f1(se0,4)+" ("+Pm+" paths)")+stat("Largest PDE error in view",mx.toExponential(1),"step "+h.toExponential(1)+" kept under the stability limit"));
 c.note("Feynman–Kac: the expected discounted payoff from x, computed by simulating the SDE, is the solution of u_τ = ½σ²u_xx + μu_x − ru that starts from the payoff. Three routes, one function.");
},st)}};
