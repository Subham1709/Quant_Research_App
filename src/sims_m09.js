/* ---------- Module 9: Volatility modelling ---------- */

/* Helpers, prefixed m9 to stay out of other modules' way */
function m9N(x){const a=Math.abs(x),e=Math.exp(-a*a/2);let c;   /* Hart's algorithm (West 2005), double precision */
 if(a<7.07106781186547){const n=((((((0.0352624965998911*a+0.700383064443688)*a+6.37396220353165)*a+33.912866078383)*a+112.079291497871)*a+221.213596169931)*a+220.206867912376);
  const d=(((((((0.0883883476483184*a+1.75566716318264)*a+16.064177579207)*a+86.7807322029461)*a+296.564248779674)*a+637.333633378831)*a+793.826512519948)*a+440.413735824752);c=e*n/d}
 else if(a<37)c=e/(a+1/(a+2/(a+3/(a+4/(a+0.65)))))/2.506628274631;else c=0;
 return x>0?1-c:c}
/* Black call on a forward F with zero rates, and its implied vol (Newton inside a bisection bracket) */
function m9call(F,K,T,s){if(s<=0||T<=0)return Math.max(F-K,0);const q=s*Math.sqrt(T),d=Math.log(F/K)/q+q/2;return F*m9N(d)-K*m9N(d-q)}
function m9iv(P,F,K,T){const lo0=Math.max(F-K,0);if(!(P>lo0+1e-12)||P>=F)return NaN;let lo=1e-4,hi=4,s=0.2;
 for(let i=0;i<60;i++){const c=m9call(F,K,T,s),q=Math.sqrt(T),d=Math.log(F/K)/(s*q)+s*q/2,v=F*phi(d)*q;if(c>P)hi=s;else lo=s;let ns=s-(c-P)/v;if(!(ns>lo&&ns<hi))ns=(lo+hi)/2;if(Math.abs(ns-s)<1e-10){s=ns;break}s=ns}return s}
/* complex numbers as [re, im] */
const m9c={add:(a,b)=>[a[0]+b[0],a[1]+b[1]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1]],mul:(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],
 div:(a,b)=>{const d=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]},
 exp:a=>{const e=Math.exp(a[0]);return[e*Math.cos(a[1]),e*Math.sin(a[1])]},log:a=>[Math.log(Math.hypot(a[0],a[1])),Math.atan2(a[1],a[0])],
 sqrt:a=>{const r=Math.hypot(a[0],a[1]);let re=Math.sqrt((r+a[0])/2),im=Math.sqrt(Math.max(r-a[0],0)/2);if(a[1]<0)im=-im;return[re,im]},sc:(a,s)=>[a[0]*s,a[1]*s]};
/* Heston characteristic function of ln(S_T/S_0), zero rates, evaluated at u - i/2 (Lewis), little-trap form */
function m9hcf(ur,T,v0,kap,th,xi,rho){const C=m9c,a=[kap-rho*xi/2,-rho*xi*ur],b=ur*ur+0.25,d=C.sqrt(C.add(C.mul(a,a),[xi*xi*b,0]));
 const g=C.div(C.sub(a,d),C.add(a,d)),e=C.exp(C.sc(d,-T)),amd=C.sub(a,d),one=[1,0];
 const Dv=C.mul(C.sc(amd,1/(xi*xi)),C.div(C.sub(one,e),C.sub(one,C.mul(g,e))));
 const Cc=C.sc(C.sub(C.sc(amd,T),C.sc(C.log(C.div(C.sub(one,C.mul(g,e)),C.sub(one,g))),2)),kap*th/(xi*xi));
 return C.exp(C.add(Cc,C.sc(Dv,v0)))}
/* Heston calls for many strikes at one expiry, S0 = 1 (Lewis 2000): C = 1 - sqrt(K)/pi * int Re[e^{iu ln(1/K)} phi(u - i/2)] / (u^2 + 1/4) du */
function m9heston(Ks,T,p){const n=320,umax=Math.min(400,60/Math.sqrt(T*Math.max(p.v0,0.01))+20),h=umax/n,cf=[];
 for(let j=0;j<=n;j++){const u=j*h;cf.push([u,m9hcf(u,T,p.v0,p.kap,p.th,p.xi,p.rho)])}
 return Ks.map(K=>{const x=-Math.log(K);let s=0;for(let j=0;j<=n;j++){const[u,f]=cf[j],w=(j===0||j===n)?0.5:1;s+=w*(f[0]*Math.cos(u*x)-f[1]*Math.sin(u*x))/(u*u+0.25)}return 1-Math.sqrt(K)/Math.PI*s*h})}
