/* m19 puzzles, mental maths and trading games */
SIMS.pz_fermi={html:()=>panel(slider("pz_f_e","Each factor's 68% range (×/÷)",1.2,4,0.1,2)+slider("pz_f_k","Number of factors",1,8,1,5)+seg("cor","Errors",[["ind","Independent"],["cor","All the same way"]],"ind")+redraw),
init(root){const st={seed:3,cor:"ind"};return wire(root,c=>{
 const e=c.get("pz_f_e"),K=c.get("pz_f_k"),cor=c.seg.cor==="cor";c.set("pz_f_e",f1(e,1));c.set("pz_f_k",K);
 const s=Math.log(e),g=gauss(rngF(st.seed*911+K*7+Math.round(e*10))),N=4000,v=[];
 for(let n=0;n<N;n++){let L=0;if(cor){const z=g();L=K*s*z}else for(let k=0;k<K;k++)L+=s*g();v.push(L/Math.LN10)}
 const sd=cor?K*s:Math.sqrt(K)*s,lim=Math.max(1.2,Math.ceil(3*sd/Math.LN10*2)/2),hb=histBars(v,-lim,lim,40,true);
 const ymax=Math.max(...hb.map(b=>b.y))*1.1;
 chart(c.svg(0),{L:40,xr:[-lim,lim],yr:[0,ymax],bars:hb.map(b=>({...b,c:"#f6c768"})),marks:[{x:0,c:"#9cc9c4",t:"truth"}],xt:ticks(-lim,lim,4),xf:t=>(t>=0?"×":"÷")+fmt(10**Math.abs(t)),yt:[],xlab:"answer ÷ truth (log scale)",title:"4,000 estimates"});
 const q=a=>{const b=[...v].sort((x,y)=>x-y);return b[Math.floor(a*b.length)]};
 const w1=q(0.84)-q(0.16);const pts=[];for(let k=1;k<=8;k++)pts.push([k,Math.exp(cor?k*s:Math.sqrt(k)*s)]);
 const ym=Math.min(Math.max(...pts.map(p=>p[1]))*1.1,1e4);
 chart(c.svg(1),{L:50,xr:[1,8],yr:[1,ym],lines:[{p:pts,c:"#9cc9c4",w:2}],dots:[[K,Math.exp(sd),"#ff9e7a",5,1]],xt:[1,2,4,6,8],yt:ticks(1,ym,4),yf:t=>"×"+fmt(t),xlab:"number of factors",title:"68% range of the answer"});
 c.stats(stat("68% range",`×/÷ ${f1(Math.exp(sd),1)}`,"theory",1)+stat("Simulated",`×/÷ ${f1(10**(w1/2),1)}`,"half the 16 to 84% spread")+stat("Within ×/÷ 10",pct(v.filter(x=>Math.abs(x)<1).length/N,0),"of the estimates")+stat("Log error sd",f1(sd,2),cor?"K × s":"√K × s"));
 c.note("Independent errors partly cancel, so the range grows like the square root of the number of factors. If every guess leans the same way, it grows in proportion, and a Fermi estimate stops being useful.");
},st)}};

