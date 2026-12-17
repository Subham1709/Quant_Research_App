/* ---------- Module 13: causal inference for finance ---------- */
/* small helpers, prefixed ci_ */
function ci_solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}
 const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let k=i+1;k<n;k++)s-=M[i][k]*x[k];x[i]=s/M[i][i]}return x}
/* least squares through the normal equations; rows of X are arrays (with the constant included) */
function ci_ols(X,y,wt){const p=X[0].length,A=Array.from({length:p},()=>new Array(p).fill(0)),b=new Array(p).fill(0);
 for(let i=0;i<X.length;i++){const r=X[i],w=wt?wt[i]:1;if(!w)continue;for(let j=0;j<p;j++){b[j]+=w*r[j]*y[i];for(let k=j;k<p;k++)A[j][k]+=w*r[j]*r[k]}}
 for(let j=0;j<p;j++)for(let k=0;k<j;k++)A[j][k]=A[k][j];return ci_solve(A,b)}
/* a histogram drawn as a step outline, so two can overlap */
function ci_step(vals,lo,hi,nb){const h=histBars(vals,lo,hi,nb,true),p=[[lo,0]];h.forEach(b=>{p.push([b.a,b.y],[b.b,b.y])});p.push([hi,0]);return{p,top:Math.max(...h.map(b=>b.y))}}
/* a fast stream of standard normals: a fixed pool read with a random start and a random odd stride */
let CI_POOL=null;
function ci_nz(U){if(!CI_POOL){CI_POOL=new Float64Array(1<<16);const g=gauss(rngF(20261217));for(let i=0;i<CI_POOL.length;i++)CI_POOL[i]=g()}
 const M=CI_POOL.length-1;let k=(U()*M)|0;const st=1+2*((U()*4000)|0);return()=>CI_POOL[(k=(k+st)&M)]}
const ci_sig=z=>1/(1+Math.exp(-z));
const ci_pc=(x,d=2)=>(x>=0?"+":"")+(100*x).toFixed(d)+"%";

