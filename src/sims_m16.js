/* ---------- Module 16: portfolio construction and factors ---------- */
/* small helpers, prefixed pf_ */
function pf_solve(A,b){ // Gaussian elimination with partial pivoting, small n
 const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}
 const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let k=i+1;k<n;k++)s-=M[i][k]*x[k];x[i]=s/M[i][i]}return x;
}
function pf_chol(S){const n=S.length,L=S.map(()=>new Array(n).fill(0));
 for(let j=0;j<n;j++){let s=S[j][j];for(let k=0;k<j;k++)s-=L[j][k]**2;L[j][j]=Math.sqrt(Math.max(s,1e-14));
  for(let i=j+1;i<n;i++){let t=S[i][j];for(let k=0;k<j;k++)t-=L[i][k]*L[j][k];L[i][j]=t/L[j][j]}}return L}
const pf_mv=(M,v)=>M.map(r=>r.reduce((s,x,j)=>s+x*v[j],0)),pf_dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const pf_cov=(vol,C)=>vol.map((a,i)=>vol.map((b,j)=>a*b*C[i][j]));
function pf_erc(S,b){ // cyclical coordinate descent for equal (or budgeted) risk contributions
 const n=S.length;b=b||new Array(n).fill(1/n);const y=S.map((r,i)=>1/Math.sqrt(r[i]));
 for(let sw=0;sw<300;sw++)for(let i=0;i<n;i++){let a=0;for(let j=0;j<n;j++)if(j!==i)a+=S[i][j]*y[j];y[i]=(-a+Math.sqrt(a*a+4*S[i][i]*b[i]))/(2*S[i][i])}
 const t=y.reduce((s,x)=>s+x,0);return y.map(x=>x/t);
}
function pf_lomv(S){ // long-only minimum variance by projected gradient onto the simplex
 const n=S.length;let w=new Array(n).fill(1/n);let L=0;S.forEach(r=>{L=Math.max(L,r.reduce((s,x)=>s+Math.abs(x),0))});const eta=0.5/L;
 const proj=v=>{const u=[...v].sort((a,b)=>b-a);let cs=0,tau=0;for(let k=0;k<n;k++){cs+=u[k];const t=(cs-1)/(k+1);if(u[k]-t>0)tau=t}return v.map(x=>Math.max(x-tau,0))};
 for(let it=0;it<3000;it++){const g=pf_mv(S,w);w=proj(w.map((x,i)=>x-eta*2*g[i]))}return w;
}
/* bars for several series side by side: groups = [[v1,v2,...] per item], colours per series */
function pf_groups(vals,cols){const k=cols.length,out=[];vals.forEach((g,i)=>g.forEach((v,j)=>{const a=i+0.12+j*0.76/k;out.push({a,b:a+0.76/k,y:v,c:cols[j]})}));return out}

