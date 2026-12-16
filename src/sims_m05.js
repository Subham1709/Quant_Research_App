/* ---------- Module 5: Products and no-arbitrage ---------- */

/* Black–Scholes price with a continuous yield q (used as the benchmark in this module) */
function naBS(S,K,r,q,s,T,call){if(T<=0||s<=0){const f=S*Math.exp((r-q)*Math.max(T,0)),pv=Math.exp(-r*Math.max(T,0));return call?pv*Math.max(f-K,0):pv*Math.max(K-f,0)}
 const v=s*Math.sqrt(T),d1=(Math.log(S/K)+(r-q+s*s/2)*T)/v,d2=d1-v;
 return call?S*Math.exp(-q*T)*Phi(d1)-K*Math.exp(-r*T)*Phi(d2):K*Math.exp(-r*T)*Phi(-d2)-S*Math.exp(-q*T)*Phi(-d1)}
/* CRR tree: returns {eu, am, delta, p, bnd:[[t,S*]], nodes:[[t,S,exercised]]} */
function naCRR(S,K,r,s,T,n,call,keepNodes){
 const dt=T/n,u=Math.exp(s*Math.sqrt(dt)),d=1/u,disc=Math.exp(-r*dt),p=(Math.exp(r*dt)-d)/(u-d),pay=x=>call?Math.max(x-K,0):Math.max(K-x,0);
 const E=new Float64Array(n+1),A=new Float64Array(n+1),bnd=[],nodes=keepNodes?[]:null;
 {let x=S*d**n;for(let j=0;j<=n;j++){E[j]=A[j]=pay(x);if(nodes)nodes.push([T,x,pay(x)>0]);x*=u*u}}
 let e1u=0,e1d=0;
 for(let i=n-1;i>=0;i--){let edge=null;
  let x=S*d**i;const uu=u*u;for(let j=0;j<=i;j++,x*=uu){E[j]=disc*(p*E[j+1]+(1-p)*E[j]);const cont=disc*(p*A[j+1]+(1-p)*A[j]),ex=pay(x),hit=ex>cont+1e-12&&ex>0;A[j]=hit?ex:cont;
   if(hit)edge=edge===null?x:(call?Math.min(edge,x):Math.max(edge,x));if(nodes)nodes.push([i*dt,x,hit])}
  if(edge!==null)bnd.push([i*dt,edge]);
  if(i===1){e1u=E[1];e1d=E[0]}}
 const delta=n>1?(e1u-e1d)/(S*u-S*d):(pay(S*u)-pay(S*d))/(S*u-S*d);
 return{eu:E[0],am:A[0],delta,p,bnd:bnd.reverse(),nodes}}
/* 3x3 linear solve by Cramer's rule */
function naSolve3(A,b){const det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
 const D=det(A);if(Math.abs(D)<1e-12)return null;return[0,1,2].map(k=>det(A.map((row,i)=>row.map((v,j)=>j===k?b[i]:v)))/D)}