function m9corr(a,b){const ma=mean(a),mb=mean(b);let s=0,x=0,y=0;for(let i=0;i<a.length;i++){s+=(a[i]-ma)*(b[i]-mb);x+=(a[i]-ma)**2;y+=(b[i]-mb)**2}return s/Math.sqrt(x*y)}
const m9line=(bins,c,w)=>({p:bins.flatMap(b=>[[b.a,b.y],[b.b,b.y]]),c,w:w||2});

/* Lesson vo1: range estimators against close-to-close */
SIMS.vo_range={html:()=>panel(slider("vo_r_n","Days in each window",5,63,1,21)+seg("vo_r_m","Prices per day",[["13","13 (30 min)"],["78","78 (5 min)"],["390","390 (1 min)"]],"78")+seg("vo_r_g","Overnight gap",[["0","None"],["1","30% of daily variance"]],"0")+redraw),
init(root){const st={vo_r_m:"78",vo_r_g:"0",seed:4};return wire(root,c=>{
 const n=c.get("vo_r_n"),m=+st.vo_r_m,gap=st.vo_r_g==="1";c.set("vo_r_n",n+" days");
 const sig=0.20,vd=sig*sig/252,vg=gap?0.3*vd:0,vi=vd-vg,sdi=Math.sqrt(vi/m),dr=-vi/(2*m),sg=Math.sqrt(vg),D=2016;
 const nz=gauss(rngF(st.seed)),O=new Float64Array(D),Cc=new Float64Array(D),H=new Float64Array(D),L=new Float64Array(D);
 for(let d=0;d<D;d++){let x=0,h=0,l=0;for(let j=0;j<m;j++){x+=dr+sdi*nz();if(x>h)h=x;if(x<l)l=x}O[d]=sg*nz();Cc[d]=x;H[d]=h;L[d]=l}
 const k2=2*Math.log(2)-1,cc=d=>(O[d]+Cc[d])**2,gk=d=>0.5*(H[d]-L[d])**2-k2*Cc[d]**2,rs=d=>H[d]*(H[d]-Cc[d])+L[d]*(L[d]-Cc[d]),pk=d=>(H[d]-L[d])**2/(4*Math.log(2));
 const kz=0.34/(1.34+(n+1)/(n-1));
 const win=s=>{let so=0,so2=0,sc=0,sc2=0,src=0,sgk=0,scc=0,scc2=0;for(let d=s;d<s+n;d++){so+=O[d];so2+=O[d]**2;sc+=Cc[d];sc2+=Cc[d]**2;src+=rs(d);sgk+=gk(d);const t=O[d]+Cc[d];scc+=t;scc2+=t*t}
  const vo=(so2-so*so/n)/(n-1),vc=(sc2-sc*sc/n)/(n-1),vcc=(scc2-scc*scc/n)/(n-1);
  return{cc:Math.sqrt(252*vcc),gk:Math.sqrt(252*Math.max(sgk/n,0)),yz:Math.sqrt(252*Math.max(vo+kz*vc+(1-kz)*src/n,0))}};
 const roll=[];for(let s=0;s+n<=300;s+=1)roll.push([s+n,win(s)]);
 const A=roll.flatMap(q=>[q[1].cc,q[1].gk,q[1].yz]),y0=Math.max(0,Math.min(...A)*0.95),y1=Math.max(...A)*1.05;
 chart(c.svg(0),{xr:[n,300],yr:[y0,y1],lines:[{p:[[n,sig],[300,sig]],c:"#ffffff",w:1.5,dash:1},{p:roll.map(q=>[q[0],q[1].cc]),c:"#f6c768",w:2},{p:roll.map(q=>[q[0],q[1].gk]),c:"#9cc9c4",w:2},{p:roll.map(q=>[q[0],q[1].yz]),c:"#ff9e7a",w:1.6}],
  yt:ticks(y0,y1,4),yf:t=>pct(t,0),xt:ticks(n,300,4),xlab:"day",title:"Rolling vol: close-to-close amber, GK teal, YZ coral"});
 const W=[];for(let s=0;s+n<=D;s+=n)W.push(win(s));
 const lo=0.05,hi=0.38,nb=26,hc=histBars(W.map(w=>w.cc),lo,hi,nb,1),hg=histBars(W.map(w=>w.gk),lo,hi,nb,1),hy=histBars(W.map(w=>w.yz),lo,hi,nb,1);
 const ym=Math.max(...hc.map(b=>b.y),...hg.map(b=>b.y),...hy.map(b=>b.y))*1.1;
 chart(c.svg(1),{L:14,xr:[lo,hi],yr:[0,ym],lines:[m9line(hc,"#f6c768"),m9line(hg,"#9cc9c4"),m9line(hy,"#ff9e7a",1.6)],marks:[{x:sig,c:"#ffffff",t:"true 20%"}],xt:[0.1,0.2,0.3],xf:t=>pct(t,0),xlab:"window estimate",title:W.length+" separate "+n+"-day windows"});
 let a1=0,a2=0,b1=0,b2=0,p1=0,p2=0;for(let d=0;d<D;d++){const x=cc(d),y=gk(d),z=pk(d);a1+=x;a2+=x*x;b1+=y;b2+=y*y;p1+=z;p2+=z*z}
 const vC=a2/D-(a1/D)**2,vG=b2/D-(b1/D)**2,vP=p2/D-(p1/D)**2;
 const sdw=k=>Math.sqrt(vari(W.map(w=>w[k])));
 c.stats(stat("GK efficiency per day",f1(vC/vG,1)+"×","theory 7.4 (no gap, continuous path)",1)+stat("Parkinson efficiency",f1(vC/vP,1)+"×","theory 4.9")+stat("GK bias",pct(b1/D/vd-1,0),"of true variance"+(gap?" (misses the gap)":""))+stat("Close-to-close sd",pct(sdw("cc"),1),"theory σ/√(2n) = "+pct(sig/Math.sqrt(2*n),1))+stat("Yang–Zhang sd",pct(sdw("yz"),1),"mean "+pct(mean(W.map(w=>w.yz)),1)));
 c.note("True vol is 20% a year throughout. Coarse sampling misses the true high and low, so range estimators read low; an overnight gap is invisible to Garman–Klass but not to Yang–Zhang or close-to-close.");
},st)}};