/* Lesson pf1: the frontier you estimate is not the frontier you get */
const PF_MU=[0.07,0.08,0.09,0.06,0.10,0.05],PF_VOL=[0.15,0.18,0.22,0.12,0.25,0.08];
const PF_S=pf_cov(PF_VOL,PF_VOL.map((_,i)=>PF_VOL.map((_,j)=>i===j?1:(i===5||j===5)?0.1:0.45)));
function pf_front(m,S){const n=m.length,o=new Array(n).fill(1),a=pf_solve(S,o),b=pf_solve(S,m),A=pf_dot(o,a),B=pf_dot(o,b),C=pf_dot(m,b);return{A,B,C,D:A*C-B*B,b}}
SIMS.pf_front={html:()=>panel(slider("pf_f_T","Years of monthly data",2,40,1,10)+seg("pf_f_e","Estimate from the data",[["both","Means and covariance"],["cov","Covariance only (true means)"]],"both")+redraw),
init(root){const st={pf_f_e:"both",seed:3};return wire(root,c=>{
 const Y=c.get("pf_f_T"),T=12*Y,n=6;c.set("pf_f_T",Y+(Y===1?" year":" years"));
 const U=rngF(st.seed),rngU=U,nz=gauss(U),truth=pf_front(PF_MU,PF_S);
 const thetaT=Math.sqrt(truth.C),R=220,curves=[],sh=[],ins=[],w0=[];
 const gam=k=>{const d=k-1/3,cc=1/Math.sqrt(9*d);for(;;){let x,v;do{x=nz();v=1+cc*x}while(v<=0);v=v*v*v;const u=rngU();if(Math.log(u)<0.5*x*x+d-d*v+d*Math.log(v))return d*v}};
 const Lc=pf_chol(PF_S);
 for(let r=0;r<R;r++){
  // exact sampling for normal returns: mean ~ N(mu, Sigma/T), (T-1) S ~ Wishart(Sigma, T-1) by Bartlett's decomposition
  const z=[];for(let i=0;i<n;i++)z.push(nz());const m=PF_MU.map((x,i)=>x+pf_dot(Lc[i],z)/Math.sqrt(Y));
  const A=PF_S.map(()=>new Array(n).fill(0));for(let i=0;i<n;i++){A[i][i]=Math.sqrt(2*gam((T-1-i)/2));for(let j=0;j<i;j++)A[i][j]=nz()}
  const LA=Lc.map(row=>A[0].map((_,j)=>row.reduce((s,l,k)=>s+l*A[k][j],0)));
  const S=LA.map(a=>LA.map(b=>pf_dot(a,b)/(T-1))),mA=st.pf_f_e==="cov"?PF_MU:m;
  const f=pf_front(mA,S),w=f.b,sw=w.reduce((a,b)=>a+b,0);
  ins.push(Math.sqrt(Math.max(f.C,0)));sh.push(pf_dot(w,PF_MU)/Math.sqrt(pf_dot(w,pf_mv(PF_S,w))));if(sw>0)w0.push(w[0]/sw);
  if(r<18)curves.push(Array.from({length:41},(_,k)=>{const mm=-0.02+0.2*k/40;return[Math.sqrt(Math.max((f.A*mm*mm-2*f.B*mm+f.C)/f.D,0)),mm]}));}
 const tc=Array.from({length:41},(_,k)=>{const mm=-0.02+0.2*k/40;return[Math.sqrt((truth.A*mm*mm-2*truth.B*mm+truth.C)/truth.D),mm]});
 chart(c.svg(0),{L:40,xr:[0,0.35],yr:[-0.02,0.18],lines:curves.map(p=>({p:p.filter(q=>q[0]<0.35),c:"#9fb4ea",w:1,o:.55})).concat([{p:tc.filter(q=>q[0]<0.35),c:"#ff5c97",w:3}]),dots:PF_VOL.map((v,i)=>[v,PF_MU[i],"#ffffff",3.5,1]),xt:[0,0.1,0.2,0.3],xf:t=>pct(t,0),yt:[0,0.05,0.1,0.15],yf:t=>pct(t,0),xlab:"volatility",title:"True frontier (amber) and 18 estimated ones"});
 const lo=Math.min(-0.2,...sh),hi=Math.max(thetaT*1.05,...sh),hb=histBars(sh,lo,hi+1e-9,30),ew=new Array(n).fill(1/n),srE=pf_dot(ew,PF_MU)/Math.sqrt(pf_dot(ew,pf_mv(PF_S,ew)));
 chart(c.svg(1),{L:12,xr:[lo,hi],yr:[0,Math.max(...hb.map(b=>b.y))*1.2],bars:hb,marks:[{x:thetaT,c:"#ff5c97",t:"best possible",end:1},{x:srE,c:"#ff9e7a",t:"1/N",dy:16,end:1}],xt:ticks(lo,hi,4),xf:t=>f1(t,2),xlab:"true Sharpe of the estimated max-Sharpe portfolio",title:"What the optimiser really delivers"});
 const msd=Math.sqrt(vari(w0));
 c.stats(stat("Best possible Sharpe",f1(thetaT,2),"true parameters",1)+stat("In-sample Sharpe, average",f1(mean(ins),2),"mean Sharpe² "+f1(mean(ins.map(x=>x*x)),2)+", theory "+f1(st.pf_f_e==="cov"?(T-1)/(T-n-2)*truth.C:(T-1)/(T-n-2)*(truth.C+n/Y),2))+stat("Average true Sharpe",f1(mean(sh),2),"what you actually get")+stat("Beats 1/N",pct(sh.filter(x=>x>srE).length/R,0),"1/N Sharpe "+f1(srE,2))+stat("Spread of asset 1's weight",pct(msd,0),"across "+R+" histories"));
 c.note(st.pf_f_e==="cov"?"With the true means the frontiers barely move: covariance error is small. The damage comes from the means.":"Six assets, true Sharpe ratios 0.4 to 0.75. Each teal curve is the frontier estimated from one simulated history; the amber curve is the truth.");
},st)}};

