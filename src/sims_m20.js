/* m20 data structures and algorithms for interviews */
SIMS.ds_bigo={html:()=>panel(slider("ds_b_n","Input size n (log₁₀)",1,7,0.1,4)+seg("rate","Speed",[["py","Python, 10⁷ ops a second"],["c","C++, 10⁹ ops a second"]],"py")),
init(root){const st={seed:1,rate:"py"};return wire(root,c=>{
 const ln=c.get("ds_b_n"),n=10**ln,rate=c.seg.rate==="c"?1e9:1e7;c.set("ds_b_n","n = "+fmt(n));
 const cls=[["O(log n)",x=>Math.log2(Math.max(2,x)),"#9cc9c4"],["O(n)",x=>x,"#ffffff"],["O(n log n)",x=>x*Math.log2(Math.max(2,x)),"#f6c768"],["O(n²)",x=>x*x,"#ff9e7a"],["O(2ⁿ)",x=>2**Math.min(x,1100),"#c9a8ff"]];
 const lt=(f,x)=>Math.log10(Math.max(f(x),1))-Math.log10(rate),lo=-9,hi=6,lines=[],dots=[];
 cls.forEach(([nm,f,col])=>{const p=[];for(let i=0;i<=120;i++){const x=1+i*6/120;p.push([x,Math.min(hi+1,lt(f,10**x))])}lines.push({p,c:col,w:2});const y=lt(f,n);if(y<=hi)dots.push([ln,Math.max(lo,y),col,5,1])});
 lines.push({p:[[1,0],[7,0]],c:"#ffffff",w:1,o:.4,dash:1});
 chart(c.svg(0),{L:50,xr:[1,7],yr:[lo,hi],lines,dots,marks:[{x:ln,c:"#ffffff",t:"n"}],xt:[1,2,3,4,5,6,7],xf:t=>"10"+["","¹","²","³","⁴","⁵","⁶","⁷"][t],yt:[-9,-6,-3,0,3,6],yf:t=>({"-9":"1 ns","-6":"1 µs","-3":"1 ms","0":"1 s","3":"17 min","6":"12 days"})[t],xlab:"n",title:"Time to run (log scale)"});
 const big=cls.map(([nm,f])=>{let a=1,b=1e15;if(f(b)/rate<=1)return 15;for(let i=0;i<200;i++){const m=Math.sqrt(a*b);if(f(m)/rate<=1)a=m;else b=m}return Math.log10(a)});
 chart(c.svg(1),{L:50,xr:[-0.2,5],yr:[0,15],bars:big.map((y,i)=>({a:i,b:i+0.8,y,c:cls[i][2]})),xt:[0.4,1.4,2.4,3.4,4.4],xf:t=>cls[Math.round(t-0.4)][0],yt:[0,3,6,9,12,15],yf:t=>"10"+(t===0?"⁰":t===3?"³":t===6?"⁶":t===9?"⁹":t===12?"¹²":"¹⁵"),title:"Largest n done in one second"});
 const hum=s=>s<1e-6?f1(s*1e9,0)+" ns":s<1e-3?f1(s*1e6,0)+" µs":s<1?f1(s*1e3,0)+" ms":s<120?f1(s,1)+" s":s<7200?f1(s/60,0)+" min":s<2*86400?f1(s/3600,1)+" h":s<3.15e8?fmt(s/86400)+" days":s>4.3e17?"longer than the age of the universe":fmt(s/3.15e7)+" years";
 c.stats(cls.slice(0,4).map(([nm,f],i)=>stat(nm,hum(f(n)/rate),i===2?"sorting":i===3?"all pairs":i===1?"one pass":"binary search",i===3)).join("")+stat("O(2ⁿ)",n>60?"never finishes":hum(2**n/rate),"all subsets"));
 c.note("Each step up in class costs far more than a faster machine gives back. At n = 100,000 in Python, a one-pass solution takes 10 ms and an all-pairs one takes about 17 minutes.");
},st)}};

