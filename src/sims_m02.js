/* ---------- Module 2: linear algebra and optimisation demos ---------- */
/* small dense linear algebra, local to this module (prefixed la_) */
function la_jacobi(S){ // symmetric eigen-decomposition, small n. Returns {vals, vecs} sorted high to low; vecs[k] is the k-th eigenvector
 const n=S.length,A=S.map(r=>Float64Array.from(r)),V=Array.from({length:n},(_,i)=>{const r=new Float64Array(n);r[i]=1;return r});
 for(let sw=0;sw<80;sw++){let off=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)off+=A[i][j]*A[i][j];if(off<1e-24)break;
  for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){const apq=A[p][q];if(Math.abs(apq)<1e-300)continue;
   const th=(A[q][q]-A[p][p])/(2*apq),t=(th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
   for(let k=0;k<n;k++){const a=A[k][p],b=A[k][q];A[k][p]=c*a-s*b;A[k][q]=s*a+c*b}
   for(let k=0;k<n;k++){const a=A[p][k],b=A[q][k];A[p][k]=c*a-s*b;A[q][k]=s*a+c*b}
   for(let k=0;k<n;k++){const a=V[k][p],b=V[k][q];V[k][p]=c*a-s*b;V[k][q]=s*a+c*b}}}
 const idx=Array.from({length:n},(_,i)=>i).sort((a,b)=>A[b][b]-A[a][a]);
 return{vals:idx.map(i=>A[i][i]),vecs:idx.map(i=>Array.from({length:n},(_,k)=>V[k][i]))};
}
function la_eigvals(S){ // eigenvalues of a symmetric matrix: Householder tridiagonalisation, then implicit QL. Sorted high to low.
 const n=S.length,a=S.map(r=>Float64Array.from(r)),d=new Float64Array(n),e=new Float64Array(n);
 for(let i=n-1;i>0;i--){const l=i-1;let h=0,scale=0;
  if(l>0){for(let k=0;k<=l;k++)scale+=Math.abs(a[i][k]);
   if(scale===0)e[i]=a[i][l];
   else{for(let k=0;k<=l;k++){a[i][k]/=scale;h+=a[i][k]*a[i][k]}
    let f=a[i][l],g=f>=0?-Math.sqrt(h):Math.sqrt(h);e[i]=scale*g;h-=f*g;a[i][l]=f-g;f=0;
    for(let j=0;j<=l;j++){g=0;for(let k=0;k<=j;k++)g+=a[j][k]*a[i][k];for(let k=j+1;k<=l;k++)g+=a[k][j]*a[i][k];e[j]=g/h;f+=e[j]*a[i][j]}
    const hh=f/(h+h);for(let j=0;j<=l;j++){f=a[i][j];e[j]=g=e[j]-hh*f;for(let k=0;k<=j;k++)a[j][k]-=(f*e[k]+g*a[i][k])}}}
  else e[i]=a[i][l];}
 for(let i=0;i<n;i++)d[i]=a[i][i];
 for(let i=1;i<n;i++)e[i-1]=e[i];if(n)e[n-1]=0;
 for(let l=0;l<n;l++){let iter=0,m;
  do{for(m=l;m<n-1;m++){const dd=Math.abs(d[m])+Math.abs(d[m+1]);if(Math.abs(e[m])<=1e-15*dd)break}
   if(m!==l){if(iter++===60)break;
    let g=(d[l+1]-d[l])/(2*e[l]),r=Math.hypot(g,1);g=d[m]-d[l]+e[l]/(g+(g>=0?Math.abs(r):-Math.abs(r)));
    let s=1,c=1,p=0,i;
    for(i=m-1;i>=l;i--){let f=s*e[i];const b=c*e[i];e[i+1]=(r=Math.hypot(f,g));
     if(r===0){d[i+1]-=p;e[m]=0;break}
     s=f/r;c=g/r;g=d[i+1]-p;r=(d[i]-g)*s+2*c*b;d[i+1]=g+(p=s*r);g=c*r-b}
    if(r===0&&i>=l)continue;d[l]-=p;e[l]=g;e[m]=0}
  }while(m!==l)}
 return Array.from(d).sort((x,y)=>y-x);
}
function la_inv(M){ // Gauss-Jordan inverse with partial pivoting, small n
 const n=M.length,A=M.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>i===j?1:0)]);
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];
  const v=A[c][c];for(let k=0;k<2*n;k++)A[c][k]/=v;
  for(let r=0;r<n;r++)if(r!==c){const f=A[r][c];if(f)for(let k=0;k<2*n;k++)A[r][k]-=f*A[c][k]}}
 return A.map(r=>r.slice(n));
}
const la_mv=(M,v)=>M.map(r=>r.reduce((s,x,j)=>s+x*v[j],0)),la_dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);