/* Lesson na1: cost of carry, cash-and-carry arbitrage, futures vs forwards with random rates */
SIMS.na_carry={html:()=>panel(slider("na_c_r","Interest rate r",0,12,0.25,6.5)+slider("na_c_q","Income yield q (dividends or convenience)",-4,8,0.25,1.2)+slider("na_c_T","Maturity T",0.25,5,0.25,2)+slider("na_c_m","Quoted forward minus fair",-3,3,0.1,1)+slider("na_c_rho","Correlation of stock and rates ρ",-0.9,0.9,0.1,0.5)+redraw),
init(root){const st={seed:3};return wire(root,c=>{
 const r=c.get("na_c_r")/100,q=c.get("na_c_q")/100,T=c.get("na_c_T"),m=c.get("na_c_m")/100,rho=c.get("na_c_rho"),S0=100,sg=0.25,sr=0.015;
 c.set("na_c_r",f1(r*100,2)+"%");c.set("na_c_q",f1(q*100,2)+"%");c.set("na_c_T",T+(T===1?" year":" years"));c.set("na_c_m",(m>=0?"+":"")+f1(m*100,1)+"%");c.set("na_c_rho",f1(rho,1));
 const Ff=S0*Math.exp((r-q)*T),Fm=Ff*(1+m),lock=Math.abs(Fm-Ff);
 /* terminal prices under some real-world drift: the locked P&L does not care */
 const nz=gauss(rngF(st.seed)),pts=[];for(let i=0;i<60;i++){const x=S0*Math.exp((0.12-sg*sg/2)*T+sg*Math.sqrt(T)*nz());pts.push(x)}
 const lo=Math.max(1,Ff*Math.exp(-2.2*sg*Math.sqrt(T))),hi=Ff*Math.exp(2.2*sg*Math.sqrt(T));
 const yl=Math.max(lock*1.5,(hi-Fm)*1.05,(Fm-lo)*1.05);
 chart(c.svg(0),{L:46,xr:[lo,hi],yr:[-yl,yl],lines:[{p:[[lo,0],[hi,0]],c:"#7d8fbf",w:1,dash:1},{p:[[lo,lo-Fm],[hi,hi-Fm]],c:"#ff5c97",w:2.5},{p:[[lo,lock],[hi,lock]],c:"#6f8fe0",w:2.5}],dots:pts.filter(x=>x>lo&&x<hi).map(x=>[x,lock,"#ffffff",3,.9]),marks:[{x:Ff,c:"#ffffff",t:"fair F",end:1},{x:Fm,c:"#ff5c97",t:"quoted",dy:16}],xt:ticks(lo,hi,4),yt:ticks(-yl,yl,4),xlab:"spot at delivery S_T",title:"Naked long forward (amber) vs hedged arbitrage (teal)"});
 /* futures price = E^Q[S_T] with Ho–Lee rates fitted to the flat curve; control variate on the stock shock */
 const P=4000,n=40,dt=T/n,R=rngF(st.seed+17),g=gauss(R);let sx=0,sy=0,sxx=0,syy=0,sxy=0;
 const sq=Math.sqrt(dt),cr=Math.sqrt(1-rho*rho);for(let k=0;k<P;k++){let rr=r,L=0,W=0,W2=0;for(let i=0;i<n;i++){const z1=g(),z2=rho*z1+cr*g();L+=(rr-q-sg*sg/2)*dt+sg*sq*z1;W+=z1;W2+=sq*z2;const t=(i+1)*dt;rr=r+sr*sr*t*t/2+sr*W2}
  const X=S0*Math.exp(L),Y=Math.exp(sg*Math.sqrt(dt)*W-sg*sg*T/2);sx+=X;sy+=Y;sxx+=X*X;syy+=Y*Y;sxy+=X*Y}
 const mx=sx/P,my=sy/P,vx=sxx/P-mx*mx,vy=syy/P-my*my,cxy=sxy/P-mx*my,b=cxy/vy,mc=mx-b*(my-1),se=Math.sqrt(Math.max(vx-cxy*cxy/vy,0)/P);
 const ratio=rh=>Math.exp(sr*sr*T**3/3+rh*sg*sr*T*T/2),fut=Ff*ratio(rho),bp=rh=>1e4*(ratio(rh)-1);
 const cur=Array.from({length:37},(_,i)=>{const rh=-0.9+i*0.05;return[rh,bp(rh)]}),ys=cur.map(z=>z[1]),mcb=1e4*(mc/Ff-1),seb=1e4*se/Ff;
 const ylo=Math.min(...ys,mcb-2*seb,0)-2,yhi=Math.max(...ys,mcb+2*seb,0)+2;
 chart(c.svg(1),{L:46,xr:[-0.9,0.9],yr:[ylo,yhi],lines:[{p:[[-0.9,0],[0.9,0]],c:"#7d8fbf",w:1,dash:1},{p:cur,c:"#ff5c97",w:2.5},{p:[[rho,mcb-2*seb],[rho,mcb+2*seb]],c:"#ffffff",w:2}],dots:[[rho,mcb,"#ffffff",5,1]],xt:[-0.8,-0.4,0,0.4,0.8],yt:ticks(ylo,yhi,4),xlab:"correlation of stock and short rate",title:"Futures minus forward, basis points"});
 c.stats(stat("Fair forward S₀e^((r−q)T)",f1(Ff,2),"quoted "+f1(Fm,2),1)+stat("Locked profit per unit",f1(lock,2),m>0?"short forward, buy spot with borrowed cash":m<0?"long forward, short spot, lend the cash":"no arbitrage")+stat("Futures price, simulated",f1(mc,2)+" ± "+f1(2*se,2),"formula "+f1(fut,2))+stat("Futures − forward",f1(bp(rho),1)+" bp","0 if rates were not random"));
 c.note("The hedged trade earns the same amount whatever the spot does, which is why the forward price is pinned down. Futures sit above forwards when the asset rises with rates: gains from daily settlement are reinvested at higher rates.");
},st)}};