SIMS.pz_stop={html:()=>panel(slider("pz_s_n","Number of candidates",3,200,1,50)+slider("pz_s_x","Share rejected before accepting",0,0.95,0.01,0.37)+redraw),
init(root){const st={seed:5};return wire(root,c=>{
 const n=c.get("pz_s_n"),x=c.get("pz_s_x"),k=Math.floor(x*n);c.set("pz_s_n",n);c.set("pz_s_x",pct(x,0)+" ("+k+")");
 const P=k=>{if(k===0)return 1/n;let s=0;for(let j=k+1;j<=n;j++)s+=1/(j-1);return k/n*s};
 const pts=[];let best=0,bk=0;for(let kk=0;kk<n;kk++){const p=P(kk);pts.push([kk/n,p]);if(p>best){best=p;bk=kk}}
 const R=rngF(st.seed*733+n*17+k),T=2000;let win=0,rank=0,none=0;
 for(let t=0;t<T;t++){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  let m=-1;for(let i=0;i<k;i++)m=Math.max(m,a[i]);let pick=-1;for(let i=k;i<n;i++)if(a[i]>m){pick=a[i];break}
  if(pick<0){pick=a[n-1];none++}if(pick===n-1)win++;rank+=n-pick}
 chart(c.svg(0),{L:40,xr:[0,1],yr:[0,0.5],lines:[{p:pts,c:"#9cc9c4",w:2},{p:[[0,1/Math.E],[1,1/Math.E]],c:"#ffffff",w:1,dash:1}],dots:[[k/n,P(k),"#ff9e7a",5,1]],marks:[{x:1/Math.E,c:"#f6c768",t:"1/e"}],xt:[0,0.25,0.5,0.75,1],xf:t=>pct(t,0),yt:[0,0.1,0.2,0.3,0.4,0.5],yf:t=>pct(t,0),xlab:"share rejected first",title:"Chance of picking the very best"});
 const ranks=[];const R2=rngF(st.seed*91+n+k);for(let t=0;t<600;t++){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(R2()*(i+1));[a[i],a[j]]=[a[j],a[i]]}let m=-1;for(let i=0;i<k;i++)m=Math.max(m,a[i]);let pick=a[n-1];for(let i=k;i<n;i++)if(a[i]>m){pick=a[i];break}ranks.push(n-pick)}
 const top=Math.min(n,20),hb=histBars(ranks,0.5,top+0.5,top,false);
 chart(c.svg(1),{L:40,xr:[0.5,top+0.5],yr:[0,Math.max(...hb.map(b=>b.y))*1.1||1],bars:hb.map((b,i)=>({...b,c:i===0?"#f6c768":"#9cc9c4"})),xt:ticks(1,top,4),yt:[],xlab:"rank of the person you pick (1 = best)",title:"600 runs of your rule"});
 c.stats(stat("P(best), simulated",pct(win/T,1),"2,000 runs",1)+stat("P(best), exact",pct(P(k),1),"for this rule")+stat("Best rule",`reject ${bk}`,pct(best,1)+" success")+stat("Forced to take the last",pct(none/T,0),"nobody beat the early ones")+stat("Average rank",f1(rank/T,1),"of the person picked"));
 c.note("Reject too few and you settle early for someone mediocre; reject too many and the best has probably gone by. The peak sits near 37% for any large n, and the success rate there is about 37% too.");
},st)}};