/* Hedging as projection (Linear algebra lesson 1) */
SIMS.la_proj={html:()=>panel(slider("la_p_rho","Correlation between the two hedges ρ₁₂",0,0.98,0.02,0.6)+slider("la_p_T","Window length T (days)",20,250,5,60)+redraw),
init(root){const st={seed:11};return wire(root,c=>{
 const r=c.get("la_p_rho"),T=c.get("la_p_T"),b1=0.8,b2=0.4,se=0.6;c.set("la_p_rho",f1(r,2));c.set("la_p_T",T);
 const nz=gauss(rngF(st.seed)),W=300,sr=Math.sqrt(1-r*r),est=[];let r2in=0,r2out=0,ortho=0,kap=0;
 const draw=()=>{const z1=nz(),x2=r*z1+sr*nz();return[z1,x2,b1*z1+b2*x2+se*nz()]};
 for(let w=0;w<W;w++){let a=0,b=0,d=0,p=0,q=0,yy=0;const rows=[];
  for(let t=0;t<T;t++){const[x1,x2,y]=draw();rows.push([x1,x2,y]);a+=x1*x1;b+=x1*x2;d+=x2*x2;p+=x1*y;q+=x2*y;yy+=y*y}
  const det=a*d-b*b,h1=(d*p-b*q)/det,h2=(a*q-b*p)/det;est.push([h1,h2]);
  let rss=0,e1=0,e2=0;rows.forEach(([x1,x2,y])=>{const e=y-h1*x1-h2*x2;rss+=e*e;e1+=x1*e;e2+=x2*e});r2in+=1-rss/yy;
  if(w===0)ortho=Math.max(Math.abs(e1),Math.abs(e2));
  const tr=a+d,dis=Math.sqrt((a-d)**2+4*b*b);kap+=(tr+dis)/(tr-dis);
  let ro=0,yo=0;for(let t=0;t<T;t++){const[x1,x2,y]=draw();const e=y-h1*x1-h2*x2;ro+=e*e;yo+=y*y}r2out+=1-ro/yo}
 r2in/=W;r2out/=W;kap/=W;
 const m1=mean(est.map(e=>e[0])),m2=mean(est.map(e=>e[1])),s1=Math.sqrt(vari(est.map(e=>e[0]))),s2=Math.sqrt(vari(est.map(e=>e[1])));
 const cc=mean(est.map(e=>(e[0]-m1)*(e[1]-m2)))*W/(W-1)/(s1*s2),th=se/Math.sqrt((T-3)*(1-r*r)),sig=0.64+0.16+0.64*r,r2pop=sig/(sig+se*se);
 const ell=Array.from({length:73},(_,i)=>{const t=i*Math.PI/36,u=2*th*Math.sqrt(1-r*r),A=u*Math.cos(t)/Math.sqrt(1+r),B=u*Math.sin(t)/Math.sqrt(1-r);return[b1+(A+B)/Math.SQRT2,b2+(A-B)/Math.SQRT2]});
 const xr=[b1-1.6,b1+1.6],yr=[b2-1.6,b2+1.6],inR=q=>q[0]>xr[0]&&q[0]<xr[1]&&q[1]>yr[0]&&q[1]<yr[1];
 chart(c.svg(0),{L:34,xr,yr,dots:est.filter(inR).map(e=>[e[0],e[1],"#9fb4ea",2.2,.6]).concat([[b1,b2,"#fff",5,1]]),lines:[{p:ell.filter(inR),c:"#ff5c97",w:2}],xt:[0,0.8,2],yt:[-1,0.4,1.6],xlab:"estimated hedge 1",title:"300 estimated hedge pairs, true (0.8, 0.4)"});
 const cur=Array.from({length:50},(_,i)=>{const rr=i*0.98/49;return[rr,se/Math.sqrt((T-3)*(1-rr*rr))]}),ym=cur[49][1]*1.1;
 chart(c.svg(1),{L:40,xr:[0,0.98],yr:[0,ym],lines:[{p:cur,c:"#ff5c97",w:2.5}],dots:[[r,s1,"#fff",5,1]],xt:[0,0.25,0.5,0.75,0.98],yt:ticks(0,ym,3),xlab:"correlation between hedges",title:"Spread of hedge 1: theory (line), simulated (dot)"});
 c.stats(stat("Spread of hedge ratio 1",f1(s1,3),"theory σ/√((T−3)(1−ρ²)) = "+f1(th,3),1)+stat("Correlation of the two estimates",f1(cc,2),"theory −ρ₁₂ = "+f1(-r,2))+stat("R², in sample vs next window",pct(r2in)+" / "+pct(r2out),"population "+pct(r2pop))+stat("Largest |X′e| in one window",max1e(ortho),"residual ⟂ both hedges")+stat("Condition number of X′X",f1(kap,1),"theory about (1+ρ)/(1−ρ) = "+f1((1+r)/(1-r),1)));
 c.note("Each dot is one hedge estimated from T days. Collinear hedges let the two ratios trade off against each other, so they swing in opposite directions while the combined hedge stays almost as good.");
},st)}};
function max1e(x){return x===0?"0":x.toExponential(0)}

