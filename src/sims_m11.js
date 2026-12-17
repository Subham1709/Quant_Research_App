/* ---------- Module 11: risk management and credit ---------- */
/* colours: amber #f6c768 main series, teal #9cc9c4 second, white #ffffff reference, coral #ff9e7a third */

/* shared helpers for this module: log-gamma, Student t density, CDF and quantile */
function rk_lgamma(x){const g=7,c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
 if(x<0.5)return Math.log(Math.PI/Math.sin(Math.PI*x))-rk_lgamma(1-x);x-=1;let a=c[0];const t=x+g+0.5;for(let i=1;i<9;i++)a+=c[i]/(x+i);return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a)}
function rk_betacf(a,b,x){const qab=a+b,qap=a+1,qam=a-1;let c=1,d=1-qab*x/qap;d=1/d;let h=d;
 for(let m=1;m<300;m++){const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1/(1+aa*d);c=1+aa/c;h*=d*c;aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1/(1+aa*d);c=1+aa/c;const de=d*c;h*=de;if(Math.abs(de-1)<1e-13)break}return h}
function rk_betai(a,b,x){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(rk_lgamma(a+b)-rk_lgamma(a)-rk_lgamma(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*rk_betacf(a,b,x)/a:1-bt*rk_betacf(b,a,1-x)/b}
function rk_tcdf(x,nu){const tail=0.5*rk_betai(nu/2,0.5,nu/(nu+x*x));return x>0?1-tail:tail}
function rk_tpdf(x,nu){return Math.exp(rk_lgamma((nu+1)/2)-rk_lgamma(nu/2))/Math.sqrt(nu*Math.PI)*Math.pow(1+x*x/nu,-(nu+1)/2)}
function rk_tinv(p,nu){let lo=-200,hi=200;for(let i=0;i<80;i++){const m=(lo+hi)/2;if(rk_tcdf(m,nu)<p)lo=m;else hi=m}return(lo+hi)/2}
function rk_tpolar(R,nu){let u,v,w;do{u=2*R()-1;v=2*R()-1;w=u*u+v*v}while(w>=1||w===0);return u*Math.sqrt(nu*(Math.pow(w,-2/nu)-1)/w)}  /* Bailey's polar method: exact Student t */
function rk_qsel(a,q){/* q-quantile (linear interpolation) of a Float64Array, reordering it in place; O(n) on average */
 const n=a.length,h=(n-1)*q,k=Math.floor(h);let lo=0,hi=n-1;
 while(hi>lo){const pv=a[(lo+hi)>>1];let i=lo,j=hi;while(i<=j){while(a[i]<pv)i++;while(a[j]>pv)j--;if(i<=j){const t=a[i];a[i]=a[j];a[j]=t;i++;j--}}if(k<=j)hi=j;else if(k>=i)lo=i;else break}
 const x=a[k];if(k+1>=n)return x;let m=Infinity;for(let i=k+1;i<n;i++)if(a[i]<m)m=a[i];return x+(h-k)*(m-x)}
function rk_quant(sorted,q){const h=(sorted.length-1)*q,i=Math.floor(h);return i+1<sorted.length?sorted[i]+(h-i)*(sorted[i+1]-sorted[i]):sorted[i]}

/* Lesson rk1: VaR and ES on a fat-tailed return history */
SIMS.rk_var={html:()=>panel(slider("rk_v_nu","Tail thickness: degrees of freedom ν",3,30,1,4)+slider("rk_v_vol","Daily volatility",0.5,3,0.1,1.2)+slider("rk_v_cl","Confidence level",90,99.5,0.5,99)+redraw),
init(root){const st={seed:11};return wire(root,c=>{
 const nu=c.get("rk_v_nu"),vol=c.get("rk_v_vol")/100,q=c.get("rk_v_cl")/100;c.set("rk_v_nu",nu+(nu>=30?" (close to normal)":""));c.set("rk_v_vol",f1(vol*100,1)+"%");c.set("rk_v_cl",f1(q*100,1)+"%");
 const Rv=rngF(st.seed*977+nu),k=vol*Math.sqrt((nu-2)/nu),T=1000,r=new Float64Array(T);
 for(let i=0;i<T;i++)r[i]=k*rk_tpolar(Rv,nu);
 const L=Float64Array.from(r,x=>-x).sort();
 const hv=u=>rk_quant(L,u),he=u=>{const v=hv(u);let s=0,n=0;for(let i=L.length-1;i>=0&&L[i]>=v;i--){s+=L[i];n++}return n?s/n:v};
 const m=mean(Array.from(r)),sd=Math.sqrt(vari(Array.from(r)));
 const nv=u=>-m+sd*invPhi(u),ne=u=>{const z=invPhi(u);return -m+sd*phi(z)/(1-u)};
 const tv=u=>k*rk_tinv(u,nu),te=u=>{const t=rk_tinv(u,nu);return k*rk_tpdf(t,nu)/(1-u)*(nu+t*t)/(nu-1)};
 const VH=hv(q),EH=he(q),VN=nv(q),VT=tv(q),ET=te(q);
 const lo=-Math.max(L[T-1],ET*1.15),hi=-lo*0.75,bars=histBars(Array.from(r),lo,hi,50).map(b=>({...b,c:b.b<=-VH?"#ff9e7a":"#f6c768"}));
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,Math.max(...bars.map(b=>b.y))*1.2],bars,marks:[{x:-VH,c:"#f6c768",t:"hist VaR",end:1},{x:-VN,c:"#ffffff",t:"normal VaR",end:1,dy:16},{x:-EH,c:"#ff9e7a",t:"ES",end:1,dy:32}],xt:ticks(lo,hi,4),xf:t=>f1(t*100,1)+"%",xlab:"daily return",title:"1,000 days: the tail beyond the VaR in coral"});
 const us=[];for(let u=0.9;u<=0.9951;u+=0.0025)us.push(u);
 const lh=us.map(u=>[u,hv(u)]),le=us.map(u=>[u,he(u)]),ln=us.map(u=>[u,nv(u)]),ymax=Math.max(...le.map(p=>p[1]),te(0.995))*1.1;
 chart(c.svg(1),{L:46,xr:[0.9,0.995],yr:[0,ymax],lines:[{p:ln,c:"#ffffff",w:1.5,dash:1},{p:lh,c:"#f6c768",w:2.5},{p:le,c:"#ff9e7a",w:2.5}],marks:[{x:q,c:"#9cc9c4",t:"you",end:1}],xt:[0.9,0.95,0.99],xf:t=>pct(t,0),yt:ticks(0,ymax,3),yf:t=>f1(t*100,1)+"%",xlab:"confidence",title:"Historical VaR (amber), ES (coral), normal VaR (white)"});
 c.stats(stat("Historical VaR",pct(VH,2),"true t value "+pct(VT,2),1)+stat("Historical ES",pct(EH,2),"true t value "+pct(ET,2))+stat("Normal VaR, same σ",pct(VN,2),VN<VT?"too low by "+pct(1-VN/VT,0):"higher by "+pct(VN/VT-1,0))+stat("ES ÷ VaR",f1(EH/VH,2),"normal model: "+f1(ne(q)/VN,2))+stat("Days beyond the VaR",Math.round(T*(1-q))+" of 1,000","the ES averages these"));
 c.note("Each redraw is a new four-year history. Watch how much the historical numbers move between draws at 99.5%: they rest on five observations. With ν near 3 the normal model is too low at 99% and above, and too high near 90%.");
},st)}};