/* Lesson vo2: GJR-GARCH paths, leverage and the term structure */
SIMS.vo_gjr={html:()=>panel(slider("vo_g_a","Reaction to any shock α",0,0.15,0.005,0.03)+slider("vo_g_g","Extra reaction to falls γ",0,0.25,0.005,0.10)+slider("vo_g_b","Memory β",0.75,0.97,0.005,0.90)+redraw),
init(root){const st={seed:6};return wire(root,c=>{
 let a=c.get("vo_g_a"),g=c.get("vo_g_g"),b=c.get("vo_g_b");c.set("vo_g_a",f1(a,3));c.set("vo_g_g",f1(g,3));c.set("vo_g_b",f1(b,3));
 const P=a+g/2+b,V=0.04/252,ok=P<0.999,om=V*(1-Math.min(P,0.999)),nz=gauss(rngF(st.seed)),n=20000;
 const r=new Float64Array(n),h=new Float64Array(n);h[0]=V;for(let t=0;t<n;t++){r[t]=Math.sqrt(h[t])*nz();if(t+1<n)h[t+1]=om+(a+(r[t]<0?g:0))*r[t]*r[t]+b*h[t]}
 const pts=[];for(let t=0;t<1500;t++)pts.push([t,Math.sqrt(252*h[t])]);const ymax=Math.min(Math.max(...pts.map(q=>q[1]))*1.05,1.5);
 chart(c.svg(0),{xr:[0,1500],yr:[0,ymax],lines:[{p:[[0,0.2],[1500,0.2]],c:"#ffffff",w:1.2,dash:1},{p:pts,c:"#f6c768",w:1.4}],yt:ticks(0,ymax,4),yf:t=>pct(t,0),xt:[0,500,1000,1500],xlab:"day",title:"Annualised GJR volatility, long run 20%"});
 const Pc=Math.min(P,0.999),avg=(s1,T)=>Math.sqrt(252*(V+(s1-V)*(1-Pc**T)/((1-Pc)*T)));
 const Ts=[];for(let T=1;T<=252;T+=3)Ts.push(T);
 chart(c.svg(1),{xr:[1,252],yr:[0.1,0.42],lines:[{p:[[1,0.2],[252,0.2]],c:"#ffffff",w:1.2,dash:1},{p:Ts.map(T=>[T,avg(4*V,T)]),c:"#f6c768",w:2.4},{p:Ts.map(T=>[T,avg(0.36*V,T)]),c:"#9cc9c4",w:2.4}],yt:[0.1,0.2,0.3,0.4],yf:t=>pct(t,0),xt:[1,63,126,189,252],xlab:"horizon (trading days)",title:"Average forecast vol: from 40% amber, from 12% teal"});
 const ab=[],lv=[];for(let t=0;t+1<n;t++){ab.push(Math.abs(r[t+1]));lv.push(r[t])}
 const M=3*a*a+3*a*g+1.5*g*g,Q=M+2*b*(P-b)+b*b,kth=Q<1?3*(1-P*P)/(1-Q):Infinity;
 let m2=0,m4=0;for(let t=0;t<n;t++){m2+=r[t]**2;m4+=r[t]**4}const ku=m4/n/((m2/n)**2);
 const nic=s=>Math.sqrt((om+(a+(s<0?g:0))*s*s*V+b*V)/V);
 c.stats(stat("Persistence α + γ/2 + β",f1(P,3),ok?"half-life "+(P>0?Math.round(Math.log(2)/-Math.log(P)):0)+" days":"non-stationary: capped at 0.999",1)+stat("Next-day vol after −2 sd / +2 sd",f1(nic(-2),2)+" / "+f1(nic(2),2),"× long-run vol")+stat("Leverage corr(rₜ, |rₜ₊₁|)",f1(m9corr(lv,ab),3),"zero when γ = 0")+stat("Kurtosis of returns",f1(ku,1),"theory "+(isFinite(kth)?f1(kth,1):"infinite")));
 c.note("ω is set so the long-run vol stays at 20%. γ makes falls raise vol more than rallies; β sets how slowly a spike decays, and the term structure decays at the same speed.");
},st)}};

