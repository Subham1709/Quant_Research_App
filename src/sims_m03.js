/* ---------- Module 3, Statistics and inference: demos ---------- */
/* t quantile by the Cornish-Fisher expansion (good to 3 decimals for df >= 5) */
function st_tq(p,df){const z=invPhi(p);return z+(z**3+z)/(4*df)+(5*z**5+16*z**3+3*z)/(96*df*df)}
const st_line=hb=>hb.map(b=>[(b.a+b.b)/2,b.y]);
function st_t3(nz){const z=nz(),k=nz()**2+nz()**2+nz()**2;return z/Math.sqrt(k/3)}

/* Lesson st1: mean vs median, and the Cramér–Rao bound */
SIMS.st_eff={html:()=>panel(seg("st_e_d","Returns drawn from",[["n","Normal"],["t","Student-t(3), fat tails"]],"n")+slider("st_e_n","Sample size n",5,200,5,50)+redraw),
init(root){const st={st_e_d:"n",seed:3};return wire(root,c=>{
 const n=c.get("st_e_n"),tdist=st.st_e_d==="t";c.set("st_e_n",n);
 const nz=gauss(rngF(st.seed)),reps=1500,ms=[],md=[],x=new Float64Array(n);
 for(let r=0;r<reps;r++){let s=0;for(let i=0;i<n;i++){const v=tdist?st_t3(nz):nz();x[i]=v;s+=v}x.sort();ms.push(Math.sqrt(n)*s/n);md.push(Math.sqrt(n)*(n%2?x[(n-1)/2]:(x[n/2-1]+x[n/2])/2))}
 const vm=vari(ms),vd=vari(md),thM=tdist?3:1,thD=tdist?1.850:Math.PI/2,crlb=tdist?1.5:1;
 chart(c.svg(0),{L:12,xr:[-5,5],yr:[0,.55],lines:[{p:st_line(histBars(ms,-5,5,40,true)),c:"#9fb4ea",w:2.2},{p:st_line(histBars(md,-5,5,40,true)),c:"#ff5c97",w:2.5}],xt:[-4,-2,0,2,4],xlab:"√n × (estimate − true centre)",title:"Teal: sample mean. Amber: sample median"});
 const ym=Math.max(vm,vd,thM)*1.2;
 chart(c.svg(1),{L:36,xr:[0,3],yr:[0,ym],bars:[{a:.15,b:.85,y:vm,c:"#9fb4ea"},{a:1.15,b:1.85,y:vd,c:"#ff5c97"},{a:2.15,b:2.85,y:crlb,c:"#ffb3cc"}],dots:[[.5,thM,"#fff",5,1],[1.5,thD,"#fff",5,1]],xt:[.5,1.5,2.5],xf:t=>t<1?"mean":t<2?"median":"CR bound",yt:ticks(0,ym,3),title:"n × variance (white dot: large-n theory)"});
 c.stats(stat("n·Var(mean)",f1(vm,2),"theory "+f1(thM,2),1)+stat("n·Var(median)",f1(vd,2),"large-n theory "+f1(thD,3))+stat("Efficiency of the median",pct(vm/vd,0),"Var(mean) ÷ Var(median); theory "+pct(thM/thD,0))+stat("Cramér–Rao bound",f1(crlb,2),tdist?"1/I = (ν+3)/(ν+1)":"1/I = σ²"));
 c.note(tdist?"With t(3) tails the median beats the mean by a wide margin, yet neither reaches the bound: only the t maximum-likelihood estimator does.":"For normal data the mean attains the bound and the median needs about 57% more data for the same precision.");
},st)}};

