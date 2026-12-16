/* ---------- Module 12, Time series and financial econometrics: demos ---------- */
/* AR(1) path of length n with coefficient ph, stationary start when |ph| < 1 */
function ts_ar1(nz,n,ph,sd){const x=new Float64Array(n);x[0]=ph<1?sd*nz()/Math.sqrt(1-ph*ph):0;for(let t=1;t<n;t++)x[t]=ph*x[t-1]+sd*nz();return x}
/* OLS of y on a constant and x: slope, its t-statistic and R squared */
function ts_ols(y,x){const n=y.length;let mx=0,my=0;for(let i=0;i<n;i++){mx+=x[i];my+=y[i]}mx/=n;my/=n;let sxx=0,sxy=0,syy=0;for(let i=0;i<n;i++){const a=x[i]-mx,b=y[i]-my;sxx+=a*a;sxy+=a*b;syy+=b*b}
 const b=sxy/sxx,s2=Math.max(1e-300,(syy-b*sxy)/(n-2));return{b,a:my-b*mx,t:b/Math.sqrt(s2/sxx),r2:b*sxy/syy,s:Math.sqrt(s2)}}
/* Dickey-Fuller t-statistic with a constant: regress dy on y(t-1) */
function ts_df(y){const n=y.length,d=new Float64Array(n-1),l=new Float64Array(n-1);for(let t=1;t<n;t++){d[t-1]=y[t]-y[t-1];l[t-1]=y[t-1]}return ts_ols(d,l)}
/* sample autocorrelations 1..K */
function ts_acfv(y,K){const n=y.length;let m=0;for(const v of y)m+=v;m/=n;let d=0;for(const v of y)d+=(v-m)**2;const out=[];for(let k=1;k<=K;k++){let s=0;for(let t=k;t<n;t++)s+=(y[t]-m)*(y[t-k]-m);out.push(s/d)}return out}
/* partial autocorrelations from autocorrelations (Durbin-Levinson) */
function ts_pacfv(r){const K=r.length,out=[];let ph=[];for(let k=0;k<K;k++){let a;if(k===0)a=r[0];else{let num=r[k],den=1;for(let j=0;j<k;j++){num-=ph[j]*r[k-1-j];den-=ph[j]*r[j]}a=num/den}const nw=ph.map((p,j)=>p-a*ph[k-1-j]);nw.push(a);ph=nw;out.push(a)}return out}
/* autocorrelation lags drawn as thick vertical strokes, since bars only grow upwards */
const ts_stems=(v,c,off=0,w=5)=>v.map((y,i)=>({p:[[i+1+off,0],[i+1+off,y]],c,w}));