SIMS.pz_kelly={html:()=>panel(slider("pz_k_p","Win probability",0.5,0.8,0.01,0.6)+slider("pz_k_b","Payout per 1 staked",0.5,3,0.1,1)+slider("pz_k_f","Fraction of wealth bet",0,1,0.01,0.2)+redraw),
init(root){const st={seed:9};return wire(root,c=>{
 const p=c.get("pz_k_p"),b=c.get("pz_k_b"),f=Math.min(c.get("pz_k_f"),0.999);c.set("pz_k_p",pct(p,0));c.set("pz_k_b",f1(b,1)+" to 1");c.set("pz_k_f",pct(f,0));
 const fs=Math.max(0,p-(1-p)/b),g=x=>p*Math.log(1+b*x)+(1-p)*Math.log(1-x);
 const R=rngF(st.seed*577+Math.round(p*100)*7+Math.round(b*10)),T=300,M=20,lines=[],fin=[];let lo=0,hi=0;
 for(let m=0;m<M;m++){let L=0;const pts=[[0,0]];for(let t=1;t<=T;t++){L+=R()<p?Math.log10(1+b*f):Math.log10(1-f);if(t%3===0)pts.push([t,L])}fin.push(L);lo=Math.min(lo,...pts.map(q=>q[1]));hi=Math.max(hi,...pts.map(q=>q[1]));lines.push({p:pts,c:"#ffffff",w:1,o:.35})}
 const med=[...fin].sort((x,y)=>x-y)[M>>1];lines.push({p:[[0,0],[T,T*g(f)/Math.LN10]],c:"#f6c768",w:2.5});
 lo=Math.max(lo,-12);hi=Math.max(hi,0.5);
 chart(c.svg(0),{L:44,xr:[0,T],yr:[lo,hi],lines,xt:[0,100,200,300],yt:ticks(lo,hi,4),yf:t=>"10^"+fmt(t),xlab:"bets",title:"Wealth of 20 gamblers (amber: typical growth)"});
 const gp=[];let gmin=0,gmax=0;for(let i=0;i<=100;i++){const x=Math.min(i/100,0.995),y=g(x);gp.push([x,y]);gmax=Math.max(gmax,y)}gmin=-Math.max(gmax,0.01)*1.5;
 const mk=[{x:fs,c:"#9cc9c4",t:"Kelly"}];
 chart(c.svg(1),{L:50,xr:[0,1],yr:[gmin,Math.max(gmax*1.2,0.01)],lines:[{p:gp,c:"#9cc9c4",w:2},{p:[[0,0],[1,0]],c:"#ffffff",w:1,o:.5}],dots:[[f,g(f),"#ff9e7a",5,1]],marks:mk,xt:[0,0.25,0.5,0.75,1],xf:t=>pct(t,0),yt:ticks(gmin,gmax*1.2,4),yf:t=>f1(t,3),xlab:"fraction bet",title:"Growth per bet"});
 c.stats(stat("Kelly fraction",pct(fs,1),"p − q/b",1)+stat("Your growth per bet",f1(g(f),4),f<=fs+1e-9?"under-betting side":"over-betting side")+stat("Share of Kelly growth",g(fs)>0?pct(g(f)/g(fs),0):"no edge","")+stat("Median after 300",fmt(10**med)+"×","of starting wealth")+stat("Lost money",pct(fin.filter(x=>x<0).length/M,0),"of these 20"));
 c.note("Past twice the Kelly fraction the typical gambler shrinks even though every bet has positive expected value. The mean is propped up by a few lucky paths you will probably not be on.");
},st)}};

SIMS.pz_mm={html:()=>panel(slider("pz_m_mu","Share of informed traders",0.05,0.8,0.01,0.3)+slider("pz_m_pi","Dealer's starting belief that it is worth 100",0.1,0.9,0.05,0.5)+redraw),
init(root){const st={seed:4};return wire(root,c=>{
 const mu=c.get("pz_m_mu"),pi0=c.get("pz_m_pi");c.set("pz_m_mu",pct(mu,0));c.set("pz_m_pi",pct(pi0,0));
 const R=rngF(st.seed*311+Math.round(mu*100)*3+Math.round(pi0*20)),N=120,hb=mu+(1-mu)/2,lb=(1-mu)/2;
 const run=(keep)=>{let p=pi0;const A=[],B=[],M=[];let loss=0;for(let t=0;t<N;t++){const a=100*p*hb/(p*hb+(1-p)*lb),b=100*p*(1-hb)/(p*(1-hb)+(1-p)*(1-lb));
   const inf=R()<mu,buy=inf?true:R()<0.5;p=buy?a/100:b/100;if(inf)loss+=100-a;if(keep){A.push([t,a]);B.push([t,b]);M.push([t,100*p])}}return{A,B,M,p,loss}};
 const one=run(true);
 chart(c.svg(0),{L:40,xr:[0,N],yr:[0,100],lines:[{p:one.A,c:"#ff9e7a",w:2},{p:one.B,c:"#9cc9c4",w:2},{p:one.M,c:"#f6c768",w:2,dash:1},{p:[[0,100],[N,100]],c:"#ffffff",w:1,o:.5}],xt:[0,40,80,120],yt:[0,25,50,75,100],xlab:"trade number",title:"One market: ask, bid and price"});
 const sp=new Array(N).fill(0),px=new Array(N).fill(0),K=300;let half=0,hitN=0;
 for(let r=0;r<K;r++){let p=pi0,hit=-1;for(let t=0;t<N;t++){const a=100*p*hb/(p*hb+(1-p)*lb),b=100*p*(1-hb)/(p*(1-hb)+(1-p)*(1-lb));sp[t]+=(a-b)/K;const inf=R()<mu,buy=inf?true:R()<0.5;p=buy?a/100:b/100;px[t]+=100*p/K;if(hit<0&&a-b<5){hit=t}}if(hit>=0){half+=hit;hitN++}}
 const s0=sp[0];
 chart(c.svg(1),{L:40,xr:[0,N],yr:[0,Math.max(5,s0*1.1)],lines:[{p:sp.map((v,t)=>[t,v]),c:"#ff9e7a",w:2},{p:px.map((v,t)=>[t,v*Math.max(5,s0*1.1)/100]),c:"#f6c768",w:1.5,dash:1}],xt:[0,40,80,120],yt:ticks(0,Math.max(5,s0*1.1),4),xlab:"trade number",title:"Average spread (coral), price rescaled (amber)"});
 c.stats(stat("Opening spread",f1(s0,1),"100μ when the belief is 50%",1)+stat("Average spread at trade 40",f1(sp[39],1),"")+stat("Average price at trade 40",f1(px[39],1),"true value 100")+stat("Spread under 5",hitN?"after "+Math.round(half/hitN)+" trades":"not within 120",pct(hitN/K,0)+" of runs")+stat("This run's loss to informed",f1(one.loss,0),"paid for by the spread"));
 c.note("Every trade is evidence. With many informed traders the spread starts wide but the dealer learns fast; with few, the spread is narrow but prices take a long time to find the truth.");
},st)}};