/* Lesson ci1: confounding, selection bias and the fixes */
SIMS.ci_conf={html:()=>panel(slider("ci_c_g","Confounding: how strongly cheapness drives buybacks",0,3,0.1,1.5)+slider("ci_c_b","Value premium per s.d. of cheapness",0,8,0.5,4)+slider("ci_c_t","True effect of a buyback",-2,4,0.25,1)+redraw),
init(root){const st={seed:11};return wire(root,c=>{
 const g=c.get("ci_c_g"),b=c.get("ci_c_b")/100,tau=c.get("ci_c_t")/100,sd=0.2,n=800,R=100;
 c.set("ci_c_g",f1(g,1));c.set("ci_c_b",f1(100*b,1)+"% a year");c.set("ci_c_t",ci_pc(tau,2));
 const U=rngF(st.seed);let nz=ci_nz(U);
 const one=(rand,keep)=>{nz=ci_nz(U);const y=[],d=[],cs=[];let s1=0,n1=0,s0=0,n0=0,h1=0,w1=0,h0=0,w0=0;
  // sums for the 3x3 normal equations of y on [1, D, C]
  let N=0,SD=0,SC=0,SDD=0,SDC=0,SCC=0,SY=0,SDY=0,SCY=0;
  for(let i=0;i<n;i++){const C=nz(),e=ci_sig(g*C),D=rand?(U()<0.5?1:0):(U()<e?1:0),Y=0.06+b*C+tau*D+sd*nz();
   if(D){s1+=Y;n1++}else{s0+=Y;n0++}
   if(!rand){if(D){h1+=Y/e;w1+=1/e}else{h0+=Y/(1-e);w0+=1/(1-e)}}
   N++;SD+=D;SC+=C;SDD+=D;SDC+=D*C;SCC+=C*C;SY+=Y;SDY+=D*Y;SCY+=C*Y;
   if(keep){y.push(Y);d.push(D);cs.push(C)}}
  const bb=ci_solve([[N,SD,SC],[SD,SDD,SDC],[SC,SDC,SCC]],[SY,SDY,SCY]);return{naive:s1/n1-s0/n0,adj:bb[1],ipw:rand?0:h1/w1-h0/w0,y,d,cs}};
 const first=one(false,true),nv=[],ad=[],rd=[],iw=[];
 for(let r=0;r<R;r++){const o=one(false,false);nv.push(o.naive);ad.push(o.adj);iw.push(o.ipw);rd.push(one(true,false).naive)}
 // theory: E[C|D=1]-E[C|D=0] by quadrature, so naive = tau + b * gap
 let a1=0,m1=0,a0=0,m0=0;for(let z=-7;z<=7;z+=0.01){const w=phi(z),e=ci_sig(g*z);a1+=w*e;m1+=w*e*z;a0+=w*(1-e);m0+=w*(1-e)*z}
 const gap=m1/a1-m0/a0,bias=b*gap;
 const pts=[];for(let i=0;i<600;i++)pts.push([first.cs[i],first.y[i],first.d[i]?"#f6c768":"#9cc9c4",2,first.d[i]?.8:.55]);
 chart(c.svg(0),{L:40,xr:[-3,3],yr:[-0.6,0.75],dots:pts,lines:[{p:[[-3,0.06-3*b],[3,0.06+3*b]],c:"#ffffff",w:1.2,dash:1}],xt:[-2,0,2],yt:[-0.5,0,0.5],yf:t=>pct(t,0),xlab:"cheapness (s.d.)",title:"Return vs cheapness: buyback (amber), none (teal)"});
 const all=nv.concat(ad,rd,[tau]),lo=Math.min(...all)-0.004,hi=Math.max(...all)+0.004;
 const A=ci_step(nv,lo,hi,40),B=ci_step(ad,lo,hi,40),Cc=ci_step(rd,lo,hi,40);
 chart(c.svg(1),{L:12,xr:[lo,hi],yr:[0,Math.max(A.top,B.top,Cc.top)*1.12],lines:[{p:A.p,c:"#f6c768",w:2},{p:B.p,c:"#9cc9c4",w:2},{p:Cc.p,c:"#ff9e7a",w:1.6}],marks:[{x:tau,c:"#ffffff",t:"truth"}],xt:ticks(lo,hi,4),xf:t=>pct(t,1),xlab:"estimated effect",title:"100 samples: naive (amber), adjusted (teal), randomised (coral)"});
 const sdv=a=>Math.sqrt(vari(a));
 c.stats(stat("Naive difference",ci_pc(mean(nv)),"theory "+ci_pc(tau+bias)+" = effect + bias",1)+stat("Selection bias",ci_pc(bias),"premium × gap in cheapness of "+f1(gap,2)+" s.d.")+stat("Regression on buyback and cheapness",ci_pc(mean(ad)),"spread "+pct(sdv(ad),2)+", truth "+ci_pc(tau))+stat("Inverse propensity weighting",ci_pc(mean(iw)),"spread "+pct(sdv(iw),2)+", true propensity")+stat("Randomised buybacks",ci_pc(mean(rd)),"spread "+pct(sdv(rd),2)));
 c.note("Every estimate is unbiased except the naive one. Stronger confounding pushes the naive estimate away and makes the adjusted ones noisier, because treated and untreated firms overlap less.");
},st)}};