/* Lesson pf2: alpha or just factor exposure? */
SIMS.pf_alpha={html:()=>panel(slider("pf_a_v","Fund's loading on the value factor",0,1,0.05,0.6)+slider("pf_a_a","True alpha (% a year)",0,6,0.25,0)+slider("pf_a_y","Years of monthly returns",3,30,1,10)+redraw),
init(root){const st={seed:5};return wire(root,c=>{
 const bv=c.get("pf_a_v"),al=c.get("pf_a_a")/1200,Y=c.get("pf_a_y"),T=12*Y;c.set("pf_a_v",f1(bv,2));c.set("pf_a_a",f1(al*1200,2)+"%");c.set("pf_a_y",Y);
 const nz=gauss(rngF(st.seed)),F=300,se=0.02,tC=[],t2=[],aC=[],a2=[],m=new Float64Array(T),v=new Float64Array(T),y=new Float64Array(T);let path=null;
 for(let f=0;f<F;f++){
  for(let t=0;t<T;t++){m[t]=0.006+0.045*nz();v[t]=0.003+0.03*nz();y[t]=al+m[t]+bv*v[t]+se*nz()}
  let sm=0,sv=0,sy=0,mm=0,vv=0,mv=0,my=0,vy=0;for(let t=0;t<T;t++){sm+=m[t];sv+=v[t];sy+=y[t];mm+=m[t]*m[t];vv+=v[t]*v[t];mv+=m[t]*v[t];my+=m[t]*y[t];vy+=v[t]*y[t]}
  const cm=mm-sm*sm/T,b1=(my-sm*sy/T)/cm,a1=(sy-b1*sm)/T;
  const X=[[T,sm,sv],[sm,mm,mv],[sv,mv,vv]],b=pf_solve(X,[sy,my,vy]),inv00=pf_solve(X,[1,0,0])[0];
  let r1=0,r2=0;for(let t=0;t<T;t++){const e1=y[t]-a1-b1*m[t],e2=y[t]-b[0]-b[1]*m[t]-b[2]*v[t];r1+=e1*e1;r2+=e2*e2}
  const s1=Math.sqrt(r1/(T-2)),s2=Math.sqrt(r2/(T-3));
  aC.push(a1);a2.push(b[0]);tC.push(a1/(s1*Math.sqrt(1/T+(sm/T)**2/cm)));t2.push(b[0]/(s2*Math.sqrt(inv00)));
  if(f===0){let cy=0,cf=0;path=[[0,0,0]];for(let t=0;t<T;t++){cy+=y[t];cf+=b[1]*m[t]+b[2]*v[t];path.push([(t+1)/12,cy,cf])}}}
 const lo=Math.min(-4,...tC,...t2),hi=Math.max(4,...tC,...t2),h1=histBars(tC,lo,hi+1e-9,36),h2=histBars(t2,lo,hi+1e-9,36),top=Math.max(...h1.map(q=>q.y),...h2.map(q=>q.y))*1.15;
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,top],bars:h1.map(q=>({...q,c:"#ff9e7a"})).concat(h2.map(q=>({...q,c:"#ff5c97"}))),marks:[{x:2,c:"#ffffff",t:"t = 2"}],xt:ticks(lo,hi,5),xlab:"alpha t-statistic",title:"300 funds: CAPM alpha t (coral) vs 2-factor (amber)"});
 const ys=path.flatMap(q=>[q[1],q[2]]),ylo=Math.min(...ys),yhi=Math.max(...ys);
 chart(c.svg(1),{L:40,xr:[0,Y],yr:[ylo,yhi],lines:[{p:path.map(q=>[q[0],q[1]]),c:"#ff5c97",w:2.2},{p:path.map(q=>[q[0],q[2]]),c:"#9fb4ea",w:2}],xt:ticks(0,Y,4),yt:ticks(ylo,yhi,3),yf:t=>pct(t,0),xlab:"years",title:"One fund (amber) vs its factor clone (teal)"});
 const th=al*Math.sqrt(T)/se;
 c.stats(stat("Average CAPM alpha",pct(12*mean(aC),2)+" a year","truth "+pct(12*al,2),1)+stat("Average 2-factor alpha",pct(12*mean(a2),2)+" a year","unbiased once value is in")+stat("Funds with CAPM t > 2",pct(tC.filter(x=>x>2).length/F,0))+stat("Funds with 2-factor t > 2",pct(t2.filter(x=>x>2).length/F,0),"expected t = α√T/σₑ = "+f1(th,2)));
 c.note("Each fund: market beta 1, value loading as set, residual volatility 2% a month, its own independent history. A value tilt earns the value premium (0.3% a month), which the CAPM books as alpha.");
},st)}};

