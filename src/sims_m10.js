/* m10 fixed income */
SIMS.fi_price={html:()=>panel(slider("fi_p_c","Coupon",0,0.1,0.005,0.05)+slider("fi_p_T","Maturity (years)",1,30,1,10)+slider("fi_p_s","Yield shift (bp)",-300,300,10,100)),
init(root){const st={seed:1};return wire(root,c=>{
 const cp=c.get("fi_p_c"),T=c.get("fi_p_T"),sh=c.get("fi_p_s")/1e4,y0=0.05;c.set("fi_p_c",pct(cp,1));c.set("fi_p_T",T);c.set("fi_p_s",(sh>=0?"+":"")+Math.round(sh*1e4));
 const n=2*T,P=y=>{let s=0;for(let i=1;i<=n;i++){const cf=100*cp/2+(i===n?100:0);s+=cf/Math.pow(1+y/2,i)}return s};
 const P0=P(y0),h=1e-4,D=-(P(y0+h)-P(y0-h))/(2*h*P0),C=(P(y0+h)-2*P0+P(y0-h))/(h*h*P0);
 let mac=0;for(let i=1;i<=n;i++){const cf=100*cp/2+(i===n?100:0);mac+=(i/2)*cf/Math.pow(1+y0/2,i)}mac/=P0;
 const pts=[],l1=[],l2=[];for(let k=0;k<=120;k++){const y=0.0+k*0.10/120,dy=y-y0;pts.push([y*100,P(y)]);l1.push([y*100,P0*(1-D*dy)]);l2.push([y*100,P0*(1-D*dy+0.5*C*dy*dy)])}
 const ys=pts.map(p=>p[1]),lo=Math.min(...ys)*0.9,hi=Math.max(...ys)*1.05,y1=y0+sh;
 chart(c.svg(0),{L:46,xr:[0,10],yr:[Math.max(0,lo),hi],lines:[{p:pts,c:"#9cc9c4",w:3},{p:l1,c:"#f6c768",w:2},{p:l2,c:"#ffffff",w:1.5,dash:1}],dots:[[y0*100,P0,"#f6c768",5,1],[y1*100,P(y1),"#ff9e7a",6,1]],marks:[{x:y1*100,c:"#ff9e7a",t:"shifted"}],xt:[0,2,4,6,8,10],xf:t=>t+"%",yt:ticks(Math.max(0,lo),hi,4),xlab:"yield",title:"Price against yield"});
 const ex=P(y1)-P0,a1=-D*P0*sh,a2=a1+0.5*C*P0*sh*sh;
 const errs=[];for(let b=-300;b<=300;b+=25){const d=b/1e4,e=P(y0+d)-P0;errs.push([b,(P0*(-D*d)-e),(P0*(-D*d+0.5*C*d*d)-e)])}
 const em=Math.max(...errs.map(e=>Math.abs(e[1])),0.01);
 chart(c.svg(1),{L:46,xr:[-300,300],yr:[-em*1.1,em*0.3],lines:[{p:errs.map(e=>[e[0],e[1]]),c:"#f6c768",w:2},{p:errs.map(e=>[e[0],e[2]]),c:"#ffffff",w:2,dash:1},{p:[[-300,0],[300,0]],c:"#9cc9c4",w:1,o:.6}],marks:[{x:sh*1e4,c:"#ff9e7a",t:""}],xt:[-300,-150,0,150,300],yt:ticks(-em*1.1,em*0.3,4),xlab:"shift (bp)",title:"Approximation error (estimate minus true price)"});
 c.stats(stat("Price at 5%",f1(P0,2),"per 100 face",1)+stat("Modified duration",f1(D,2),"Macaulay "+f1(mac,2)+" y")+stat("DV01",f1(D*P0*1e-4,4),"per 100 face")+stat("Convexity",f1(C,1),"")+stat("True change",(ex>=0?"+":"")+f1(ex,3),"duration "+(a1>=0?"+":"")+f1(a1,3)+", with convexity "+(a2>=0?"+":"")+f1(a2,3)));
 c.note("Duration always underestimates the price, on both sides, because the curve bends upward. Low coupons and long maturities make both duration and convexity larger.");
},st)}};