/* Lesson ci2: an event study, and which test statistics keep their size */
SIMS.ci_event={html:()=>panel(slider("ci_e_a","Planted day-0 abnormal return",0,2,0.05,0.5)+slider("ci_e_n","Number of events",20,300,10,100)+slider("ci_e_m","Event-day variance multiple",1,5,0.25,1)+slider("ci_e_r","Residual correlation (shared dates)",0,0.15,0.01,0)+redraw),
init(root){const st={seed:3};return wire(root,c=>{
 const A=c.get("ci_e_a")/100,N=c.get("ci_e_n"),m=c.get("ci_e_m"),rho=c.get("ci_e_r"),L1=200,reps=600;
 c.set("ci_e_a",(100*A).toFixed(2)+"%");c.set("ci_e_n",N);c.set("ci_e_m","×"+f1(m,2));c.set("ci_e_r",f1(rho,2));
 const U=rngF(st.seed),sq=Math.sqrt(rho),sq1=Math.sqrt(1-rho);
 // firm volatilities between 1% and 3% a day
 const sig=[];for(let i=0;i<N;i++)sig.push(0.01+0.02*U());
 // one study, days -10..+10, with the planted effect on day 0
 let nz=ci_nz(U);const days=21,caar=[],car=new Float64Array(N);let cum=0;const fday=[];for(let d=0;d<days;d++)fday.push(nz());
 const v0=sig.reduce((s,x)=>s+x*x,0)/(N*N),infl=1+(N-1)*rho;
 for(let d=0;d<days;d++){let s=0;const mm=d===10?m:1;for(let i=0;i<N;i++){const e=sig[i]*Math.sqrt(mm)*(sq*fday[d]+sq1*nz());s+=e+(d===10?A:0)}cum+=s/N;caar.push([d-10,cum])}
 const band=caar.map(([d])=>2*Math.sqrt(v0*(d+11)));
 const lo=Math.min(-0.004,...caar.map((q,i)=>q[1]-band[i])),hi=Math.max(A+0.004,...caar.map((q,i)=>q[1]+band[i]));
 chart(c.svg(0),{L:44,xr:[-10,10],yr:[lo,hi],lines:[{p:caar.map((q,i)=>[q[0],q[1]+band[i]]),c:"#f6c768",w:1,dash:1},{p:caar.map((q,i)=>[q[0],q[1]-band[i]]),c:"#f6c768",w:1,dash:1},{p:[[-10,0],[-0.5,0],[0,A],[10,A]],c:"#ffffff",w:1.2,dash:1},{p:caar,c:"#f6c768",w:2.6}],xt:[-10,-5,0,5,10],yt:ticks(lo,hi,4),yf:t=>pct(t,1),xlab:"event day",title:"CAAR (amber) with naive ±2 s.e., planted (white)"});
 // repeated event-day tests: s_i^2 from a chi-square with L1-2 degrees of freedom (normal approximation)
 let r1=0,rb=0,rk=0;const df=L1-2,tJ=[];
 for(let r=0;r<reps;r++){nz=ci_nz(U);const f=nz();let sa=0,ss2=0,sz=0,sz2=0;
  for(let i=0;i<N;i++){const s2=sig[i]*sig[i]*Math.max(0.2,1+Math.sqrt(2/df)*nz()),ar=A+sig[i]*Math.sqrt(m)*(sq*f+sq1*nz()),z=ar/Math.sqrt(s2);sa+=ar;ss2+=s2;sz+=z;sz2+=z*z}
  const J1=(sa/N)/(Math.sqrt(ss2)/N),zm=sz/N,zs=Math.sqrt((sz2-N*zm*zm)/(N-1)),bmp=zm/(zs/Math.sqrt(N)),kp=bmp*Math.sqrt((1-rho)/infl);
  tJ.push(J1);if(Math.abs(J1)>1.96)r1++;if(Math.abs(bmp)>1.96)rb++;if(Math.abs(kp)>1.96)rk++}
 const th=A===0?2*(1-Phi(1.96/Math.sqrt(m*infl))):null;
 chart(c.svg(1),{L:40,xr:[0,3],yr:[0,1],bars:[{a:.15,b:.85,y:r1/reps,c:"#f6c768"},{a:1.15,b:1.85,y:rb/reps,c:"#9cc9c4"},{a:2.15,b:2.85,y:rk/reps,c:"#ff9e7a"}],lines:[{p:[[0,0.05],[3,0.05]],c:"#ffffff",w:1.2,dash:1}],yt:[0,0.05,0.25,0.5,0.75,1],yf:t=>pct(t,0),xt:[0.5,1.5,2.5],xf:t=>t<1?"J1":t<2?"BMP":"BMP + KP",title:A===0?"Rejection rate with no effect (white: 5%)":"Power: share of studies that detect the effect"});
 c.stats(stat("CAAR on day 0, this study",pct(caar[10][1]-caar[9][1],2),"planted "+pct(A,2),1)+stat("J1 rejects",pct(r1/reps,0),th!==null?"theory "+pct(th,0)+" under the null":"power")+stat("BMP rejects",pct(rb/reps,0),"robust to event-day variance")+stat("BMP + Kolari–Pynnönen",pct(rk/reps,0),"also robust to shared dates")+stat("Variance inflation from shared dates",f1(infl,2)+"×","1 + (N − 1)ρ"));
 c.note(A===0?"With no effect every bar should sit on the white 5% line. Event-day variance breaks J1; shared dates break both J1 and BMP.":"Power rises with the effect and the number of events. A test that over-rejects under the null looks powerful here for the wrong reason: set the effect to zero to check its size first.");
},st)}};