/* Lesson st2: coverage of intervals, and the block bootstrap */
SIMS.st_ci={html:()=>panel(seg("st_c_d","Daily returns",[["n","iid normal"],["l","Skewed (lognormal)"],["a","Autocorrelated, AR(1) φ = 0.5"]],"a")+slider("st_c_n","Days in each sample n",10,400,10,100)+redraw),
init(root){const st={st_c_d:"a",seed:5};return wire(root,c=>{
 const n=c.get("st_c_n"),d=st.st_c_d;c.set("st_c_n",n);
 const R=rngF(st.seed),nz=gauss(R),phi=.5,mu=d==="l"?Math.exp(.5):0,sdT=d==="n"?1:d==="l"?Math.sqrt((Math.E-1)*Math.E):1/(1-phi);
 const draw=()=>{const x=new Float64Array(n);if(d==="a"){let v=nz()/Math.sqrt(1-phi*phi);for(let i=0;i<n;i++){v=phi*v+nz();x[i]=v}}else for(let i=0;i<n;i++)x[i]=d==="l"?Math.exp(nz()):nz();return x};
 const tq=st_tq(.975,n-1),reps=400,ivs=[];let cov=0,cov2=0,first=null;
 for(let r=0;r<reps;r++){const x=draw();if(!first)first=x;let m=0;for(const v of x)m+=v;m/=n;let s2=0,c1=0;for(let i=0;i<n;i++){s2+=(x[i]-m)**2;if(i)c1+=(x[i]-m)*(x[i-1]-m)}const rho=Math.max(-.9,Math.min(.9,c1/s2)),se=Math.sqrt(s2/(n-1)/n),se2=se*Math.sqrt((1+rho)/(1-rho));
  if(Math.abs(m-mu)<=tq*se)cov++;if(Math.abs(m-mu)<=tq*se2)cov2++;if(r<40)ivs.push([m-tq*se,m+tq*se])}
 const lo=Math.min(...ivs.map(v=>v[0])),hi=Math.max(...ivs.map(v=>v[1]));
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,41],lines:ivs.map((v,i)=>({p:[[v[0],i+1],[v[1],i+1]],c:(mu<v[0]||mu>v[1])?"#ff5c97":"#9fb4ea",w:(mu<v[0]||mu>v[1])?2.6:1.6})),marks:[{x:mu,c:"#ffffff",t:"true mean"}],xt:ticks(lo,hi,4),xlab:"mean daily return",title:"40 of the 400 t-intervals (amber: missed)"});
 const B=600,L=Math.max(2,Math.round(1.5*Math.cbrt(n))),bi=[],bb=[];
 for(let b=0;b<B;b++){let s=0;for(let i=0;i<n;i++)s+=first[Math.floor(R()*n)];bi.push(s/n);s=0;let k=0;while(k<n){const st0=Math.floor(R()*(n-L+1));for(let j=0;j<L&&k<n;j++,k++)s+=first[st0+j]}bb.push(s/n)}
 const all=bi.concat(bb),a0=Math.min(...all),a1=Math.max(...all),hb=histBars(bi,a0,a1+1e-9,30,true),hl=histBars(bb,a0,a1+1e-9,30,true);
 chart(c.svg(1),{L:12,xr:[a0,a1],yr:[0,Math.max(...hb.map(b=>b.y),...hl.map(b=>b.y))*1.15],bars:hb,lines:[{p:st_line(hl),c:"#ff5c97",w:2.5}],xt:ticks(a0,a1,3),xlab:"bootstrap means of sample 1",title:"Bars: iid bootstrap. Amber: blocks of "+L});
 c.stats(stat("t-interval coverage",pct(cov/reps),"nominal 95%",1)+stat("Corrected for autocorrelation",pct(cov2/reps),"se × √((1+ρ̂)/(1−ρ̂))")+stat("iid bootstrap SE",fmt(Math.sqrt(vari(bi))),"one sample")+stat("Block bootstrap SE",fmt(Math.sqrt(vari(bb))),"true SE "+fmt(sdT/Math.sqrt(n))));
 c.note(d==="a"?"Positive autocorrelation makes s/√n too small, so the t-interval misses far more than 5%. The iid bootstrap makes the same mistake; resampling blocks keeps the dependence and gets the width right.":d==="l"?"Skewed data need a bigger n before the t-interval covers 95%. Try n = 10.":"With iid normal data the t-interval is exact for every n.");
},st)}};