/* Lesson rk2: backtesting VaR models on a GARCH market */
function rk_lr_uc(x,T,p){const ph=x/T,xl=(a,b)=>a===0?0:a*Math.log(b);return -2*(xl(T-x,1-p)+xl(x,p)-xl(T-x,1-ph)-xl(x,ph))}
function rk_chi1(x){return 2*(1-Phi(Math.sqrt(Math.max(x,0))))}
SIMS.rk_bt={html:()=>panel(seg("rk_b_m","VaR model",[["hs","Historical, 250 days"],["ewn","Normal, EWMA vol"],["fhs","Filtered historical"]],"hs")+slider("rk_b_ps","Volatility persistence α + β",0.9,0.995,0.005,0.98)+slider("rk_b_nu","Shock tails: degrees of freedom",4,30,1,5)+redraw),
init(root){const st={rk_b_m:"hs",seed:3};return wire(root,c=>{
 const ps=c.get("rk_b_ps"),nu=c.get("rk_b_nu"),mdl=st.rk_b_m;c.set("rk_b_ps",f1(ps,3));c.set("rk_b_nu",nu);
 const a=0.08,b=ps-a,v0=1e-4,om=v0*(1-ps),W=500,Tt=1500,n=W+Tt,p=0.01;
 const Rb=rngF(st.seed*131+Math.round(ps*1000)+nu*7),sc=Math.sqrt((nu-2)/nu),r=new Float64Array(n),sg=new Float64Array(n);
 let s2=v0;for(let i=0;i<200;i++){const e=Math.sqrt(s2)*rk_tpolar(Rb,nu)*sc;s2=om+a*e*e+b*s2}
 for(let t=0;t<n;t++){r[t]=Math.sqrt(s2)*rk_tpolar(Rb,nu)*sc;s2=om+a*r[t]*r[t]+b*s2}
 let ew=v0;for(let t=0;t<n;t++){sg[t]=Math.sqrt(ew);ew=0.94*ew+0.06*r[t]*r[t]}   /* sg[t] uses data up to t-1 */
 const z=new Float64Array(n);for(let i=0;i<n;i++)z[i]=r[i]/sg[i];const VaR=new Float64Array(Tt),hit=new Uint8Array(Tt),zq=invPhi(0.99),b250=new Float64Array(250),bW=new Float64Array(W);
 for(let i=0;i<Tt;i++){const t=W+i;let v;
  if(mdl==="hs"){for(let j=0;j<250;j++)b250[j]=-r[t-250+j];v=rk_qsel(b250,0.99)}
  else if(mdl==="ewn")v=zq*sg[t];
  else{for(let j=0;j<W;j++)bW[j]=-z[t-W+j];v=rk_qsel(bW,0.99)*sg[t]}
  VaR[i]=v;hit[i]=-r[t]>v?1:0}
 const x=hit.reduce((s,h)=>s+h,0);
 let n00=0,n01=0,n10=0,n11=0;for(let i=1;i<Tt;i++){const a0=hit[i-1],a1=hit[i];if(!a0&&!a1)n00++;else if(!a0&&a1)n01++;else if(a0&&!a1)n10++;else n11++}
 const xl=(u,v)=>u===0?0:u*Math.log(v),p01=n01/(n00+n01),p11=n10+n11?n11/(n10+n11):0,p1=(n01+n11)/(Tt-1);
 const lri=-2*(xl(n00+n10,1-p1)+xl(n01+n11,p1)-xl(n00,1-p01)-xl(n01,p01)-xl(n10,1-p11)-xl(n11,p11)),lru=rk_lr_uc(x,Tt,p);
 let last=0;for(let i=Tt-250;i<Tt;i++)last+=hit[i];const zone=last<=4?"green":last<=9?"yellow":"red";
 const sgT=Array.from(sg.subarray(W)).sort((u,v)=>u-v),cut=sgT[Math.floor(0.8*Tt)];let hiv=0;for(let i=0;i<Tt;i++)if(hit[i]&&sg[W+i]>=cut)hiv++;
 const pts=[],hp=[];for(let i=0;i<Tt;i++){const t=W+i;if(hit[i])hp.push([i,r[t]*100,"#ff9e7a",3.2,1]);else if(i%2===0)pts.push([i,r[t]*100,"#9cc9c4",1.4,.55])}
 const vl=[];for(let i=0;i<Tt;i+=3)vl.push([i,-VaR[i]*100]);
 const ymn=Math.min(...hp.map(d=>d[1]),...vl.map(d=>d[1]),-1),ymx=Math.max(...Array.from(r.subarray(W)).map(v=>v*100),1);
 chart(c.svg(0),{L:40,xr:[0,Tt],yr:[ymn*1.05,ymx*1.05],dots:pts.concat(hp),lines:[{p:vl,c:"#f6c768",w:1.8}],xt:[0,500,1000,1500],yt:ticks(ymn,ymx,4),yf:t=>f1(t,0)+"%",xlab:"day",title:"Daily returns, −VaR (amber), exceptions (coral)"});
 const cum=[];let cs=0;for(let i=0;i<Tt;i++){cs+=hit[i];if(i%10===9||i===Tt-1)cum.push([i+1,cs])}
 const band=[],bandH=[];for(let t=50;t<=Tt;t+=50){let lo=0;while(rk_lr_uc(lo,t,p)>=3.841)lo++;let hi=lo;while(rk_lr_uc(hi+1,t,p)<3.841)hi++;band.push([t,lo]);bandH.push([t,hi])}
 const cmax=Math.max(cs,bandH[bandH.length-1][1])*1.1;
 chart(c.svg(1),{L:34,xr:[0,Tt],yr:[0,cmax],lines:[{p:[[0,0],[Tt,Tt*p]],c:"#ffffff",w:1.5,dash:1},{p:band,c:"#9cc9c4",w:1,dash:1},{p:bandH,c:"#9cc9c4",w:1,dash:1},{p:cum,c:"#f6c768",w:2.5}],xt:[0,500,1000,1500],yt:ticks(0,cmax,4),xlab:"day",title:"Cumulative exceptions vs expected (Kupiec 95% band teal)"});
 c.stats(stat("Exceptions",x+" of "+Tt,"expected "+Tt*p,1)+stat("Kupiec LR",f1(lru,2),"p = "+f1(rk_chi1(lru),3)+(rk_chi1(lru)<0.05?", reject":", pass"))+stat("Independence LR",f1(lri,2),"p = "+f1(rk_chi1(lri),3)+"; hit after hit "+(n10+n11?pct(p11,0):"n/a"))+stat("Basel zone, last 250 days",zone,last+" exceptions")+stat("Exceptions on the 20% most volatile days",x?pct(hiv/x,0):"none","20% if unrelated to volatility"));
 c.note("Daily vol around 1%, GARCH α = 0.08. Raise the persistence and plain historical simulation starts to bunch its exceptions in the storms; filtered historical simulation rescales to today's volatility and fixes most of it. Fat shocks (low ν) catch out the normal model.");
},st)}};