/* Lesson vo3: one SVI slice, its smile and its density */
SIMS.vo_svi={html:()=>panel(slider("vo_s_a","Level a",-0.02,0.05,0.001,0.002)+slider("vo_s_b","Wing size b",0,0.6,0.005,0.08)+slider("vo_s_r","Tilt ρ",-0.95,0.95,0.01,-0.7)+slider("vo_s_m","Shift m",-0.3,0.3,0.01,0.02)+slider("vo_s_s","Curvature σ",0.005,0.5,0.005,0.1)),
init(root){return wire(root,c=>{
 const a=c.get("vo_s_a"),b=c.get("vo_s_b"),rho=c.get("vo_s_r"),m=c.get("vo_s_m"),s=c.get("vo_s_s"),T=0.25;
 c.set("vo_s_a",f1(a,3));c.set("vo_s_b",f1(b,3));c.set("vo_s_r",f1(rho,2));c.set("vo_s_m",f1(m,2));c.set("vo_s_s",f1(s,3));
 const w=k=>a+b*(rho*(k-m)+Math.sqrt((k-m)**2+s*s)),w1=k=>b*(rho+(k-m)/Math.sqrt((k-m)**2+s*s)),w2=k=>b*s*s/((k-m)**2+s*s)**1.5;
 const g=k=>{const W=w(k),d=w1(k);return(1-k*d/(2*W))**2-d*d/4*(1/W+0.25)+w2(k)/2};
 const ks=[];for(let k=-0.8;k<=0.6+1e-9;k+=0.01)ks.push(+k.toFixed(3));
 const iv=ks.map(k=>[k,w(k)>0?Math.sqrt(w(k)/T):NaN]),lee=ks.filter(k=>Math.abs(k)>0.005).map(k=>[k,Math.sqrt(2*Math.abs(k)/T)]);
 const good=iv.filter(q=>isFinite(q[1])).map(q=>q[1]),y1=Math.min(Math.max(...good,0.3)*1.1,2.5);
 chart(c.svg(0),{xr:[-0.8,0.6],yr:[0,y1],lines:[{p:lee,c:"#ffffff",w:1.2,dash:1},{p:iv,c:"#f6c768",w:2.6}],yt:ticks(0,y1,4),yf:t=>pct(t,0),xt:[-0.8,-0.4,0,0.4],xlab:"k = ln(K/F)",title:"Implied vol, 3 months (white: Lee's wing limit)"});
 const kd=[];for(let k=-1.2;k<=0.8+1e-9;k+=0.005)kd.push(k);let mass=0,gmin=Infinity,kmin=0,neg=0;
 const dens=kd.map(k=>{const W=w(k);if(!(W>0))return[k,NaN];const d2=-k/Math.sqrt(W)-Math.sqrt(W)/2,G=g(k),p=G/Math.sqrt(2*Math.PI*W)*Math.exp(-d2*d2/2);if(G<gmin){gmin=G;kmin=k}mass+=p*0.005;if(p<0)neg+=p*0.005;return[k,p]});
 const ok=dens.filter(q=>isFinite(q[1])),pmax=Math.max(...ok.map(q=>q[1]),0.1),pmin=Math.min(0,...ok.map(q=>q[1]));
 chart(c.svg(1),{xr:[-1.2,0.8],yr:[pmin*1.1,pmax*1.1],lines:[{p:[[-1.2,0],[0.8,0]],c:"#ffffff",w:1,dash:1},{p:ok,c:"#9cc9c4",w:2.4},{p:ok.map(q=>[q[0],q[1]<0?q[1]:NaN]).filter(q=>isFinite(q[1])),c:"#ff9e7a",w:3}],yt:ticks(pmin,pmax,3),xt:[-1,-0.5,0,0.5],xlab:"ln(S_T/F)",title:"Implied density of the log return"});
 const wmin=a+b*s*Math.sqrt(1-rho*rho);
 c.stats(stat("ATM vol",w(0)>0?pct(Math.sqrt(w(0)/T),1):"undefined","3-month slice",1)+stat("Minimum of g(k)",f1(gmin,3),gmin<0?"butterfly arbitrage near k = "+f1(kmin,2):"no butterfly arbitrage")+stat("Wing slopes b(1−ρ), b(1+ρ)",f1(b*(1-rho),2)+", "+f1(b*(1+rho),2),"Lee: each at most 2")+stat("Minimum total variance",f1(wmin,4),wmin<0?"negative: not a valid smile":"must be ≥ 0")+stat("Negative 'probability'",neg<0?f1(neg,4):"0","density mass below zero"));
 c.note("Defaults are the equity slice of cell vo3a. A valid slice needs g(k) ≥ 0 everywhere and wing slopes no steeper than Lee's limit.");
},{})}};