SIMS.fi_curve={html:()=>panel(slider("fi_c_s","Curve steepness",-1,2,0.1,1)+seg("m","Interpolation",[["lin","Linear zeros"],["ff","Flat forwards"],["spl","Cubic spline"]],"lin")),
init(root){const st={seed:1,m:"lin"};return wire(root,c=>{
 const s=c.get("fi_c_s");c.set("fi_c_s",f1(s,1));
 const K=[1,2,3,5,7,10,20,30],base=[3.0,3.35,3.6,3.9,4.05,4.2,4.45,4.4],z=base.map((v,i)=>(3.0+(v-3.0)*s)/100);
 const lin=(x,y,t)=>{if(t<=x[0])return y[0];for(let i=0;i<x.length-1;i++)if(t<=x[i+1])return y[i]+(y[i+1]-y[i])*(t-x[i])/(x[i+1]-x[i]);return y[y.length-1]};
 const spl=(()=>{const x=K,y=z,n=x.length,h=[];for(let i=0;i<n-1;i++)h.push(x[i+1]-x[i]);const A=Array.from({length:n},()=>new Array(n).fill(0)),b=new Array(n).fill(0);A[0][0]=1;A[n-1][n-1]=1;
  for(let i=1;i<n-1;i++){A[i][i-1]=h[i-1];A[i][i]=2*(h[i-1]+h[i]);A[i][i+1]=h[i];b[i]=3*((y[i+1]-y[i])/h[i]-(y[i]-y[i-1])/h[i-1])}
  for(let i=1;i<n;i++){const f=A[i][i-1]/A[i-1][i-1];for(let j=0;j<n;j++)A[i][j]-=f*A[i-1][j];b[i]-=f*b[i-1]}
  const cc=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let r=b[i];for(let j=i+1;j<n;j++)r-=A[i][j]*cc[j];cc[i]=r/A[i][i]}
  const bb=[],dd=[];for(let i=0;i<n-1;i++){bb.push((y[i+1]-y[i])/h[i]-h[i]*(2*cc[i]+cc[i+1])/3);dd.push((cc[i+1]-cc[i])/(3*h[i]))}
  return t=>{let k=0;while(k<n-2&&t>x[k+1])k++;const dx=t-x[k];return y[k]+bb[k]*dx+cc[k]*dx*dx+dd[k]*dx*dx*dx}})();
 const zt=t=>c.seg.m==="spl"?spl(t):c.seg.m==="ff"?lin(K,K.map((k,i)=>z[i]*k),t)/t:lin(K,z,t);
 const zz=[],ff=[];let mn=1,mx=0,jump=0,prev=null;const dt=0.05;
 for(let t=1;t<=30.0001;t+=dt){const a=zt(t),lw=Math.max(1,t-dt/2),f=((t+dt/2)*zt(t+dt/2)-lw*zt(lw))/((t+dt/2)-lw);zz.push([t,a*100]);ff.push([t,f*100]);mn=Math.min(mn,a,f);mx=Math.max(mx,a,f);if(prev!==null)jump=Math.max(jump,Math.abs(f-prev));prev=f}
 const lo=Math.floor(mn*100*2)/2-0.25,hi=Math.ceil(mx*100*2)/2+0.25;
 chart(c.svg(0),{L:40,xr:[0,30],yr:[lo,hi],lines:[{p:zz,c:"#ffffff",w:2},{p:ff,c:"#f6c768",w:2}],dots:K.map((k,i)=>[k,z[i]*100,"#9cc9c4",4,1]),xt:[0,5,10,20,30],yt:ticks(lo,hi,4),yf:t=>f1(t,1)+"%",xlab:"maturity (years)",title:"Zero curve (white) and forward curve (amber)"});
 const D=t=>Math.exp(-zt(t)*t),par=[];for(let n=1;n<=30;n++){let a=0;for(let i=1;i<=n;i++)a+=D(i);par.push([n,(1-D(n))/a*100])}
 const fw1=[];for(let n=1;n<=30;n++)fw1.push([n-0.5,(Math.log(D(Math.max(n-1,0.0001))/D(n)))*100]);fw1[0][1]=z[0]*100;
 chart(c.svg(1),{L:40,xr:[0,30],yr:[lo,hi],lines:[{p:par,c:"#9cc9c4",w:2}],bars:fw1.map(p=>({a:p[0]-0.4,b:p[0]+0.4,y:p[1],c:"#f6c768"})),xt:[0,5,10,20,30],yt:ticks(lo,hi,4),yf:t=>f1(t,1)+"%",xlab:"maturity (years)",title:"Par yields (teal) and 1-year forwards (bars)"});
 c.stats(stat("Biggest jump in forward",f1(jump*1e4,1)+" bp","between neighbouring points",1)+stat("Forward range",f1(Math.min(...ff.map(p=>p[1])),2)+"% to "+f1(Math.max(...ff.map(p=>p[1])),2)+"%","")+stat("10y zero",f1(zt(10)*100,3)+"%","")+stat("10y par yield",f1(par[9][1],3)+"%",""));
 c.note(c.seg.m==="lin"?"Linear zeros look smooth, but the forward curve jumps at every quoted maturity, and the jumps grow with maturity.":c.seg.m==="ff"?"Flat forwards keep each forward rate constant between quotes: steps, but no overshoot.":"The spline gives a smooth forward curve, at the cost of some wiggle between quotes.");
},st)}};