SIMS.pz_walk={html:()=>panel(slider("pz_w_p","Chance of a step up",0.3,0.7,0.01,0.5)+slider("pz_w_i","Starting point",1,19,1,3)+slider("pz_w_n","Target",4,20,1,10)+redraw),
init(root){const st={seed:6};return wire(root,c=>{
 const p=c.get("pz_w_p"),N=c.get("pz_w_n"),i=Math.min(c.get("pz_w_i"),N-1),q=1-p;c.set("pz_w_p",pct(p,0));c.set("pz_w_i",i);c.set("pz_w_n",N);
 const h=Math.abs(p-0.5)<1e-9?i/N:(1-(q/p)**i)/(1-(q/p)**N);
 const dur=Math.abs(p-0.5)<1e-9?i*(N-i):(i/(q-p)-N/(q-p)*h);
 const R=rngF(st.seed*733+Math.round(p*100)*29+i*7+N),K=3000,lines=[];let win=0,len=0,Tm=0;
 for(let r=0;r<K;r++){let x=i,t=0;const pts=r<25?[[0,i]]:null;while(x>0&&x<N&&t<20000){x+=R()<p?1:-1;t++;if(pts)pts.push([t,x])}if(x>=N)win++;len+=t;if(pts){lines.push({p:pts,c:x>=N?"#f6c768":"#9cc9c4",w:1.2,o:.6});Tm=Math.max(Tm,t)}}
 Tm=Math.min(Math.max(Tm,10),400);
 chart(c.svg(0),{L:34,xr:[0,Tm],yr:[0,N],lines:[...lines,{p:[[0,N],[Tm,N]],c:"#ff9e7a",w:1.5,dash:1}],xt:ticks(0,Tm,4),yt:ticks(0,N,4),xlab:"steps",title:"25 walks: amber reached the target, teal hit 0"});
 const hp=[];for(let s=0;s<=N;s++){hp.push([s,Math.abs(p-0.5)<1e-9?s/N:(1-(q/p)**s)/(1-(q/p)**N)])}
 chart(c.svg(1),{L:40,xr:[0,N],yr:[0,1],lines:[{p:hp,c:"#9cc9c4",w:2}],dots:[[i,h,"#ff9e7a",5,1]],xt:ticks(0,N,4),yt:[0,0.25,0.5,0.75,1],yf:t=>pct(t,0),xlab:"starting point",title:"Chance of reaching the target"});
 c.stats(stat("Win, formula",pct(h,1),Math.abs(p-0.5)<1e-9?"i / N":"(1 − (q/p)^i) / (1 − (q/p)^N)",1)+stat("Win, simulated",pct(win/K,1),"3,000 walks")+stat("Length, formula",f1(dur,1),"expected steps")+stat("Length, simulated",f1(len/K,1),"average steps")+stat("Cliff version",p>0.5?pct(q/p,1):"100%","chance of ever hitting 0 from 1 with no target"));
 c.note("A small edge per step compounds: at 55% up, starting at 3 with a target of 10, you win about 52% rather than 30%. That is the casino's view of a 49% game, seen from the other side.");
},st)}};