/* Lesson vo4: the Heston smile and its skew term structure */
SIMS.vo_heston={html:()=>panel(slider("vo_h_r","Spot–vol correlation ρ",-0.95,0.5,0.05,-0.7)+slider("vo_h_x","Vol of vol ξ",0.1,1.2,0.05,0.5)+slider("vo_h_k","Mean reversion κ",0.3,5,0.1,1.5)),
init(root){return wire(root,c=>{
 const p={rho:c.get("vo_h_r"),xi:c.get("vo_h_x"),kap:c.get("vo_h_k"),v0:0.04,th:0.04};c.set("vo_h_r",f1(p.rho,2));c.set("vo_h_x",f1(p.xi,2));c.set("vo_h_k",f1(p.kap,1));
 const exps=[[1/12,"#f6c768"],[0.5,"#9cc9c4"],[2,"#ff9e7a"]],xs=[];for(let x=-0.5;x<=0.3+1e-9;x+=0.025)xs.push(x);
 const lines=[],all=[];exps.forEach(([T,col])=>{const ks=xs.map(x=>x*Math.sqrt(T/0.25)),Ks=ks.map(k=>Math.exp(k)),P=m9heston(Ks,T,p);
  const pts=ks.map((k,i)=>[xs[i],m9iv(P[i],1,Ks[i],T)]).filter(q=>isFinite(q[1]));pts.forEach(q=>all.push(q[1]));lines.push({p:pts,c:col,w:2.4})});
 const y0=Math.max(0,Math.min(...all)*0.9),y1=Math.max(...all)*1.08;
 chart(c.svg(0),{xr:[-0.5,0.3],yr:[y0,y1],lines,yt:ticks(y0,y1,4),yf:t=>pct(t,0),xt:[-0.4,-0.2,0,0.2],xf:t=>f1(t,1),xlab:"k / √(T/0.25)",title:"Smiles: 1 month amber, 6 months teal, 2 years coral"});
 const Tg=[],sk=[];for(let i=0;i<=14;i++){const T=0.02*Math.pow(250,i/14);const dk=0.04*Math.sqrt(T),Ks=[Math.exp(-dk),Math.exp(dk)],P=m9heston(Ks,T,p),a=m9iv(P[0],1,Ks[0],T),b=m9iv(P[1],1,Ks[1],T);
  if(isFinite(a)&&isFinite(b)&&b<a){Tg.push(T);sk.push(-(b-a)/(2*dk))}}
 const pts=Tg.map((T,i)=>[Math.log10(T),Math.log10(sk[i])]);
 if(pts.length>1){const ya=Math.min(...pts.map(q=>q[1]))-0.15,yb=Math.max(...pts.map(q=>q[1]))+0.15,mid=pts[Math.floor(pts.length/2)];
  chart(c.svg(1),{xr:[Math.log10(0.02),Math.log10(5)],yr:[ya,yb],lines:[{p:[[Math.log10(0.02),mid[1]+0.5*(mid[0]-Math.log10(0.02))],[Math.log10(5),mid[1]-0.5*(Math.log10(5)-mid[0])]],c:"#ffffff",w:1.2,dash:1},{p:pts,c:"#f6c768",w:2.4}],dots:pts.map(q=>[q[0],q[1],"#f6c768",3,1]),
   yt:ticks(ya,yb,3),yf:t=>fmt(10**t),xt:[Math.log10(0.05),Math.log10(0.25),Math.log10(1),Math.log10(5)],xf:t=>fmt(10**t),xlab:"expiry in years (log)",title:"ATM skew |dσ/dk| (log-log), white slope −½"})}
 else chart(c.svg(1),{xr:[0,1],yr:[0,1],title:"Skew is zero or positive: set ρ below 0"});
 const atm=T=>m9iv(m9heston([1],T,p)[0],1,1,T),fel=2*p.kap*p.th/(p.xi*p.xi);
 const sl=Tg.length>3?(Math.log(sk[sk.length-1])-Math.log(sk[sk.length-3]))/(Math.log(Tg[Tg.length-1])-Math.log(Tg[Tg.length-3])):NaN;
 c.stats(stat("Feller ratio 2κθ/ξ²",f1(fel,2),fel>=1?"variance stays positive":"variance can touch zero",1)+stat("1-month ATM vol",pct(atm(1/12),2),"v₀ = θ: 20% vol")+stat("2-year ATM vol",pct(atm(2),2),"below 20%: vol-of-vol convexity")+stat("Long-end skew slope",isFinite(sl)?f1(sl,2):"–","log-log, 2 to 5 years; Heston tends to −1"));
 c.note("Prices by Fourier integration of the characteristic function (Lewis form), then implied vols by Newton. ρ tilts the smile, ξ bends it, κ makes both fade faster with expiry.");
},{})}};