/* Lesson st3: many strategies, few real ones */
SIMS.st_fdr={html:()=>panel(slider("st_f_m","Strategies tested (log scale)",1,3.3,0.1,3)+slider("st_f_pi","Share that really work",0,30,1,5)+slider("st_f_sr","Their true annual Sharpe",0.25,2,0.05,1)+slider("st_f_y","Years of data",1,20,1,5)+redraw),
init(root){const st={seed:7};return wire(root,c=>{
 const M=Math.round(10**c.get("st_f_m")),pi=c.get("st_f_pi")/100,sr=c.get("st_f_sr"),T=c.get("st_f_y"),q=.05;
 c.set("st_f_m",M.toLocaleString("en"));c.set("st_f_pi",Math.round(pi*100)+"%");c.set("st_f_sr",f1(sr,2));c.set("st_f_y",T);
 const nz=gauss(rngF(st.seed)),M1=Math.round(M*pi),S=[];
 for(let i=0;i<M;i++){const real=i<M1,t=nz()+(real?sr*Math.sqrt(T):0);S.push({t,real,p:2*(1-Phi(Math.abs(t)))})}
 const srt=S.slice().sort((a,b)=>a.p-b.p);let k=0;srt.forEach((s,i)=>{if(s.p<=q*(i+1)/M)k=i+1});
 const cnt=f=>{const r=S.filter(f);return[r.length,r.filter(s=>!s.real).length,r.filter(s=>s.real).length]};
 const nv=cnt(s=>s.p<q),bf=cnt(s=>s.p<q/M),bh=[k,srt.slice(0,k).filter(s=>!s.real).length,srt.slice(0,k).filter(s=>s.real).length];
 const tb=invPhi(1-q/(2*M)),tbh=k?Math.abs(srt[k-1].t):null,hi=Math.max(6,...S.map(s=>s.t))+.5;
 const h0=histBars(S.filter(s=>!s.real).map(s=>s.t),-4,hi,40),h1=histBars(S.filter(s=>s.real).map(s=>s.t),-4,hi,40).map(b=>({...b,c:"#ff5c97"}));
 chart(c.svg(0),{L:34,xr:[-4,hi],yr:[0,Math.max(...h0.map(b=>b.y),...h1.map(b=>b.y),1)*1.15],bars:h0.concat(h1),marks:[{x:1.96,c:"#ffffff",t:"1.96",end:1},{x:tb,c:"#ffb3cc",t:"Bonferroni",dy:16}].concat(tbh?[{x:tbh,c:"#ff5c97",t:"BH",dy:32}]:[]),xt:ticks(-4,hi,5),yt:ticks(0,Math.max(...h0.map(b=>b.y),1),2),xlab:"t-statistic",title:"Teal: worthless. Amber: real"});
 const K=Math.min(M,Math.max(20,3*k,2*M1)),pts=srt.slice(0,K),ym=Math.max(q*K/M*1.3,pts[pts.length-1].p*1.05,1e-4);
 chart(c.svg(1),{L:50,xr:[0,K+1],yr:[0,ym],dots:pts.map((s,i)=>[i+1,Math.min(s.p,ym),s.real?"#ff5c97":"#9fb4ea",3,.9]),lines:[{p:[[0,0],[K+1,q*(K+1)/M]],c:"#ffffff",w:1.6,dash:1}],xt:ticks(1,K,4),yt:ticks(0,ym,3),yf:t=>t===0?"0":t<.01?t.toExponential(0):f1(t,3),xlab:"rank of p-value",title:"Smallest p-values vs the BH line q·k/M"});
 const fdp=a=>a[0]?pct(a[1]/a[0],0):"–";
 c.stats(stat("p &lt; 0.05, uncorrected",nv[0]+" found, "+nv[1]+" false","false share "+fdp(nv),1)+stat("Bonferroni",bf[0]+" found, "+bf[1]+" false","|t| > "+f1(tb,2))+stat("Benjamini–Hochberg 5%",bh[0]+" found, "+bh[1]+" false","false share "+fdp(bh))+stat("Real ones found by BH",M1?pct(bh[2]/M1,0):"–","power; one test alone: "+pct(1-Phi(1.96-sr*Math.sqrt(T)),0)));
 c.note("Each worthless strategy passes p < 0.05 one time in twenty. With many tries and few real edges, most 'discoveries' are noise; BH keeps the false share near 5% at the cost of power.");
},st)}};