/* Lesson ts1: spurious regression and the Dickey-Fuller statistic */
SIMS.ts_spur={html:()=>panel(slider("ts_s_phi","Persistence φ of both series",0.5,1,0.01,1)+slider("ts_s_n","Observations n",50,1000,50,500)+redraw),
init(root){const st={seed:5};return wire(root,c=>{
 const ph=c.get("ts_s_phi"),n=c.get("ts_s_n");c.set("ts_s_phi",ph>=1?"1.00 (random walks)":f1(ph,2));c.set("ts_s_n",n);
 const nz=gauss(rngF(st.seed)),reps=300,ts=[],r2=[];let x0=null,y0=null;
 for(let r=0;r<reps;r++){const x=ts_ar1(nz,n,ph,1),y=ts_ar1(nz,n,ph,1),o=ts_ols(y,x);ts.push(o.t);r2.push(o.r2);if(!r){x0=x;y0=y}}
 const step=Math.max(1,Math.floor(n/250)),px=[],py=[];for(let i=0;i<n;i+=step){px.push([i,x0[i]]);py.push([i,y0[i]])}
 const lo=Math.min(...x0,...y0),hi=Math.max(...x0,...y0);
 chart(c.svg(0),{L:40,xr:[0,n-1],yr:[lo,hi],lines:[{p:px,c:"#9fb4ea",w:1.6},{p:py,c:"#ff5c97",w:1.6}],yt:ticks(lo,hi,4),xt:[0,Math.round(n/2),n-1],xlab:"day",title:"Two independent series (the first of 300 pairs)"});
 const at=ts.map(Math.abs).sort((a,b)=>a-b),L=Math.max(4,Math.min(40,at[Math.floor(reps*.97)])),hb=histBars(ts,-L,L,36,true);
 chart(c.svg(1),{L:12,xr:[-L,L],yr:[0,Math.max(.45,...hb.map(b=>b.y))*1.1],bars:hb,lines:[{p:Array.from({length:81},(_,i)=>{const z=-L+2*L*i/80;return[z,phi(z)]}),c:"#ff5c97",w:2.2}],marks:[{x:-1.96,c:"#ffffff",t:"−1.96",end:1},{x:1.96,c:"#ffffff",t:"1.96"}],xt:ticks(-L,L,4),xlab:"t-statistic of the slope",title:"300 regressions of y on x vs N(0, 1)"});
 const rej=ts.filter(t=>Math.abs(t)>1.96).length/reps,med=r2.slice().sort((a,b)=>a-b)[reps>>1],df=ts_df(x0),hl=ph<1?Math.log(2)/-Math.log(ph):Infinity;
 c.stats(stat("Share with |t| > 1.96",pct(rej),"nominal 5%",1)+stat("Median R²",f1(med,3),"true relation: none")+stat("Dickey–Fuller t of the teal series",f1(df.t,2),"5% critical value −2.87")+stat("Half-life of shocks",isFinite(hl)?f1(hl,1)+" days":"infinite","ln 2 ÷ (−ln φ)"));
 c.note(ph>=1?"Two random walks with nothing in common: most regressions report a 'significant' slope, and more data makes it worse. Difference the series, or test for cointegration.":"Stationary series: the t-test misbehaves only mildly (autocorrelated errors), and the Dickey–Fuller statistic usually rejects the unit root as φ moves away from 1.");
},st)}};

/* Lesson ts2: ACF and PACF signatures */
SIMS.ts_acf={html:()=>panel(seg("ts_a_m","Model",[["ar1","AR(1)"],["ar2","AR(2), φ₂ = −0.4"],["ma1","MA(1)"],["arma","ARMA(1,1)"]],"ar1")+slider("ts_a_p","AR coefficient φ (φ₁)",-0.9,0.95,0.05,0.6)+slider("ts_a_q","MA coefficient θ",-0.9,0.9,0.05,0.5)+slider("ts_a_n","Observations n",200,3000,100,600)+redraw),
init(root){const st={ts_a_m:"ar1",seed:4};return wire(root,c=>{
 const m=st.ts_a_m,n=c.get("ts_a_n"),p1=(m==="ma1")?0:c.get("ts_a_p"),p2=m==="ar2"?-0.4:0,th=(m==="ma1"||m==="arma")?c.get("ts_a_q"):0;
 c.set("ts_a_p",m==="ma1"?"not used":f1(c.get("ts_a_p"),2));c.set("ts_a_q",(m==="ma1"||m==="arma")?f1(c.get("ts_a_q"),2):"not used");c.set("ts_a_n",n);
 const nz=gauss(rngF(st.seed)),y=new Float64Array(n),B=200;let y1=0,y2=0,e1=0;
 for(let t=-B;t<n;t++){const e=nz(),v=p1*y1+p2*y2+e+th*e1;y2=y1;y1=v;e1=e;if(t>=0)y[t]=v}
 const K=20,ps=[1];for(let j=1;j<400;j++)ps.push(p1*ps[j-1]+(j>=2?p2*ps[j-2]:0)+(j===1?th:0));
 const g=k=>{let s=0;for(let j=0;j+k<400;j++)s+=ps[j]*ps[j+k];return s},g0=g(0),rt=Array.from({length:K},(_,k)=>g(k+1)/g0),pt=ts_pacfv(rt);
 const ra=ts_acfv(y,K),pa=ts_pacfv(ra),band=1.96/Math.sqrt(n);
 const draw=(svg,v,th0,title)=>chart(svg,{L:36,xr:[0,K+1],yr:[-1,1],lines:ts_stems(v,"#9fb4ea").concat([{p:[[0,band],[K+1,band]],c:"#ffffff",w:1,dash:1,o:.7},{p:[[0,-band],[K+1,-band]],c:"#ffffff",w:1,dash:1,o:.7},{p:[[0,0],[K+1,0]],c:"#7d8fbf",w:1}]),dots:th0.map((v2,i)=>[i+1,v2,"#ff5c97",3.5,1]),yt:[-1,-.5,0,.5,1],xt:[1,5,10,15,20],xlab:"lag",title});
 draw(c.svg(0),ra,rt,"Sample ACF (bars) and theory (amber)");draw(c.svg(1),pa,pt,"Sample PACF (bars) and theory (amber)");
 let Q=0;for(let k=1;k<=10;k++)Q+=ra[k-1]**2/(n-k);Q*=n*(n+2);
 const hint={ar1:"PACF cuts off after lag 1; ACF decays like φᵏ",ar2:"PACF cuts off after lag 2; ACF is a damped wave",ma1:"ACF cuts off after lag 1; PACF decays",arma:"both tail off: neither cuts off"}[m];
 c.stats(stat("ρ₁ sample",f1(ra[0],3),"theory "+f1(rt[0],3),1)+stat("PACF at lag 2",f1(pa[1],3),"theory "+f1(pt[1],3))+stat("Ljung–Box Q(10)",f1(Q,1),"white noise 5% critical value 18.3")+stat("Signature",m.toUpperCase(),hint));
 c.note("Dashed lines are ±1.96/√n, the 95% band for white noise. With n in the hundreds, about one lag in twenty pokes outside by chance.");
},st)}};