/* Lesson vo5: delta-hedged straddle P&L against realised vol, and a variance swap */
SIMS.vo_varswap={html:()=>panel(slider("vo_v_i","Implied vol you sell at",10,40,1,20)+slider("vo_v_r","Typical realised vol",10,40,1,20)+seg("vo_v_f","Hedge",[["1","Daily"],["5","Weekly"]],"1")+redraw),
init(root){const st={vo_v_f:"1",seed:8};return wire(root,c=>{
 const si=c.get("vo_v_i")/100,rc=c.get("vo_v_r")/100,every=+st.vo_v_f;c.set("vo_v_i",Math.round(si*100)+"%");c.set("vo_v_r",Math.round(rc*100)+"%");
 const S0=100,K=100,T=0.25,m=63,dt=T/m,np=300,R=rngF(st.seed),nz=gauss(R);
 const gk=(S,tau)=>{if(tau<=1e-9)return[Math.abs(S-K),S>K?1:-1,0];const q=si*Math.sqrt(tau),d=Math.log(S/K)/q+q/2;return[S*(2*m9N(d)-1)-K*(2*m9N(d-q)-1),2*m9N(d)-1,2*phi(d)/(S*q)]};
 const vega=2*S0*phi(si*Math.sqrt(T)/2)*Math.sqrt(T),N=vega/(2*si);
 const sc=[],vs=[],PL=[],RV=[],F=[],th=[];let path0=null;
 for(let p=0;p<np;p++){const sr=Math.max(0.03,rc*(0.7+0.6*R()));let S=S0,pl=0,fo=0,rv=0,D=0,G=0,Sh=S0;const cum=p===0?[[0,0,0]]:null;
  for(let i=0;i<m;i++){const tau=T-i*dt;if(i%every===0){const g=gk(S,tau);D=g[1];G=g[2];Sh=S}
   const Sn=S*Math.exp(-0.5*sr*sr*dt+sr*Math.sqrt(dt)*nz()),r=Math.log(Sn/S);rv+=r*r;
   pl+=-(gk(Sn,tau-dt)[0]-gk(S,tau)[0])+D*(Sn-S);fo+=0.5*gk(S,tau)[2]*S*S*(si*si*dt-(Sn/S-1)**2);S=Sn;if(cum)cum.push([(i+1)/m*63,pl,fo])}
  const rvo=Math.sqrt(rv/T);sc.push([rvo,pl]);vs.push([rvo,N*(si*si-rvo*rvo)]);PL.push(pl);RV.push(rvo);F.push(fo);
  const q=sr*Math.sqrt(T),dd=q/2;th.push(gk(S0,T)[0]-(S0*(2*m9N(dd)-1)-K*(2*m9N(dd-q)-1)));if(cum)path0=cum}
 const xs=RV,x0=Math.min(...xs)*0.95,x1=Math.max(...xs)*1.05,ys=PL.concat(vs.map(q=>q[1])),y0=Math.min(...ys)*1.1,y1=Math.max(...ys)*1.1;
 chart(c.svg(0),{xr:[x0,x1],yr:[Math.min(y0,-0.5),Math.max(y1,0.5)],lines:[{p:[[x0,0],[x1,0]],c:"#ffffff",w:1.2,dash:1}],dots:sc.map(q=>[q[0],q[1],"#f6c768",2.4,.7]).concat(vs.map(q=>[q[0],q[1],"#9cc9c4",2,.9])),marks:[{x:si,c:"#ffffff",t:"implied"}],
  yt:ticks(Math.min(y0,-0.5),Math.max(y1,0.5),4),yf:t=>"₹"+fmt(t),xt:ticks(x0,x1,4),xf:t=>pct(t,0),xlab:"realised vol of the path",title:"Short straddle amber, variance swap teal"});
 const c1=path0.map(q=>[q[0],q[1]]),c2=path0.map(q=>[q[0],q[2]]),all=path0.flatMap(q=>[q[1],q[2]]),a0=Math.min(...all,0),a1=Math.max(...all,0),pad=(a1-a0)*0.1+0.05;
 chart(c.svg(1),{xr:[0,63],yr:[a0-pad,a1+pad],lines:[{p:[[0,0],[63,0]],c:"#ffffff",w:1,dash:1},{p:c1,c:"#f6c768",w:2.4},{p:c2,c:"#9cc9c4",w:1.8,dash:1}],yt:ticks(a0-pad,a1+pad,4),yf:t=>"₹"+fmt(t),xt:[0,21,42,63],xlab:"trading day",title:"One path: P&L amber, ½ΓS²(σᵢ²δt − r²) teal"});
 const b=m9corr(RV.map(x=>x*x),PL),res=(()=>{const X=RV.map(x=>x*x),mx=mean(X),my=mean(PL);let sxy=0,sxx=0;X.forEach((x,i)=>{sxy+=(x-mx)*(PL[i]-my);sxx+=(x-mx)**2});const be=sxy/sxx;return Math.sqrt(vari(PL.map((y,i)=>y-my-be*(X[i]-mx))))})();
 c.stats(stat("Mean straddle P&L","₹"+f1(mean(PL),2),"theory V(σᵢ) − V(σᵣ): ₹"+f1(mean(th),2),1)+stat("corr(P&L, gamma formula)",f1(m9corr(PL,F),3),"discrete hedging leaves the rest")+stat("Straddle noise at given realised vol","₹"+f1(res,2),"sd after regressing on σᵣ²")+stat("Variance swap noise","₹0.00","corr with σᵣ²: "+f1(-1,2))+stat("Vega","₹"+f1(vega/100,3)+" per vol point","variance notional ₹"+f1(N/100,2)+" per variance point"));
 c.note("Each path has its own realised vol, drawn within ±30% of the typical level. Corr(P&L, σᵣ²) for the straddle: "+f1(b,2)+". The variance swap pays exactly N(σᵢ² − σᵣ²), so its dots lie on a curve.");
},st)}};