/* Lesson pf3: risk contributions */
const PF_ANAMES=["Equities","Bonds","Commodities","Credit"];
SIMS.pf_rc={html:()=>panel(seg("pf_r_rule","Weighting rule",[["ew","1/N"],["iv","Inverse vol"],["erc","Risk parity"],["mv","Min variance (long only)"]],"ew")+slider("pf_r_ev","Equity volatility",8,35,1,16)+slider("pf_r_sb","Stock–bond correlation",-0.6,0.6,0.05,-0.2)),
init(root){const st={pf_r_rule:"ew"};return wire(root,c=>{
 const ev=c.get("pf_r_ev")/100,sb=c.get("pf_r_sb");c.set("pf_r_ev",Math.round(ev*100)+"%");c.set("pf_r_sb",f1(sb,2));
 const vol=[ev,0.06,0.20,0.09],C=[[1,sb,0.3,0.6],[sb,1,0,0.3],[0.3,0,1,0.2],[0.6,0.3,0.2,1]],S=pf_cov(vol,C);
 const rule=st.pf_r_rule,w=rule==="ew"?[.25,.25,.25,.25]:rule==="iv"?(()=>{const v=vol.map(x=>1/x),t=v.reduce((a,b)=>a+b,0);return v.map(x=>x/t)})():rule==="erc"?pf_erc(S):pf_lomv(S);
 const Sw=pf_mv(S,w),v2=pf_dot(w,Sw),sd=Math.sqrt(v2),mcr=Sw.map(x=>x/sd),cr=w.map((x,i)=>x*mcr[i]),sh=cr.map(x=>x/sd);
 const cols=["#ff5c97","#9fb4ea","#ff9e7a","#6f8fe0"];
 chart(c.svg(0),{L:40,xr:[0,4],yr:[0,Math.max(0.6,...w)*1.1],bars:w.map((x,i)=>({a:i+0.15,b:i+0.85,y:x,c:cols[i]})),xt:[0.5,1.5,2.5,3.5],xf:t=>PF_ANAMES[Math.floor(t)],yt:[0,0.25,0.5],yf:t=>pct(t,0),title:"Capital weights"});
 chart(c.svg(1),{L:40,xr:[0,4],yr:[0,Math.max(0.6,...sh)*1.1],bars:sh.map((x,i)=>({a:i+0.15,b:i+0.85,y:Math.max(x,0),c:cols[i]})),lines:[{p:[[0,0.25],[4,0.25]],c:"#ffffff",w:1.2,dash:1}],xt:[0.5,1.5,2.5,3.5],xf:t=>PF_ANAMES[Math.floor(t)],yt:[0,0.25,0.5],yf:t=>pct(t,0),title:"Share of portfolio risk, wᵢ(Σw)ᵢ / w′Σw"});
 const mu=vol.map(x=>0.3*x),sr=pf_dot(w,mu)/sd;
 c.stats(stat("Portfolio volatility",pct(sd),"",1)+stat("Equities' share of risk",pct(sh[0],0),"capital share "+pct(w[0],0))+stat("Sum of contributions",pct(cr.reduce((a,b)=>a+b,0),3),"Euler: equals the volatility")+stat("Leverage for 10% volatility",f1(0.1/sd,2)+"×")+stat("Sharpe if each asset has 0.3",f1(sr,2)));
 c.note(rule==="mv"?"At the long-only minimum variance, every held asset has the same marginal risk, so its risk share equals its capital weight.":"Risk share = weight × marginal contribution ÷ volatility. In a 1/N portfolio the volatile assets dominate the risk; risk parity equalises the shares.");
},st)}};

