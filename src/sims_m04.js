/* ---------- Module 4: Python for quants ---------- */

/* exact product a*b = p + e (Dekker), so float64 errors can be measured exactly */
function pyTwoProd(a,b){const sp=x=>{const c=134217729*x,h=c-(c-x);return[h,x-h]};const p=a*b,[ah,al]=sp(a),[bh,bl]=sp(b);return[p,((ah*bh-p)+ah*bl+al*bh)+al*bl]}
const pyLog=v=>Math.log10(Math.max(v,1e-18));
let pySink=0; /* keeps timed loops from being optimised away */

/* Lesson py1: float error accumulating, and cancellation in the variance */
SIMS.py_float={html:()=>panel(seg("pyf_p","Precision",[["32","float32"],["64","float64"]],"32")+slider("pyf_n","Copies of 0.1 added (log scale)",2,6,0.1,6)+slider("pyf_lv","Level of the data (log scale)",0,9,0.5,4)+redraw),
init(root){const st={pyf_p:"32",seed:1};return wire(root,c=>{
 const f32=st.pyf_p==="32",fr=f32?Math.fround:(x=>x),u=f32?2**-24:2**-53;
 const N=Math.round(10**c.get("pyf_n")),L=10**c.get("pyf_lv");c.set("pyf_n",N.toLocaleString("en"));c.set("pyf_lv",L>=1e4?L.toExponential(1).replace("e+","e"):fmt(L));
 const v=fr(0.1),relErr=(s,k)=>{if(f32)return Math.abs(s-k*v)/(k*v);const[p,e]=pyTwoProd(k,v);return Math.abs((s-p)-e)/(k*v)};
 const memo=new Map(),pw=k=>{if(k<=8){let s=0;for(let i=0;i<k;i++)s=fr(s+v);return s}if(memo.has(k))return memo.get(k);const h=k>>1,r=fr(pw(h)+pw(k-h));memo.set(k,r);return r};
 const cks=[];for(let q=8;q<=4*Math.log10(N)+1e-9;q++)cks.push(Math.round(10**(q/4)));if(cks[cks.length-1]!==N)cks.push(N);
 const key=st.pyf_p+"|"+N;if(!st.cache||st.cache.key!==key){let s=0,ks=0,kc=0,j=0;const naive=[],kah=[],pair=[];
 for(let k=1;k<=N;k++){s=fr(s+v);const y=fr(v-kc),t=fr(ks+y);kc=fr(fr(t-ks)-y);ks=t;
  if(k===cks[j]){const lx=Math.log10(k);naive.push([lx,pyLog(relErr(s,k))]);kah.push([lx,pyLog(relErr(ks,k))]);pair.push([lx,pyLog(relErr(pw(k),k))]);j++}}
 st.cache={key,naive,kah,pair}}const{naive,kah,pair}=st.cache;
 const lo=Math.log10(u)-2,bound=cks.map(k=>[Math.log10(k),Math.log10((k-1)*u)]);
 chart(c.svg(0),{L:46,xr:[2,6],yr:[lo,1],lines:[{p:bound,c:"#7d8fbf",w:1.2,dash:1},{p:pair,c:"#6f8fe0",w:2},{p:kah,c:"#ffffff",w:2},{p:naive,c:"#ff5c97",w:2.5}],yt:ticks(lo,0,4).filter(t=>Number.isInteger(t)),yf:t=>"1e"+t,xt:[2,3,4,5,6],xf:t=>"1e"+t,xlab:"terms added",title:"Relative error: running sum (amber), pairwise (teal), Kahan (white)"});
 const R=rngF(st.seed),nz=gauss(R),n=1000,z=Array.from({length:n},()=>nz()),grid=[],th=[];let sel=null;
 const ksum=a=>{let S=0,C=0;for(const x of a){const y=fr(x-C),t=fr(S+y);C=fr(fr(t-S)-y);S=t}return S};
 for(let q=0;q<=18;q++){const lv=10**(q/2),y=z.map(x=>fr(lv+x));
  let m64=0;for(const x of y)m64+=x-lv;m64/=n;let ref=0;for(const x of y)ref+=((x-lv)-m64)**2;ref/=n;
  const S1=ksum(y),S2=ksum(y.map(x=>fr(x*x))),m=fr(S1/n),one=fr(fr(S2/n)-fr(m*m)),two=fr(ksum(y.map(x=>{const d=fr(x-m);return fr(d*d)}))/n);
  const e1=Math.min(Math.abs(one-ref)/ref,10),e2=Math.abs(two-ref)/ref;grid.push([q/2,pyLog(e1),pyLog(e2)]);th.push([q/2,Math.log10(u*lv*lv)]);
  if(Math.abs(lv-L)/L<1e-6)sel={e1,e2,ref}}
 if(!sel){const y=z.map(x=>fr(L+x));let m64=0;for(const x of y)m64+=x-L;m64/=n;let ref=0;for(const x of y)ref+=((x-L)-m64)**2;ref/=n;const S1=ksum(y),S2=ksum(y.map(x=>fr(x*x))),m=fr(S1/n),one=fr(fr(S2/n)-fr(m*m)),two=fr(ksum(y.map(x=>{const d=fr(x-m);return fr(d*d)}))/n);sel={e1:Math.min(Math.abs(one-ref)/ref,10),e2:Math.abs(two-ref)/ref,ref}}
 chart(c.svg(1),{L:46,xr:[0,9],yr:[lo,1.2],lines:[{p:th,c:"#7d8fbf",w:1.2,dash:1},{p:grid.map(g=>[g[0],g[2]]),c:"#6f8fe0",w:2},{p:grid.map(g=>[g[0],g[1]]),c:"#ff5c97",w:2.5}],marks:[{x:Math.log10(L),c:"#ffffff",t:"you",end:Math.log10(L)>6}],yt:ticks(lo,0,4).filter(t=>Number.isInteger(t)),yf:t=>"1e"+t,xt:[0,3,6,9],xf:t=>"1e"+t,xlab:"level of the data (sd 1)",title:"Variance error: E[x²]−E[x]² (amber), two-pass (teal)"});
 const last=a=>10**a[a.length-1][1];
 c.stats(stat("Running sum, relative error",last(naive).toExponential(1),"bound (n−1)u = "+((N-1)*u).toExponential(1),1)+stat("Pairwise sum",last(pair).toExponential(1),"bound about u·log₂n")+stat("Kahan sum",last(kah).toExponential(1),"bound about 2u, whatever n")+stat("One-pass variance error",sel.e1>=10?"useless":sel.e1.toExponential(1),"theory ≈ u(level/sd)² = "+(u*L*L).toExponential(1))+stat("Two-pass variance error",sel.e2.toExponential(1),"stays near u"));
 c.note(f32?"float32 keeps about 7 significant digits. Adding 0.1 a million times drifts by about 1%, and the shortcut variance formula fails once the level passes about 4,000 times the spread (1/√u).":"float64 keeps about 16 digits, so the same mistakes surface later: at a level of 10⁸, the shortcut variance formula has no correct digits left.");
},st)}};

