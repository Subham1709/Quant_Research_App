/* ---------- Module 17: market microstructure and execution ---------- */
/* colours: amber #f6c768 main series, teal #9cc9c4 second, white #ffffff reference, coral #ff9e7a third */

/* Lesson mx1: a zero-intelligence order book you can trade into */
function mx_zibook(alpha,mu,delta,L,R,warm,nsnap,gap){
 const P=600,bid=new Float64Array(P),ask=new Float64Array(P),m0=P>>1,n0=Math.round(alpha/delta);
 for(let d=1;d<=L;d++){bid[m0-d]=n0;ask[m0+d]=n0}
 let bb=m0-1,ba=m0+1,Nb=n0*L,Na=n0*L;const snaps=[];let spSum=0,spN=0;
 const total=warm+nsnap*gap;
 for(let i=0;i<total;i++){
  const rl=2*alpha*L,rc=delta*(Nb+Na),tot=rl+mu+rc,x=R()*tot;
  if(x<rl){const d=1+Math.floor(R()*L);if(x<rl/2){const p=ba-d;if(p>2){bid[p]++;Nb++;if(p>bb)bb=p}}else{const p=bb+d;if(p<P-3){ask[p]++;Na++;if(p<ba)ba=p}}}
  else if(x<rl+mu){if(R()<0.5){if(Na>1){ask[ba]--;Na--;while(ask[ba]===0&&ba<P-2)ba++}}else{if(Nb>1){bid[bb]--;Nb--;while(bid[bb]===0&&bb>1)bb--}}}
  else{if(R()*(Nb+Na)<Nb){let k=Math.floor(R()*Nb),p=bb;while(p>0){k-=bid[p];if(k<0)break;p--}if(Nb>1){bid[p]--;Nb--;while(bid[bb]===0&&bb>1)bb--}}
   else{let k=Math.floor(R()*Na),p=ba;while(p<P-1){k-=ask[p];if(k<0)break;p++}if(Na>1){ask[p]--;Na--;while(ask[ba]===0&&ba<P-2)ba++}}}
  if(i>=warm){spSum+=ba-bb;spN++;if((i-warm)%gap===gap-1)snaps.push({bid:Float64Array.from(bid.subarray(bb-60,bb+1)),ask:Float64Array.from(ask.subarray(ba,ba+61)),bb,ba})}
 }
 return{snaps,spread:spSum/spN};
}
function mx_walk(s,Q){ // market buy of Q shares into snapshot s: returns average price minus mid (ticks) and levels used
 const mid=(s.ba+s.bb)/2;let left=Q,cost=0,lv=0;
 for(let j=0;j<s.ask.length&&left>0;j++){const take=Math.min(left,s.ask[j]);if(take>0){cost+=take*(s.ba+j-mid);left-=take;lv=j+1}}
 if(left>0)cost+=left*(s.ba+s.ask.length-mid);return{avg:cost/Q,lv};
}
SIMS.mx_book={html:()=>panel(slider("mx_b_mu","Market orders per unit time μ",2,30,1,10)+slider("mx_b_al","Limit orders per price level α",0.2,2,0.1,0.5)+slider("mx_b_Q","Your market buy (shares)",5,400,5,60)+redraw),
init(root){const st={seed:17};return wire(root,c=>{
 const mu=c.get("mx_b_mu"),al=c.get("mx_b_al"),Q=c.get("mx_b_Q"),de=0.025,L=30;
 c.set("mx_b_mu",mu);c.set("mx_b_al",f1(al,1));c.set("mx_b_Q",Q);
 const R=rngF(st.seed*7919+Math.round(mu*31+al*1000)),sim=mx_zibook(al,mu,de,L,R,9000,50,250),S=sim.snaps;
 // average ask depth by distance from the ask-side reference: level j sits at distance (ba + j - mid) from the mid
 // fit ask depth = beta (d - d0) within 12 ticks of the mid, by least squares with an intercept
 let n=0,sx=0,sy=0,sxy=0,sxx=0;const bfar=[];
 S.forEach(s=>{const mid=(s.ba+s.bb)/2;for(let j=0;j<61;j++){const x=s.ba+j-mid;if(x<=12){n++;sx+=x;sy+=s.ask[j];sxy+=x*s.ask[j];sxx+=x*x}}for(let j=18;j<=26;j++){const k=Math.floor(mid)-j-(s.bb-60);if(k>=0&&k<61)bfar.push(s.bid[k])}});
 const beta=Math.max((sxy-sx*sy/n)/(sxx-sx*sx/n),1e-3),d0=Math.max(0,sx/n-(sy/n)/beta);
 const sizes=[5,10,20,40,60,90,130,180,250,320,400],curve=sizes.map(q=>[q,mean(S.map(s=>mx_walk(s,q).avg))]);
 const mine=S.map(s=>mx_walk(s,Q)),myAvg=mean(mine.map(o=>o.avg)),myLv=mean(mine.map(o=>o.lv)),th=q=>d0+2/3*Math.sqrt(2*q/beta);
 const s=S[S.length-1],mid=(s.ba+s.bb)/2,bars=[];let left=Q;
 for(let j=0;j<61;j++){const x=s.bb-j-mid;if(x<-25)break;if(s.bid[60-j]>0)bars.push({a:x-0.45,b:x+0.45,y:s.bid[60-j],c:"#9cc9c4"})}
 for(let j=0;j<61;j++){const x=s.ba+j-mid;if(x>25)break;const n=s.ask[j];if(n>0){const t=Math.min(left,n);left-=t;bars.push({a:x-0.45,b:x+0.45,y:n,c:"#f6c768"});if(t>0)bars.push({a:x-0.45,b:x+0.45,y:t,c:"#ff9e7a"})}}
 const ymax=Math.max(...bars.map(b=>b.y),5)*1.12,snapAvg=mx_walk(s,Q).avg;
 chart(c.svg(0),{L:34,xr:[-25,25],yr:[0,ymax],bars,marks:[{x:0,c:"#ffffff",t:"mid",end:1},{x:snapAvg,c:"#ff9e7a",t:"your average",dy:14}],xt:[-20,-10,0,10,20],yt:ticks(0,ymax,3),xlab:"ticks from mid",title:"Book snapshot: bids teal, asks amber, your fill coral"});
 const cmax=Math.max(...curve.map(p=>p[1]),th(400))*1.1;
 chart(c.svg(1),{L:34,xr:[0,400],yr:[0,cmax],lines:[{p:sizes.map(q=>[q,th(q)]),c:"#ffffff",w:1.5,dash:1},{p:curve,c:"#f6c768",w:2.5}],dots:curve.map(p=>[p[0],p[1],"#f6c768",3,1]).concat([[Q,myAvg,"#ff9e7a",5,1]]),xt:[0,100,200,300,400],yt:ticks(0,cmax,4),xlab:"order size (shares)",title:"Average cost per share above the mid (ticks)"});
 c.stats(stat("Average spread",f1(sim.spread,2)+" ticks","over "+S.length*250+" events",1)+stat("Depth 18 to 26 ticks out",f1(mean(bfar),1),"theory α/δ = "+f1(al/de,1))+stat("Depth at the best ask",f1(mean(S.map(z=>z.ask[0])),1),"thin at the touch")+stat("Your order: cost per share",f1(myAvg,2)+" ticks","average book, linear fit: "+f1(th(Q),2))+stat("Price levels walked",f1(myLv,1),"on average"));
 c.note("Cancellation rate δ = 0.025 per share. Raise μ or lower α and the spread widens and the touch thins: market orders eat what limit orders supply. White curve: d₀ + (2/3)√(2Q/β), with depth β(d − d₀) fitted to the book within 12 ticks ("+"d₀ = "+f1(d0,1)+", β = "+f1(beta,2)+"). Real walks cost more than walking the average book: thin moments cost more than thick ones save.");
},st)}};