/* Yield-curve PCA (Linear algebra lesson 2) */
const LA_MATS=[0.25,0.5,1,2,3,5,7,10,20,30];
function la_curveLoad(){const sl=LA_MATS.map(m=>(1-Math.exp(-m/2))/(m/2)),cv=sl.map((s,i)=>s-Math.exp(-LA_MATS[i]/2)),ms=mean(sl),mc=mean(cv);return LA_MATS.map((_,i)=>[1,sl[i]-ms,cv[i]-mc])}
SIMS.la_pca={html:()=>panel(slider("la_c_sl","Slope factor volatility (bp a day)",0,12,0.5,5)+slider("la_c_cv","Curvature factor volatility (bp a day)",0,12,0.5,7)+slider("la_c_nz","Noise per maturity (bp a day)",0,4,0.1,0.5)+slider("la_c_T","Days of data",30,1000,10,250)+redraw),
init(root){const st={seed:12};return wire(root,c=>{
 const fs=[5,c.get("la_c_sl"),c.get("la_c_cv")],nzs=c.get("la_c_nz"),T=c.get("la_c_T"),n=LA_MATS.length,B=la_curveLoad();
 c.set("la_c_sl",fs[1]);c.set("la_c_cv",fs[2]);c.set("la_c_nz",f1(nzs,1));c.set("la_c_T",T);
 const nz=gauss(rngF(st.seed)),X=[];for(let t=0;t<T;t++){const f=fs.map(s=>s*nz());X.push(B.map(b=>b[0]*f[0]+b[1]*f[1]+b[2]*f[2]+nzs*nz()))}
 const mu=Array.from({length:n},(_,j)=>mean(X.map(x=>x[j]))),S=Array.from({length:n},()=>new Array(n).fill(0));
 X.forEach(x=>{for(let i=0;i<n;i++){const xi=x[i]-mu[i];for(let j=i;j<n;j++)S[i][j]+=xi*(x[j]-mu[j])}});
 for(let i=0;i<n;i++)for(let j=i;j<n;j++){S[i][j]/=(T-1);S[j][i]=S[i][j]}
 const Ttrue=B.map((bi,i)=>B.map((bj,j)=>bi[0]*bj[0]*25+bi[1]*bj[1]*fs[1]**2+bi[2]*bj[2]*fs[2]**2+(i===j?nzs*nzs:0)));
 const es=la_jacobi(S),et=la_jacobi(Ttrue),tot=es.vals.reduce((a,b)=>a+b,0),tt=et.vals.reduce((a,b)=>a+b,0);
 const col=["#ff5c97","#6f8fe0","#ffffff"],xs=LA_MATS.map((_,i)=>i),lines=[];let ang2=0;
 for(let k=0;k<3;k++){let vt=et.vecs[k];const ref=k===0?vt[n-1]:k===1?vt[n-1]:vt[4];if(ref<0)vt=vt.map(v=>-v);let ve=es.vecs[k];if(la_dot(ve,vt)<0)ve=ve.map(v=>-v);
  if(k===1)ang2=Math.acos(Math.min(1,Math.abs(la_dot(ve,vt))))*180/Math.PI;
  lines.push({p:xs.map(i=>[i,vt[i]]),c:col[k],w:1.2,o:.6,dash:1},{p:xs.map(i=>[i,ve[i]]),c:col[k],w:2.5})}
 chart(c.svg(0),{L:40,xr:[0,n-1],yr:[-0.7,0.7],lines:lines.concat([{p:[[0,0],[n-1,0]],c:"#7d8fbf",w:1}]),xt:[0,2,4,5,7,9],xf:i=>LA_MATS[i]+"y",yt:[-0.5,0,0.5],xlab:"maturity",title:"PC loadings: level (amber), slope (teal), curvature (white)"});
 const K=6,bars=[];for(let k=0;k<K;k++)bars.push({a:k+0.6,b:k+1.4,y:es.vals[k]/tot,c:k<3?col[k]==="#ffffff"?"#c9d4f2":col[k]:"#6f8fe0"});
 chart(c.svg(1),{L:40,xr:[0.5,K+0.5],yr:[0,1],bars,dots:et.vals.slice(0,K).map((v,k)=>[k+1,v/tt,"#ffffff",4.5,1]),xt:[1,2,3,4,5,6],xf:k=>"PC"+k,yt:[0,.25,.5,.75,1],yf:t=>pct(t,0),title:"Share of variance: sample (bars), model (dots)"});
 const s3=(es.vals[0]+es.vals[1]+es.vals[2])/tot,t3=(et.vals[0]+et.vals[1]+et.vals[2])/tt;
 c.stats(stat("Level (PC1) share",pct(es.vals[0]/tot),"model "+pct(et.vals[0]/tt),1)+stat("Slope (PC2) share",pct(es.vals[1]/tot),"model "+pct(et.vals[1]/tt))+stat("Top three together",pct(s3),"model "+pct(t3))+stat("Rank-3 reconstruction error",pct(1-s3,2),"= discarded eigenvalues (Eckart–Young)")+stat("Error in slope direction",f1(ang2,1)+"°","angle to the model's PC2"));
 c.note("Daily yield changes at 10 maturities, built from level, slope and curvature factors plus noise. Dashed lines are the model's eigenvectors, solid lines are estimated. Short samples and weak factors blur the later components first.");
},st)}};