/* Lesson ts3: GARCH(1,1) volatility clustering */
SIMS.ts_garch={html:()=>panel(slider("ts_g_a","α (reaction to yesterday's shock)",0,0.3,0.01,0.08)+slider("ts_g_b","β (memory of yesterday's variance)",0,0.98,0.01,0.9)+redraw),
init(root){const st={seed:11};return wire(root,c=>{
 let a=c.get("ts_g_a"),b=c.get("ts_g_b");const capped=a+b>0.995;if(capped)b=0.995-a;
 c.set("ts_g_a",f1(a,2));c.set("ts_g_b",f1(b,3)+(capped?" (capped so α + β = 0.995)":""));
 const sd=1.26,V=sd*sd,w=V*(1-a-b),n=4000,nz=gauss(rngF(st.seed)),r=new Float64Array(n),s=new Float64Array(n);let v=V;
 for(let t=0;t<n;t++){s[t]=Math.sqrt(v);r[t]=s[t]*nz();v=w+a*r[t]*r[t]+b*v}
 const pr=[],up=[],dn=[];for(let t=0;t<n;t+=4){pr.push([t,r[t]]);up.push([t,2*s[t]]);dn.push([t,-2*s[t]])}
 const M=Math.min(12,Math.max(...r.map(Math.abs))*1.05);
 chart(c.svg(0),{L:36,xr:[0,n-1],yr:[-M,M],lines:[{p:pr,c:"#9fb4ea",w:1},{p:up,c:"#ff5c97",w:1.4},{p:dn,c:"#ff5c97",w:1.4}],yt:ticks(-M,M,4),xt:[0,2000,4000],xlab:"day",title:"Daily returns (%) and ±2σₜ, 4,000 days"});
 const K=20,ac=ts_acfv(r,K),r2=Array.from(r,x=>x*x),ac2=ts_acfv(r2,K),P=a+b,fourth=P*P+2*a*a<1;
 const rho1=fourth&&a>0?a*(1-a*b-b*b)/(1-2*a*b-b*b):NaN,th=Array.from({length:K},(_,k)=>rho1*P**k);
 chart(c.svg(1),{L:36,xr:[0,K+1],yr:[-0.2,Math.max(0.5,...ac2)*1.05],lines:ts_stems(ac,"#9fb4ea",-0.18,4).concat(ts_stems(ac2,"#ff5c97",0.18,4),[{p:[[0,0],[K+1,0]],c:"#7d8fbf",w:1}]),dots:fourth&&a>0?th.map((y,i)=>[i+1.18,y,"#ffffff",3,1]):[],yt:[0,.25,.5],xt:[1,5,10,15,20],xlab:"lag",title:"ACF of r (teal) and r² (amber); white: theory"});
 const ku=mean(Array.from(r,x=>x**4))/mean(r2)**2,kth=fourth?3*(1-P*P)/(1-P*P-2*a*a):Infinity,hl=P>0?Math.log(.5)/Math.log(P):0;
 c.stats(stat("Kurtosis of returns",f1(ku,2),isFinite(kth)?"theory "+f1(kth,2)+"; normal 3":"theory: infinite",1)+stat("Corr(r²ₜ, r²ₜ₋₁)",f1(ac2[0],3),isFinite(rho1)?"theory "+f1(rho1,3):"no finite 4th moment: no theory value")+stat("Corr(rₜ, rₜ₋₁)",f1(ac[0],3),"theory 0: returns stay uncorrelated")+stat("Persistence α + β",f1(P,3),"half-life of a variance shock "+f1(hl,1)+" days"));
 c.note("Long-run volatility is fixed at 1.26% a day (20% a year); ω = σ²(1 − α − β). Large α makes spiky volatility, large β makes it slow to decay, and their sum sets the half-life. Sample kurtosis converges slowly: press New draw a few times.");
},st)}};