/* Lesson mx2: Glosten–Milgrom spreads and learning */
SIMS.mx_gm={html:()=>panel(slider("mx_g_pi","Informed share of traders π",0.02,0.6,0.01,0.2)+slider("mx_g_dv","Value gap V_H − V_L (₹)",0.5,10,0.5,2)+redraw),
init(root){const st={seed:5};return wire(root,c=>{
 const pi=c.get("mx_g_pi"),dv=c.get("mx_g_dv"),VL=100-dv/2,VH=100+dv/2,N=120,Rn=500;
 c.set("mx_g_pi",pct(pi,0));c.set("mx_g_dv","₹"+f1(dv,1));
 const R=rngF(st.seed*104729+Math.round(pi*1000));
 const q=p=>{const bh=(1+pi)/2,bl=(1-pi)/2,a=(p*bh*VH+(1-p)*bl*VL)/(p*bh+(1-p)*bl),b=(p*bl*VH+(1-p)*bh*VL)/(p*bl+(1-p)*bh);return[b,a]};
 const spr=new Float64Array(N),err=new Float64Array(N);let mm=0,inf=0,ni=0,noi=0,nn=0;const path=[];
 for(let r=0;r<Rn;r++){const V=R()<0.5?VH:VL;let p=0.5;
  for(let t=0;t<N;t++){const[b,a]=q(p);spr[t]+=a-b;err[t]+=Math.abs((a+b)/2-V);
   const informed=R()<pi,buy=informed?V===VH:R()<0.5,px=buy?a:b,pnl=buy?px-V:V-px;mm+=pnl;
   if(informed){inf-=pnl;ni++}else{noi-=pnl;nn++}
   if(r===0)path.push([t,b,a,V]);p=((buy?a:b)-VL)/(VH-VL)}}
 for(let t=0;t<N;t++){spr[t]/=Rn;err[t]/=Rn}
 const half=spr.findIndex(x=>x<spr[0]/2);
 chart(c.svg(0),{L:44,xr:[0,N-1],yr:[VL-0.05*dv,VH+0.05*dv],lines:[{p:path.map(x=>[x[0],x[3]]),c:"#ffffff",w:1.5,dash:1},{p:path.map(x=>[x[0],x[2]]),c:"#f6c768",w:2},{p:path.map(x=>[x[0],x[1]]),c:"#9cc9c4",w:2}],xt:[0,30,60,90,120],yt:[VL,100,VH],yf:t=>"₹"+f1(t,2),xlab:"trade number",title:"One day: ask amber, bid teal, true value white"});
 const sp=Array.from(spr,(y,t)=>[t,y]),er=Array.from(err,(y,t)=>[t,y]);
 chart(c.svg(1),{L:44,xr:[0,N-1],yr:[0,Math.max(dv/2,spr[0])*1.08],lines:[{p:er,c:"#9cc9c4",w:2},{p:sp,c:"#f6c768",w:2.5}],marks:half>0?[{x:half,c:"#ff9e7a",t:"spread halved",dy:18}]:[],xt:[0,30,60,90,120],yt:ticks(0,Math.max(dv/2,spr[0]),3),yf:t=>"₹"+f1(t,2),xlab:"trade number",title:"Average spread (amber) and |mid − value| (teal)"});
 c.stats(stat("First spread",(+(spr[0])).toFixed(3),"theory π(V_H − V_L) = "+(pi*dv).toFixed(3),1)+stat("Trades until the spread halves",half>0?half:"over "+N,"faster with more informed flow")+stat("Market maker P&L per trade","₹"+(mm/(Rn*N)).toFixed(4),"zero: competition")+stat("Informed gain per trade","₹"+(inf/Math.max(ni,1)).toFixed(3),"paid by noise traders")+stat("Noise trader loss per trade","₹"+(-noi/Math.max(nn,1)).toFixed(3),"the price of immediacy"));
 c.note("500 simulated days of 120 trades. The quotes are E[V | buy] and E[V | sell]; each trade updates the belief, so prices learn the value and the spread closes.");
},st)}};