/* Marchenko-Pastur and shrinkage (Linear algebra lesson 3) */
SIMS.la_mp={html:()=>panel(slider("la_m_N","Assets N",10,150,5,100)+slider("la_m_T","Days T",50,600,10,250)+slider("la_m_rho","Market correlation ρ (every pair)",0,0.5,0.05,0)+redraw),
init(root){const st={seed:13};return wire(root,c=>{
 const N=c.get("la_m_N"),T=c.get("la_m_T"),rho=c.get("la_m_rho");c.set("la_m_N",N);c.set("la_m_T",T);c.set("la_m_rho",f1(rho,2));
 const nz=gauss(rngF(st.seed)),a=Math.sqrt(rho),b=Math.sqrt(1-rho),X=[];
 for(let t=0;t<T;t++){const f=nz(),x=new Float64Array(N);for(let i=0;i<N;i++)x[i]=a*f+b*nz();X.push(x)}
 const S=Array.from({length:N},()=>new Float64Array(N));
 X.forEach(x=>{for(let i=0;i<N;i++){const xi=x[i],Si=S[i];for(let j=0;j<=i;j++)Si[j]+=xi*x[j]}});
 for(let i=0;i<N;i++)for(let j=0;j<=i;j++){S[i][j]/=T;S[j][i]=S[i][j]}
 const lam=la_eigvals(S),m=lam.reduce((s,v)=>s+v,0)/N;
 let fro=0;for(let i=0;i<N;i++)for(let j=0;j<N;j++)fro+=S[i][j]*S[i][j];
 const d2=(fro-m*m*N)/N;let bb=-T*fro; // sum over t of |x x' - S|^2 = sum (x'x)^2 - T|S|^2, since sum x'Sx = T|S|^2
 X.forEach(x=>{let xx=0;for(let i=0;i<N;i++)xx+=x[i]*x[i];bb+=xx*xx});
 const b2=Math.min(bb/N/(T*T),d2),dl=d2>0?b2/d2:1,lw=lam.map(v=>dl*m+(1-dl)*v);
 const q=N/T,s2=1-rho,lo=s2*(1-Math.sqrt(q))**2,hi=s2*(1+Math.sqrt(q))**2,top=1+(N-1)*rho,bulk=rho>0?lam.slice(1):lam;
 const xmax=Math.max(hi*1.3,bulk[0]*1.05),hb=histBars(bulk,0,xmax,36,true).map(h=>({...h,y:h.y*bulk.length/N}));
 const dens=x=>x>lo&&x<hi?Math.sqrt((hi-x)*(x-lo))/(2*Math.PI*s2*q*x):0,cur=Array.from({length:120},(_,i)=>{const x=lo+(hi-lo)*(i+.5)/120;return[x,dens(x)]});
 const ym=Math.min(Math.max(...hb.map(h=>h.y),...cur.map(p=>p[1]))*1.15,4);
 chart(c.svg(0),{L:36,xr:[0,xmax],yr:[0,ym],bars:hb,lines:[{p:cur,c:"#ff5c97",w:2.5}],marks:[{x:lo,c:"#ffffff",t:"λ−",end:1},{x:hi,c:"#ffffff",t:"λ+"}],xt:ticks(0,xmax,4),yt:ticks(0,ym,3),xlab:"eigenvalue",title:"Sample eigenvalues"+(rho>0?" (market mode left out)":"")+" vs Marchenko–Pastur"});
 const fl=v=>Math.log10(Math.max(v,1e-3)),tru=Array.from({length:N},(_,i)=>[i+1,fl(i===0?top:s2)]);
 const ys=lam.map(fl).concat([fl(top),fl(s2)]),y0=Math.min(...ys)-0.1,y1=Math.max(...ys)+0.1,yt=ticks(y0,y1,4).filter(t=>Math.abs(t-Math.round(t))<1e-9||y1-y0<2);
 chart(c.svg(1),{L:44,xr:[1,N],yr:[y0,y1],lines:[{p:tru,c:"#6f8fe0",w:2.5},{p:lw.map((v,i)=>[i+1,fl(v)]),c:"#ff5c97",w:2}],dots:lam.map((v,i)=>[i+1,fl(v),"#ffffff",2.2,.85]),yt,yf:t=>fmt(10**t),xt:ticks(1,N,4).filter(x=>x>=1),xlab:"rank",title:"Sorted eigenvalues (log): true teal, sample white, LW amber"});
 const kS=lam[N-1]>1e-9?lam[0]/lam[N-1]:Infinity,kT=top/s2,kL=lw[0]/lw[N-1],above=lam.filter(v=>v>hi*1.02).length;
 c.stats(stat("Largest noise eigenvalue",f1(bulk[0],2),"MP edge λ+ = "+f1(hi,2),1)+stat("Smallest eigenvalue",f1(Math.max(0,lam[N-1]),3),q<1?"MP edge λ− = "+f1(lo,3):"N > T: "+(N-T)+" are exactly zero")+stat("Condition number",(isFinite(kS)?fmt(kS):"∞")+" sample","true "+fmt(kT)+", Ledoit–Wolf "+fmt(kL))+stat("Ledoit–Wolf intensity δ",f1(dl,3),"weight on the scaled identity")+stat("Eigenvalues above λ+",above,rho>0?"true signals: 1 (the market, "+f1(top,1)+")":"true signals: 0"));
 c.note("Every true eigenvalue in the bulk is "+f1(s2,2)+", yet the sample spreads them from λ− to λ+ purely from noise. Push N towards T and the spread, and the condition number, explode.");
},st)}};