/* Lesson ts4: a pairs trade with z-score bands */
SIMS.ts_pairs={html:()=>panel(slider("ts_p_k","Half-life of the spread (days)",2,60,1,10)+slider("ts_p_z","Entry band |z|",1,3,0.1,2)+seg("ts_p_h","Hedge ratio and bands",[["roll","Rolling 120-day fit"],["full","Full-sample fit (look-ahead)"]],"roll")+seg("ts_p_b","Relation",[["s","Stable, β = 1.2"],["b","β falls to 0.8 on day 500"]],"s")+redraw),
init(root){const st={ts_p_h:"roll",ts_p_b:"s",seed:11};return wire(root,c=>{
 const hl=c.get("ts_p_k"),zb=c.get("ts_p_z"),ph=Math.pow(.5,1/hl);c.set("ts_p_k",hl+" days (φ = "+f1(ph,3)+")");c.set("ts_p_z",f1(zb,1));
 const n=1000,W=120,nz=gauss(rngF(st.seed)),x=new Float64Array(n),y=new Float64Array(n),u=ts_ar1(nz,n,ph,2*Math.sqrt(1-ph*ph));
 x[0]=100;for(let t=1;t<n;t++)x[t]=x[t-1]+nz();for(let t=0;t<n;t++)y[t]=10+(st.ts_p_b==="b"&&t>=500?0.8:1.2)*x[t]+u[t];
 const full=ts_ols(y,x),run=mode=>{const z=new Float64Array(n).fill(NaN),pnl=new Float64Array(n),ent=[];let pos=0,hb=0,k=0;
  for(let t=W;t<n-1;t++){let o,res;if(mode==="full"){o=full;res=y[t]-o.a-o.b*x[t]}else{o=ts_ols(y.subarray(t-W,t),x.subarray(t-W,t));res=y[t]-o.a-o.b*x[t]}
   z[t]=res/o.s;if(pos===0&&Math.abs(z[t])>zb){pos=-Math.sign(z[t]);hb=o.b;k++;ent.push([t,z[t]])}else if(pos!==0&&pos*z[t]>=0)pos=0;
   if(pos)pnl[t+1]=pos*((y[t+1]-y[t])-hb*(x[t+1]-x[t]))}return{z,pnl,ent,k}};
 const A=run(st.ts_p_h),Bm=run(st.ts_p_h==="roll"?"full":"roll");
 const zp=[];for(let t=W;t<n;t+=2)if(isFinite(A.z[t]))zp.push([t,A.z[t]]);const zm=Math.max(4,...zp.map(q=>Math.abs(q[1])));
 chart(c.svg(0),{L:36,xr:[0,n-1],yr:[-zm,zm],lines:[{p:zp,c:"#9fb4ea",w:1.2},{p:[[0,zb],[n-1,zb]],c:"#ff5c97",w:1.2,dash:1},{p:[[0,-zb],[n-1,-zb]],c:"#ff5c97",w:1.2,dash:1},{p:[[0,0],[n-1,0]],c:"#ffffff",w:1,o:.6}],dots:A.ent.map(q=>[q[0],q[1],"#ffffff",3.5,1]),marks:st.ts_p_b==="b"?[{x:500,c:"#ffffff",t:"break",dy:0}]:[],yt:ticks(-zm,zm,4),xt:[0,500,1000],xlab:"day",title:"Spread z-score, bands ±"+f1(zb,1)+" (white dots: entries)"});
 const cum=(p)=>{let s=0;const o=[];for(let t=0;t<n;t+=2){s+=p[t]+(t+1<n?p[t+1]:0);o.push([t,s])}return o},ca=cum(A.pnl),cb=cum(Bm.pnl),all=ca.concat(cb).map(q=>q[1]),lo=Math.min(0,...all),hi=Math.max(1,...all);
 chart(c.svg(1),{L:44,xr:[0,n-1],yr:[lo,hi],lines:[{p:cb,c:"#9fb4ea",w:1.4,o:.8},{p:ca,c:"#ff5c97",w:2.4},{p:[[0,0],[n-1,0]],c:"#7d8fbf",w:1,dash:1}],yt:ticks(lo,hi,4),yf:t=>"₹"+fmt(t),xt:[0,500,1000],xlab:"day",title:"Cumulative P&L: amber this setting, teal the other fit"});
 const pp=Array.from(A.pnl).slice(W),sh=vari(pp)>0?mean(pp)/Math.sqrt(vari(pp))*Math.sqrt(252):0,df=ts_df(Array.from(y,(v,i)=>v-full.a-full.b*x[i]));
 c.stats(stat("Total P&L, one unit of spread","₹"+f1(A.pnl.reduce((s,v)=>s+v,0),1),A.k+" trades",1)+stat("Annualised Sharpe",f1(sh,2),"before costs")+stat("Engle–Granger t, full sample",f1(df.t,2),"5% critical value about −3.34")+stat("Full-sample hedge ratio",f1(full.b,3),st.ts_p_b==="b"?"truth: 1.2, then 0.8":"truth 1.2"));
 c.note(st.ts_p_b==="b"?"After the break the old spread is a random walk. The rolling fit adapts only after 120 days; meanwhile the rule keeps fading a move that is permanent.":st.ts_p_h==="full"?"The full-sample fit knows the spread's true mean and spread over the whole test. That knowledge did not exist on day 121.":"A slow spread (long half-life) gives few round trips and long losing stretches; a fast one trades often. Costs would eat a lot of the fast version.");
},st)}};