/* Lesson ci3: parallel trends, event-study plots, and staggered adoption */
SIMS.ci_did={html:()=>panel(slider("ci_d_d","Treatment date (two groups) or middle cohort's date",5,15,1,10)+slider("ci_d_e","Effect at adoption",0,5,0.25,3)+slider("ci_d_g","Effect growth per period",0,0.6,0.05,0)+slider("ci_d_p","Treated group's extra trend per period",-0.4,0.4,0.05,0)+seg("ci_d_m","Design",[["two","Two groups, one date"],["stag","Staggered: three cohorts"]],"two")+redraw),
init(root){const st={ci_d_m:"two",seed:7};return wire(root,c=>{
 const d0=c.get("ci_d_d"),eff=c.get("ci_d_e"),gr=c.get("ci_d_g"),pt=c.get("ci_d_p"),T=20,n=480,stag=st.ci_d_m==="stag";
 c.set("ci_d_d","period "+d0);c.set("ci_d_e",f1(eff,2)+" bp");c.set("ci_d_g",f1(gr,2)+" bp");c.set("ci_d_p",(pt>=0?"+":"")+f1(pt,2)+" bp");
 const U=rngF(st.seed),nz=ci_nz(U),time=[];let cum=0;for(let t=0;t<T;t++){cum+=0.6*nz();time.push(cum)}
 // cohorts: two groups (date d0 and never), or three cohorts at d0-4, d0, d0+4 (no never-treated)
 const dates=stag?[Math.max(2,d0-4),d0,Math.min(T-2,d0+4)]:[d0,99];
 const G=[],Y=[],TAU=[];
 for(let i=0;i<n;i++){const k=Math.floor(i*dates.length/n),g=dates[k],a=20+6*nz()+(k===0&&!stag?4:0),row=[],tr=[];
  for(let t=0;t<T;t++){const e=t-g,tau=e>=0?eff+gr*e:0,trend=(stag?(k===0?pt:0):(g<99?pt:0))*(t-g);
   row.push(a+time[t]+trend+tau+1.5*nz());tr.push(tau)}G.push(g);Y.push(row);TAU.push(tr)}
 // cohort means by period
 const cm={};dates.forEach(g=>{cm[g]=new Array(T).fill(0)});const cn={};dates.forEach(g=>cn[g]=0);
 for(let i=0;i<n;i++){cn[G[i]]++;for(let t=0;t<T;t++)cm[G[i]][t]+=Y[i][t]}dates.forEach(g=>{for(let t=0;t<T;t++)cm[g][t]/=cn[g]});
 // TWFE static coefficient by two-way demeaning
 let ym=0;const ri=new Array(n).fill(0),cj=new Array(T).fill(0),di=new Array(n).fill(0),dj=new Array(T).fill(0);let dm=0;
 for(let i=0;i<n;i++)for(let t=0;t<T;t++){const D=t>=G[i]?1:0;ri[i]+=Y[i][t]/T;cj[t]+=Y[i][t]/n;ym+=Y[i][t]/(n*T);di[i]+=D/T;dj[t]+=D/n;dm+=D/(n*T)}
 let sxy=0,sxx=0,tauSum=0,nT=0;
 for(let i=0;i<n;i++)for(let t=0;t<T;t++){const D=t>=G[i]?1:0,dd=D-di[i]-dj[t]+dm,yy=Y[i][t]-ri[i]-cj[t]+ym;sxy+=dd*yy;sxx+=dd*dd;if(D){tauSum+=TAU[i][t];nT++}}
 const twfe=sxy/sxx,att=tauSum/nT;
 // event-time estimates: two groups -> beta_k against period g-1; staggered -> Callaway-Sant'Anna with not-yet-treated controls
 const est=[],tru=[];
 if(!stag){const g=d0,tr=[],co=[];for(let i=0;i<n;i++)(G[i]<99?tr:co).push(i);
  for(let t=0;t<T;t++){const k=t-g;if(k===-1){est.push([k,0,0]);tru.push([k,0]);continue}
   const dt=tr.map(i=>Y[i][t]-Y[i][g-1]),dc=co.map(i=>Y[i][t]-Y[i][g-1]);
   est.push([k,mean(dt)-mean(dc),Math.sqrt(vari(dt)/dt.length+vari(dc)/dc.length)]);tru.push([k,k>=0?eff+gr*k:0])}}
 else{const byE={};dates.forEach(g=>{for(let t=g;t<T;t++){const ctrl=[];for(let i=0;i<n;i++)if(G[i]>t)ctrl.push(i);if(!ctrl.length)continue;
   const me=cm[g][t]-cm[g][g-1],mc=mean(ctrl.map(i=>Y[i][t]-Y[i][g-1]));(byE[t-g]=byE[t-g]||[]).push(me-mc)}});
  Object.keys(byE).map(Number).sort((a,b)=>a-b).forEach(e=>{est.push([e,mean(byE[e]),0]);tru.push([e,eff+gr*e])})}
 // chart 0: cohort means
 const cols=["#f6c768","#9cc9c4","#ff9e7a"],lines=[];const all=[];dates.forEach((g,k)=>{all.push(...cm[g]);lines.push({p:cm[g].map((v,t)=>[t,v]),c:stag?cols[k]:(g<99?"#f6c768":"#9cc9c4"),w:2.4})});
 if(!stag){const g=d0,cf=cm[99].map((v,t)=>[t,v+(cm[g][g-1]-cm[99][g-1])]).filter(q=>q[0]>=g-1);lines.push({p:cf,c:"#ffffff",w:1.3,dash:1});all.push(...cf.map(q=>q[1]))}
 const lo=Math.min(...all)-1,hi=Math.max(...all)+1;
 chart(c.svg(0),{L:40,xr:[0,T-1],yr:[lo,hi],lines,marks:dates.filter(g=>g<99).map((g,k)=>({x:g,c:stag?cols[k]:"#ffffff",t:"",dy:0})),xt:[0,5,10,15,19],yt:ticks(lo,hi,4),xlab:"period",title:stag?"Cohort averages (amber early, teal middle, coral late)":"Treated (amber), control (teal), parallel counterfactual (white)"});
 const ev=est.map(q=>q[1]),ex=est.map(q=>q[0]),l2=Math.min(0,...ev.map((v,i)=>v-2*est[i][2]),...tru.map(q=>q[1]))-0.5,h2=Math.max(...ev.map((v,i)=>v+2*est[i][2]),...tru.map(q=>q[1]),twfe)+0.5;
 const errs=est.filter(q=>q[2]>0).map(q=>({p:[[q[0],q[1]-2*q[2]],[q[0],q[1]+2*q[2]]],c:"#f6c768",w:1,o:.6}));
 chart(c.svg(1),{L:40,xr:[Math.min(...ex)-0.5,Math.max(...ex)+0.5],yr:[l2,h2],lines:[{p:[[Math.min(...ex)-0.5,0],[Math.max(...ex)+0.5,0]],c:"#ffffff",w:1,o:.4},{p:tru,c:"#ffffff",w:1.4,dash:1},{p:[[Math.min(...ex)-0.5,twfe],[Math.max(...ex)+0.5,twfe]],c:"#ff9e7a",w:1.6}].concat(errs),dots:est.map(q=>[q[0],q[1],"#f6c768",3.5,1]),xt:ticks(Math.min(...ex),Math.max(...ex),4),yt:ticks(l2,h2,4),xlab:"periods since adoption",title:stag?"Not-yet-treated estimates (amber), truth (white), TWFE (coral)":"Event study ±2 s.e. (amber), truth (white), TWFE (coral)"});
 const pre=est.filter(q=>q[0]<-1),preAvg=pre.length?mean(pre.map(q=>q[1])):0;
 const csAll=mean(est.filter(q=>q[0]>=0).map(q=>q[1])),trAll=mean(tru.filter(q=>q[0]>=0).map(q=>q[1]));
 c.stats(stat("TWFE coefficient",f1(twfe,2)+" bp","true ATT "+f1(att,2)+" bp",1)+(stag?stat("Not-yet-treated estimate",f1(csAll,2)+" bp","average over event times; truth "+f1(trAll,2)):stat("Bias from the extra trend",f1(pt*T/2,2)+" bp","theory δ × T/2 = "+f1(pt,2)+" × 10"))+stat("Average lead coefficient",f1(preAvg,2)+" bp",pre.length?"zero if trends are parallel":"no leads in this design")+stat("Treated share of unit-periods",pct(nT/(n*T),0)));
 c.note(stag?"With growing effects, TWFE uses already-treated cohorts as controls and drifts below the truth, even past zero. Set growth to 0: then it is close.":"With one date and two groups, TWFE is the plain 2×2 DiD. A differential trend biases it by δ × T/2 and shows up as sloping leads.");
},st)}};