/* Lesson py2: look-ahead bias inflating a backtest on pure noise */
SIMS.py_look={html:()=>panel(seg("pyl_m","Signal timing",[["now","Same day (look-ahead)"],["ctr","Centred window, lagged"],["lag","Lagged one day (correct)"]],"now")+slider("pyl_w","Rolling window w (days)",1,60,1,20)+slider("pyl_y","Years of data",5,40,1,10)+redraw),
init(root){const st={pyl_m:"now",seed:5};return wire(root,c=>{
 const W=c.get("pyl_w"),Y=c.get("pyl_y"),mode=st.pyl_m,wc=Math.max(3,W%2?W:W+1),wEff=mode==="ctr"?wc:W;c.set("pyl_w",W+(mode==="ctr"&&wc!==W?" → "+wc+" (centred windows are odd)":""));c.set("pyl_y",Y);
 const n=252*Y,R=rngF(st.seed),nz=gauss(R),r=new Float64Array(n),cs=new Float64Array(n+1);for(let t=0;t<n;t++){r[t]=0.01*nz();cs[t+1]=cs[t]+r[t]}
 const sum=(a,b)=>cs[b+1]-cs[a];
 const pos=(m,t)=>{if(m==="lag")return t-W>=0?Math.sign(sum(t-W,t-1)):0;if(m==="now")return t-W+1>=0?Math.sign(sum(t-W+1,t)):0;const k=(wc-1)/2,cen=t-1;return cen-k>=0&&cen+k<n?Math.sign(sum(cen-k,cen+k)):0};
 const run=m=>{const p=[];let s1=0,s2=0,k=0,hit=0,act=0,cum=0;const eq=[[0,0]];for(let t=0;t<n;t++){const w=pos(m,t),x=w*r[t];if(w!==0){s1+=x;s2+=x*x;k++;act++;if(x>0)hit++}cum+=x;if(t%21===20)eq.push([(t+1)/252,cum*100])}const mu=s1/k,sd=Math.sqrt(s2/k-mu*mu);return{sr:mu/sd*Math.sqrt(252),hit:hit/act,eq}};
 const A=run(mode),B=mode==="lag"?A:run("lag");
 const rho=1/Math.sqrt(wEff),thSR=w=>{const q=1/Math.sqrt(w);return Math.sqrt(252)*Math.sqrt(2/Math.PI)*q/Math.sqrt(1-2*q*q/Math.PI)},th=mode==="lag"?0:thSR(wEff),thHit=mode==="lag"?0.5:0.5+Math.asin(rho)/Math.PI;
 const all=A.eq.concat(B.eq).map(q=>q[1]),lo=Math.min(...all,0),hi=Math.max(...all,1);
 chart(c.svg(0),{L:46,xr:[0,Y],yr:[lo,hi],lines:[{p:[[0,0],[Y,0]],c:"#7d8fbf",w:1,dash:1},{p:B.eq,c:"#6f8fe0",w:2},{p:A.eq,c:mode==="lag"?"#6f8fe0":"#ff5c97",w:2.5}],yt:ticks(lo,hi,4),yf:t=>fmt(t)+"%",xt:ticks(0,Y,4),xlab:"years",title:mode==="lag"?"Cumulative P&L, correct timing":"Cumulative P&L: leaked (amber) vs correct (teal)"});
 const cur=[];for(let w=1;w<=60;w++)cur.push([w,thSR(w)]);const band=2/Math.sqrt(Y),ymax=Math.max(4,A.sr+0.5);
 chart(c.svg(1),{L:40,xr:[1,60],yr:[-1,ymax],lines:[{p:cur,c:"#ff5c97",w:2,o:mode==="lag"?.35:1},{p:[[1,band],[60,band]],c:"#6f8fe0",w:1,dash:1},{p:[[1,-band],[60,-band]],c:"#6f8fe0",w:1,dash:1},{p:[[1,0],[60,0]],c:"#6f8fe0",w:2}],dots:[[wEff,A.sr,"#ffffff",5,1]],yt:ticks(-1,ymax,4),xt:[1,20,40,60],xlab:"window w",title:"Annual Sharpe: leak theory (amber), no edge ±2 s.e. (teal)"});
 c.stats(stat(mode==="lag"?"Sharpe, correct timing":"Sharpe with the leak",f1(A.sr,2),mode==="lag"?"theory 0 ± "+f1(1/Math.sqrt(Y),2):"theory "+f1(th,2),1)+stat("Hit rate",pct(A.hit),"theory "+pct(thHit))+stat("Correlation of signal with the return it trades",mode==="lag"?"0":"1/√"+wEff+" = "+f1(rho,3),mode==="lag"?"the window ends the day before":"one shared day in a window of "+wEff)+(mode==="lag"?stat("If you forgot the lag","Sharpe "+f1(thSR(W),2),"theory for w = "+W):stat("Same strategy, lagged correctly",f1(B.sr,2),"theory 0 ± "+f1(1/Math.sqrt(Y),2))));
 c.note(mode==="ctr"?"A centred window reaches into the future, so lagging it by a day doesn't help: it leaks exactly as much as no lag at all.":mode==="now"?"The returns are pure noise. One shared day between the signal's window and the return it trades is enough for a Sharpe of 2 to 3. With w = 1 it's 21.":"With the one-day lag the strategy earns nothing, as it should. Its Sharpe wanders within about ±2/√years of zero.");
},st)}};