/* Lesson ts5: Kalman filter for a drifting hedge ratio */
SIMS.ts_kalman={html:()=>panel(slider("ts_k_q","How fast the true β drifts, sd per day (log scale)",-2.7,-1.3,0.05,-1.7)+slider("ts_k_r","Observation noise sd (₹)",0.5,5,0.1,2)+slider("ts_k_m","Filter's assumed Q ÷ true Q (log scale)",-2,2,0.1,0)+slider("ts_k_w","Rolling OLS window (days)",20,250,10,60)+redraw),
init(root){const st={seed:14};return wire(root,c=>{
 const sq=10**c.get("ts_k_q"),Q=sq*sq,Rs=c.get("ts_k_r"),R=Rs*Rs,mult=10**c.get("ts_k_m"),W=c.get("ts_k_w");
 c.set("ts_k_q",f1(sq,4));c.set("ts_k_r",f1(Rs,1));c.set("ts_k_m",(mult>=1?f1(mult,1):f1(mult,2))+"×");c.set("ts_k_w",W);
 const n=800,nz=gauss(rngF(st.seed)),x=new Float64Array(n),be=new Float64Array(n),y=new Float64Array(n);x[0]=50;be[0]=1;
 for(let t=0;t<n;t++){if(t){x[t]=x[t-1]+0.5*nz();be[t]=be[t-1]+sq*nz()}y[t]=be[t]*x[t]+Rs*nz()}
 const Qf=Q*mult,kb=new Float64Array(n),kp=new Float64Array(n),ro=new Float64Array(n).fill(NaN);let b=0,P=10,gain=0;
 for(let t=0;t<n;t++){P+=Qf;const F=x[t]*x[t]*P+R,K=P*x[t]/F;b+=K*(y[t]-x[t]*b);P*=(1-K*x[t]);kb[t]=b;kp[t]=P;gain=K*x[t]}
 let sxy=0,sxx=0;for(let t=0;t<n;t++){sxy+=x[t]*y[t];sxx+=x[t]*x[t];if(t>=W){sxy-=x[t-W]*y[t-W];sxx-=x[t-W]*x[t-W]}if(t>=W-1)ro[t]=sxy/sxx}
 const T0=Math.max(100,W),pts=f=>{const o=[];for(let t=T0;t<n;t+=2)o.push([t,f(t)]);return o};
 const lo=Math.min(...be.slice(T0),...kb.slice(T0))-0.05,hi=Math.max(...be.slice(T0),...kb.slice(T0))+0.05;
 chart(c.svg(0),{L:40,xr:[T0,n-1],yr:[lo,hi],lines:[{p:pts(t=>ro[t]),c:"#9fb4ea",w:1.4},{p:pts(t=>be[t]),c:"#ffffff",w:2},{p:pts(t=>kb[t]),c:"#ff5c97",w:2}],yt:ticks(lo,hi,4),xt:[T0,n-1],xlab:"day",title:"True β (white), Kalman (amber), rolling OLS (teal)"});
 const ek=pts(t=>kb[t]-be[t]),er=pts(t=>ro[t]-be[t]),bd=pts(t=>1.96*Math.sqrt(kp[t])),em=Math.max(...ek.map(q=>Math.abs(q[1])),...bd.map(q=>q[1]))*1.3;
 chart(c.svg(1),{L:44,xr:[T0,n-1],yr:[-em,em],lines:[{p:er,c:"#9fb4ea",w:1.2,o:.8},{p:ek,c:"#ff5c97",w:1.8},{p:bd,c:"#ffffff",w:1,dash:1},{p:bd.map(q=>[q[0],-q[1]]),c:"#ffffff",w:1,dash:1}],yt:ticks(-em,em,4),xt:[T0,n-1],xlab:"day",title:"Estimation error; dashed: Kalman ±1.96 posterior sd"});
 let sk=0,sr=0,inb=0,m=0;for(let t=T0;t<n;t++){sk+=(kb[t]-be[t])**2;sr+=(ro[t]-be[t])**2;if(Math.abs(kb[t]-be[t])<1.96*Math.sqrt(kp[t]))inb++;m++}
 c.stats(stat("RMSE, Kalman",f1(Math.sqrt(sk/m),4),"",1)+stat("RMSE, rolling OLS",f1(Math.sqrt(sr/m),4),W+"-day window")+stat("Errors inside the ±1.96 sd band",pct(inb/m),"95% if the filter's Q and R are right")+stat("Weight on today's observation",f1(gain,3),"Kalman gain × x, at the last step"));
 c.note(Math.abs(Math.log10(mult))<0.15?"With the right noise levels the filter is the best possible linear estimate, and its own error band is honest. Move the third slider to mis-specify Q.":mult>1?"The filter thinks β moves faster than it does: it chases noise and its band is too wide.":"The filter thinks β is nearly constant: it lags the truth and its band is far too narrow, so errors fall outside it.");
},st)}};