/* Lesson na2: payoff diagrams, parity, and the density inside butterflies */
SIMS.na_payoff={html:()=>panel(seg("na_p_s","Position",[["c","Call"],["p","Put"],["bs","Bull call spread"],["st","Straddle"],["bf","Butterfly"],["pp","Stock + put"]],"bf")+slider("na_p_K","Strike (centre strike)",70,130,1,100)+slider("na_p_w","Spread width",1,30,1,10)+slider("na_p_v","Volatility σ",5,80,1,25)+slider("na_p_T","Time to expiry",0.05,2,0.05,0.5)+slider("na_p_mis","Quoted put minus parity value",-2,2,0.05,0.5)),
init(root){const st={na_p_s:"bf"};return wire(root,c=>{
 const K=c.get("na_p_K"),w=c.get("na_p_w"),s=c.get("na_p_v")/100,T=c.get("na_p_T"),mis=c.get("na_p_mis"),S0=100,r=0.05;
 c.set("na_p_K",K);c.set("na_p_w",w);c.set("na_p_v",Math.round(s*100)+"%");c.set("na_p_T",f1(T,2)+" years");c.set("na_p_mis",(mis>=0?"+":"")+f1(mis,2));
 const C=k=>naBS(S0,k,r,0,s,T,true),Pp=k=>naBS(S0,k,r,0,s,T,false),cl=(x,k)=>Math.max(x-k,0),pu=(x,k)=>Math.max(k-x,0);
 const legs={c:[[1,"c",K]],p:[[1,"p",K]],bs:[[1,"c",K-w/2],[-1,"c",K+w/2]],st:[[1,"c",K],[1,"p",K]],bf:[[1,"c",K-w],[-2,"c",K],[1,"c",K+w]],pp:[[1,"s",0],[1,"p",K]]}[st.na_p_s];
 const pay=x=>legs.reduce((a,[n,t,k])=>a+n*(t==="s"?x:t==="c"?cl(x,k):pu(x,k)),0),val=x=>legs.reduce((a,[n,t,k])=>a+n*(t==="s"?x:naBS(x,Math.max(k,1e-6),r,0,s,T,t==="c")),0);
 const cost=val(S0),xs=Array.from({length:121},(_,i)=>40+i);
 const pp=xs.map(x=>[x,pay(x)]),vp=xs.map(x=>[x,val(x)]),all=pp.concat(vp).map(z=>z[1]),ylo=Math.min(0,...all),yhi=Math.max(...all)*1.08+0.5;
 chart(c.svg(0),{L:44,xr:[40,160],yr:[ylo,yhi],lines:[{p:[[40,0],[160,0]],c:"#7d8fbf",w:1,dash:1},{p:vp,c:"#6f8fe0",w:2},{p:pp,c:"#ff5c97",w:2.5}],marks:[{x:S0,c:"#ffffff",t:"spot"}],xt:[40,70,100,130,160],yt:ticks(ylo,yhi,4),xlab:"stock price",title:"Payoff at expiry (amber), value today (teal)"});
 /* Breeden–Litzenberger: butterflies of width w on a strike grid */
 const mu=Math.log(S0)+(r-s*s/2)*T,v=s*Math.sqrt(T),dens=x=>Math.exp(-((Math.log(x)-mu)**2)/(2*v*v))/(x*v*Math.sqrt(2*Math.PI));
 const lo=Math.max(w,S0*Math.exp(-3.2*v)),hi=S0*Math.exp(3.2*v),bars=[];let mass=0;
 for(let k=Math.ceil(lo/w)*w;k<=hi;k+=w){const b=Math.exp(r*T)*(C(k-w)-2*C(k)+C(k+w))/(w*w);mass+=b*w;bars.push({a:k-w/2,b:k+w/2,y:b,c:"#6f8fe0"})}
 const dl=Array.from({length:120},(_,i)=>{const x=lo+(hi-lo)*i/119;return[x,dens(x)]}),dm=Math.max(...dl.map(z=>z[1]),...bars.map(z=>z.y));
 chart(c.svg(1),{L:46,xr:[lo-w/2,hi+w/2],yr:[0,dm*1.12],bars,lines:[{p:dl,c:"#ff5c97",w:2.5}],xt:ticks(lo,hi,4),yt:ticks(0,dm,3),yf:t=>f1(t*100,1)+"%",xlab:"strike",title:"Butterfly price ÷ width² (bars) vs lognormal density"});
 const parity=C(K)-Pp(K),rhs=S0-K*Math.exp(-r*T),prof=Math.abs(mis)*Math.exp(r*T);
 c.stats(stat("Position costs today",f1(cost,2),"payoff ≥ 0 means cost ≥ 0",1)+stat("C − P at strike "+K,f1(parity,3),"S − Ke^(−rT) = "+f1(rhs,3))+stat("Arbitrage from the quoted put",mis===0?"none":f1(prof,3)+" at expiry",mis>0?"sell put, buy call, short stock, lend":mis<0?"buy put, sell call, buy stock, borrow":"put sits at parity")+stat("Total butterfly density",f1(mass,3),"→ 1 as the width shrinks"));
 c.note("Parity holds in any model, because both sides have the same payoff. Butterflies are always worth at least zero, and divided by width² they trace out the risk-neutral density; wide ones blur it.");
},st)}};