/* Lesson pf4: Black–Litterman with one view */
const PF_BN=["India","US","EM","Bonds","Gold"],PF_BW=[0.10,0.45,0.15,0.25,0.05];
const PF_BS=pf_cov([0.20,0.16,0.22,0.06,0.15],[[1,.6,.7,-.1,.1],[.6,1,.7,-.2,0],[.7,.7,1,-.1,.1],[-.1,-.2,-.1,1,.2],[.1,0,.1,.2,1]]);
SIMS.pf_bl={html:()=>panel(seg("pf_b_v","View",[["rel","India beats the US by q"],["abs","EM returns q"]],"rel")+slider("pf_b_q","View q (% a year)",-4,12,0.5,3)+slider("pf_b_c","Confidence (Ω scaled by 10^−x)",-2,2,0.1,0)+slider("pf_b_t","τ (uncertainty in the prior)",0.01,0.2,0.01,0.05)),
init(root){const st={pf_b_v:"rel"};return wire(root,c=>{
 const q=c.get("pf_b_q")/100,cx=c.get("pf_b_c"),tau=c.get("pf_b_t"),delta=2.5,S=PF_BS,n=5;
 c.set("pf_b_q",f1(q*100,1)+"%");c.set("pf_b_c",(cx>=0?"×1/":"×")+fmt(10**Math.abs(cx)));c.set("pf_b_t",f1(tau,2));
 const P=st.pf_b_v==="rel"?[1,-1,0,0,0]:[0,0,1,0,0],pi=pf_mv(S,PF_BW).map(x=>delta*x);
 const SP=pf_mv(S,P),pSp=pf_dot(P,SP),om=tau*pSp*10**(-cx),Ppi=pf_dot(P,pi),k=tau/(tau*pSp+om)*(q-Ppi);
 const mu=pi.map((x,i)=>x+k*SP[i]),Pmu=pf_dot(P,mu),wbl=pf_solve(S.map(r=>r.map(x=>delta*x)),mu),dw=wbl.map((x,i)=>x-PF_BW[i]);
 chart(c.svg(0),{L:40,xr:[0,5],yr:[Math.min(0,...pi,...mu)-0.005,Math.max(...pi,...mu)*1.15+0.005],bars:pf_groups(pi.map((x,i)=>[x,mu[i]]),["#9fb4ea","#ff5c97"]),xt:[0.5,1.5,2.5,3.5,4.5],xf:t=>PF_BN[Math.floor(t)],yt:ticks(0,Math.max(...pi,...mu),3),yf:t=>pct(t,0),title:"Implied returns π (teal), posterior μ (amber)"});
 const wl=Math.min(0,...wbl),wh=Math.max(...wbl,...PF_BW)*1.1;
 chart(c.svg(1),{L:40,xr:[0,5],yr:[wl,wh],bars:pf_groups(PF_BW.map((x,i)=>[x,Math.max(wbl[i],0)]),["#9fb4ea","#ff5c97"]),lines:[{p:[[0,0],[5,0]],c:"#7d8fbf",w:1}],xt:[0.5,1.5,2.5,3.5,4.5],xf:t=>PF_BN[Math.floor(t)],yt:ticks(Math.max(wl,0),wh,3),yf:t=>pct(t,0),title:"Market weights (teal), Black–Litterman (amber)"});
 const share=tau*pSp/(tau*pSp+om),moved=dw.map((x,i)=>Math.abs(x)>1e-9&&P[i]===0).some(Boolean);
 c.stats(stat("Prior P π",pct(Ppi,2),"what the market implies",1)+stat("View q",pct(q,2))+stat("Posterior P μ",pct(Pmu,2),"weight on the view "+pct(share,0))+stat("Weight change",PF_BN.map((nm,i)=>Math.abs(dw[i])>5e-4?nm+" "+(dw[i]>0?"+":"")+pct(dw[i],1):"").filter(Boolean).join(", ")||"none",moved?"":"only the assets in the view move"));
 c.note("π = δΣw_mkt with δ = 2.5. Ω starts at the He–Litterman default τPΣP′, so the posterior lands halfway between π and the view. Negative weights are not drawn.");
},st)}};