/* Lesson mx3: Almgren–Chriss with a risk-aversion slider (parameters from their paper, in dollars) */
SIMS.mx_ac={html:()=>panel(slider("mx_a_lam","Risk aversion log₁₀ λ",-9,-4.5,0.1,-6)+slider("mx_a_eta","Temporary impact η (× 10⁻⁶)",0.5,10,0.5,2.5)+slider("mx_a_sig","Volatility σ ($ per share per √day)",0.3,2,0.05,0.95)+redraw),
init(root){const st={seed:9};return wire(root,c=>{
 const lam=10**c.get("mx_a_lam"),eta=c.get("mx_a_eta")*1e-6,sig=c.get("mx_a_sig"),X=1e6,T=5,N=50,tau=T/N,gam=2.5e-7,eps=0.0625;
 c.set("mx_a_lam",lam.toExponential(1));c.set("mx_a_eta",(eta*1e6).toFixed(1)+" × 10⁻⁶");c.set("mx_a_sig","$"+sig.toFixed(2));
 const et=eta-gam*tau/2;
 const traj=l=>{const kt=Math.acosh(1+l*sig*sig*tau*tau/(2*et))/tau;return{x:Array.from({length:N+1},(_,k)=>kt*T<1e-6?X*(1-k/N):X*Math.sinh(kt*(T-k*tau))/Math.sinh(kt*T)),k:kt}};
 const EV=x=>{let E=0.5*gam*X*X+eps*X,V=0;for(let k=1;k<=N;k++){const n=x[k-1]-x[k];E+=et/tau*n*n;V+=sig*sig*tau*x[k]*x[k]}return[E,V]};
 const tw=traj(0),me=traj(lam),[E,V]=EV(me.x),[E0,V0]=EV(tw.x);
 const fr=[];for(let g=-9.5;g<=-3.5;g+=0.1){const[e,v]=EV(traj(10**g).x);fr.push([Math.sqrt(v)/1e3,e/1e3])}
 const R=rngF(st.seed),nz=gauss(R),M=2000,IS=new Float64Array(M);
 for(let m=0;m<M;m++){let S=50,cost=0;for(let k=1;k<=N;k++){const n=me.x[k-1]-me.x[k],px=S-eps-eta*n/tau;cost+=n*(50-px);S+=sig*Math.sqrt(tau)*nz()-gam*n}IS[m]=cost}
 const mIS=mean(IS),sIS=Math.sqrt(vari(IS)),lo=traj(lam/10).x,hi=traj(Math.min(lam*10,10**-3.5)).x,tt=k=>k*tau;
 chart(c.svg(0),{L:40,xr:[0,T],yr:[0,X],lines:[{p:tw.x.map((v,k)=>[tt(k),v]),c:"#ffffff",w:1.5,dash:1},{p:lo.map((v,k)=>[tt(k),v]),c:"#9cc9c4",w:1.2,o:.7},{p:hi.map((v,k)=>[tt(k),v]),c:"#9cc9c4",w:1.2,o:.7},{p:me.x.map((v,k)=>[tt(k),v]),c:"#f6c768",w:3}],xt:[0,1,2,3,4,5],xf:t=>t+"d",yt:[0,250000,500000,750000,1000000],yf:t=>t/1e3+"k",xlab:"days",title:"Shares left: your λ (amber), λ ÷ 10 and λ × 10 (teal), TWAP (white)"});
 const xm=Math.max(...fr.map(p=>p[0]),sIS/1e3)*1.05,ym=Math.max(...fr.map(p=>p[1]).filter(v=>v<5*E0/1e3),E/1e3,mIS/1e3)*1.08;
 chart(c.svg(1),{L:46,xr:[0,xm],yr:[0,ym],lines:[{p:fr.filter(p=>p[1]<=ym),c:"#9cc9c4",w:2}],dots:[[Math.sqrt(V0)/1e3,E0/1e3,"#ffffff",5,1],[Math.sqrt(V)/1e3,E/1e3,"#f6c768",6,1],[sIS/1e3,mIS/1e3,"#ff9e7a",4,1]],xt:ticks(0,xm,4),yt:ticks(0,ym,4),xf:t=>"$"+fmt(t)+"k",yf:t=>"$"+fmt(t)+"k",xlab:"sd of cost",title:"Efficient frontier: expected cost against risk"});
 c.stats(stat("Expected cost",`$${fmt(E/1e3)}k`,"simulated $"+fmt(mIS/1e3)+"k",1)+stat("Standard deviation of cost",`$${fmt(Math.sqrt(V)/1e3)}k`,"simulated $"+fmt(sIS/1e3)+"k")+stat("Urgency κ",f1(me.k,3)+" per day",me.k>1e-6?"1/κ = "+f1(1/me.k,2)+" days":"TWAP limit")+stat("Sold on day 1",pct(1-me.x[10]/X,0),"TWAP sells 20%")+stat("Extra expected cost over TWAP",`$${fmt((E-E0)/1e3)}k`,E-E0>1e3?"paid for lower risk":"about the same as TWAP"));
 c.note("Selling 1 million shares of a $50 stock over 5 days (Almgren and Chriss's example: ε = 6.25¢, γ = 2.5 × 10⁻⁷). Coral dot: 2,000 simulated executions of your schedule. Higher λ trades faster: more impact, less exposure to price moves.");
},st)}};