SIMS.pz_auction={html:()=>panel(slider("pz_a_n","Number of bidders",2,12,1,3)+slider("pz_a_k","Share of your value you bid",0.2,1,0.01,0.67)+redraw),
init(root){const st={seed:8};return wire(root,c=>{
 const n=c.get("pz_a_n"),k=c.get("pz_a_k"),beq=(n-1)/n;c.set("pz_a_n",n);c.set("pz_a_k",pct(k,0));
 const prof=x=>(1-x)*integ(x);
 function integ(x){/* E over v of v * P(rival max bid < x v) * v^0, with v uniform: profit = (1-x) E[v 1{beq*maxrival < x v}] */let s=0;const m=400;for(let j=0;j<m;j++){const v=(j+0.5)/m,w=Math.min(1,x*v/beq);s+=v*Math.pow(w,n-1)}return s/m}
 const pts=[];let best=0,bx=0;for(let j=2;j<=100;j++){const x=j/100,y=prof(x);pts.push([x,y]);if(y>best){best=y;bx=x}}
 const R=rngF(st.seed*571+n*13+Math.round(k*100)),T=20000;let pr=0,wins=0,rev1=0,rev2=0;
 for(let t=0;t<T;t++){const v=R();let m=0,m2=0;for(let j=0;j<n-1;j++){const u=R();if(u>m){m2=m;m=u}else if(u>m2)m2=u}if(k*v>beq*m){pr+=v-k*v;wins++}
  const top=Math.max(v,m),sec=v>m?m:Math.max(v,m2);rev1+=beq*top;rev2+=sec}
 const ym=Math.max(...pts.map(p=>p[1]))*1.2;
 chart(c.svg(0),{L:50,xr:[0,1],yr:[0,ym],lines:[{p:pts,c:"#9cc9c4",w:2}],dots:[[k,prof(k),"#ff9e7a",5,1]],marks:[{x:beq,c:"#f6c768",t:"(n−1)/n"}],xt:[0,0.25,0.5,0.75,1],xf:t=>pct(t,0),yt:ticks(0,ym,4),yf:t=>f1(t,3),xlab:"share of value bid",title:"Your expected profit"});
 const th=[];for(let m=2;m<=12;m++)th.push([m,(m-1)/(m+1)]);
 chart(c.svg(1),{L:44,xr:[2,12],yr:[0,1],lines:[{p:th,c:"#9cc9c4",w:2}],dots:[[n,rev1/T,"#f6c768",5,1],[n,rev2/T,"#ff9e7a",4,1]],xt:[2,4,6,8,10,12],yt:[0,0.25,0.5,0.75,1],xlab:"bidders",title:"Seller revenue: (n−1)/(n+1), first (amber) and second price (coral)"});
 c.stats(stat("Your profit, simulated",f1(pr/T,4),"per auction, 20,000 runs",1)+stat("Best shade",pct(bx,0),"equilibrium "+pct(beq,0))+stat("You win",pct(wins/T,0),"of auctions")+stat("First-price revenue",f1(rev1/T,3),"theory "+f1((n-1)/(n+1),3))+stat("Second-price revenue",f1(rev2/T,3),"same on average"));
 c.note("Bid your full value and you never make money in a first-price auction. Shade too much and you rarely win. The best shade is (n − 1)/n, and it rises with competition.");
},st)}};