/* Lesson st4: when the textbook standard error lies */
SIMS.st_ols={html:()=>panel(seg("st_o_e","Errors",[["i","iid"],["h","Heteroskedastic"],["a","Autocorrelated, persistent x"]],"h")+slider("st_o_n","Observations n",50,1000,50,250)+redraw),
init(root){const st={st_o_e:"h",seed:11};return wire(root,c=>{
 const n=c.get("st_o_n"),e=st.st_o_e,beta=1.2;c.set("st_o_n",n);
 const nz=gauss(rngF(st.seed)),reps=300,L=Math.floor(4*(n/100)**(2/9)),bs=[],tc=[],tr=[],sec=[],ser=[];let one=null;
 for(let r=0;r<reps;r++){const x=new Float64Array(n),y=new Float64Array(n);let xv=nz(),ev=nz();
  for(let i=0;i<n;i++){if(e==="a"){xv=.9*xv+Math.sqrt(1-.81)*nz();ev=.9*ev+Math.sqrt(1-.81)*nz();x[i]=xv;y[i]=beta*xv+ev}else{const xi=nz(),ei=e==="h"?nz()*(.3+1.2*Math.abs(xi))/1.3:nz();x[i]=xi;y[i]=beta*xi+ei}}
  let mx=0,my=0;for(let i=0;i<n;i++){mx+=x[i];my+=y[i]}mx/=n;my/=n;let sxx=0,sxy=0;for(let i=0;i<n;i++){sxx+=(x[i]-mx)**2;sxy+=(x[i]-mx)*(y[i]-my)}
  const b=sxy/sxx,a=my-b*mx,u=new Float64Array(n);let sse=0;for(let i=0;i<n;i++){u[i]=y[i]-a-b*x[i];sse+=u[i]**2}
  const s1=Math.sqrt(sse/(n-2)/sxx);let meat=0;const g=new Float64Array(n);for(let i=0;i<n;i++){g[i]=(x[i]-mx)*u[i];meat+=g[i]**2}
  if(e==="a")for(let l=1;l<=L;l++){let gl=0;for(let i=l;i<n;i++)gl+=g[i]*g[i-l];meat+=2*(1-l/(L+1))*gl}
  const s2=Math.sqrt(Math.max(meat,1e-12))/sxx;bs.push(b);sec.push(s1);ser.push(s2);tc.push((b-beta)/s1);tr.push((b-beta)/s2);if(!one)one={x,y,a,b}}
 const show=Math.min(n,300),xs=Array.from(one.x).slice(0,show),xl=Math.min(...xs),xh=Math.max(...xs),ys=Array.from(one.y).slice(0,show),yl=Math.min(...ys),yh=Math.max(...ys);
 chart(c.svg(0),{L:30,xr:[xl,xh],yr:[yl,yh],dots:xs.map((v,i)=>[v,ys[i],"#9fb4ea",2,.6]),lines:[{p:[[xl,one.a+one.b*xl],[xh,one.a+one.b*xh]],c:"#ff5c97",w:2.5}],xt:ticks(xl,xh,4),yt:ticks(yl,yh,3),xlab:"market return x",title:"One sample: y = 1.2x + error, OLS line"});
 const hc=histBars(tc,-6,6,48,true),hr=histBars(tr,-6,6,48,true);
 chart(c.svg(1),{L:12,xr:[-6,6],yr:[0,.55],bars:hc,lines:[{p:st_line(hr),c:"#ffb3cc",w:2},{p:Array.from({length:121},(_,i)=>{const z=-6+i/10;return[z,phi(z)]}),c:"#ff5c97",w:2.5}],xt:[-4,-2,0,2,4],xlab:"t-stat of the true β",title:"Bars: classical t. Light line: robust t"});
 const rej=a=>a.filter(z=>Math.abs(z)>1.96).length/reps,rob=e==="a"?"Newey–West, L = "+L:"White (HC0)";
 c.stats(stat("True SD of β̂",fmt(Math.sqrt(vari(bs))),"over "+reps+" samples",1)+stat("Average classical SE",fmt(mean(sec)),"s²(X′X)⁻¹")+stat("Average robust SE",fmt(mean(ser)),rob)+stat("Rejects the true β at 5%",pct(rej(tc),0)+" vs "+pct(rej(tr),0),"classical vs robust"));
 c.note(e==="i"?"With iid errors both standard errors agree and the t-stat is N(0,1).":e==="h"?"When the noise is largest on big-x days, those days drive β̂, and the classical SE ignores it. The sandwich SE fixes most of the gap.":"Persistent x with autocorrelated errors: the classical t-stat rejects a true β most of the time. Newey–West shrinks the damage but still over-rejects in small samples.");
},st)}};

