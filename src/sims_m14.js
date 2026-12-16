/* ---------- Module 14, Machine learning for finance: demos ---------- */
/* solve A x = b for a small dense system (Gaussian elimination with partial pivoting) */
function ml_solve(A,b){const n=b.length,M=A.map((r,i)=>r.concat([b[i]]));
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}
 const x=new Array(n).fill(0);for(let r=n-1;r>=0;r--){let s=M[r][n];for(let k=r+1;k<n;k++)s-=M[r][k]*x[k];x[r]=s/M[r][r]}return x}
/* Gram matrix G = X'X/n and c = X'y/n for rows idx */
function ml_gram(X,y,idx){const p=X[0].length,G=Array.from({length:p},()=>new Array(p).fill(0)),c=new Array(p).fill(0);
 for(const i of idx){const x=X[i];for(let a=0;a<p;a++){c[a]+=x[a]*y[i];for(let b=a;b<p;b++)G[a][b]+=x[a]*x[b]}}
 const n=idx.length;for(let a=0;a<p;a++){c[a]/=n;for(let b=a;b<p;b++){G[a][b]/=n;G[b][a]=G[a][b]}}return{G,c}}
/* elastic-net coordinate descent on the covariance form: (1/2n)||y-Xb||² + lam*(alpha|b|₁ + (1-alpha)/2 |b|²) */
function ml_cd(G,c,lam,alpha,b0){const p=c.length,b=b0?b0.slice():new Array(p).fill(0);
 for(let it=0;it<300;it++){let mv=0;for(let j=0;j<p;j++){let z=c[j];for(let k=0;k<p;k++)if(k!==j)z-=G[j][k]*b[k];
  const nb=Math.sign(z)*Math.max(Math.abs(z)-lam*alpha,0)/(G[j][j]+lam*(1-alpha));mv=Math.max(mv,Math.abs(nb-b[j]));b[j]=nb}if(mv<1e-9)break}return b}
const ml_dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
const ml_corr=(a,b)=>{const ma=mean(a),mb=mean(b);let sab=0,saa=0,sbb=0;for(let i=0;i<a.length;i++){const u=a[i]-ma,v=b[i]-mb;sab+=u*v;saa+=u*u;sbb+=v*v}return sab/Math.sqrt(saa*sbb+1e-300)};
const ML_COL=["#ff5c97","#ff9e7a","#7ee0c3","#9fb4ea","#c9a7ff","#f4a261","#8fd3ff","#e0e0e0"];