/* Lesson na3: CRR trees converging to Black–Scholes, European and American */
SIMS.na_tree={html:()=>panel(slider("na_t_n","Steps n",1,200,1,40)+slider("na_t_v","Volatility σ",5,80,1,25)+slider("na_t_K","Strike K",60,140,1,110)+seg("na_t_o","Option",[["p","Put"],["c","Call"]],"p")),
init(root){const st={na_t_o:"p"};return wire(root,c=>{
 const n=c.get("na_t_n"),s=c.get("na_t_v")/100,K=c.get("na_t_K"),call=st.na_t_o==="c",S0=100,r=0.05,T=1;
 c.set("na_t_n",n);c.set("na_t_v",Math.round(s*100)+"%");c.set("na_t_K",K);
 const bs=naBS(S0,K,r,0,s,T,call),eu=[],am=[],step=n>120?2:1;
 for(let k=1;k<=n;k+=step){const t=naCRR(S0,K,r,s,T,k,call,false);eu.push([k,t.eu]);am.push([k,t.am])}
 const cur=naCRR(S0,K,r,s,T,n,call,n<=40);if(eu[eu.length-1][0]!==n){eu.push([n,cur.eu]);am.push([n,cur.am])}
 const ys=eu.concat(am).map(z=>z[1]).concat([bs]),tail=eu.slice(Math.floor(eu.length/5)).concat(am.slice(Math.floor(am.length/5))).map(z=>z[1]).concat([bs]);
 let ylo=Math.min(...tail),yhi=Math.max(...tail);const pad=Math.max((yhi-ylo)*0.25,0.05);ylo-=pad;yhi+=pad;
 chart(c.svg(0),{L:46,xr:[1,Math.max(n,2)],yr:[ylo,yhi],lines:[{p:[[1,bs],[Math.max(n,2),bs]],c:"#ffffff",w:1.5,dash:1},{p:eu,c:"#6f8fe0",w:2},{p:am,c:"#ff5c97",w:2}],xt:ticks(1,Math.max(n,2),4).filter(t=>t>=1),yt:ticks(ylo,yhi,4),xlab:"steps",title:"European (teal), American (amber), Black–Scholes (dashed)"});
 const sl=S0*Math.exp(-3*s),sh=S0*Math.exp(3*s);
 if(cur.nodes){chart(c.svg(1),{L:46,xr:[0,T],yr:[sl,sh],lines:[{p:[[0,K],[T,K]],c:"#7d8fbf",w:1,dash:1}],dots:cur.nodes.filter(z=>z[1]>=sl&&z[1]<=sh).map(z=>[z[0],z[1],z[2]?"#ff5c97":"#9fb4ea",n>20?2.4:3.6,z[2]?1:.7]),xt:[0,.25,.5,.75,1],yt:ticks(sl,sh,4),xlab:"time (years)",title:"Tree nodes: amber = exercise the American now"})}
 else{const b=cur.bnd.filter(z=>z[1]>=sl&&z[1]<=sh);chart(c.svg(1),{L:46,xr:[0,T],yr:[sl,sh],lines:[{p:[[0,K],[T,K]],c:"#7d8fbf",w:1,dash:1}].concat(b.length?[{p:b,c:"#ff5c97",w:2.5}]:[]),xt:[0,.25,.5,.75,1],yt:ticks(sl,sh,4),xlab:"time (years)",title:b.length?"Early-exercise boundary of the American "+(call?"call":"put"):"No early exercise: American = European"})}
 const d1=(Math.log(S0/K)+(r+s*s/2)*T)/(s*Math.sqrt(T)),bd=call?Phi(d1):Phi(d1)-1;
 c.stats(stat("European tree − Black–Scholes",(cur.eu-bs>=0?"+":"")+f1(cur.eu-bs,4),"n × error "+f1(n*(cur.eu-bs),2),1)+stat("Black–Scholes",f1(bs,4))+stat("American − European",f1(cur.am-cur.eu,4),call?"zero for a call with no dividends":"early-exercise premium")+stat("Tree delta at the root",f1(cur.delta,3),"N(d1)"+(call?"":" − 1")+" = "+f1(bd,3))+stat("Risk-neutral p",f1(cur.p,4),"(e^(rΔt) − d)/(u − d)"));
 c.note("The tree error shrinks like 1/n but zigzags as the strike falls between nodes. A put on a non-dividend stock is worth more than its European twin; a call is not.");
},st)}};