/* Lesson mx4: Avellaneda–Stoikov against a symmetric quoter (their simulation: A = 140, dt = 0.005, T = 1) */
SIMS.mx_as={html:()=>panel(slider("mx_s_g","Risk aversion γ",0.01,0.5,0.01,0.1)+slider("mx_s_k","Order-book decay k",0.5,3,0.1,1.5)+slider("mx_s_sig","Volatility σ",0.5,4,0.1,2)+redraw),
init(root){const st={seed:3};return wire(root,c=>{
 const g=c.get("mx_s_g"),k=c.get("mx_s_k"),sig=c.get("mx_s_sig"),A=140,dt=0.005,T=1,steps=200,M=300;
 c.set("mx_s_g",g.toFixed(2));c.set("mx_s_k",k.toFixed(1));c.set("mx_s_sig",sig.toFixed(1));
 const half=Math.log(1+g/k)/g,res={};
 for(const aware of [true,false]){const R=rngF(st.seed*7+1),pnl=new Float64Array(M),qf=new Float64Array(M),path=[[0,0]];
  for(let m=0;m<M;m++){let s=100,q=0,cash=0;
   for(let i=0;i<steps;i++){const tau=T-i*dt,r=aware?s-q*g*sig*sig*tau:s,bid=r-half,ask=r+half;
    const hb=R()<A*Math.exp(-k*(s-bid))*dt,ha=R()<A*Math.exp(-k*(ask-s))*dt;
    if(hb){q++;cash-=bid}if(ha){q--;cash+=ask}s+=sig*Math.sqrt(dt)*(R()<0.5?1:-1);if(m===0)path.push([(i+1)*dt,q])}
   pnl[m]=cash+q*s;qf[m]=q}
  res[aware?"a":"s"]={pnl,qf,path}}
 const qa=res.a.path,qs=res.s.path,qm=Math.max(4,...qa.map(p=>Math.abs(p[1])),...qs.map(p=>Math.abs(p[1])))+1;
 chart(c.svg(0),{L:34,xr:[0,1],yr:[-qm,qm],lines:[{p:[[0,0],[1,0]],c:"#ffffff",w:1,dash:1},{p:qs,c:"#9cc9c4",w:1.8},{p:qa,c:"#f6c768",w:2.4}],xt:[0,0.25,0.5,0.75,1],yt:ticks(-qm,qm,4),xlab:"time",title:"Inventory, same order flow: skewed (amber), symmetric (teal)"});
 const all=[...res.a.pnl,...res.s.pnl].sort((x,y)=>x-y),lo=all[Math.floor(all.length*0.005)],hi=all[Math.floor(all.length*0.995)];
 const ha=histBars(Array.from(res.a.pnl),lo,hi+1e-9,30),hs=histBars(Array.from(res.s.pnl),lo,hi+1e-9,30);
 chart(c.svg(1),{L:12,xr:[lo,hi],yr:[0,Math.max(...ha.map(b=>b.y),...hs.map(b=>b.y))*1.12],bars:ha.map(b=>({...b,c:"#f6c768"})),lines:[{p:hs.map(b=>[(b.a+b.b)/2,b.y]),c:"#9cc9c4",w:2.2}],xt:ticks(lo,hi,4),xlab:"final P&L",title:"Final P&L over 300 days: skewed bars, symmetric line"});
 const sd=a=>Math.sqrt(vari(Array.from(a)));
 c.stats(stat("Spread (both)",f1(2*half,2),"(2/γ) ln(1 + γ/k)",1)+stat("Mean P&L: skewed vs symmetric",f1(mean(Array.from(res.a.pnl)),1)+" vs "+f1(mean(Array.from(res.s.pnl)),1),mean(Array.from(res.a.pnl))>=0.8*mean(Array.from(res.s.pnl))?"the skew gives up a little":"skew too strong: quotes cross the mid")+stat("P&L sd: skewed vs symmetric",f1(sd(res.a.pnl),1)+" vs "+f1(sd(res.s.pnl),1),sd(res.a.pnl)<0.8*sd(res.s.pnl)?"the skew cuts risk":"little risk saved at this γ")+stat("Final inventory sd",f1(sd(res.a.qf),1)+" vs "+f1(sd(res.s.qf),1),"skewing mean-reverts it")+stat("Skew per unit of inventory at t = 0",f1(g*sig*sig*T,2),"γσ²T"));
 c.note("Mid starts at 100 and moves ±σ√dt each step; fills arrive at rate 140·e^(−k·distance). Both quoters use the same spread; only the skewed one shifts its quotes by the reservation-price term. At high γ the skew exceeds the spread and the skewed quoter dumps inventory at a loss.");
},st)}};