SIMS.fi_pca={html:()=>panel(slider("fi_a_l","Level volatility (bp a day)",1,10,0.5,6)+slider("fi_a_s","Slope volatility",0,6,0.25,2.5)+slider("fi_a_c","Curvature volatility",0,4,0.1,1.2)+slider("fi_a_n","Noise",0,3,0.1,0.6)+redraw),
init(root){const st={seed:3};return wire(root,c=>{
 const sl=c.get("fi_a_l"),ss=c.get("fi_a_s"),sc=c.get("fi_a_c"),sn=c.get("fi_a_n");["fi_a_l","fi_a_s","fi_a_c","fi_a_n"].forEach(k=>c.set(k,f1(c.get(k),2)));
 const T=[0.5,1,2,3,5,7,10,15,20,30],m=T.length,Tm=T.reduce((a,b)=>a+b)/m,rg=29.5;
 const L=T.map(()=>1),S=T.map(t=>(t-Tm)/rg*2),Cv=T.map(t=>1-Math.pow((Math.log(t)-Math.log(5))/2,2));
 const g=gauss(rngF(st.seed*421)),N=1200,X=[];for(let i=0;i<N;i++){const a=g()*sl,b=g()*ss,d=g()*sc;X.push(T.map((t,j)=>a*L[j]+b*S[j]+d*Cv[j]+g()*sn))}
 const mu=T.map((_,j)=>X.reduce((s,r)=>s+r[j],0)/N),Cm=T.map((_,i)=>T.map((_,j)=>X.reduce((s,r)=>s+(r[i]-mu[i])*(r[j]-mu[j]),0)/(N-1)));
 const vecs=[],vals=[];let M=Cm.map(r=>r.slice());
 for(let k=0;k<3;k++){let v=T.map((_,i)=>1+i*0.1*(k+1)*(k%2?-1:1)),lam=0;for(let it=0;it<300;it++){const w=M.map(r=>r.reduce((s,x,j)=>s+x*v[j],0));lam=Math.hypot(...w);v=w.map(x=>x/(lam||1))}
  vecs.push(v);vals.push(lam);M=M.map((r,i)=>r.map((x,j)=>x-lam*v[i]*v[j]))}
 const tot=Cm.reduce((s,r,i)=>s+r[i],0);
 vecs.forEach((v,k)=>{const ref=k===0?v.reduce((a,b)=>a+b):k===1?v[m-1]-v[0]:v[4]-(v[0]+v[m-1])/2;if(ref<0)for(let i=0;i<m;i++)v[i]=-v[i]});
 const cols=["#9cc9c4","#f6c768","#ff9e7a"];
 chart(c.svg(0),{L:40,xr:[0,30],yr:[-1,1],lines:vecs.map((v,k)=>({p:T.map((t,i)=>[t,v[i]]),c:cols[k],w:2.5})).concat([{p:[[0,0],[30,0]],c:"#ffffff",w:1,o:.4}]),dots:vecs.flatMap((v,k)=>T.map((t,i)=>[t,v[i],cols[k],3,1])),xt:[0,5,10,20,30],yt:[-1,-0.5,0,0.5,1],xlab:"maturity",title:"Loadings: PC1 (teal), PC2 (amber), PC3 (coral)"});
 const sh=vals.map(v=>v/tot),rest=Math.max(0,1-sh.reduce((a,b)=>a+b));
 chart(c.svg(1),{L:40,xr:[-0.2,4],yr:[0,1],bars:[...sh,rest].map((y,i)=>({a:i,b:i+0.8,y,c:i<3?cols[i]:"#3a5394"})),xt:[0.4,1.4,2.4,3.4],xf:t=>["PC1","PC2","PC3","rest"][Math.round(t-0.4)],yt:[0,0.25,0.5,0.75,1],yf:t=>pct(t,0),title:"Share of variance explained"});
 c.stats(stat("PC1",pct(sh[0],1),"level",1)+stat("PC2",pct(sh[1],1),"slope")+stat("PC3",pct(sh[2],1),"curvature")+stat("First three",pct(sh[0]+sh[1]+sh[2],1),"of all variance")+stat("Daily sd of the 10y",f1(Math.sqrt(Cm[6][6]),2)+" bp",""));
 c.note("When noise is larger than the curvature factor, PC3 stops looking like a hump and turns into noise, which is why traders treat the third factor with care.");
},st)}};