/* Lesson py3: cost drag on turnover, and trading slower */
SIMS.py_cost={html:()=>panel(slider("pyc_h","Signal half-life (days, log scale)",0,1.5,0.05,0)+slider("pyc_s","Position smoothing half-life (days)",0,20,0.5,0)+slider("pyc_c","Cost per unit traded (bp)",0,20,0.5,5)+redraw),
init(root){const st={seed:5};return wire(root,c=>{
 const h=10**c.get("pyc_h"),hs=c.get("pyc_s"),cb=c.get("pyc_c"),phi=0.5**(1/h),lam=hs>0?0.5**(1/hs):0,sa=5e-4,se=0.01,cost=cb/1e4;
 c.set("pyc_h",f1(h,1)+" (ρ = "+f1(phi,3)+")");c.set("pyc_s",hs>0?hs+" (λ = "+f1(lam,3)+")":"none");c.set("pyc_c",cb+" bp");
 const theo=(lm)=>{const m=sa*(1-lm)/(1-lm*phi),Vw=(1-lm)**2/(1-lm*lm)*(1+lm*phi)/(1-lm*phi),cv=(1-lm)*phi/(1-lm*phi),Vd=(1-lm)**2*(1-2*cv+Vw),Ed=Math.sqrt(2/Math.PI*Vd),sd=Math.sqrt(Vw*(sa*sa+se*se)+m*m);return{g:m/sd*Math.sqrt(252),n:(m-cost*Ed)/sd*Math.sqrt(252),to:Ed,m,sd}};
 const T=theo(lam),R=rngF(st.seed),nz=gauss(R),P=10,D=2520;let G=[],Nn=[],TO=0,eqG=[[0,0]],eqN=[[0,0]];
 for(let p=0;p<P;p++){let a=sa*nz(),w=a/sa,cg=0,cn=0,g1=0,g2=0,n1=0,n2=0,to=0;
  const step=()=>{const an=phi*a+sa*Math.sqrt(1-phi*phi)*nz(),wn=lam*w+(1-lam)*an/sa,dw=Math.abs(wn-w);a=an;w=wn;return dw};
  for(let t=0;t<300;t++)step();
  for(let t=0;t<D;t++){const gg=w*(a+se*nz()),dw=step(),nn=gg-cost*dw;g1+=gg;g2+=gg*gg;n1+=nn;n2+=nn*nn;to+=dw;
   if(p===0){cg+=gg;cn+=nn;if(t%21===20){eqG.push([(t+1)/252,cg*100]);eqN.push([(t+1)/252,cn*100])}}}
  const gm=g1/D,nm=n1/D;G.push(gm/Math.sqrt(g2/D-gm*gm)*Math.sqrt(252));Nn.push(nm/Math.sqrt(n2/D-nm*nm)*Math.sqrt(252));TO+=to/D/P}
 const sg=mean(G),sn=mean(Nn),all=eqG.concat(eqN).map(q=>q[1]),lo=Math.min(...all,0),hi=Math.max(...all,1);
 chart(c.svg(0),{L:46,xr:[0,10],yr:[lo,hi],lines:[{p:[[0,0],[10,0]],c:"#7d8fbf",w:1,dash:1},{p:eqG,c:"#6f8fe0",w:2},{p:eqN,c:"#ff5c97",w:2.5}],yt:ticks(lo,hi,4),yf:t=>fmt(t)+"%",xt:[0,5,10],xlab:"years",title:"One 10-year run: gross (teal) and net of costs (amber)"});
 const cur=[];let best=[0,-1e9];for(let k=0;k<=40;k++){const x=k/2,lm=x>0?0.5**(1/x):0,q=theo(lm);cur.push([x,q.g,q.n]);if(q.n>best[1])best=[x,q.n]}
 const ys=cur.flatMap(q=>[q[1],q[2]]).concat([sn,sg]),ylo=Math.min(0,...ys),yhi=Math.max(...ys)*1.15;
 chart(c.svg(1),{L:40,xr:[0,20],yr:[ylo,yhi],lines:[{p:[[0,0],[20,0]],c:"#7d8fbf",w:1,dash:1},{p:cur.map(q=>[q[0],q[1]]),c:"#6f8fe0",w:2},{p:cur.map(q=>[q[0],q[2]]),c:"#ff5c97",w:2.5}],dots:[[hs,sg,"#9fb4ea",4.5,1],[hs,sn,"#ffffff",5,1]],marks:[{x:best[0],c:"#ffffff",t:"best",end:best[0]>14}],yt:ticks(ylo,yhi,4),xt:[0,5,10,15,20],xlab:"smoothing half-life (days)",title:"Annual Sharpe vs smoothing: theory lines, simulated dots"});
 c.stats(stat("Net Sharpe",f1(sn,2),"theory "+f1(T.n,2)+", ±0.1 sampling error",1)+stat("Gross Sharpe",f1(sg,2),"theory "+f1(T.g,2))+stat("Turnover per day",f1(TO,3),"theory "+f1(T.to,3)+" (sd of position ≈ "+f1(Math.sqrt(T.sd*T.sd-T.m*T.m)/Math.sqrt(sa*sa+se*se),2)+")")+stat("Cost drag a year",f1(252*cost*T.to*100,2)+"%","252 × cost × turnover")+stat("Best smoothing",best[0]+" days","net Sharpe "+f1(best[1],2)));
 c.note("Edge 5 bp a day on 1% daily vol. Costs are charged on every change of position, so a fast signal pays them every day. Smoothing the position trades less but uses a staler signal; the best half-life balances the two.");
},st)}};