/* Lesson rk3: hazard rates, survival and CDS spreads */
SIMS.rk_cds={html:()=>panel(slider("rk_c_l0","Hazard rate today λ(0)",0.2,10,0.1,2)+slider("rk_c_sl","Hazard slope (change per year)",-0.3,0.6,0.05,0.2)+slider("rk_c_R","Recovery rate R",0,80,5,40)+redraw),
init(root){const st={seed:5};return wire(root,c=>{
 const l0=c.get("rk_c_l0")/100,sl=c.get("rk_c_sl")/100,R=c.get("rk_c_R")/100,r=0.04;c.set("rk_c_l0",f1(l0*100,1)+"% a year");c.set("rk_c_sl",(sl>=0?"+":"")+f1(sl*100,2)+" pts a year");c.set("rk_c_R",Math.round(R*100)+"%");
 const lam=t=>Math.max(1e-5,l0+sl*t),dt=1/104,Tm=10,K=Tm/dt,Qg=new Float64Array(K+1),Hg=new Float64Array(K+1);Qg[0]=1;
 for(let i=1;i<=K;i++){Hg[i]=Hg[i-1]+lam((i-0.5)*dt)*dt;Qg[i]=Math.exp(-Hg[i])}
 const legs=T=>{const n=Math.round(T/dt);let prot=0,acc=0,ann=0;for(let i=1;i<=n;i++){const t=i*dt,dp=Qg[i-1]-Qg[i],D=Math.exp(-r*(t-dt/2));prot+=D*dp;acc+=D*dp*((t-dt/2)%0.25)}for(let j=1;j<=Math.round(T*4);j++){const t=j/4;ann+=0.25*Math.exp(-r*t)*Qg[Math.round(t/dt)]}return{prot:(1-R)*prot,rpv:ann+acc}};
 const sp=[],tri=[];for(let T=0.5;T<=10.001;T+=0.5){const g=legs(T);sp.push([T,1e4*g.prot/g.rpv]);tri.push([T,1e4*(1-R)*Hg[Math.round(T/dt)]/T])}
 const R2=rngF(st.seed),N=4000,tau=new Float64Array(N);
 for(let i=0;i<N;i++){const E=-Math.log(1-R2());let lo=0,hi=K;if(E>Hg[K]){tau[i]=99;continue}while(hi-lo>1){const m=(lo+hi)>>1;if(Hg[m]<E)lo=m;else hi=m}tau[i]=hi*dt}
 const ts=Array.from(tau).sort((a,b)=>a-b),emp=[[0,1]];let k=0;for(let y=0.25;y<=10.001;y+=0.25){while(k<N&&ts[k]<=y)k++;emp.push([y,1-k/N])}
 const qline=[],cline=[];for(let i=0;i<=K;i+=13){qline.push([i*dt,Qg[i]]);cline.push([i*dt,1-Qg[i]])}
 chart(c.svg(0),{L:40,xr:[0,10],yr:[0,1],lines:[{p:cline,c:"#9cc9c4",w:2},{p:emp,c:"#ffffff",w:1.2,dash:1},{p:qline,c:"#f6c768",w:2.5}],xt:[0,2,4,6,8,10],yt:[0,.25,.5,.75,1],yf:t=>pct(t,0),xlab:"years",title:"Survival Q(t) amber, default by t teal"});
 const ymax=Math.max(...sp.map(p=>p[1]),...tri.map(p=>p[1]),10)*1.15;
 chart(c.svg(1),{L:44,xr:[0,10],yr:[0,ymax],lines:[{p:tri,c:"#ffffff",w:1.5,dash:1},{p:sp,c:"#f6c768",w:2.5}],dots:sp.filter(p=>[1,3,5,7,10].includes(p[0])).map(p=>[p[0],p[1],"#f6c768",4,1]),xt:[1,3,5,7,10],yt:ticks(0,ymax,4),yf:t=>Math.round(t)+"",xlab:"CDS maturity (years)",title:"Par spread, bp (amber) vs λ̄(1 − R) (white)"});
 const g5=legs(5),s5=g5.prot/g5.rpv,sim5=ts.filter(t=>t>5).length/N;
 c.stats(stat("5-year par spread",Math.round(1e4*s5)+" bp","credit triangle "+Math.round(1e4*(1-R)*Hg[Math.round(5/dt)]/5)+" bp",1)+stat("5-year survival",pct(Qg[Math.round(5/dt)]),"simulated "+pct(sim5))+stat("Risky annuity, 5 years",f1(g5.rpv,3),"riskless "+f1([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20].reduce((u,j)=>u+0.25*Math.exp(-r*j/4),0),3))+stat("Default within 10 years",pct(1-Qg[K]),"risk-neutral")+stat("Upfront on a 100 bp coupon",pct(s5*g5.rpv-0.01*g5.rpv,2),"(s − c) × annuity"));
 c.note("Rates flat at 4%, quarterly premiums with accrual on default. The spread only pins down λ(1 − R): move the recovery and the hazard you need for the same spread moves with it. A rising hazard curve gives a rising spread curve that lags behind it, because each spread averages the hazard over its life.");
},st)}};