/* Lesson na4: state prices, the set of risk-neutral measures, and price bounds */
SIMS.na_ftap={html:()=>panel(seg("na_f_mk","Traded assets",[["s","Bond + stock"],["c","Bond + stock + call"]],"c")+slider("na_f_m","Stock in the middle state",85,115,1,100)+slider("na_f_c","Quoted call price (strike 100)",0,12,0.1,6)+slider("na_f_r","Interest rate per period",0,10,0.5,0)),
init(root){const st={na_f_mk:"c"};return wire(root,c=>{
 const m=c.get("na_f_m"),cq=c.get("na_f_c"),r=c.get("na_f_r")/100,withC=st.na_f_mk==="c",S0=100,Su=120,Sd=80,a=Math.max(m-100,0),R=1+r;
 c.set("na_f_m",m);c.set("na_f_c",f1(cq,2));c.set("na_f_r",f1(r*100,1)+"%");
 /* stock martingale line: qu(Su−m)+qd(Sd−m)=S0R−m ; call line: qu(20−a)−qd·a=cR−a */
 const sA=Su-m,sB=Sd-m,sC=S0*R-m,cA=20-a,cB=-a,cC=cq*R-a;
 const inTri=(x,y)=>x>1e-9&&y>1e-9&&x+y<1-1e-9;
 const ends=[];const add=(x,y)=>{if(x>=-1e-9&&y>=-1e-9&&x+y<=1+1e-9)ends.push([x,y])};
 if(Math.abs(sB)>1e-12)add(0,sC/sB);if(Math.abs(sA)>1e-12)add(sC/sA,0);if(Math.abs(sA-sB)>1e-12){const x=(sC-sB)/(sA-sB);add(x,1-x)}
 ends.sort((p,q)=>p[0]-q[0]);const seg2=ends.length>=2?[ends[0],ends[ends.length-1]]:[];
 const lineThrough=(A,B,C)=>{const o=[];for(const x of[-0.2,1.2]){if(Math.abs(B)>1e-12)o.push([x,(C-A*x)/B])}return o.length?o:[[C/A,-0.2],[C/A,1.2]]};
 const lines=[{p:[[0,0],[1,0],[0,1],[0,0]],c:"#7d8fbf",w:1.5},{p:lineThrough(sA,sB,sC),c:"#6f8fe0",w:1,o:.6}];
 if(seg2.length)lines.push({p:seg2,c:"#6f8fe0",w:4});
 let psi=null,dots=[];
 if(withC){lines.push({p:lineThrough(cA,cB,cC),c:"#ff5c97",w:2});const det=sA*cB-sB*cA,qu=(sC*cB-sB*cC)/det,qd=(sA*cC-sC*cA)/det,qm=1-qu-qd;psi=[qu/R,qm/R,qd/R];dots.push([qu,qd,inTri(qu,qd)?"#ffffff":"#ff5c97",6,1])}
 chart(c.svg(0),{L:36,xr:[-0.2,1.2],yr:[-0.2,1.2],lines,dots,xt:[0,.5,1],yt:[0,.5,1],xlab:"q(up)",title:"Risk-neutral measures: q(down) against q(up)"});
 /* price ranges of new claims over the risk-neutral measures of the stock-only market */
 const claims=[["Put 90",[0,Math.max(90-m,0),10]],["Digital above 100",[1,m>100?1:0,0]],["Call 110",[10,Math.max(m-110,0),0]]];
 const price=(q,x)=>(q[0]*x[0]+(1-q[0]-q[1])*x[1]+q[1]*x[2])/R,rng=claims.map(([nm,x])=>{const v=seg2.map(q=>price(q,x));return[Math.min(...v),Math.max(...v)]});
 const one=psi&&psi.every(v=>v>0)?claims.map(([nm,x])=>psi[0]*x[0]+psi[1]*x[1]+psi[2]*x[2]):null,yh=Math.max(...rng.map(z=>z[1]),...(one||[0]),1)*1.15;
 chart(c.svg(1),{L:40,xr:[0,3],yr:[0,yh],lines:rng.map((z,i)=>({p:[[i+.5,z[0]],[i+.5,z[1]]],c:"#6f8fe0",w:14,o:.8})),dots:one?one.map((v,i)=>[i+.5,v,"#ff5c97",7,1]):[],xt:[.5,1.5,2.5],xf:t=>claims[Math.floor(t)][0],yt:ticks(0,yh,4),title:"No-arbitrage price range (bars) and unique price (dots)"});
 let arb="none",arbSub="state prices all positive",ok=true;
 if(psi){const k=psi.indexOf(Math.min(...psi));if(psi[k]<=1e-12){ok=false;const e=[0,0,0];e[k]=1;const th=naSolve3([[1,Su,20],[1,m,a],[1,Sd,0]],e);
  arb="buy the "+["up","middle","down"][k]+"-state claim";arbSub=th?"bond "+f1(th[0],2)+", stock "+f1(th[1],3)+", call "+f1(th[2],3)+": costs "+f1(psi[k],3)+", pays 1 or 0":"";}}
 else arbSub="stock alone: d < 1 + r < u holds";
 c.stats(stat("Arbitrage-free?",ok?"yes":"no",ok?(withC?"one risk-neutral measure: complete":"a whole segment of measures: incomplete"):"a state price is ≤ 0",1)+stat("State prices ψ (up, mid, down)",psi?psi.map(v=>f1(v,3)).join(", "):"not unique","price = Σ ψ × payoff")+stat("Arbitrage trade",arb,arbSub)+stat("Put 90 price range",f1(rng[0][0],2)+" to "+f1(rng[0][1],2),one?"pinned at "+f1(one[0],3)+" once the call trades":"open interval: any price inside is fair"));
 c.note("With only the stock, every point on the thick teal segment is a valid risk-neutral measure, so other claims have a price range. Adding the call picks one point; if that point leaves the triangle, some state has a non-positive price and its Arrow security is an arbitrage.");
},st)}};