SIMS.ds_window={html:()=>panel(slider("ds_w_w","Lookback window (days)",5,250,1,60)+slider("ds_w_v","Daily volatility",0.005,0.04,0.001,0.015)+redraw),
init(root){const st={seed:7};return wire(root,c=>{
 const w=c.get("ds_w_w"),sig=c.get("ds_w_v");c.set("ds_w_w",w);c.set("ds_w_v",pct(sig,1));
 const g=gauss(rngF(st.seed*977)),N=750,P=[100];for(let t=1;t<N;t++)P.push(P[t-1]*Math.exp(sig*g()-sig*sig/2+0.0002));
 const dq=[],RM=[],DD=[],DDall=[];let ops=0,peak=0;
 for(let t=0;t<N;t++){while(dq.length&&P[dq[dq.length-1]]<=P[t]){dq.pop();ops++}dq.push(t);ops++;while(dq[0]<=t-w){dq.shift();ops++}
  RM.push(P[dq[0]]);DD.push(P[t]/P[dq[0]]-1);peak=Math.max(peak,P[t]);DDall.push(P[t]/peak-1)}
 const pmin=Math.min(...P)*0.95,pmax=Math.max(...P)*1.05;
 chart(c.svg(0),{L:46,xr:[0,N],yr:[pmin,pmax],lines:[{p:P.map((v,t)=>[t,v]),c:"#ffffff",w:1.5},{p:RM.map((v,t)=>[t,v]),c:"#f6c768",w:2}],xt:[0,250,500,750],yt:ticks(pmin,pmax,4),xlab:"day",title:"Price and its rolling high"});
 const dmin=Math.min(...DDall,-0.05);
 chart(c.svg(1),{L:46,xr:[0,N],yr:[dmin*1.05,0],lines:[{p:DDall.map((v,t)=>[t,v]),c:"#9cc9c4",w:1.5,o:.6},{p:DD.map((v,t)=>[t,v]),c:"#ff9e7a",w:2}],xt:[0,250,500,750],yt:ticks(dmin,0,4),yf:t=>pct(t,0),xlab:"day",title:"Drawdown: from rolling high (coral), from all-time high (teal)"});
 const naive=N*w;
 c.stats(stat("Worst rolling drawdown",pct(Math.min(...DD),1),w+"-day lookback",1)+stat("Maximum drawdown",pct(Math.min(...DDall),1),"from the all-time high")+stat("Deque operations",ops.toLocaleString("en"),"at most 3 per day")+stat("Recompute each window",naive.toLocaleString("en"),"comparisons")+stat("Speed-up",f1(naive/ops,0)+"×","grows with the window"));
 c.note("Each day enters the deque once and leaves at most once, so the rolling high costs the same however long the window is. Recomputing every window costs n × w.");
},st)}};

SIMS.ds_bsearch={html:()=>panel(slider("ds_s_v","True volatility",0.05,1,0.01,0.25)+slider("ds_s_t","Tolerance (log₁₀)",-10,-2,1,-8)+seg("k","Strike",[["atm","At the money, 100"],["otm","Far out of the money, 180"]],"atm")),
init(root){const st={seed:1,k:"atm"};return wire(root,c=>{
 const sv=c.get("ds_s_v"),lt=c.get("ds_s_t"),tol=10**lt,K=c.seg.k==="otm"?180:100,S=100,T=1;c.set("ds_s_v",pct(sv,0));c.set("ds_s_t","10^"+lt);
 const C=s=>{const d1=(Math.log(S/K)+s*s*T/2)/(s*Math.sqrt(T)),d2=d1-s*Math.sqrt(T);return S*Phi(d1)-K*Phi(d2)};
 const V=s=>{const d1=(Math.log(S/K)+s*s*T/2)/(s*Math.sqrt(T));return S*phi(d1)*Math.sqrt(T)};
 const tgt=C(sv);let a=1e-4,b=5;const iv=[[0,a,b]];let k=0;
 while(b-a>tol&&k<60){const m=(a+b)/2;if(C(m)<tgt)a=m;else b=m;k++;iv.push([k,a,b])}
 const est=(a+b)/2;
 const nw=[];let s=0.5,fail=false;for(let i=0;i<=40;i++){const e=Math.abs(s-sv);nw.push([i,Math.log10(Math.max(e,1e-16))]);if(e<tol)break;const v=V(s);if(!(v>1e-12)){fail=true;break}s=s-(C(s)-tgt)/v;if(!(s>0&&s<10)){fail=true;break}}
 const kk=Math.max(k,8);
 chart(c.svg(0),{L:46,xr:[0,kk],yr:[0,5],lines:[{p:iv.map(q=>[q[0],q[1]]),c:"#9cc9c4",w:2},{p:iv.map(q=>[q[0],q[2]]),c:"#ff9e7a",w:2},{p:[[0,sv],[kk,sv]],c:"#f6c768",w:1.5,dash:1}],xt:ticks(0,kk,4),yt:[0,1,2,3,4,5],yf:t=>pct(t,0),xlab:"bisection step",title:"The bracket closes on the answer"});
 const be=iv.map(q=>[q[0],Math.log10(Math.max(Math.abs((q[1]+q[2])/2-sv),1e-16))]);
 const xm=Math.max(k,nw.length,8);
 chart(c.svg(1),{L:46,xr:[0,xm],yr:[-16,1],lines:[{p:be,c:"#9cc9c4",w:2},{p:nw,c:"#ff9e7a",w:2},{p:[[0,lt],[xm,lt]],c:"#ffffff",w:1,dash:1,o:.6}],xt:ticks(0,xm,4),yt:[-15,-10,-5,0],yf:t=>"10^"+t,xlab:"step",title:"Error: bisection (teal), Newton from 50% (coral)"});
 c.stats(stat("Bisection steps",k,"log₂(5 ÷ tolerance)",1)+stat("Implied volatility found",f1(est*100,6)+"%","")+stat("Newton steps",fail?"failed":String(nw.length-1),fail?"vega too small, step left the valid range":"from a 50% start")+stat("Option price",f1(tgt,4),"strike "+K+", one year")+stat("Vega at the start",f1(V(0.5),2),"price change per unit of volatility"));
 c.note(fail?"Far out of the money, vega is tiny at the starting guess, so Newton's first step overshoots out of the valid range. Bisection only needs the price to rise with volatility, so it never fails.":"Bisection gains one binary digit per step, about 3 decimal digits every 10 steps. Newton roughly doubles the correct digits each step once it is close, which is why production code brackets with bisection and finishes with Newton.");
},st)}};