/* Lesson rk4: Vasicek one-factor portfolio losses, Gaussian and t copulas */
SIMS.rk_vas={html:()=>panel(slider("rk_s_p","Average default rate PD",0.5,10,0.5,2)+slider("rk_s_rho","Asset correlation ρ",0.01,0.6,0.01,0.2)+seg("rk_s_c","Copula",[["g","Gaussian"],["t","Student t, ν = 4"]],"g")+redraw),
init(root){const st={rk_s_c:"g",seed:8};return wire(root,c=>{
 const p=c.get("rk_s_p")/100,rho=c.get("rk_s_rho"),cop=st.rk_s_c,nu=4,Nn=500,S=3000;c.set("rk_s_p",f1(p*100,1)+"%");c.set("rk_s_rho",f1(rho,2));
 const Rr=rngF(st.seed*733+Math.round(p*1e4)+Math.round(rho*100)*17+(cop==="t"?5:0)),nz=gauss(Rr);
 const thrG=invPhi(p),thrT=rk_tinv(p,nu),sr=Math.sqrt(rho),s1=Math.sqrt(1-rho);
 const condP=(M,W)=>cop==="t"?Phi((thrT*Math.sqrt(W/nu)-sr*M)/s1):Phi((thrG-sr*M)/s1);
 const binom=(n,q)=>{if(q<=0)return 0;if(q>=1)return n;if(q>0.5)return n-binom(n,1-q);let pk=Math.pow(1-q,n),cdf=pk,u=Rr(),k=0;const ratio=q/(1-q);while(u>cdf&&k<n){pk*=ratio*(n-k)/(k+1);k++;cdf+=pk}return k};
 const chi=()=>{let k=0;for(let i=0;i<nu;i++){const z=nz();k+=z*z}return k};
 const rate=new Float64Array(S);for(let s=0;s<S;s++){const M=nz(),W=cop==="t"?chi():nu;rate[s]=binom(Nn,condP(M,W))/Nn}
 const so=Float64Array.from(rate).sort(),hi=Math.min(1,Math.max(rk_quant(so,0.998),p*4)),bars=histBars(Array.from(rate),0,hi,40,true);
 const vq=(a,rr)=>Phi((thrG+Math.sqrt(rr)*invPhi(a))/Math.sqrt(1-rr));
 const dens=[];for(let i=1;i<=120;i++){const x=hi*i/121,y=invPhi(x),d=Math.sqrt((1-rho)/rho)*Math.exp(0.5*y*y-0.5/rho*(s1*y-thrG)**2);dens.push([x,d])}
 const ymax=Math.max(...bars.map(b=>b.y))*1.25;
 chart(c.svg(0),{L:12,xr:[0,hi],yr:[0,ymax],bars:bars.map(b=>({...b,c:"#f6c768"})),lines:[{p:dens,c:"#ffffff",w:2}],marks:[{x:rk_quant(so,0.99),c:"#ff9e7a",t:"99%",end:1}],xt:ticks(0,hi,4),xf:t=>pct(t,0),xlab:"pool default rate in a year",title:"3,000 simulated years, "+Nn+" names"});
 const NN=8000;if(st.dk!==st.seed){const R3=gauss(rngF(st.seed+99));st.nr=new Float64Array(NN);st.nw=new Float64Array(NN);for(let i=0;i<NN;i++){st.nr[i]=R3();let k=0;for(let j=0;j<nu;j++){const z=R3();k+=z*z}st.nw[i]=Math.sqrt(k/nu)}st.dk=st.seed}
 const key=st.seed+"|"+p;if(st.ck!==key){const nr=st.nr,nw=st.nw,tc=[],a=new Float64Array(NN);for(let rr=0.02;rr<=0.601;rr+=0.04){for(let i=0;i<NN;i++)a[i]=(thrT*nw[i]-Math.sqrt(rr)*nr[i])/Math.sqrt(1-rr);tc.push([rr,Phi(rk_qsel(a,0.999))])}st.ck=key;st.tc=tc}
 const lg=[],lt=st.tc;for(let rr=0.02;rr<=0.601;rr+=0.04)lg.push([rr,vq(0.999,rr)]);  /* Phi is increasing, so the quantile of Phi(x) is Phi of the quantile of x */
 const y2=Math.min(1,Math.max(...lt.map(q=>q[1]),...lg.map(q=>q[1]))*1.1);
 chart(c.svg(1),{L:40,xr:[0,0.6],yr:[0,y2],lines:[{p:lg,c:"#ffffff",w:2},{p:lt,c:"#ff9e7a",w:2}],marks:[{x:rho,c:"#f6c768",t:"you",end:1}],xt:[0,0.2,0.4,0.6],yt:ticks(0,y2,4),yf:t=>pct(t,0),xlab:"correlation ρ",title:"1-in-1,000-year default rate"});
 const q99=rk_quant(so,0.99),q999=cop==="t"?(()=>{const a=new Float64Array(NN);for(let i=0;i<NN;i++)a[i]=(thrT*st.nw[i]-sr*st.nr[i])/s1;return Phi(rk_qsel(a,0.999))})():vq(0.999,rho);
 c.stats(stat("Average default rate",pct(mean(Array.from(rate)),2),"PD "+pct(p,1),1)+stat("99% default rate",pct(q99,1),"Vasicek (Gaussian) "+pct(vq(0.99,rho),1))+stat("99.9% default rate",pct(q999,1),cop==="t"?"t copula, large pool":"Vasicek formula")+stat("P(rate above 3 × PD)",pct(so.filter(x=>x>3*p).length/S,1),"independent: near 0")+stat("IRB-style capital, LGD 45%",pct(0.45*(vq(0.999,rho)-p),1),"of exposure, Gaussian"));
 c.note("Each name defaults if √ρ·M + √(1 − ρ)·ε falls below its threshold; with the t copula a shared χ² scale makes bad years worse. Correlation leaves the average alone and moves probability into the tail. The coral curve on the right uses the same t copula at every ρ.");
},st)}};