SIMS.fi_shortrate={html:()=>panel(slider("fi_s_k","Reversion speed κ",0.05,1.5,0.05,0.3)+slider("fi_s_v","Volatility σ",0.002,0.1,0.002,0.015)+seg("mdl","Model",[["v","Vasicek"],["c","CIR"]],"v")+redraw),
init(root){const st={seed:5,mdl:"v"};return wire(root,c=>{
 const k=c.get("fi_s_k"),sg=c.get("fi_s_v"),cir=c.seg.mdl==="c",th=0.05,r0=0.02;c.set("fi_s_k",f1(k,2));
 const sig=cir?sg*2:sg;c.set("fi_s_v",cir?f1(sig,3)+" × √r":pct(sig,1));
 const g=gauss(rngF(st.seed*613+Math.round(k*100)+(cir?7:0))),Tn=10,dt=1/52,n=Tn/dt,P=400,lines=[];let neg=0,cnt=0,lo=0,hi=0.1;
 for(let p=0;p<P;p++){let r=r0;const pts=[[0,r*100]];for(let i=1;i<=n;i++){if(cir){const rp=Math.max(r,0);r=r+k*(th-rp)*dt+sig*Math.sqrt(rp*dt)*g()}else{const e=Math.exp(-k*dt);r=th+(r-th)*e+sig*Math.sqrt((1-e*e)/(2*k))*g()}
   if(i%52===0){cnt++;if(r<0)neg++}if(p<20&&i%2===0)pts.push([i*dt,r*100]);lo=Math.min(lo,r);hi=Math.max(hi,r)}if(p<20)lines.push({p:pts,c:"#ffffff",w:1,o:.45})}
 lines.push({p:[[0,th*100],[Tn,th*100]],c:"#f6c768",w:2,dash:1});
 const ylo=Math.max(lo*100,-10),yhi=Math.min(hi*100,30);
 chart(c.svg(0),{L:40,xr:[0,Tn],yr:[Math.min(ylo,0),yhi],lines:lines.concat([{p:[[0,0],[Tn,0]],c:"#ff9e7a",w:1,o:.6}]),xt:[0,2,4,6,8,10],yt:ticks(Math.min(ylo,0),yhi,4),yf:t=>t+"%",xlab:"years",title:"Twenty short-rate paths"});
 const yv=t=>{if(cir){const gm=Math.sqrt(k*k+2*sig*sig),E=Math.exp(gm*t),den=(gm+k)*(E-1)+2*gm,B=2*(E-1)/den,A=Math.pow(2*gm*Math.exp((k+gm)*t/2)/den,2*k*th/(sig*sig));return-(Math.log(A)-B*r0)/t}
  const B=(1-Math.exp(-k*t))/k,A=(th-sig*sig/(2*k*k))*(B-t)-sig*sig*B*B/(4*k);return-(A-B*r0)/t};
 const cv=[];for(let t=0.25;t<=30;t+=0.25)cv.push([t,yv(t)*100]);const cy=cv.map(p=>p[1]),clo=Math.min(...cy,0)-0.5,chi=Math.max(...cy)+0.5;
 chart(c.svg(1),{L:40,xr:[0,30],yr:[clo,chi],lines:[{p:cv,c:"#9cc9c4",w:2.5},{p:[[0,th*100],[30,th*100]],c:"#f6c768",w:1,dash:1}],xt:[0,5,10,20,30],yt:ticks(clo,chi,4),yf:t=>f1(t,1)+"%",xlab:"maturity",title:"Model yield curve today"});
 const feller=2*k*th/(sig*sig);
 c.stats(stat("Half-life",f1(Math.log(2)/k,1)+" y","ln 2 / κ",1)+stat("Long-run sd of r",cir?pct(sig*Math.sqrt(th/(2*k)),2):pct(sig/Math.sqrt(2*k),2),"around θ = 5%")+stat("Below zero",pct(neg/cnt,1),"of yearly snapshots, 400 paths")+(cir?stat("Feller ratio",f1(feller,2),feller>=1?"holds: zero unreachable":"fails: paths touch zero"):stat("30y yield",f1(yv(30)*100,2)+"%","volatility pulls it below θ"))+stat("10y yield",f1(yv(10)*100,2)+"%",""));
 c.note(cir?"CIR's shocks shrink as the rate nears zero, so rates stay non-negative. Raise σ until the Feller ratio drops below 1 and paths start touching zero.":"Vasicek shocks are normal, so with high volatility or slow reversion a visible share of paths goes negative. The long end of the curve bends down as volatility rises: that is convexity.");
},st)}};