SIMS.ds_graph={html:()=>panel(slider("ds_g_p","Share of cells that are walls",0,0.45,0.01,0.2)+redraw),
init(root){const st={seed:11};return wire(root,c=>{
 const pw=c.get("ds_g_p");c.set("ds_g_p",pct(pw,0));
 const C=30,Rw=18,R=rngF(st.seed*131+Math.round(pw*100)),wall=[];for(let i=0;i<C*Rw;i++)wall.push(R()<pw);[0,1,C,C*Rw-1,C*Rw-2,C*Rw-1-C].forEach(i=>wall[i]=false);
 const dist=new Array(C*Rw).fill(-1),par=new Array(C*Rw).fill(-1),q=[0];dist[0]=0;let h=0;const lvl=[];
 while(h<q.length){const u=q[h++];lvl[dist[u]]=(lvl[dist[u]]||0)+1;const x=u%C,y=(u/C)|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=C||ny>=Rw)return;const v=ny*C+nx;if(wall[v]||dist[v]>=0)return;dist[v]=dist[u]+1;par[v]=u;q.push(v)})}
 const end=C*Rw-1,ok=dist[end]>=0,path=new Set();if(ok){let v=end;while(v>=0){path.add(v);v=par[v]}}
 const svg=c.svg(0),W=svg.clientWidth||420,H=svg.clientHeight||260,T=24,cw=(W-16)/C,ch=(H-T-8)/Rw,md=Math.max(1,...dist);
 const mix=(t)=>{const a=[156,201,196],b=[246,199,104];return`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(",")})`};
 let s=`<text x="8" y="15" style="font-weight:700">Breadth-first search from the top-left corner</text>`;
 for(let i=0;i<C*Rw;i++){const x=8+(i%C)*cw,y=T+((i/C)|0)*ch;let f,o=1;if(wall[i]){f="#0b1530";}else if(dist[i]<0){f="#3a5394";o=.35}else{f=mix(dist[i]/md);o=.55}if(path.has(i)){f="#ff9e7a";o=1}
  s+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(cw-1).toFixed(1)}" height="${(ch-1).toFixed(1)}" fill="${f}" fill-opacity="${o}"/>`}
 svg.innerHTML=s;
 const ym=Math.max(...lvl)*1.1;
 chart(c.svg(1),{L:40,xr:[0,lvl.length],yr:[0,ym],bars:lvl.map((y,i)=>({a:i,b:i+1,y,c:i===dist[end]?"#ff9e7a":"#9cc9c4"})),xt:ticks(0,lvl.length,4),yt:ticks(0,ym,3),xlab:"distance from the start",title:"Cells reached at each distance (the BFS frontier)"});
 const reached=dist.filter(d=>d>=0).length;
 c.stats(stat("Shortest path",ok?dist[end]+" steps":"no path","to the bottom-right corner",1)+stat("Fewest possible",(C-1)+(Rw-1)+" steps","with no walls")+stat("Cells reached",reached+" of "+wall.filter(w=>!w).length,"open cells")+stat("Widest frontier",Math.max(...lvl)+" cells","the queue's peak size"));
 c.note("BFS reaches every cell at distance 1, then 2, then 3, so the first time it touches the corner is along a shortest path. Past about 40% walls the open cells usually stop connecting, a sharp change known as percolation.");
},st)}};