/* Lesson py4: three ways to compute a rolling mean: time and accuracy */
SIMS.py_roll={html:()=>panel(seg("pyr_p","Precision",[["32","float32"],["64","float64"]],"32")+slider("pyr_lv","Price level (log scale)",0,10,0.5,3)+slider("pyr_w","Window w",5,250,5,50)+redraw),
init(root){const st={pyr_p:"32",seed:2};return wire(root,c=>{
 const f32=st.pyr_p==="32",fr=f32?Math.fround:(x=>x),u=f32?2**-24:2**-53,L=10**c.get("pyr_lv"),W=c.get("pyr_w");
 c.set("pyr_lv",L>=1e4?L.toExponential(1).replace("e+","e"):fmt(L));c.set("pyr_w",W);
 const n=20000,R=rngF(st.seed),nz=gauss(R),x=new Float64Array(n);for(let t=0;t<n;t++)x[t]=fr(L+nz());
 const nt=5000,tm=f=>{let b=1e9;for(let r=0;r<3;r++){const t0=performance.now();f();b=Math.min(b,performance.now()-t0)}return Math.max(b,0.001)},ws=[10,30,100,300],tim=[],c2=new Float64Array(nt+1);
 for(const w of ws){let sink=0;const a=tm(()=>{for(let t=w-1;t<nt;t++){let s=0;for(let j=t-w+1;j<=t;j++)s+=x[j];sink+=s/w}}),b=tm(()=>{for(let t=0;t<nt;t++)c2[t+1]=c2[t]+x[t];for(let t=w-1;t<nt;t++)sink+=(c2[t+1]-c2[t+1-w])/w}),d=tm(()=>{let m=0;for(let j=0;j<w;j++)m+=x[j];m/=w;for(let t=w;t<nt;t++){m+=(x[t]-x[t-w])/w;sink+=m}});tim.push([Math.log10(w),Math.log10(a),Math.log10(b),Math.log10(d)]);pySink+=sink}
 const tl=tim.flatMap(q=>q.slice(1)),tlo=Math.floor(Math.min(...tl)),thi=Math.ceil(Math.max(...tl)),slope=tim.map(q=>[q[0],tim[0][1]+(q[0]-tim[0][0])]);
 chart(c.svg(0),{L:46,xr:[1,2.5],yr:[tlo,thi],lines:[{p:slope,c:"#7d8fbf",w:1.2,dash:1},{p:tim.map(q=>[q[0],q[1]]),c:"#ff5c97",w:2.5},{p:tim.map(q=>[q[0],q[2]]),c:"#6f8fe0",w:2},{p:tim.map(q=>[q[0],q[3]]),c:"#ffffff",w:2}],yt:ticks(tlo,thi,3).filter(t=>Number.isInteger(t)),yf:t=>(10**t)+" ms",xt:ws.map(Math.log10),xf:t=>Math.round(10**t),xlab:"window (log scale)",title:"Measured time: naive O(nw) amber, cumsum teal, sliding white"});
 const cs=new Float64Array(n+1);for(let t=0;t<n;t++)cs[t+1]=fr(cs[t]+x[t]);
 let m=0;for(let j=0;j<W;j++)m+=x[j]-L;m=fr(L+m/W);let mr=m;const blk=400,eC=[],eS=[],eR=[];let a1=0,a2=0,a3=0,k=0;
 let run=0;for(let j=0;j<W;j++)run+=x[j]-L;
 for(let t=W;t<n;t++){if(t%25===0){run=0;for(let j=t-W+1;j<=t;j++)run+=x[j]-L}else run+=(x[t]-L)-(x[t-W]-L);const ex=run/W;m=fr(m+fr(fr(x[t]-x[t-W])/W));mr=fr(mr+fr(fr(x[t]-x[t-W])/W));if(t%1000===0){let s=0;for(let j=t-W+1;j<=t;j++)s+=x[j]-L;mr=fr(L+s/W)}
  const cm=fr(fr(cs[t+1]-cs[t+1-W])/W);a1+=((cm-L)-ex)**2;a2+=((m-L)-ex)**2;a3+=((mr-L)-ex)**2;k++;
  if(k===blk){const tt=t+1;eC.push([tt,pyLog(Math.sqrt(a1/k))]);eS.push([tt,pyLog(Math.sqrt(a2/k))]);eR.push([tt,pyLog(Math.sqrt(a3/k))]);a1=a2=a3=k=0}}
 const thC=eC.map(q=>[q[0],pyLog(0.42*u*L*q[0]/Math.sqrt(W))]),thS=eS.map(q=>[q[0],pyLog(0.42*u*L*Math.sqrt(q[0]))]);
 const ev=eC.concat(eS,eR,thC,thS).map(q=>q[1]),elo=Math.max(-17,Math.floor(Math.min(...ev))),ehi=Math.ceil(Math.max(...ev,elo+1));
 chart(c.svg(1),{L:46,xr:[0,n],yr:[elo,ehi],lines:[{p:thC,c:"#6f8fe0",w:1,dash:1},{p:thS,c:"#ffffff",w:1,dash:1,o:.6},{p:eR,c:"#9be3b0",w:2},{p:eS,c:"#ffffff",w:2},{p:eC,c:"#6f8fe0",w:2.5}],yt:ticks(elo,ehi,4).filter(t=>Number.isInteger(t)),yf:t=>"1e"+t,xt:[0,10000,20000],xlab:"position in the series",title:"Error in units of the noise sd (green: resync every 1,000)"});
 const lastC=10**eC[eC.length-1][1],lastS=10**eS[eS.length-1][1],lastR=10**eR[eR.length-1][1],tn=tim[2][1],tc=tim[2][2];
 c.stats(stat("Naive ÷ cumsum time at w = 100",fmt(10**(tn-tc))+"×","operation count says about w ÷ 3 ≈ 33",1)+stat("Cumsum error at the end",lastC.toExponential(1),"random-rounding estimate 0.4·u·L·t/√w = "+(0.42*u*L*n/Math.sqrt(W)).toExponential(1))+stat("Sliding-update error at the end",lastS.toExponential(1),"random-rounding estimate 0.4·u·L·√t = "+(0.42*u*L*Math.sqrt(n)).toExponential(1))+stat("Sliding with resync",lastR.toExponential(1),"error stops growing"));
 c.note("Both fast methods carry rounding error forward. The cumulative sum grows to t·L, so its rounding grows with t; the sliding update's errors random-walk. Big levels in float32 ruin both. Recomputing from scratch now and then caps the error at almost no cost.");
},st)}};