/* Lesson ci4: regression discontinuity at the Russell cutoff, bandwidth and the bias-variance trade-off */
/* intercept weights of a triangular-kernel local linear fit on points xs (unique values, each seen Y times) */
function ci_llw(xs,h){const w=xs.map(x=>Math.max(0,1-Math.abs(x)/h));let s0=0,s1=0,s2=0;xs.forEach((x,i)=>{s0+=w[i];s1+=w[i]*x;s2+=w[i]*x*x});const det=s0*s2-s1*s1;return xs.map((x,i)=>w[i]*(s2-s1*x)/det)}
SIMS.ci_rd={html:()=>panel(slider("ci_r_h","Bandwidth (ranks either side)",20,500,10,100)+slider("ci_r_c","Curvature of the true relationship",0,3,0.1,1)+slider("ci_r_t","True jump in passive ownership",0,8,0.5,4)+slider("ci_r_s","Noise (s.d., percentage points)",0.5,5,0.25,2.5)+redraw),
init(root){const st={seed:4};return wire(root,c=>{
 const h=c.get("ci_r_h"),cv=c.get("ci_r_c"),tau=c.get("ci_r_t"),sg=c.get("ci_r_s"),Y=6,W=500;
 c.set("ci_r_h",h+" ranks");c.set("ci_r_c",f1(cv,1));c.set("ci_r_t",f1(tau,1)+" pp");c.set("ci_r_s",f1(sg,2)+" pp");
 const sc=cv>0?300/cv:1e9,m=x=>12+(cv>0?3*Math.tanh(x/sc)*sc/300:3*x/300);   // slope at the cutoff is the same for every curvature
 const L=[],Rr=[];for(let x=-W+1;x<=0;x++)L.push(x);for(let x=1;x<=W;x++)Rr.push(x);
 const exact=hh=>{const l=L.filter(x=>x>-hh),r=Rr.filter(x=>x<hh),al=ci_llw(l,hh),ar=ci_llw(r,hh);
  let b=0,v=0;r.forEach((x,i)=>{b+=ar[i]*m(x);v+=ar[i]*ar[i]});l.forEach((x,i)=>{b-=al[i]*m(x);v+=al[i]*al[i]});return{bias:b-(m(0)-m(0)),sd:sg*Math.sqrt(v/Y),l,r,al,ar}};
 // one draw: Y firms per rank (one per year)
 const U=rngF(st.seed),nz=ci_nz(U),ybar=new Map();
 for(let x=-W+1;x<=W;x++){let s=0;for(let k=0;k<Y;k++)s+=m(x)+(x>0?tau:0)+sg*nz();ybar.set(x,s/Y)}
 const e=exact(h);let estR=0,estL=0;e.r.forEach((x,i)=>estR+=e.ar[i]*ybar.get(x));e.l.forEach((x,i)=>estL+=e.al[i]*ybar.get(x));const est=estR-estL;
 // fitted lines on each side within the bandwidth
 const fitLine=(xs,side)=>{const w=xs.map(x=>Math.max(0,1-Math.abs(x)/h));let s0=0,s1=0,s2=0,t0=0,t1=0;xs.forEach((x,i)=>{const y=ybar.get(x);s0+=w[i];s1+=w[i]*x;s2+=w[i]*x*x;t0+=w[i]*y;t1+=w[i]*x*y});const d=s0*s2-s1*s1,a=(s2*t0-s1*t1)/d,b=(s0*t1-s1*t0)/d;return side<0?[[-h,a-b*h],[0,a]]:[[0,a],[h,a+b*h]]};
 const bins=[];for(let a=-W;a<W;a+=10){let s=0,k=0;for(let x=a+1;x<=a+10;x++){s+=ybar.get(x);k++}bins.push([a+5,s/k,a+5>0?"#f6c768":"#9cc9c4",2.6,.9])}
 const truth=[];for(let x=-W;x<=W;x+=10)truth.push([x,m(x)+(x>0?tau:0)]);
 const ys=bins.map(b=>b[1]),lo=Math.min(...ys)-1,hi=Math.max(...ys)+1;
 chart(c.svg(0),{L:40,xr:[-W,W],yr:[lo,hi],dots:bins,lines:[{p:truth.filter(q=>q[0]<=0),c:"#ff9e7a",w:1.2,dash:1},{p:truth.filter(q=>q[0]>0),c:"#ff9e7a",w:1.2,dash:1},{p:fitLine(e.l,-1),c:"#ffffff",w:2.4},{p:fitLine(e.r,1),c:"#ffffff",w:2.4}],marks:[{x:-h,c:"#ffffff",t:""},{x:h,c:"#ffffff",t:""}],xt:[-500,-250,0,250,500],xf:t=>t?(t>0?"+":"")+t:"1,000",yt:ticks(lo,hi,4),xlab:"rank minus 1,000",title:"Bin means, local fits (white), truth (coral)"});
 const grid=[],rm=[],bs=[],sds=[];let best=null;for(let hh=20;hh<=500;hh+=10){const q=exact(hh),r=Math.sqrt(q.bias**2+q.sd**2);grid.push(hh);rm.push([hh,r]);bs.push([hh,Math.abs(q.bias)]);sds.push([hh,q.sd]);if(!best||r<best[1])best=[hh,r]}
 const top=Math.max(...rm.map(q=>q[1]))*1.1;
 chart(c.svg(1),{L:40,xr:[20,500],yr:[0,top],lines:[{p:sds,c:"#ff9e7a",w:1.8},{p:bs,c:"#9cc9c4",w:1.8},{p:rm,c:"#f6c768",w:2.6}],marks:[{x:h,c:"#ffffff",t:"your h"}],xt:[20,100,200,300,400,500],yt:ticks(0,top,4),xlab:"bandwidth (ranks)",title:"RMSE (amber) = bias (teal) and noise (coral)"});
 c.stats(stat("Estimated jump",f1(est,2)+" pp","± "+f1(2*e.sd,2)+" (2 s.e.), truth "+f1(tau,1),1)+stat("Bias at this bandwidth",(Math.abs(e.bias)<5e-4?"0.000":(e.bias>0?"+":"")+f1(e.bias,3))+" pp","exact, from the curvature")+stat("Noise (s.d.)",f1(e.sd,3)+" pp","shrinks like 1/√h")+stat("RMSE",f1(Math.hypot(e.bias,e.sd),3)+" pp")+stat("Best bandwidth",best[0]+" ranks","RMSE "+f1(best[1],3)));
 c.note("The estimator is a weighted sum of outcomes, so its bias and noise are computed exactly, not simulated. More curvature or less noise pushes the best bandwidth down.");
},st)}};