/* Lesson ml1: ridge and lasso coefficient paths, with cross-validated error */
SIMS.ml_path={html:()=>panel(seg("m","Penalty",[["l","Lasso (L1)"],["r","Ridge (L2)"],["e","Elastic net (α = ½)"]],"l")+slider("ml_p_r2","True R² of the signal",1,60,1,15)+slider("ml_p_rho","Correlation between neighbouring features",0,0.95,0.05,0.5)+slider("ml_p_n","Training rows n",40,500,10,80)+redraw),
init(root){const st={m:"l",seed:31};return wire(root,c=>{
 const R2=c.get("ml_p_r2")/100,rho=c.get("ml_p_rho"),n=c.get("ml_p_n"),p=8,alpha=st.m==="l"?1:st.m==="r"?0:0.5;
 c.set("ml_p_r2",Math.round(R2*100)+"%");c.set("ml_p_rho",f1(rho,2));c.set("ml_p_n",n);
 const nz=gauss(rngF(st.seed)),bt=[1.5,-1,0,0,0.5,0,0,0];
 /* AR(1) correlated features: x_j = rho x_{j-1} + sqrt(1-rho²) e_j; signal variance b'Σb */
 const mk=m=>Array.from({length:m},()=>{const x=[];let v=nz();x.push(v);for(let j=1;j<p;j++){v=rho*v+Math.sqrt(1-rho*rho)*nz();x.push(v)}return x});
 let sv=0;for(let a=0;a<p;a++)for(let b=0;b<p;b++)sv+=bt[a]*bt[b]*rho**Math.abs(a-b);
 const sc=Math.sqrt(R2/(1-R2)/sv),beta=bt.map(v=>v*sc);
 const X=mk(n),y=X.map(x=>ml_dot(x,beta)+nz()),Xt=mk(1500),yt=Xt.map(x=>ml_dot(x,beta)+nz()),vt=vari(yt);
 const all=Array.from({length:n},(_,i)=>i),{G,c:cv}=ml_gram(X,y,all),lmax=Math.max(...cv.map(Math.abs))/Math.max(alpha,0.05);
 const L=40,lams=Array.from({length:L},(_,k)=>lmax*10**(-3.5*k/(L-1)));
 const r2=(b,XX,yy,v)=>1-mean(yy.map((t,i)=>(t-ml_dot(XX[i],b))**2))/v;
 /* full-sample path with warm starts */
 let b=null;const path=[],te=[];for(const l of lams){b=alpha===0?ml_solve(G.map((r,i)=>r.map((v,j)=>v+(i===j?l:0))),cv):ml_cd(G,cv,l,alpha,b);path.push(b.slice());te.push(r2(b,Xt,yt,vt))}
 /* 5-fold CV error on the same grid */
 const cvr=new Array(L).fill(0);for(let k=0;k<5;k++){const tr=all.filter(i=>i%5!==k),ts=all.filter(i=>i%5===k),g=ml_gram(X,y,tr),vy=vari(ts.map(i=>y[i]));let bb=null;
  lams.forEach((l,q)=>{bb=alpha===0?ml_solve(g.G.map((r,i)=>r.map((v,j)=>v+(i===j?l:0))),g.c):ml_cd(g.G,g.c,l,alpha,bb);cvr[q]+=r2(bb,ts.map(i=>X[i]),ts.map(i=>y[i]),vy)/5})}
 const kb=cvr.indexOf(Math.max(...cvr)),kt=te.indexOf(Math.max(...te)),lx=lams.map(Math.log10);
 const ols=ml_solve(G,cv),bmax=Math.max(...path.flat().map(Math.abs),...ols.map(Math.abs))*1.08;
 chart(c.svg(0),{L:40,xr:[lx[L-1],lx[0]],yr:[-bmax,bmax],lines:[{p:[[lx[L-1],0],[lx[0],0]],c:"#7d8fbf",w:1,dash:1}].concat(Array.from({length:p},(_,j)=>({p:path.map((q,i)=>[lx[i],q[j]]),c:ML_COL[j],w:beta[j]?2.6:1.3,o:beta[j]?1:.75}))),marks:[{x:lx[kb],c:"#ffffff",t:"CV choice",end:1}],yt:ticks(-bmax,bmax,4),xt:ticks(lx[L-1],lx[0],4),xf:t=>"10^"+f1(t,1),xlab:"penalty λ",title:"Coefficient paths (thick = truly nonzero)"});
 const lo=Math.min(-0.05,...cvr,...te.slice(-5)),hi=Math.max(R2,...cvr,...te)*1.1;
 chart(c.svg(1),{L:40,xr:[lx[L-1],lx[0]],yr:[lo,hi],lines:[{p:[[lx[L-1],R2],[lx[0],R2]],c:"#ffffff",w:1,dash:1},{p:lx.map((x,i)=>[x,te[i]]),c:"#ff5c97",w:2.5},{p:lx.map((x,i)=>[x,cvr[i]]),c:"#9fb4ea",w:2}],marks:[{x:lx[kb],c:"#9fb4ea",t:"CV best",end:1}],yt:ticks(lo,hi,4),yf:t=>pct(t,0),xt:ticks(lx[L-1],lx[0],4),xf:t=>"10^"+f1(t,1),xlab:"penalty λ",title:"R²: test (amber), 5-fold CV (teal), truth (dashed)"});
 const bcv=path[kb],df=alpha===0?(()=>{/* ridge df = trace G (G+λI)^-1 */let s=0;for(let j=0;j<p;j++){const e=new Array(p).fill(0);e[j]=1;const col=ml_solve(G.map((r,i)=>r.map((v,k)=>v+(i===k?lams[kb]:0))),e);s+=ml_dot(G[j],col)}return s})():bcv.filter(v=>Math.abs(v)>1e-9).length;
 c.stats(stat("Test R² at the CV choice",pct(te[kb]),"best achievable "+pct(R2),1)+stat("Test R² of OLS",pct(r2(ols,Xt,yt,vt)),"no penalty")+stat("Best test R² on the path",pct(te[kt]),"λ chosen with hindsight")+stat(alpha===0?"Effective degrees of freedom":"Nonzero coefficients",alpha===0?f1(df,2):String(df),"at the CV choice, of "+p+" (3 truly nonzero)"));
 c.note(st.m==="l"?"Lasso paths hit zero one by one: the L1 corner sets coefficients exactly to 0. With correlated features it may pick the wrong one of a pair.":st.m==="r"?"Ridge shrinks every coefficient smoothly towards 0 and never sets any exactly to 0. Correlated features share the credit.":"The elastic net zeroes some coefficients like the lasso but keeps correlated features together like ridge.");
},st)}};