/* Efficient frontier with Lagrange multipliers (Linear algebra lesson 4) */
const LA_ASSETS=["IT","Banks","FMCG","Pharma"],LA_MU=[0.14,0.12,0.09,0.11],LA_VOL=[0.18,0.22,0.15,0.25],LA_COL=["#ff5c97","#6f8fe0","#ffffff","#ffb3cc"];
SIMS.la_front={html:()=>panel(slider("la_f_rho","Correlation between every pair",-0.2,0.9,0.05,0.35)+slider("la_f_m","Target return m",8,16,0.25,12)+slider("la_f_rf","Risk-free rate",0,9,0.25,6)+redraw),
init(root){const st={seed:14};return wire(root,c=>{
 const rho=c.get("la_f_rho"),m=c.get("la_f_m")/100,rf=c.get("la_f_rf")/100;c.set("la_f_rho",f1(rho,2));c.set("la_f_m",pct(m,2));c.set("la_f_rf",pct(rf,2));
 const n=4,S=LA_VOL.map((a,i)=>LA_VOL.map((b,j)=>a*b*(i===j?1:rho))),Si=la_inv(S),one=[1,1,1,1],Si1=la_mv(Si,one),Sim=la_mv(Si,LA_MU);
 const A=la_dot(one,Si1),B=la_dot(one,Sim),C=la_dot(LA_MU,Sim),D=A*C-B*B,v=x=>(A*x*x-2*B*x+C)/D,wAt=x=>{const l=(C-B*x)/D,g=(A*x-B)/D;return Si1.map((s,i)=>l*s+g*Sim[i])};
 const mg=B/A,sg=Math.sqrt(1/A),ms=Array.from({length:81},(_,i)=>0.04+i*0.0016),front=ms.map(x=>[Math.sqrt(v(x)),x]).filter(p=>p[0]<0.4);
 const ex=LA_MU.map(x=>x-rf),wtR=la_mv(Si,ex),sw=wtR.reduce((a,b)=>a+b,0),okT=mg>rf&&sw>0,wt=wtR.map(x=>x/sw),srMax=Math.sqrt(la_dot(ex,wtR));
 const mt=la_dot(wt,LA_MU),st_=Math.sqrt(la_dot(wt,la_mv(S,wt)));
 const R=rngF(st.seed),rnd=[];let bestV=9,bestS=-9;
 for(let k=0;k<1500;k++){const g=[0,0,0,0].map(()=>-Math.log(1-R())),sm=g.reduce((a,b)=>a+b,0),w=g.map(x=>x/sm),mu=la_dot(w,LA_MU),sd=Math.sqrt(la_dot(w,la_mv(S,w)));rnd.push([sd,mu,"#9fb4ea",1.8,.45]);if(sd<bestV)bestV=sd;if((mu-rf)/sd>bestS)bestS=(mu-rf)/sd}
 const w=wAt(m),sm=Math.sqrt(v(m)),gam=(A*m-B)/D,h=1e-4,fd=(v(m+h)-v(m-h))/(4*h);
 const pts=rnd.concat(LA_VOL.map((s,i)=>[s,LA_MU[i],LA_COL[i],4.5,1]),[[sg,mg,"#ffffff",5,1],[sm,m,"#ff5c97",6,1]]);
 if(okT)pts.push([st_,mt,"#6f8fe0",6,1]);
 const lines=[{p:front,c:"#ff5c97",w:2.5}];if(okT)lines.push({p:[[0,rf],[0.4,rf+srMax*0.4]],c:"#6f8fe0",w:1.5,dash:1});
 chart(c.svg(0),{L:40,xr:[0,0.4],yr:[0.04,0.17],dots:pts,lines,xt:[0,.1,.2,.3,.4],xf:t=>pct(t,0),yt:[.06,.1,.14],yf:t=>pct(t,0),xlab:"volatility",title:"Frontier, 1,500 random long-only mixes, assets"});
 const wl=LA_ASSETS.map((_,i)=>({p:[0.08,0.16].map(x=>[x,wAt(x)[i]]),c:LA_COL[i],w:2.5})),wy=[0.08,0.16].flatMap(x=>wAt(x)),ylo=Math.min(-0.2,...wy),yhi=Math.max(1,...wy);
 chart(c.svg(1),{L:40,xr:[0.08,0.16],yr:[ylo,yhi],lines:wl.concat([{p:[[0.08,0],[0.16,0]],c:"#7d8fbf",w:1}]),marks:[{x:m,c:"#ffffff",t:"m"}],xt:[.08,.1,.12,.14,.16],xf:t=>pct(t,0),yt:ticks(ylo,yhi,4),yf:t=>pct(t,0),xlab:"target return",title:"Weights: IT amber, Banks teal, FMCG white, Pharma light"});
 c.stats(stat("Global minimum variance",pct(sg)+" vol","best random long-only "+pct(bestV),1)+stat("Volatility at target "+pct(m,1),pct(sm),"√((Am² − 2Bm + C)/D)")+stat("Shadow price γ of the return target",f1(gam,3),"d(½σ²)/dm by finite difference "+f1(fd,3))+stat("Maximum Sharpe ratio",okT?f1(srMax,3):"n/a",okT?"best random "+f1(bestS,3):"risk-free rate is above the GMV return")+stat("Weights at target",w.map(x=>Math.round(100*x)).join(" / ")+"%",w.some(x=>x<0)?"negative means short":"all long"));
 c.note("Every frontier portfolio solves Σw = λ1 + γμ, so the weights move in straight lines as you change the target. Random portfolios can't beat the frontier, and none beats the tangency portfolio's Sharpe ratio.");
},st)}};