/* Lesson st5: James–Stein shrinkage */
SIMS.st_js={html:()=>panel(slider("st_j_p","Number of stocks p",5,200,5,50)+slider("st_j_tau","True spread of mean returns τ (% a year)",0,10,0.5,3)+slider("st_j_se","Noise in each estimate σ (% a year)",5,30,1,15)+redraw),
init(root){const st={seed:13};return wire(root,c=>{
 const p=c.get("st_j_p"),tau=c.get("st_j_tau")/100,se=c.get("st_j_se")/100,mu0=.08;c.set("st_j_p",p);c.set("st_j_tau",f1(tau*100,1)+"%");c.set("st_j_se",Math.round(se*100)+"%");
 const nz=gauss(rngF(st.seed)),reps=300;let mR=0,mJ=0,bsum=0,one=null;
 for(let r=0;r<reps;r++){const th=[],x=[];for(let i=0;i<p;i++){const t=mu0+tau*nz();th.push(t);x.push(t+se*nz())}const xb=mean(x);let S=0;x.forEach(v=>S+=(v-xb)**2);
  const B=Math.min(1,Math.max(0,(p-3)*se*se/S)),js=x.map(v=>xb+(1-B)*(v-xb));bsum+=B;
  for(let i=0;i<p;i++){mR+=(x[i]-th[i])**2;mJ+=(js[i]-th[i])**2}if(!one)one={th,x,js}}
 mR/=reps*p;mJ/=reps*p;const Bst=se*se/(se*se+tau*tau),oracle=se*se*tau*tau/(se*se+tau*tau);
 const k=Math.min(p,40),all=one.x.slice(0,k).concat(one.th.slice(0,k)),lo=Math.min(...all),hi=Math.max(...all);
 chart(c.svg(0),{L:40,xr:[lo,hi],yr:[lo,hi],lines:[{p:[[lo,lo],[hi,hi]],c:"#7d8fbf",w:1,dash:1}],dots:one.th.slice(0,k).flatMap((t,i)=>[[t,one.x[i],"#9fb4ea",3,.8],[t,one.js[i],"#ff5c97",3.5,.95]]),xt:ticks(lo,hi,3),xf:t=>pct(t,0),yt:ticks(lo,hi,3),yf:t=>pct(t,0),xlab:"true mean return",title:"Teal: raw estimate. Amber: James–Stein"});
 const cur=Array.from({length:51},(_,i)=>{const b=i/50;return[b,Math.sqrt((1-b)**2*se*se+b*b*tau*tau)]}),ym=Math.max(se,tau)*1.1;
 chart(c.svg(1),{L:44,xr:[0,1],yr:[0,ym],lines:[{p:cur,c:"#ff5c97",w:2.5}],dots:[[0,Math.sqrt(mR),"#9fb4ea",5,1],[bsum/reps,Math.sqrt(mJ),"#ffffff",5,1]],marks:[{x:Bst,c:"#ffb3cc",t:"best B",end:Bst>.5}],xt:[0,.25,.5,.75,1],yt:ticks(0,ym,3),yf:t=>pct(t,1),xlab:"shrinkage B (0 = raw, 1 = all to the mean)",title:"RMSE against shrinkage (curve: theory)"});
 c.stats(stat("RMSE of raw means",pct(Math.sqrt(mR),2),"theory "+pct(se,2))+stat("RMSE of James–Stein",pct(Math.sqrt(mJ),2),"no prior needed",1)+stat("Best possible (oracle Bayes)",pct(Math.sqrt(oracle),2),"knows τ")+stat("Estimated shrinkage B̂",f1(bsum/reps,2),"ideal σ²/(σ²+τ²) = "+f1(Bst,2)));
 c.note("Each stock's estimate is pulled towards the average of all of them. When the noise σ is large next to the real spread τ, almost everything is noise and the right move is to shrink hard.");
},st)}};