/* Lesson ts6: a two-regime hidden Markov model */
SIMS.ts_hmm={html:()=>panel(slider("ts_h_p","Stay probability in each regime",0.8,0.995,0.005,0.97)+slider("ts_h_v","Turbulent vol ÷ calm vol",1,5,0.1,2.5)+slider("ts_h_n","Days",250,2000,50,1000)+redraw),
init(root){const st={seed:16};return wire(root,c=>{
 const p=c.get("ts_h_p"),vr=c.get("ts_h_v"),n=c.get("ts_h_n");c.set("ts_h_p",f1(p,3)+" (spells of "+f1(1/(1-p),0)+" days)");c.set("ts_h_v",f1(vr,1)+"×");c.set("ts_h_n",n);
 const R=rngF(st.seed),nz=gauss(R),sd=[0.8,0.8*vr],mu=[0.04,-0.06],s=new Int8Array(n),r=new Float64Array(n);
 s[0]=R()<.5?1:0;for(let t=0;t<n;t++){if(t&&R()>p)s[t]=1-s[t-1];else if(t)s[t]=s[t-1];r[t]=mu[s[t]]+sd[s[t]]*nz()}
 const em=(x,k)=>Math.exp(-0.5*((x-mu[k])/sd[k])**2)/(sd[k]*Math.sqrt(2*Math.PI)),lp=[Math.log(p),Math.log(1-p)];
 const f=new Float64Array(n);let a0=.5*em(r[0],0),a1=.5*em(r[0],1),ll=Math.log(a0+a1),c0=a0+a1;a0/=c0;a1/=c0;f[0]=a1;
 for(let t=1;t<n;t++){const b0=(a0*p+a1*(1-p))*em(r[t],0),b1=(a0*(1-p)+a1*p)*em(r[t],1),cc=b0+b1;ll+=Math.log(cc);a0=b0/cc;a1=b1/cc;f[t]=a1}
 let d0=Math.log(.5*em(r[0],0)),d1=Math.log(.5*em(r[0],1));const bk=new Int8Array(2*n);
 for(let t=1;t<n;t++){const s00=d0+lp[0],s10=d1+lp[1],s01=d0+lp[1],s11=d1+lp[0];bk[2*t]=s10>s00?1:0;bk[2*t+1]=s11>s01?1:0;d0=Math.max(s00,s10)+Math.log(em(r[t],0));d1=Math.max(s01,s11)+Math.log(em(r[t],1))}
 const vp=new Int8Array(n);vp[n-1]=d1>d0?1:0;for(let t=n-1;t>0;t--)vp[t-1]=bk[2*t+vp[t]];
 const M=Math.max(...r.map(Math.abs))*1.05;
 chart(c.svg(0),{L:36,xr:[0,n-1],yr:[-M,M],dots:Array.from(r,(v,t)=>[t,v,s[t]?"#ff5c97":"#9fb4ea",1.8,.8]),yt:ticks(-M,M,4),xt:[0,Math.round(n/2),n-1],xlab:"day",title:"Daily returns (%): amber days are truly turbulent"});
 const step=Math.max(1,Math.floor(n/400)),fp=[],tp=[],vpp=[];for(let t=0;t<n;t+=step){fp.push([t,f[t]]);tp.push([t,s[t]*1.04-0.02]);vpp.push([t,vp[t]*0.96+0.02])}
 chart(c.svg(1),{L:36,xr:[0,n-1],yr:[-0.05,1.05],lines:[{p:tp,c:"#9fb4ea",w:3,o:.6},{p:fp,c:"#ff5c97",w:1.4},{p:vpp,c:"#ffffff",w:1.4,dash:1}],yt:[0,.5,1],xt:[0,Math.round(n/2),n-1],xlab:"day",title:"P(turbulent | data so far) amber; Viterbi white; truth teal"});
 let accV=0,accF=0,sw=0;for(let t=0;t<n;t++){if(vp[t]===s[t])accV++;if((f[t]>.5)===(s[t]===1))accF++;if(t&&s[t]!==s[t-1])sw++}
 const m1=mean(Array.from(r)),v1=vari(Array.from(r));let l1=0;for(const x of r)l1+=-0.5*(x-m1)**2/v1-0.5*Math.log(2*Math.PI*v1);
 c.stats(stat("Viterbi path correct",pct(accV/n),"most likely whole path",1)+stat("Filtered P > ½ correct",pct(accF/n),"uses only past data")+stat("Average spell length",f1(n/(sw+1),1)+" days","theory 1/(1 − p) = "+f1(1/(1-p),1))+stat("Log-likelihood gain per day",f1((ll-l1)/n,3),"HMM vs one normal"));
 c.note("The filter uses the true parameters here; with real data they must be estimated (Baum–Welch), which adds error. As the two vols get closer, the regimes become almost impossible to tell apart.");
},st)}};