/* Gradient descent, momentum and Newton (Linear algebra lesson 5) */
SIMS.la_gd={html:()=>panel(slider("la_g_k","Condition number κ (log scale)",0,2.5,0.1,1.3)+slider("la_g_s","Step size η × L",0.1,2.2,0.05,1)+seg("la_g_m","Method",[["gd","Fixed step"],["ls","Exact line search"],["hb","Momentum"],["nt","Newton"]],"gd")),
init(root){const st={la_g_m:"gd"};return wire(root,c=>{
 const k=Math.round(10**c.get("la_g_k")*10)/10,s=c.get("la_g_s"),meth=st.la_g_m;c.set("la_g_k",fmt(k));c.set("la_g_s",f1(s,2)+(meth==="gd"?"":" (unused)"));
 const th=Math.PI/6,co=Math.cos(th),si=Math.sin(th),Q=[[co*co+k*si*si,(1-k)*co*si],[(1-k)*co*si,si*si+k*co*co]],Qx=x=>[Q[0][0]*x[0]+Q[0][1]*x[1],Q[1][0]*x[0]+Q[1][1]*x[1]];
 const x0=[-1.8*co-1.8/k*si,-1.8*si+1.8/k*co],n0=Math.hypot(...x0),eta=s/k,path=[x0.slice()],err=[[0,0]];let x=x0.slice(),xp=x0.slice(),it=null;
 const hbE=4/(1+Math.sqrt(k))**2,hbB=((Math.sqrt(k)-1)/(Math.sqrt(k)+1))**2,maxIt=6000;
 for(let i=1;i<=maxIt;i++){const g=Qx(x);let nx;
  if(meth==="gd")nx=[x[0]-eta*g[0],x[1]-eta*g[1]];
  else if(meth==="ls"){const gg=g[0]*g[0]+g[1]*g[1],Qg=Qx(g),t=gg>0?gg/(g[0]*Qg[0]+g[1]*Qg[1]):0;nx=[x[0]-t*g[0],x[1]-t*g[1]]}
  else if(meth==="hb")nx=[x[0]-hbE*g[0]+hbB*(x[0]-xp[0]),x[1]-hbE*g[1]+hbB*(x[1]-xp[1])];
  else nx=[0,0];
  xp=x;x=nx;const e=Math.hypot(...x)/n0;if(i<=200)path.push(x.slice());err.push([i,Math.log10(Math.max(e,1e-16))]);
  if(it===null&&e<1e-6)it=i;if(e<1e-12||e>1e8)break}
 const rate=meth==="gd"?Math.max(Math.abs(1-s/k),Math.abs(1-s)):meth==="ls"?(k-1)/(k+1):meth==="hb"?(Math.sqrt(k)-1)/(Math.sqrt(k)+1):0;
 const thIt=meth==="nt"?1:rate>=1?Infinity:rate===0?1:Math.ceil(Math.log(1e6)/Math.log(1/rate));
 const ell=[];[0.05,0.3,1,2.5,5].forEach(cv=>{ell.push({p:Array.from({length:73},(_,i)=>{const t=i*Math.PI/36,a=Math.sqrt(2*cv)*Math.cos(t),b=Math.sqrt(2*cv/k)*Math.sin(t);return[co*a-si*b,si*a+co*b]}),c:"#7d8fbf",w:1,o:.7})});
 const inB=p=>Math.abs(p[0])<=2.6&&Math.abs(p[1])<=2.6,shown=[];for(const p of path){if(!inB(p))break;shown.push(p)}
 chart(c.svg(0),{L:30,xr:[-2.6,2.6],yr:[-2.6,2.6],lines:ell.concat([{p:shown,c:"#ff5c97",w:1.8}]),dots:shown.slice(0,80).map(p=>[p[0],p[1],"#ff5c97",2.6,1]).concat([[0,0,"#ffffff",4.5,1],[x0[0],x0[1],"#ffffff",3.5,1]]),xt:[-2,0,2],yt:[-2,0,2],title:"Path on the contours of ½x′Qx"});
 const last=err[err.length-1][0],xm=Math.max(20,Math.min(last,600)),eShow=err.filter(p=>p[0]<=xm),ylo=Math.max(-12.5,Math.min(...eShow.map(p=>p[1]))-0.5),yhi=Math.max(1,...eShow.map(p=>p[1]))+0.3;
 const tl=meth==="nt"?[]:[{p:[[0,0],[xm,xm*Math.log10(Math.max(rate,1e-16))]],c:"#6f8fe0",w:1.5,dash:1}];
 chart(c.svg(1),{L:40,xr:[0,xm],yr:[ylo,Math.min(yhi,8)],lines:tl.concat([{p:eShow,c:"#ff5c97",w:2.5}]),xt:ticks(0,xm,4),yt:ticks(ylo,Math.min(yhi,8),4).filter(t=>Number.isInteger(t)),yf:t=>"1e"+t,xlab:"iteration",title:"Error ‖x_k‖/‖x_0‖: simulated (amber), theory rate (teal)"});
 const tail=err.slice(-Math.min(30,err.length-1)),meas=tail.length>2?10**((tail[tail.length-1][1]-tail[0][1])/(tail[tail.length-1][0]-tail[0][0])):0;
 const div=meth==="gd"&&s>=2;
 c.stats(stat("Steps to cut the error a million-fold",it===null?(div?"diverges":"> "+maxIt):it,meth==="nt"?"Newton: one step on a quadratic":"theory about "+(isFinite(thIt)?thIt:"∞"),1)+stat("Contraction per step",meth==="nt"?"exact":f1(meas,4),meth==="nt"?"x₁ = x₀ − Q⁻¹Qx₀ = 0":"theory "+f1(rate,4))+stat("Condition number κ = L/m",fmt(k),"eigenvalues 1 and "+fmt(k))+stat("Largest stable fixed step",f1(2/k,3),"η &lt; 2/L"));
 c.note(meth==="gd"?"Fixed steps: the rate is max(|1 − η|, |1 − ηL|), so a step near 2/L bounces across the valley and anything above it diverges.":meth==="ls"?"Exact line search still zig-zags: each step is orthogonal to the last, and the rate is (κ − 1)/(κ + 1).":meth==="hb"?"Momentum reuses the last step, so the number of steps grows like √κ instead of κ.":"Newton rescales by the inverse Hessian, which turns the ellipses into circles: one step on a quadratic.");
},st)}};