/* Lesson st6: leakage from overlapping labels in cross-validation */
SIMS.st_leak={html:()=>panel(slider("st_l_h","Label horizon h (days in each forward return)",1,30,1,10)+slider("st_l_phi","Persistence of the features",0.5,0.995,0.005,0.98)+redraw),
init(root){const st={seed:17};return wire(root,c=>{
 const h=c.get("st_l_h"),ph=c.get("st_l_phi"),n=500,K=5,kn=5;c.set("st_l_h",h);c.set("st_l_phi",f1(ph,3));
 const R=rngF(st.seed),nz=gauss(R),r=Array.from({length:n+h},nz),y=new Float64Array(n),x=[];
 for(let t=0;t<n;t++){let s=0;for(let j=1;j<=h;j++)s+=r[t+j];y[t]=s}
 let a=[nz(),nz(),nz()];const sc=Math.sqrt(1-ph*ph);for(let t=0;t<n;t++){a=a.map(v=>ph*v+sc*nz());x.push(a)}
 const perm=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(R()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
 const rf=new Int8Array(n),bf=new Int8Array(n);perm.forEach((t,i)=>rf[t]=i%K);for(let t=0;t<n;t++)bf[t]=Math.floor(t*K/n);
 const run=(folds,gap)=>{const pr=new Float64Array(n);let removed=0;
  for(let k=0;k<K;k++){const ok=new Uint8Array(n).fill(1);for(let t=0;t<n;t++)if(folds[t]===k){ok[t]=0;if(gap)for(let s=Math.max(0,t-gap);s<=Math.min(n-1,t+2*gap);s++)ok[s]=0}
   const tr=[];for(let t=0;t<n;t++)if(ok[t])tr.push(t);removed+=n-tr.length-n/K;
   for(let t=0;t<n;t++){if(folds[t]!==k)continue;const bd=[1e9,1e9,1e9,1e9,1e9],bi=[0,0,0,0,0];const p=x[t];
    for(const s of tr){const q=x[s],d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<bd[kn-1]){let j=kn-1;while(j>0&&bd[j-1]>d){bd[j]=bd[j-1];bi[j]=bi[j-1];j--}bd[j]=d;bi[j]=s}}
    let m=0;for(const s of bi)m+=y[s];pr[t]=m/kn}}
  let mp=0,my=0;for(let t=0;t<n;t++){mp+=pr[t];my+=y[t]}mp/=n;my/=n;let sxy=0,sxx=0,syy=0;for(let t=0;t<n;t++){sxy+=(pr[t]-mp)*(y[t]-my);sxx+=(pr[t]-mp)**2;syy+=(y[t]-my)**2}
  return{ic:sxy/Math.sqrt(sxx*syy),pr,removed:removed/K}};
 const A=run(rf,0),Bc=run(bf,0),C=run(bf,h);
 chart(c.svg(0),{L:40,xr:[0,3],yr:[Math.min(-.2,A.ic,Bc.ic,C.ic)*1.1,Math.max(.6,A.ic,Bc.ic,C.ic)*1.1],bars:[{a:.15,b:.85,y:A.ic,c:"#9fb4ea"},{a:1.15,b:1.85,y:Bc.ic,c:"#ffb3cc"},{a:2.15,b:2.85,y:C.ic,c:"#ff5c97"}],lines:[{p:[[0,0],[3,0]],c:"#ffffff",w:1}],xt:[.5,1.5,2.5],xf:t=>t<1?"random":t<2?"contiguous":"purged",yt:[-.2,0,.2,.4,.6],title:"Out-of-sample IC (truth: 0)"});
 const lim=Math.max(...Array.from(y).map(Math.abs));
 chart(c.svg(1),{L:30,xr:[-lim,lim],yr:[-lim*.6,lim*.6],dots:Array.from(y).flatMap((v,t)=>t%2?[]:[[v,A.pr[t],"#9fb4ea",2.2,.6],[v,C.pr[t],"#ff5c97",2.2,.7]]),xt:ticks(-lim,lim,4),yt:ticks(-lim*.6,lim*.6,2),xlab:"realised forward return",title:"Predictions: teal random k-fold, amber purged"});
 c.stats(stat("IC, random k-fold",f1(A.ic,3),"looks like an edge",1)+stat("IC, contiguous folds",f1(Bc.ic,3),"most of the leak gone")+stat("IC, purge h + embargo h",f1(C.ic,3),"honest; SE about "+f1(Math.sqrt(h/n),2))+stat("Training rows dropped per fold",Math.round(C.removed),"to purge and embargo"));
 c.note(h===1?"With h = 1 the labels don't overlap, so random folds stop leaking: neighbours in time no longer share returns.":"Neighbouring days have nearly the same features and share h−1 days of their forward return. Random folds put those twins on both sides of the split, so the model just looks up the answer.");
},st)}};