/* Lesson ci5: why the orthogonal score forgives a mediocre learner */
SIMS.ci_dml={html:()=>panel(slider("ci_m_d","Size of the learner's error at n = 1,000",0,0.8,0.05,0.3)+slider("ci_m_a","How fast the error shrinks: n to the power minus",0,0.5,0.05,0.25)+slider("ci_m_n","Sample size n",250,8000,250,1000)+redraw),
init(root){const st={seed:5};return wire(root,c=>{
 const d0=c.get("ci_m_d"),a=c.get("ci_m_a"),n=Math.round(c.get("ci_m_n")),th=0.5,R=150;
 c.set("ci_m_d",f1(d0,2));c.set("ci_m_a",f1(a,2));c.set("ci_m_n",n.toLocaleString("en-IN"));
 const dn=N=>d0*Math.pow(1000/N,a);
 // constants of the design, by simulation: m = sin 2x1 + 0.5 x2, g = 2 sin 2x1 + x2, error direction h = sin 2x1 + 0.5 x2
 const U=rngF(st.seed),nz=ci_nz(U);let Edh=0,Ed2=0,Eh2=0;const K=40000;
 for(let i=0;i<K;i++){const x1=nz(),x2=nz(),m=Math.sin(2*x1)+0.5*x2,h=m,D=m+nz();Edh+=D*h;Ed2+=D*D;Eh2+=h*h}
 Edh/=K;Ed2/=K;Eh2/=K;
 const one=N=>{const del=dn(N);let pn=0,pd=0,on=0,od=0;const rd=new Float64Array(N),ry=new Float64Array(N);
  for(let i=0;i<N;i++){const x1=nz(),x2=nz(),s=Math.sin(2*x1),m=s+0.5*x2,g=2*s+x2,h=s+0.5*x2,v=nz(),D=m+v,Y=th*D+g+nz();
   const gh=g+del*h,mh=m+del*h,lh=th*m+g+del*h;pn+=D*(Y-gh);pd+=D*D;rd[i]=D-mh;ry[i]=Y-lh;on+=rd[i]*ry[i];od+=rd[i]*rd[i]}
  const t2=on/od;let ps=0;for(let i=0;i<N;i++){const p=rd[i]*(ry[i]-t2*rd[i]);ps+=p*p}
  const se=Math.sqrt(ps/N)/(od/N)/Math.sqrt(N);return{pl:pn/pd,dm:t2,se}};
 const pl=[],dm=[];let cov=0;for(let r=0;r<R;r++){const o=one(n);pl.push(o.pl);dm.push(o.dm);if(Math.abs(o.dm-th)<1.96*o.se)cov++}
 const all=pl.concat(dm,[th]),lo=Math.min(...all)-0.01,hi=Math.max(...all)+0.01;
 const A=ci_step(pl,lo,hi,40),B=ci_step(dm,lo,hi,40);
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,Math.max(A.top,B.top)*1.12],lines:[{p:A.p,c:"#f6c768",w:2},{p:B.p,c:"#9cc9c4",w:2}],marks:[{x:th,c:"#ffffff",t:"truth"}],xt:ticks(lo,hi,4),xf:t=>f1(t,2),xlab:"estimate of theta",title:R+" samples of size "+n.toLocaleString("en-IN")+": plug-in (amber), DML (teal)"});
 // bias in units of the standard error, as n grows: the plug-in's grows, DML's shrinks once the error falls faster than n^(-1/4)
 const P=[],Q=[];for(let k=0;k<=40;k++){const N=Math.round(250*Math.pow(2,k/8));if(N>64000)break;
  const del=dn(N),bp=-del*Edh/Ed2,bd=(1-th)*del*del*Eh2/(1+del*del*Eh2),se=1/Math.sqrt(N);
  P.push([Math.log2(N),Math.abs(bp)/se]);Q.push([Math.log2(N),Math.abs(bd)/se])}
 const top=Math.min(12,Math.max(2.5,...P.map(p=>p[1]),...Q.map(p=>p[1]))*1.08);
 const clip=p=>p.map(([x,y])=>[x,Math.min(y,top)]);
 chart(c.svg(1),{L:40,xr:[Math.log2(250),Math.log2(64000)],yr:[0,top],lines:[{p:clip(P),c:"#f6c768",w:2},{p:clip(Q),c:"#9cc9c4",w:2},{p:[[Math.log2(250),1.96],[Math.log2(64000),1.96]],c:"#ffffff",w:1,dash:1}],marks:[{x:Math.log2(n),c:"#ff9e7a",t:"your n"}],xt:[Math.log2(250),Math.log2(1000),Math.log2(4000),Math.log2(16000),Math.log2(64000)],xf:t=>Math.round(Math.pow(2,t)).toLocaleString("en-IN"),yt:[0,1.96,top>6?6:Math.round(top)],yf:t=>f1(t,t%1?2:0),xlab:"sample size (log scale)",title:"Bias divided by standard error: plug-in (amber), DML (teal)"});
 const sdv=x=>Math.sqrt(vari(x));
 c.stats(stat("Plug-in estimate",f1(mean(pl),3),"bias "+f1(mean(pl)-th,3)+", spread "+f1(sdv(pl),3),1)+stat("DML estimate",f1(mean(dm),3),"bias "+f1(mean(dm)-th,3)+", spread "+f1(sdv(dm),3))+stat("Learner error at this n",f1(dn(n),3),"in units of the error direction")+stat("DML 95% interval covers 0.5",Math.round(100*cov/R)+"%","of "+R+" samples (target 95%)"));
 c.note("The plug-in bias is first order in the learner's error, so unless the error shrinks faster than 1/√n it grows relative to the standard error. DML's bias is the product of two errors: once each falls faster than n to the −1/4, it vanishes relative to the standard error and the interval is honest.");
},st)}};