SIMS.ds_dp={html:()=>panel(slider("ds_d_k","Most round trips allowed",1,60,1,5)+slider("ds_d_f","Fee per round trip",0,3,0.1,0)+redraw),
init(root){const st={seed:13};return wire(root,c=>{
 const K=c.get("ds_d_k"),fee=c.get("ds_d_f");c.set("ds_d_k",K);c.set("ds_d_f",f1(fee,1));
 const g=gauss(rngF(st.seed*353)),N=120,P=[100];for(let t=1;t<N;t++)P.push(P[t-1]+g());
 const NEG=-1e18,solve=(k,keep)=>{const F=[],Hd=[];let f=new Array(k+1).fill(NEG),h=new Array(k+1).fill(NEG);f[0]=0;
  for(let t=0;t<N;t++){const nf=f.slice(),nh=h.slice();for(let j=1;j<=k;j++){if(h[j]>NEG/2&&h[j]+P[t]-fee>nf[j])nf[j]=h[j]+P[t]-fee;if(f[j-1]>NEG/2&&f[j-1]-P[t]>nh[j])nh[j]=f[j-1]-P[t]}
   if(keep){F.push(nf);Hd.push(nh)}f=nf;h=nh}
  let bj=0;for(let j=0;j<=k;j++)if(f[j]>f[bj])bj=j;return{best:f[bj],bj,F,Hd}};
 const r=solve(K,true),buys=[],sells=[];let t=N-1,j=r.bj,hold=false;
 const getF=(t,j)=>t<0?(j===0?0:NEG):r.F[t][j],getH=(t,j)=>t<0?NEG:r.Hd[t][j];
 while(t>=0){if(!hold){if(j>0&&getF(t,j)!==getF(t-1,j)){sells.push(t);hold=true}t--;if(hold)continue}else{if(getH(t,j)!==getH(t-1,j)){buys.push(t);hold=false;j--}t--}}
 const pmin=Math.min(...P)-1,pmax=Math.max(...P)+1;
 chart(c.svg(0),{L:40,xr:[0,N-1],yr:[pmin,pmax],lines:[{p:P.map((v,i)=>[i,v]),c:"#ffffff",w:1.5}],dots:[...buys.map(i=>[i,P[i],"#9cc9c4",5,1]),...sells.map(i=>[i,P[i],"#ff9e7a",5,1])],xt:[0,30,60,90,119],yt:ticks(pmin,pmax,4),xlab:"day",title:"Hindsight-optimal trades: buy (teal), sell (coral)"});
 const curve=[];let ymax=0;for(let k=1;k<=60;k++){const b=solve(k,false).best;curve.push([k,b]);ymax=Math.max(ymax,b)}
 chart(c.svg(1),{L:40,xr:[1,60],yr:[0,ymax*1.1||1],lines:[{p:curve,c:"#f6c768",w:2}],dots:[[K,r.best,"#ff9e7a",5,1]],xt:[1,15,30,45,60],yt:ticks(0,ymax*1.1||1,4),xlab:"round trips allowed",title:"Best profit against the limit, at this fee"});
 let unl=0;for(let i=1;i<N;i++)unl+=Math.max(0,P[i]-P[i-1]);
 c.stats(stat("Best profit",f1(r.best,2),"per share",1)+stat("Round trips used",r.bj,"of "+K+" allowed")+stat("No limit, no fee",f1(unl,2),"sum of every rise")+stat("Share captured",pct(r.best/unl,0),"of the no-fee maximum")+stat("DP size",(N*(K+1)*2).toLocaleString("en"),"states: day × trades × holding"));
 c.note("Raising the limit helps less and less: the best extra trade each time is smaller than the last. A fee removes every swing smaller than itself, so the optimum trades far less, the turnover-versus-cost trade-off solved exactly.");
},st)}};