/* Lesson ml2: gradient boosting with stumps or depth-2 trees on a 1-D problem */
SIMS.ml_boost={html:()=>panel(seg("d","Base learner",[["1","Stumps (depth 1)"],["2","Depth-2 trees"]],"1")+slider("ml_b_eta","Learning rate η",0.02,1,0.02,0.3)+slider("ml_b_m","Rounds shown",1,400,1,100)+slider("ml_b_sd","Noise sd",0.1,1.5,0.05,0.5)+redraw),
init(root){const st={d:"1",seed:41};return wire(root,c=>{
 const eta=c.get("ml_b_eta"),M=c.get("ml_b_m"),sd=c.get("ml_b_sd"),depth=+st.d;c.set("ml_b_eta",f1(eta,2));c.set("ml_b_m",M);c.set("ml_b_sd",f1(sd,2));
 const R=rngF(st.seed),nz=gauss(R),f=x=>Math.sin(2*Math.PI*x)+(x>0.6?0.8:0)-0.5*x;
 const n=200,x=Array.from({length:n},()=>R()).sort((a,b)=>a-b),y=x.map(v=>f(v)+sd*nz()),nt=600,xt=Array.from({length:nt},()=>R()).sort((a,b)=>a-b),yt=xt.map(v=>f(v)+sd*nz());
 /* best split of residuals g on index range [a,b) of the sorted x: returns {k, ml, mr} */
 const split=(g,a,b)=>{const m=b-a;if(m<10)return null;let s=0;for(let i=a;i<b;i++)s+=g[i];let best=-1,bk=-1,acc=0;
  for(let i=a;i<b-1;i++){acc+=g[i];const kl=i-a+1,kr=m-kl;if(kl<5||kr<5||x[i]===x[i+1])continue;const gain=acc*acc/kl+(s-acc)**2/kr;if(gain>best){best=gain;bk=i}}
  if(bk<0)return null;let sL=0;for(let i=a;i<=bk;i++)sL+=g[i];return{k:bk,t:(x[bk]+x[bk+1])/2,ml:sL/(bk-a+1),mr:(s-sL)/(b-bk-1)}};
 const F=new Array(n).fill(mean(y)),Ft=new Array(nt).fill(mean(y)),tr=[],ts=[];let Fshow=null;
 const Mmax=400;for(let m=1;m<=Mmax;m++){const g=y.map((v,i)=>v-F[i]);const s=split(g,0,n);if(!s)break;
  let leaves;/* leaves: list of [lo threshold, hi threshold, value] */
  if(depth===1)leaves=[[-1,s.t,s.ml],[s.t,2,s.mr]];
  else{const L=split(g,0,s.k+1),Rr=split(g,s.k+1,n);leaves=[];
   if(L)leaves.push([-1,L.t,L.ml],[L.t,s.t,L.mr]);else leaves.push([-1,s.t,s.ml]);
   if(Rr)leaves.push([s.t,Rr.t,Rr.ml],[Rr.t,2,Rr.mr]);else leaves.push([s.t,2,s.mr])}
  const h=v=>{for(const q of leaves)if(v>q[0]&&v<=q[1])return q[2];return 0};
  for(let i=0;i<n;i++)F[i]+=eta*h(x[i]);for(let i=0;i<nt;i++)Ft[i]+=eta*h(xt[i]);
  tr.push([m,mean(y.map((v,i)=>(v-F[i])**2))]);ts.push([m,mean(yt.map((v,i)=>(v-Ft[i])**2))]);if(m===M)Fshow=Ft.slice()}
 if(!Fshow)Fshow=Ft.slice();
 const bi=ts.reduce((a,q,i)=>q[1]<ts[a][1]?i:a,0),Mi=Math.min(M,ts.length)-1;
 chart(c.svg(0),{L:34,xr:[0,1],yr:[-2.6,2.6],dots:x.map((v,i)=>[v,y[i],"#9fb4ea",2.2,.6]),lines:[{p:Array.from({length:101},(_,i)=>[i/100,f(i/100)]),c:"#ffffff",w:1.4,dash:1},{p:xt.map((v,i)=>[v,Fshow[i]]),c:"#ff5c97",w:2.4}],xt:[0,.5,1],yt:[-2,0,2],xlab:"x",title:"Fit after "+M+" rounds (amber) vs truth (dashed)"});
 const hi=Math.max(...ts.map(q=>q[1]),...tr.map(q=>q[1]));
 chart(c.svg(1),{L:40,xr:[1,Mmax],yr:[0,hi*1.05],lines:[{p:[[1,sd*sd],[Mmax,sd*sd]],c:"#ffffff",w:1,dash:1},{p:tr,c:"#9fb4ea",w:2},{p:ts,c:"#ff5c97",w:2.5}],marks:[{x:M,c:"#ffffff",t:"shown",end:1},{x:ts[bi][0],c:"#ff5c97",t:"best test",dy:16}],xt:[1,100,200,300,400],yt:ticks(0,hi,4),xlab:"boosting rounds",title:"MSE: train (teal), test (amber), noise floor (dashed)"});
 c.stats(stat("Test MSE at "+M+" rounds",f1(ts[Mi][1],3),"noise floor σ² = "+f1(sd*sd,3),1)+stat("Train MSE at "+M+" rounds",f1(tr[Mi][1],3),"below σ² means fitting noise")+stat("Best round on test",String(ts[bi][0]),"test MSE "+f1(ts[bi][1],3))+stat("Extra test error from overfitting",f1(ts[ts.length-1][1]-ts[bi][1],3),"round 400 vs best"));
 c.note("Each round fits a small tree to the current residuals and adds η times it. Smaller η needs more rounds but overfits more slowly, so the stopping round matters less.");
},st)}};