/* Lesson pf5: the fundamental law of active management */
SIMS.pf_fl={html:()=>panel(slider("pf_l_ic","Information coefficient IC",0.005,0.1,0.005,0.03)+slider("pf_l_n","Stocks N (log scale)",1,3.3,0.05,2.3)+seg("pf_l_f","Rebalances a year",[["4","4"],["12","12"],["52","52"],["252","252"]],"12")+seg("pf_l_tc","Portfolio",[["lin","Weights ∝ signal"],["sgn","Equal size, sign only"]],"lin")+redraw),
init(root){const st={pf_l_f:"12",pf_l_tc:"lin",seed:1};return wire(root,c=>{
 const IC=c.get("pf_l_ic"),N=Math.round(10**c.get("pf_l_n")),f=+st.pf_l_f,P=Math.min(240,Math.max(60,Math.floor(400000/N)));
 c.set("pf_l_ic",f1(IC,3));c.set("pf_l_n",N.toLocaleString("en"));
 const nz=gauss(rngF(st.seed)),sg=st.pf_l_tc==="sgn",k=Math.sqrt(1-IC*IC),pnl=[];let cum=0;const path=[[0,0]];
 for(let p=0;p<P;p++){let s=0;for(let i=0;i<N;i++){const z=nz(),sc=IC*z+k*nz();s+=(sg?Math.sign(sc):sc)*z}pnl.push(s);cum+=s;path.push([p+1,cum])}
 const m=mean(pnl),sd=Math.sqrt(vari(pnl)),irS=m/sd*Math.sqrt(f),TC=sg?Math.sqrt(2/Math.PI):1,BR=N*f,irT=TC*IC*Math.sqrt(BR),irP=irT/Math.sqrt(f);
 const ex=path.map(q=>[q[0],q[0]*irP*sd]);
 chart(c.svg(0),{L:46,xr:[0,P],yr:[Math.min(...path.map(q=>q[1]),0),Math.max(...path.map(q=>q[1]),...ex.map(q=>q[1]))],lines:[{p:path,c:"#ff5c97",w:2},{p:ex,c:"#ffffff",w:1.3,dash:1}],xt:ticks(0,P,4),yt:[0],xlab:"rebalances ("+f1(P/f,1)+" years)",title:"Cumulative active return (dashed: expected)"});
 const curve=Array.from({length:61},(_,i)=>{const b=10**(1+i*5/60);return[Math.log10(b),TC*IC*Math.sqrt(b)]}),ymax=Math.max(TC*IC*Math.sqrt(1e6),irS,irT)*1.1;
 chart(c.svg(1),{L:40,xr:[1,6],yr:[0,ymax],lines:[{p:curve,c:"#ff5c97",w:2.5},{p:[[1,1],[6,1]],c:"#7d8fbf",w:1,dash:1}],dots:[[Math.log10(BR),irS,"#ffffff",5,1],[Math.log10(BR),irT,"#ff5c97",4,1]],xt:[1,2,3,4,5,6],xf:t=>(10**t).toLocaleString("en"),yt:ticks(0,ymax,3),xlab:"breadth: independent bets a year",title:"IR = TC × IC × √breadth (white dot: simulated)"});
 c.stats(stat("Simulated IR",f1(irS,2),"a year, ± "+f1(Math.sqrt(f/P),2),1)+stat("Fundamental law",f1(irT,2),"TC "+f1(TC,2)+" × IC × √"+BR.toLocaleString("en"))+stat("Breadth",BR.toLocaleString("en"),N.toLocaleString("en")+" stocks × "+f)+stat("IC needed for IR = 1",f1(1/(TC*Math.sqrt(BR)),4))+stat("Years for t = 2",irT>0?f1(4/(irT*irT),1):"∞","(2 ÷ IR)²"));
 c.note("Residual returns are independent, so every stock-period is a separate bet. Real bets are correlated (industries, common styles), which makes true breadth smaller than N × rebalances.");
},st)}};