SIMS.fi_cap={html:()=>panel(slider("fi_k_v","Flat Black volatility",0.05,0.8,0.01,0.25)+slider("fi_k_s","Forward curve steepness",0,2,0.1,1)+slider("fi_k_k","Strike for the caplet view",0.02,0.07,0.0025,0.04)),
init(root){const st={seed:1};return wire(root,c=>{
 const vol=c.get("fi_k_v"),s=c.get("fi_k_s"),Kc=c.get("fi_k_k");c.set("fi_k_v",pct(vol,0));c.set("fi_k_s",f1(s,1));c.set("fi_k_k",pct(Kc,2));
 const tau=0.5,T=[];for(let t=0.5;t<=5.0001;t+=0.5)T.push(t);const z=T.map(t=>0.03+0.012*s*(1-Math.exp(-t/2))),D=T.map((t,i)=>Math.exp(-z[i]*t));
 const F=T.map((t,i)=>((i?D[i-1]:1)/D[i]-1)/tau);
 const capl=(i,K,v)=>{const t=T[i-1],d1=(Math.log(F[i]/K)+0.5*v*v*t)/(v*Math.sqrt(t)),d2=d1-v*Math.sqrt(t);return D[i]*tau*(F[i]*Phi(d1)-K*Phi(d2))*100};
 const cap=(K,v)=>{let x=0;for(let i=1;i<T.length;i++)x+=capl(i,K,v);return x};
 const swp=K=>{let x=0;for(let i=1;i<T.length;i++)x+=D[i]*tau*(F[i]-K)*100;return x};
 const cp=[],fl=[];for(let K=0.01;K<=0.08001;K+=0.0025){cp.push([K*100,cap(K,vol)]);fl.push([K*100,cap(K,vol)-swp(K)])}
 const ym=Math.max(...cp.map(p=>p[1]),...fl.map(p=>p[1]));
 chart(c.svg(0),{L:40,xr:[1,8],yr:[0,ym*1.05],lines:[{p:cp,c:"#9cc9c4",w:2.5},{p:fl,c:"#ff9e7a",w:2.5}],marks:[{x:Kc*100,c:"#f6c768",t:"strike"}],xt:[1,2,3,4,5,6,7,8],xf:t=>t+"%",yt:ticks(0,ym*1.05,4),xlab:"strike",title:"5-year cap (teal) and floor (coral) on 100"});
 const cl=[];for(let i=1;i<T.length;i++)cl.push({a:T[i]-0.2,b:T[i]+0.2,y:capl(i,Kc,vol),c:"#f6c768"});const cm=Math.max(...cl.map(b=>b.y),0.001);
 chart(c.svg(1),{L:46,xr:[0.5,5.5],yr:[0,cm*1.15],bars:cl,xt:[1,2,3,4,5],xf:t=>t+"y",yt:ticks(0,cm*1.15,3),yf:t=>f1(t,3),xlab:"payment date",title:"Each caplet's price at this strike"});
 const atm=(()=>{let a=0,b=0;for(let i=1;i<T.length;i++){a+=D[i]*tau*F[i];b+=D[i]*tau}return a/b})();
 c.stats(stat("Cap at this strike",f1(cap(Kc,vol),4),"per 100 notional",1)+stat("Floor at this strike",f1(cap(Kc,vol)-swp(Kc),4),"cap minus swap")+stat("Swap rate (cap period)",pct(atm,3),"where cap = floor")+stat("Vega",f1((cap(Kc,vol+0.01)-cap(Kc,vol))*100,3),"per 100 notional per vol point"));
 c.note("Later caplets cost more: they have more time for the rate to move and, on a rising curve, higher forwards. At the swap rate the cap and floor have the same price, which is cap-floor parity.");
},st)}};