/* Lesson ml3: leakage from overlapping labels under shuffled, contiguous and purged k-fold */
SIMS.ml_cv={html:()=>panel(slider("ml_c_h","Label horizon h (days)",1,20,1,10)+slider("ml_c_phi","Feature persistence φ",0.5,0.995,0.005,0.97)+slider("ml_c_emb","Embargo (% of sample)",0,5,0.5,1)+redraw),
init(root){const st={seed:51};return wire(root,c=>{
 const h=c.get("ml_c_h"),phi=c.get("ml_c_phi"),embp=c.get("ml_c_emb");c.set("ml_c_h",h);c.set("ml_c_phi",f1(phi,3));c.set("ml_c_emb",f1(embp,1)+"%");
 const R=rngF(st.seed),nz=gauss(R),T=500,K=5,emb=Math.round(embp/100*T),reps=3;
 /* 5-nearest-neighbour prediction, keeping the 5 smallest distances by insertion */
 const knn=(trn,ten,F,y)=>ten.map(i=>{const bd=[1e9,1e9,1e9,1e9,1e9],bj=[0,0,0,0,0];for(const j of trn){const d=(F[0][i]-F[0][j])**2+(F[1][i]-F[1][j])**2;if(d<bd[4]){let q=4;while(q>0&&bd[q-1]>d){bd[q]=bd[q-1];bj[q]=bj[q-1];q--}bd[q]=d;bj[q]=j}}return(y[bj[0]]+y[bj[1]]+y[bj[2]]+y[bj[3]]+y[bj[4]])/5});
 const folds=(scheme)=>{const out=[],idx=Array.from({length:T},(_,i)=>i);
  if(scheme==="s"){const perm=idx.slice();for(let i=T-1;i>0;i--){const j=Math.floor(R()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}for(let k=0;k<K;k++)out.push([perm.filter((_,q)=>q%K!==k),perm.filter((_,q)=>q%K===k)]);return out}
  for(let k=0;k<K;k++){const lo=k*T/K,hi=(k+1)*T/K;let tr=idx.filter(i=>i<lo||i>=hi);
   if(scheme==="p")tr=tr.filter(i=>(i+h<lo+1||i>hi-1+h)&&!(i>=hi&&i<hi+h+emb));out.push([tr,idx.slice(lo,hi)])}return out};
 const ic={s:[],c:[],p:[]};let F0=null,Y0=null;
 for(let r=0;r<reps;r++){const ret=Array.from({length:T+h+1},()=>nz()),F=[0,1].map(()=>{const a=[0];for(let t=1;t<T;t++)a.push(phi*a[t-1]+nz());const m=mean(a),s=Math.sqrt(vari(a));return a.map(v=>(v-m)/s)});
  const y=Array.from({length:T},(_,t)=>{let s=0;for(let q=1;q<=h;q++)s+=ret[t+q];return s});if(!r){F0=F;Y0=y}
  for(const sc of["s","c","p"])ic[sc].push(mean(folds(sc).map(([tr,te])=>ml_corr(knn(tr,te,F,y),te.map(i=>y[i])))))}
 /* fold layout for purged CV: one row per fold */
 const segs=[];for(let k=0;k<K;k++){const lo=k*T/K,hi=(k+1)*T/K,row=K-k;let cur=null,start=0;
  for(let i=0;i<=T;i++){const s=i===T?"end":(i>=lo&&i<hi)?"test":(i<lo&&i+h>=lo+1)?"purge":(i>=hi&&i<=hi-1+h)?"purge":(i>=hi&&i<hi+h+emb)?"emb":"train";
   if(s!==cur){if(cur)segs.push({p:[[start,row],[i,row]],c:{test:"#ff5c97",purge:"#7d8fbf",emb:"#ff9e7a",train:"#2f6f6a"}[cur],w:12});cur=s;start=i}}}
 chart(c.svg(0),{L:46,xr:[0,T],yr:[0.3,K+0.7],lines:segs,yt:[1,2,3,4,5],yf:t=>"fold "+(K+1-t),xt:[0,100,200,300,400,500],xlab:"day",title:"Purged k-fold: test (amber), purged (grey), embargo (coral)"});
 const vals=[["shuffled",mean(ic.s)],["contiguous",mean(ic.c)],["purged",mean(ic.p)]],top=Math.max(0.2,...vals.map(v=>v[1]))*1.15,bot=Math.min(-0.1,...vals.map(v=>v[1]))*1.15;
 chart(c.svg(1),{L:40,xr:[0,3],yr:[bot,top],bars:vals.map((v,i)=>({a:i+.15,b:i+.85,y:v[1],c:["#ff5c97","#9fb4ea","#7ee0c3"][i]})),lines:[{p:[[0,0],[3,0]],c:"#ffffff",w:1,dash:1}],xt:[.5,1.5,2.5],xf:t=>vals[Math.floor(t)][0],yt:ticks(bot,top,4),title:"Cross-validated IC of a 5-NN model (truth 0)"});
 const rem=T-folds("p")[2][0].length-T/K;
 c.stats(stat("IC, shuffled k-fold",f1(mean(ic.s),3),"labels share "+(h-1)+" of "+h+" days with a neighbour",1)+stat("IC, contiguous folds",f1(mean(ic.c),3),"leaks only at fold edges")+stat("IC, purged + embargo",f1(mean(ic.p),3),"the honest number: about 0")+stat("Training rows removed per fold",String(rem),"(h − 1) + h + embargo = "+(2*h-1+emb)));
 c.note("The features predict nothing. Shuffled folds score well because a test day's label overlaps its neighbours' labels in the training set, and slow features let the model find those neighbours. Set h = 1 and the leak goes.");
},st)}};

/* Lesson ml4: triple-barrier labels on a simulated price path */
function ml_pstay(a,b,t){/* P(Brownian motion, unit variance per day, started at 0, stays in (-b, a) up to time t) */const L=a+b;let s=0;for(let k=1;k<200;k+=2)s+=4/(k*Math.PI)*Math.sin(k*Math.PI*b/L)*Math.exp(-k*k*Math.PI*Math.PI*t/(2*L*L));return Math.min(1,Math.max(0,s))}
SIMS.ml_tb={html:()=>panel(slider("ml_t_pt","Profit-take barrier (× daily vol)",0.5,6,0.25,3)+slider("ml_t_sl","Stop-loss barrier (× daily vol)",0.5,6,0.25,3)+slider("ml_t_h","Vertical barrier h (days)",2,40,1,10)+slider("ml_t_mu","Drift (annual Sharpe)",-2,2,0.1,0)+redraw),
init(root){const st={seed:61};return wire(root,c=>{
 const pt=c.get("ml_t_pt"),sl=c.get("ml_t_sl"),h=c.get("ml_t_h"),sr=c.get("ml_t_mu");c.set("ml_t_pt",f1(pt,2));c.set("ml_t_sl",f1(sl,2));c.set("ml_t_h",h);c.set("ml_t_mu",f1(sr,1));
 const nz=gauss(rngF(st.seed)),sig=0.01,mu=sr*sig/Math.sqrt(252),T=30000,lp=new Float64Array(T+1);for(let t=1;t<=T;t++)lp[t]=lp[t-1]+mu+sig*nz();
 const lab=[],hold=[],spans=[];for(let t0=0;t0+h<T;t0+=3){let k=1,res=0;for(;k<=h;k++){const d=lp[t0+k]-lp[t0];if(d>=pt*sig){res=1;break}if(d<=-sl*sig){res=-1;break}}if(k>h)k=h;lab.push(res);hold.push(k);spans.push([t0,t0+k])}
 const N=lab.length,up=lab.filter(v=>v>0).length/N,dn=lab.filter(v=>v<0).length/N,z0=1-up-dn;
 /* concurrency over the first 3000 days for average uniqueness */
 const cc=new Float64Array(3100);spans.forEach(([a,b])=>{if(b<3100)for(let t=a+1;t<=b;t++)cc[t]++});let us=0,un=0;spans.forEach(([a,b])=>{if(b<3100){let s=0;for(let t=a+1;t<=b;t++)s+=1/cc[t];us+=s/(b-a);un++}});
 /* first chart: 150 days of the path, with every 15th day's barriers drawn as a box */
 const W=150,pts=[];for(let t=0;t<=W;t++)pts.push([t,100*Math.exp(lp[t])]);const lines=[{p:pts,c:"#9fb4ea",w:1.6}];
 for(let t0=0;t0+h<=W;t0+=15){const p0=100*Math.exp(lp[t0]),u=p0*Math.exp(pt*sig),d=p0*Math.exp(-sl*sig),i=t0/3,col=lab[i]>0?"#7ee0c3":lab[i]<0?"#ff5c97":"#ff9e7a",e=t0+hold[i];
  lines.push({p:[[t0,d],[t0,u],[t0+h,u],[t0+h,d],[t0,d]],c:col,w:1.1,o:.8},{p:[[t0,p0],[e,100*Math.exp(lp[e])]],c:col,w:2.4})}
 const all=lines.flatMap(l=>l.p.map(q=>q[1])),lo=Math.min(...all),hi=Math.max(...all);
 chart(c.svg(0),{L:40,xr:[0,W],yr:[lo,hi],lines,yt:ticks(lo,hi,4),yf:t=>"₹"+f1(t,0),xt:[0,50,100,150],xlab:"day",title:"Barriers: green +1, amber −1, coral 0 (time out)"});
 const a=pt,b=sl,thStay=ml_pstay(a+0.5826,b+0.5826,h),thUp=b/(a+b);
 chart(c.svg(1),{L:12,xr:[0,6],yr:[0,1],bars:[{a:.15,b:.85,y:up,c:"#7ee0c3"},{a:1.15,b:1.85,y:mu===0?(1-thStay)*thUp:0,c:"#bff0e1"},{a:2.15,b:2.85,y:z0,c:"#ff9e7a"},{a:3.15,b:3.85,y:mu===0?thStay:0,c:"#ffe7a8"},{a:4.15,b:4.85,y:dn,c:"#ff5c97"},{a:5.15,b:5.85,y:mu===0?(1-thStay)*(1-thUp):0,c:"#ffb3cc"}],xt:[.5,1.5,2.5,3.5,4.5,5.5],xf:t=>["+1","approx.","0","theory","−1","approx."][Math.floor(t)],title:"Label shares: simulated, then theory (drift 0)"});
 c.stats(stat("Share timed out (label 0)",pct(z0),mu===0?"theory "+pct(thStay)+" (barriers shifted by 0.5826 for daily checks)":"theory shown for zero drift",1)+stat("Share +1 / −1",pct(up)+" / "+pct(dn),"no drift, no time limit: "+pct(thUp)+" up")+stat("Average holding period",f1(mean(hold),1)+" days","of at most "+h)+stat("Average uniqueness",f1(us/un,3),"labels start every 3 days"));
 c.note("Wider barriers or a shorter vertical barrier give more 0 labels. Asymmetric barriers change the hit rate without changing the edge: a tight profit-take wins often and small.");
},st)}};

/* Lesson ml5: permutation importance and the substitution effect */
SIMS.ml_imp={html:()=>panel(slider("ml_i_rho","Correlation of x₁ and x₂",0,0.99,0.01,0.9)+slider("ml_i_lam","Ridge penalty (log₁₀ λ)",-3,0.5,0.1,-0.5)+seg("k","Shuffle",[["one","one feature at a time"],["clu","x₁ and x₂ together"]],"one")+redraw),
init(root){const st={k:"one",seed:71};return wire(root,c=>{
 const rho=c.get("ml_i_rho"),lam=10**c.get("ml_i_lam");c.set("ml_i_rho",f1(rho,2));c.set("ml_i_lam",lam<0.01?lam.toExponential(0):f1(lam,2));
 const R=rngF(st.seed),nz=gauss(R),n=600;
 const mk=r=>Array.from({length:n},()=>{const a=nz();return[a,r*a+Math.sqrt(1-r*r)*nz(),nz(),nz()]});
 const fit=(X,y)=>{const{G,c:cv}=ml_gram(X,y,Array.from({length:X.length},(_,i)=>i));return ml_solve(G.map((r,i)=>r.map((v,j)=>v+(i===j?lam:0))),cv)};
 const mse=(b,X,y)=>mean(y.map((t,i)=>(t-ml_dot(X[i],b))**2));
 const perm=a=>{const p=a.slice();for(let i=p.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[p[i],p[j]]=[p[j],p[i]]}return p};
 const imps=(b,X,y,P)=>{const base=mse(b,X,y),out=[0,0,0,0];let cl=0;for(let r=0;r<P;r++){for(let j=0;j<4;j++){const pi=perm(X.map((_,i)=>i));out[j]+=(mse(b,X.map((x,i)=>{const z=x.slice();z[j]=X[pi[i]][j];return z}),y)-base)/P}
  const pi=perm(X.map((_,i)=>i));cl+=(mse(b,X.map((x,i)=>[X[pi[i]][0],X[pi[i]][1],x[2],x[3]]),y)-base)/P}return{out,cl}};
 const X=mk(rho),y=X.map(x=>x[0]+0.5*x[2]+nz()),Xt=mk(rho),yt=Xt.map(x=>x[0]+0.5*x[2]+nz()),b=fit(X,y),{out,cl}=imps(b,Xt,yt,5);
 /* theory: 2 b_j² Var(x_j) + 2 b_j Cov(e, x_j) on the test rows; the second term is 0 for OLS */
 const et=yt.map((t,i)=>t-ml_dot(Xt[i],b)),me=mean(et),th=b.map((v,j)=>{const xj=Xt.map(x=>x[j]),mx=mean(xj);return 2*v*v*mean(xj.map(u=>(u-mx)**2))+2*v*mean(xj.map((u,i)=>(u-mx)*(et[i]-me)))});
 const show=st.k==="one"?out:[cl,cl,out[2],out[3]],top=Math.max(...show,...th,0.6)*1.15;
 chart(c.svg(0),{L:40,xr:[0,4],yr:[0,top],bars:show.map((v,j)=>({a:j+.15,b:j+.85,y:Math.max(0,v),c:st.k==="clu"&&j<2?"#ff9e7a":ML_COL[j]})),dots:st.k==="one"?th.map((v,j)=>[j+.5,v,"#ffffff",4,1]):[],xt:[.5,1.5,2.5,3.5],xf:t=>["x₁","x₂ (copy)","x₃","x₄ (noise)"][Math.floor(t)],yt:ticks(0,top,4),title:st.k==="one"?"Rise in test MSE when shuffled (dots: theory)":"x₁ and x₂ shuffled together"});
 /* importance of x1 and x2 across correlations, fresh data each */
 const grid=[0,.2,.4,.6,.7,.8,.85,.9,.95,.99],c1=[],c2=[],cc=[];grid.forEach(r=>{const A=mk(r),ya=A.map(x=>x[0]+0.5*x[2]+nz()),B=mk(r),yb=B.map(x=>x[0]+0.5*x[2]+nz()),bb=fit(A,ya),I=imps(bb,B,yb,1);c1.push([r,I.out[0]]);c2.push([r,I.out[1]]);cc.push([r,I.cl])});
 const t2=Math.max(...cc.map(q=>q[1]),...c1.map(q=>q[1]))*1.1;
 chart(c.svg(1),{L:40,xr:[0,1],yr:[0,t2],lines:[{p:c1,c:ML_COL[0],w:2.5},{p:c2,c:ML_COL[1],w:2.5},{p:cc,c:"#ffffff",w:1.6,dash:1}],marks:[{x:rho,c:"#ffffff",t:"you",end:1}],xt:[0,.5,1],yt:ticks(0,t2,4),xlab:"correlation of x₁ and x₂",title:"Importance of x₁ (amber), x₂ (coral), both (dashed)"});
 const keep=[1,2,3],bd=fit(X.map(x=>keep.map(k=>x[k])),y),drop=mse(bd,Xt.map(x=>keep.map(k=>x[k])),yt)-mse(b,Xt,yt);
 c.stats(stat("Coefficients b₁, b₂",f1(b[0],2)+", "+f1(b[1],2),"truth 1, 0",1)+stat("Importance of x₁ alone",f1(out[0],3),"shuffling x₁ only")+stat("x₁ and x₂ shuffled together",f1(cl,3),"the cluster keeps its credit")+stat("Drop x₁ and refit",f1(drop,3),"x₂ stands in: theory 1 − ρ² = "+f1(1-rho*rho,3)));
 c.note("y = x₁ + 0.5x₃ + noise; x₂ is a noisy copy of x₁ that adds nothing. With a penalty or high correlation the model splits the credit, and each one alone looks less important than the pair. Shuffle the cluster to see its true weight.");
},st)}};

/* Lesson ml6: probability of backtest overfitting by CSCV */
SIMS.ml_pbo={html:()=>panel(slider("ml_o_m","Configurations tried M (log scale)",0.3,2.3,0.1,2)+slider("ml_o_y","Years of daily data",1,10,1,4)+slider("ml_o_k","Configurations with a real edge",0,5,1,0)+slider("ml_o_s","Their true Sharpe",0,3,0.1,1)+redraw),
init(root){const st={seed:88};return wire(root,c=>{
 const M=Math.max(2,Math.round(10**c.get("ml_o_m"))),Y=c.get("ml_o_y"),K=Math.min(c.get("ml_o_k"),M),S0=c.get("ml_o_s");c.set("ml_o_m",M);c.set("ml_o_y",Y);c.set("ml_o_k",K);c.set("ml_o_s",f1(S0,1));
 const nz=gauss(rngF(st.seed)),T=252*Y,S=10,bl=T/S,s1=Array.from({length:S},()=>new Float64Array(M)),s2=Array.from({length:S},()=>new Float64Array(M));
 for(let m=0;m<M;m++){const d=m<K?S0/Math.sqrt(252):0;for(let t=0;t<T;t++){const r=d+nz(),b=Math.floor(t/bl);s1[b][m]+=r;s2[b][m]+=r*r}}
 const combos=[];(function rec(st0,a){if(a.length===S/2){combos.push(a.slice());return}for(let i=st0;i<S;i++){a.push(i);rec(i+1,a);a.pop()}})(0,[]);
 const lg=[],sc=[];for(const J of combos){const inJ=new Array(S).fill(false);J.forEach(j=>inJ[j]=true);const a=new Float64Array(M),b=new Float64Array(M);
  for(const [arr,flag] of [[a,true],[b,false]])for(let m=0;m<M;m++){let x=0,x2=0;for(let k=0;k<S;k++)if(inJ[k]===flag){x+=s1[k][m];x2+=s2[k][m]}const nn=T/2,mu=x/nn;arr[m]=mu/Math.sqrt(x2/nn-mu*mu)*Math.sqrt(252)}
  let best=0;for(let m=1;m<M;m++)if(a[m]>a[best])best=m;let below=0;for(let m=0;m<M;m++)if(b[m]<b[best])below++;const w=(below+1)/(M+1);lg.push(Math.log(w/(1-w)));sc.push([a[best],b[best]])}
 const P=lg.filter(v=>v<=0).length/lg.length,lo=Math.min(...lg),hi=Math.max(...lg),hb=histBars(lg,lo-1e-9,hi+1e-9,20);
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,Math.max(...hb.map(q=>q.y))*1.15],bars:hb.map(q=>({...q,c:q.b<=0?"#ff5c97":"#9fb4ea"})),marks:[{x:0,c:"#ffffff",t:"median OOS rank"}],xt:ticks(lo,hi,4),xlab:"logit of the winner's out-of-sample rank",title:"PBO = amber share = "+pct(P,0)});
 const xs=sc.map(q=>q[0]),ys=sc.map(q=>q[1]),mx=mean(xs),my=mean(ys);let sxy=0,sxx=0;xs.forEach((v,i)=>{sxy+=(v-mx)*(ys[i]-my);sxx+=(v-mx)**2});const sl=sxy/(sxx||1);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys,-0.5),y1=Math.max(...ys,0.5);
 chart(c.svg(1),{L:40,xr:[x0,x1],yr:[y0,y1],dots:sc.map(q=>[q[0],q[1],"#9fb4ea",2.6,.6]),lines:[{p:[[x0,my+sl*(x0-mx)],[x1,my+sl*(x1-mx)]],c:"#ff5c97",w:2.2},{p:[[x0,0],[x1,0]],c:"#ffffff",w:1,dash:1}],xt:ticks(x0,x1,4),yt:ticks(y0,y1,4),xlab:"in-sample Sharpe of the winner",title:"Winner: in-sample vs out-of-sample Sharpe"});
 const g=0.5772156649,em=M>1?((1-g)*invPhi(1-1/M)+g*invPhi(1-1/(M*Math.E)))*Math.sqrt(2/Y):0;
 c.stats(stat("PBO",pct(P,0),combos.length+" splits of "+S+" blocks",1)+stat("Winner's in-sample Sharpe",f1(mx,2),K?"includes real edges":"pure noise: theory "+f1(em,2))+stat("Winner's out-of-sample Sharpe",f1(my,2),K?"real edge: "+f1(S0,1):"truth 0")+stat("OOS-on-IS slope",f1(sl,2),"near 0 or negative: IS rank says little"));
 c.note("With no real edge the in-sample winner lands below the out-of-sample median about half the time: PBO ≈ 50%. Add a few genuine strategies with a decent Sharpe and enough years, and PBO falls towards 0.");
},st)}};