SIMS.ds_book={html:()=>panel(slider("ds_o_m","Share of events that are market orders",0,0.5,0.01,0.15)+slider("ds_o_c","Chance a resting order is cancelled within 20 events",0.05,0.6,0.01,0.25)+redraw),
init(root){const st={seed:17};return wire(root,c=>{
 const pm=c.get("ds_o_m"),pc=c.get("ds_o_c");c.set("ds_o_m",pct(pm,0));c.set("ds_o_c",pct(pc,0));
 const R=rngF(st.seed*719+Math.round(pm*100)*13+Math.round(pc*100)),bids=new Map(),asks=new Map(),live=new Map();let id=0;
 const bestB=()=>{let b=-Infinity;for(const [p,q] of bids)if(q.length&&p>b)b=p;return b},bestA=()=>{let a=Infinity;for(const [p,q] of asks)if(q.length&&p<a)a=p;return a};
 const add=(side,p,q)=>{const m=side==="b"?bids:asks;if(!m.has(p))m.set(p,[]);const o={id:++id,q,side,p};m.get(p).push(o);live.set(o.id,o)};
 const trades=[];let vol=0;
 const take=(side,qty,lim)=>{const m=side==="b"?asks:bids;while(qty>0){const p=side==="b"?bestA():bestB();if(!isFinite(p))break;if(lim!==undefined&&(side==="b"?p>lim:p<lim))break;const qu=m.get(p);const o=qu[0];const f=Math.min(qty,o.q);o.q-=f;qty-=f;vol+=f;trades.push(p);if(o.q===0){qu.shift();live.delete(o.id)}if(!qu.length)m.delete(p)}return qty};
 for(let i=1;i<=6;i++){add("b",1000-i,2+Math.floor(R()*4));add("a",1000+i,2+Math.floor(R()*4))}
 const E=3000,spr=[],tp=[];let last=1000;
 for(let e=0;e<E;e++){const u=R(),b=bestB(),a=bestA(),mid=isFinite(b)&&isFinite(a)?(a+b)/2:last;
  for(const o of [...live.values()])if(R()<pc/20){const m=o.side==="b"?bids:asks;const qu=m.get(o.p);qu.splice(qu.indexOf(o),1);if(!qu.length)m.delete(o.p);live.delete(o.id)}
  if(u<pm){take(R()<0.5?"b":"s",1+Math.floor(R()*4))}
  else{const side=R()<0.5?"b":"a",off=Math.floor(-Math.log(1-R())*3),q=1+Math.floor(R()*5);
   if(side==="b"){const p=Math.round(mid-0.5)-off;const left=take("b",q,p);if(left>0)add("b",p,left)}else{const p=Math.round(mid+0.5)+off;const left=take("s",q,p);if(left>0)add("a",p,left)}}
  if(trades.length)last=trades[trades.length-1];const b2=bestB(),a2=bestA();if(isFinite(b2)&&isFinite(a2))spr.push(a2-b2);tp.push([e,last])}
 const b=bestB(),a=bestA(),ref=isFinite(b)&&isFinite(a)?(a+b)/2:last,bars=[];let ymax=1,near=0;
 for(const [p,q] of bids){const s=q.reduce((x,o)=>x+o.q,0);if(Math.abs(p-ref)<=15){bars.push({a:p-ref-0.4,b:p-ref+0.4,y:s,c:"#9cc9c4"});ymax=Math.max(ymax,s)}if(Math.abs(p-ref)<=5)near+=s}
 for(const [p,q] of asks){const s=q.reduce((x,o)=>x+o.q,0);if(Math.abs(p-ref)<=15){bars.push({a:p-ref-0.4,b:p-ref+0.4,y:s,c:"#ff9e7a"});ymax=Math.max(ymax,s)}if(Math.abs(p-ref)<=5)near+=s}
 chart(c.svg(0),{L:36,xr:[-15.5,15.5],yr:[0,ymax*1.1],bars,marks:[{x:0,c:"#f6c768",t:"mid"}],xt:[-15,-10,-5,0,5,10,15],xf:t=>(t>0?"+":"")+t,yt:ticks(0,ymax*1.1,3),xlab:"ticks from the mid",title:"The book now: bids (teal), asks (coral)"});
 const pv=tp.map(q=>q[1]),lo=Math.min(...pv)-2,hi=Math.max(...pv)+2;
 chart(c.svg(1),{L:46,xr:[0,E],yr:[lo,hi],lines:[{p:tp.filter((q,i)=>i%5===0),c:"#f6c768",w:1.5}],xt:[0,1000,2000,3000],yt:ticks(lo,hi,4),xlab:"event",title:"Last traded price (ticks)"});
 c.stats(stat("Spread now",isFinite(a-b)?(a-b)+(a-b===1?" tick":" ticks"):"one side empty","",1)+stat("Average spread",spr.length?f1(mean(spr),2)+" ticks":"n/a","over 3,000 events")+stat("Shares traded",vol.toLocaleString("en"),trades.length.toLocaleString("en")+" fills")+stat("Depth within 5 ticks",near,"shares resting")+stat("Live orders",live.size,"in the id map"));
 c.note("More market orders eat the best prices, so the spread widens and the price moves more. Faster cancels leave a thinner book, with the same effect. Every fill takes the best price first and, at that price, the oldest order.");
},st)}};
