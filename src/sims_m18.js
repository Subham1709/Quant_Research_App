/* ---------- Module 18: alpha research capstone ---------- */
/* colours: amber #f6c768 main series, teal #9cc9c4 second, white #ffffff reference, coral #ff9e7a third */
function ar_sr(x){const m=mean(x),s=Math.sqrt(vari(x));return s>0?m/s:0}
function ar_emax(K){if(K<=1)return 0;const g=0.5772156649;return (1-g)*invPhi(1-1/K)+g*invPhi(1-1/(K*Math.E))}

/* Lesson ar1: survivorship bias */
SIMS.ar_surv={html:()=>panel(slider("ar_s_b","Delisted below this share of the starting price",5,50,1,20)+slider("ar_s_v","Highest monthly volatility",5,16,0.5,12)+redraw),
init(root){const st={seed:4};return wire(root,c=>{
 const bar=c.get("ar_s_b")/100,vmax=c.get("ar_s_v")/100;c.set("ar_s_b",Math.round(bar*100)+"%");c.set("ar_s_v",f1(vmax*100,1)+"%");
 const N=800,T=240,R=rngF(st.seed*911+Math.round(bar*100)*7+Math.round(vmax*1000)),g=gauss(R);
 const beta=new Float64Array(N),vol=new Float64Array(N);for(let i=0;i<N;i++){beta[i]=0.6+0.8*R();vol[i]=0.04+(vmax-0.04)*R()}
 const mk=new Float64Array(T);for(let t=0;t<T;t++)mk[t]=0.006+0.045*g();
 const r=new Float64Array(T*N),aliveStart=new Uint8Array(T*N),lp=new Float64Array(N),dead=new Uint8Array(N),lb=Math.log(bar);
 for(let t=0;t<T;t++)for(let i=0;i<N;i++){const k=t*N+i;aliveStart[k]=dead[i]?0:1;let x=beta[i]*mk[t]+vol[i]*g();if(x<-0.95)x=-0.95;
  if(!dead[i]){lp[i]+=Math.log(1+x);if(lp[i]<lb){dead[i]=1;x=-0.30}}r[k]=x}
 const surv=[];for(let i=0;i<N;i++)if(!dead[i])surv.push(i);
 const vs=Array.from(vol).sort((a,b)=>a-b),vlo=vs[Math.floor(N*0.3)],vhi=vs[Math.floor(N*0.7)];
 const full=[],sv=[],hlF=[],hlS=[];
 for(let t=0;t<T;t++){let a=0,na=0,b=0,nb=0,h1=0,n1=0,l1=0,m1=0,h2=0,n2=0,l2=0,m2=0;
  for(let i=0;i<N;i++){const k=t*N+i;if(aliveStart[k]){a+=r[k];na++;if(vol[i]>=vhi){h1+=r[k];n1++}else if(vol[i]<=vlo){l1+=r[k];m1++}}
   if(!dead[i]){b+=r[k];nb++;if(vol[i]>=vhi){h2+=r[k];n2++}else if(vol[i]<=vlo){l2+=r[k];m2++}}}
  full.push(na?a/na:0);sv.push(nb?b/nb:0);hlF.push((n1?h1/n1:0)-(m1?l1/m1:0));hlS.push((n2?h2/n2:0)-(m2?l2/m2:0))}
 const cum=x=>{let v=0;return x.map((y,t)=>[t/12,(v+=Math.log(1+y))])},csum=x=>{let v=0;return x.map((y,t)=>[t/12,(v+=y)])};
 const cF=cum(full),cS=cum(sv),y0=Math.min(0,...cF.map(p=>p[1])),y1=Math.max(...cS.map(p=>p[1]),...cF.map(p=>p[1]))*1.1;
 chart(c.svg(0),{L:40,xr:[0,20],yr:[y0,y1],lines:[{p:cF,c:"#ffffff",w:2},{p:cS,c:"#f6c768",w:2.5}],xt:[0,5,10,15,20],yt:ticks(y0,y1,4),yf:t=>"×"+f1(Math.exp(t),1),xlab:"years",title:"Equal weight: full history (white), survivors (amber)"});
 const hF=csum(hlF),hS=csum(hlS),z0=Math.min(...hF.map(p=>p[1]),...hS.map(p=>p[1]),0),z1=Math.max(...hF.map(p=>p[1]),...hS.map(p=>p[1]),0.05)*1.1;
 chart(c.svg(1),{L:40,xr:[0,20],yr:[z0,z1],lines:[{p:[[0,0],[20,0]],c:"#ffffff",w:1,dash:1},{p:hF,c:"#9cc9c4",w:2},{p:hS,c:"#ff9e7a",w:2.5}],xt:[0,5,10,15,20],yt:ticks(z0,z1,4),yf:t=>pct(t,0),xlab:"years",title:"High minus low volatility: full (teal), survivors (coral)"});
 const ann=x=>12*mean(x),tt=x=>mean(x)/Math.sqrt(vari(x))*Math.sqrt(x.length);
 c.stats(stat("Alive at the end",surv.length+" of "+N,pct(1-surv.length/N,0)+" delisted",1)+stat("Equal weight, full",pct(ann(full),2),"a year")+stat("Equal weight, survivors",pct(ann(sv),2),"bias "+pct(ann(sv)-ann(full),2)+" a year")+stat("Vol spread, full",pct(ann(hlF),2),"t = "+f1(tt(hlF),2))+stat("Vol spread, survivors",pct(ann(hlS),2),"t = "+f1(tt(hlS),2)));
 c.note("No stock has any alpha: each earns its beta times the market. Raise the barrier or the volatility spread and more volatile names die, so the survivors' volatile stocks look like winners. A delisted stock books −30% in the month it dies.");
},st)}};

/* Lesson ar2: IC, decay and the fundamental law */
SIMS.ar_ic={html:()=>panel(slider("ar_i_ic","True IC",0.005,0.08,0.005,0.03)+slider("ar_i_rho","Signal autocorrelation per week ρ",0,0.98,0.01,0.8)+slider("ar_i_n","Number of stocks N",50,1000,50,500)+redraw),
init(root){const st={seed:6};return wire(root,c=>{
 const ic=c.get("ar_i_ic"),rho=c.get("ar_i_rho"),N=c.get("ar_i_n");c.set("ar_i_ic",f1(ic,3));c.set("ar_i_rho",f1(rho,2));c.set("ar_i_n",N);
 const T=260,H=10,g=gauss(rngF(st.seed*313+Math.round(ic*1000)*11+Math.round(rho*100)*7+N)),q=Math.sqrt(1-rho*rho),e=Math.sqrt(1-ic*ic);
 const z=new Float64Array((T+H)*N),r=new Float64Array((T+H)*N);for(let i=0;i<N;i++)z[i]=g();
 for(let t=0;t<T+H;t++)for(let i=0;i<N;i++){const k=t*N+i;if(t>0)z[k]=rho*z[k-N]+q*g();r[k]=ic*z[k]+e*g()}
 const corr=(a0,b0)=>{let sa=0,sb=0,saa=0,sbb=0,sab=0;for(let i=0;i<N;i++){const a=z[a0+i],b=r[b0+i];sa+=a;sb+=b;saa+=a*a;sbb+=b*b;sab+=a*b}const ca=saa-sa*sa/N,cb=sbb-sb*sb/N;return (sab-sa*sb/N)/Math.sqrt(ca*cb)};
 const ics=[],pnl=[];let to=0;for(let t=0;t<T;t++){ics.push(corr(t*N,t*N));let s=0,ab=0,ab2=0,d=0;for(let i=0;i<N;i++){ab+=Math.abs(z[t*N+i]);if(t>0)ab2+=Math.abs(z[(t-1)*N+i])}
  for(let i=0;i<N;i++){s+=z[t*N+i]/ab*r[t*N+i];if(t>0)d+=Math.abs(z[t*N+i]/ab-z[(t-1)*N+i]/ab2)}pnl.push(s);to+=d}
 to/=T-1;const lag=[];for(let h=0;h<=H;h++){let s=0;for(let t=0;t<T;t++)s+=corr(t*N,(t+h)*N);lag.push([h,s/T])}
 let run=0;const ser=ics.map((v,t)=>[t/52,v]),rm=ics.map((v,t)=>[t/52,(run+=v)/(t+1)]),ya=Math.max(0.2,...ics.map(Math.abs))*1.05;
 chart(c.svg(0),{L:40,xr:[0,5],yr:[-ya,ya],lines:[{p:[[0,0],[5,0]],c:"#ffffff",w:1,dash:1},{p:ser,c:"#f6c768",w:1},{p:rm,c:"#ffffff",w:2.5}],xt:[0,1,2,3,4,5],yt:ticks(-ya,ya,4),yf:t=>f1(t,2),xlab:"years",title:"Weekly IC (amber) and its running mean (white)"});
 const th=[];for(let h=0;h<=H;h+=0.25)th.push([h,ic*Math.pow(rho,h)]);const y1=Math.max(ic,...lag.map(p=>p[1]))*1.3,y0=Math.min(0,...lag.map(p=>p[1]))*1.2;
 chart(c.svg(1),{L:44,xr:[0,H],yr:[y0,y1],lines:[{p:th,c:"#9cc9c4",w:2.5}],dots:lag.map(p=>[p[0],p[1],"#ff9e7a",4,1]),xt:[0,2,4,6,8,10],yt:ticks(y0,y1,4),yf:t=>f1(t,3),xlab:"lag in weeks",title:"IC by horizon: measured (coral), IC × ρ^h (teal)"});
 const m=mean(ics),sd=Math.sqrt(vari(ics)),ir=ar_sr(pnl)*Math.sqrt(52),hl=rho>0?Math.log(0.5)/Math.log(rho):0;
 c.stats(stat("Mean IC",f1(m,4),"t = "+f1(m/sd*Math.sqrt(T),1),1)+stat("IC standard deviation",f1(sd,4),"1/√N = "+f1(1/Math.sqrt(N),4))+stat("Annual IR",f1(ir,2),"law: IC√(52N) = "+f1(ic*Math.sqrt(52*N),2))+stat("Half-life",rho>0?f1(hl,1)+" weeks":"under 1 week","ln ½ ÷ ln ρ")+stat("Weekly turnover",pct(to,0),"√(2(1 − ρ)) = "+pct(Math.sqrt(2*(1-rho)),0)));
 c.note("Five years of weekly data, scores following an AR(1) across time and returns with unit volatility. Cut N to 50 and the IR falls by √10 for the same IC; raise ρ and turnover falls while the IC lasts longer. The IR here is before costs.");
},st)}};

/* Lesson ar3: costs and smoothing */
SIMS.ar_cost={html:()=>panel(slider("ar_c_c","Cost per dollar traded (bp)",0,20,0.5,8)+slider("ar_c_h","Smoothing half-life (days)",0,20,1,0)+slider("ar_c_r","Signal autocorrelation per day ρ",0.5,0.98,0.01,0.85)+redraw),
init(root){const st={seed:9};return wire(root,c=>{
 const cost=c.get("ar_c_c")/1e4,hl=c.get("ar_c_h"),rho=c.get("ar_c_r");c.set("ar_c_c",f1(cost*1e4,1));c.set("ar_c_h",hl?hl+" days":"none");c.set("ar_c_r",f1(rho,2));
 const N=200,T=750,ic=0.03,key=st.seed+"|"+rho;
 if(st.key!==key){const g=gauss(rngF(st.seed*577+Math.round(rho*100))),q=Math.sqrt(1-rho*rho),e=Math.sqrt(1-ic*ic);st.S=new Float64Array(T*N);st.R=new Float64Array(T*N);
  for(let i=0;i<N;i++)st.S[i]=g();for(let t=0;t<T;t++)for(let i=0;i<N;i++){const k=t*N+i;if(t>0)st.S[k]=rho*st.S[k-N]+q*g();st.R[k]=0.02*(ic*st.S[k]+e*g())}st.key=key}
 const S=st.S,R=st.R;
 const run=h=>{const lam=h>0?Math.pow(0.5,1/h):0,sm=new Float64Array(N),w=new Float64Array(N),gr=[],nt=[];let tt=0;
  for(let t=0;t<T;t++){let ab=0;for(let i=0;i<N;i++){sm[i]=lam*sm[i]+(1-lam)*S[t*N+i];ab+=Math.abs(sm[i])}let p=0,d=0;
   for(let i=0;i<N;i++){const nw=sm[i]/ab;d+=Math.abs(nw-w[i]);w[i]=nw;p+=nw*R[t*N+i]}if(t>=20){gr.push(p);nt.push(p-d*cost);tt+=d}}
  return{gr,nt,to:tt/(T-20)}};
 const cur=run(hl);let a=0,b=0;const cg=cur.gr.map((x,t)=>[t/252,(a+=x)]),cn=cur.nt.map((x,t)=>[t/252,(b+=x)]);
 const y0=Math.min(0,...cn.map(p=>p[1])),y1=Math.max(0.02,...cg.map(p=>p[1]))*1.1,xm=cg.length/252;
 chart(c.svg(0),{L:44,xr:[0,xm],yr:[y0,y1],lines:[{p:[[0,0],[xm,0]],c:"#ffffff",w:1,dash:1},{p:cg,c:"#ffffff",w:2},{p:cn,c:"#f6c768",w:2.5}],xt:ticks(0,xm,3),yt:ticks(y0,y1,4),yf:t=>pct(t,0),xlab:"years",title:"Cumulative return: gross (white), net (amber)"});
 const grid=[0,1,2,3,5,8,12,20].map(h=>[h,ar_sr(run(h).nt)*Math.sqrt(252)]),z0=Math.min(0,...grid.map(p=>p[1]))*1.1,z1=Math.max(0.5,...grid.map(p=>p[1]))*1.15;
 const best=grid.reduce((m,p)=>p[1]>m[1]?p:m,grid[0]);
 chart(c.svg(1),{L:36,xr:[0,20],yr:[z0,z1],lines:[{p:[[0,0],[20,0]],c:"#ffffff",w:1,dash:1},{p:grid,c:"#ff9e7a",w:2.5}],dots:grid.map(p=>[p[0],p[1],"#ff9e7a",3.5,1]),marks:[{x:hl,c:"#9cc9c4",t:"you",end:1}],xt:[0,5,10,15,20],yt:ticks(z0,z1,4),yf:t=>f1(t,1),xlab:"smoothing half-life (days)",title:"Net Sharpe ratio at your cost"});
 const gs=ar_sr(cur.gr)*Math.sqrt(252),ns=ar_sr(cur.nt)*Math.sqrt(252),be=mean(cur.gr)/cur.to;
 c.stats(stat("Net Sharpe",f1(ns,2),"gross "+f1(gs,2),1)+stat("Daily turnover",pct(cur.to,0),"of the gross book")+stat("Break-even cost",f1(be*1e4,1)+" bp","gross return ÷ turnover")+stat("Net return",pct(252*mean(cur.nt),1),"a year, gross "+pct(252*mean(cur.gr),1))+stat("Best half-life here",best[0]?best[0]+" days":"none","net Sharpe "+f1(best[1],2)));
 c.note("200 stocks, three years, a daily signal with IC 0.03 and 2% daily stock volatility. Push the cost up and watch the best half-life move right: a slower signal keeps less IC but trades much less. At zero cost, smoothing only hurts.");
},st)}};

/* Lesson ar4: luck from many trials and the deflated Sharpe ratio */
SIMS.ar_dsr={html:()=>panel(slider("ar_d_k","Number of strategies tried K (log scale)",0,4,0.1,2.3)+slider("ar_d_y","Years of daily data",1,20,1,5)+slider("ar_d_s","Your strategy's annual Sharpe",0,3,0.05,1.2)+redraw),
init(root){const st={seed:2};return wire(root,c=>{
 const K=Math.max(1,Math.round(Math.pow(10,c.get("ar_d_k")))),Y=c.get("ar_d_y"),you=c.get("ar_d_s");c.set("ar_d_k",K.toLocaleString("en-IN"));c.set("ar_d_y",Y);c.set("ar_d_s",f1(you,2));
 const sd=1/Math.sqrt(Y),g=gauss(rngF(st.seed*733+K*3+Y*17)),v=new Float64Array(K);let mx=-1e9;for(let k=0;k<K;k++){v[k]=sd*g();if(v[k]>mx)mx=v[k]}
 const em=sd*ar_emax(K),lo=Math.min(-3*sd,...[you]),hi=Math.max(3*sd,mx,you,em)*1.1,bars=histBars(Array.from(v),lo,hi,40);
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,Math.max(...bars.map(b=>b.y))*1.25],bars:bars.map(b=>({...b,c:"#f6c768"})),marks:[{x:mx,c:"#ff9e7a",t:"luckiest",end:1},{x:em,c:"#ffffff",t:"E[max]",end:1,dy:16},{x:you,c:"#9cc9c4",t:"yours",end:1,dy:32}],xt:ticks(lo,hi,4),xf:t=>f1(t,1),xlab:"annual Sharpe ratio",title:K.toLocaleString("en-IN")+" noise strategies over "+Y+(Y>1?" years":" year")});
 const ks=[];for(let e=0;e<=4.001;e+=0.1)ks.push([e,sd*ar_emax(Math.round(Math.pow(10,e)))]);const y1=Math.max(you,...ks.map(p=>p[1]))*1.15;
 chart(c.svg(1),{L:36,xr:[0,4],yr:[0,y1],lines:[{p:ks,c:"#f6c768",w:2.5},{p:[[0,you],[4,you]],c:"#ffffff",w:1.5,dash:1}],marks:[{x:Math.log10(K),c:"#9cc9c4",t:"K",end:1}],xt:[0,1,2,3,4],xf:t=>Math.pow(10,t).toLocaleString("en-IN"),yt:ticks(0,y1,4),yf:t=>f1(t,1),xlab:"strategies tried (log scale)",title:"Best Sharpe from luck alone (amber), yours (white)"});
 const psr0=Phi(you*Math.sqrt(Y)),dsr=Phi((you-em)*Math.sqrt(Y));let kb=1;while(kb<1e7&&sd*ar_emax(kb)<you)kb=Math.ceil(kb*1.2);
 c.stats(stat("Deflated Sharpe ratio",f1(dsr,3),"P(yours beats the best of K by luck)",1)+stat("PSR against zero",f1(psr0,3),"as if you tried one")+stat("Expected best of K",f1(em,2),"luckiest here "+f1(mx,2))+stat("Trials until luck matches you",kb>=1e7?"over 10 million":"about "+kb.toLocaleString("en-IN"),"for "+Y+(Y>1?" years":" year"))+stat("Sharpe standard error",f1(sd,2),"≈ 1 ÷ √years"));
 c.note("Each noise strategy's measured Sharpe is drawn with standard error about 1/√years, assuming normal returns. The deflated Sharpe ratio here uses that error and the expected maximum of K trials; with skew and fat tails it is lower still.");
},st)}};

/* Lesson ar5: a CUSUM kill switch */
SIMS.ar_kill={html:()=>panel(slider("ar_k_s","Annual Sharpe while it works",0.5,3,0.1,1.5)+slider("ar_k_h","Alarm threshold h",2,60,1,30)+redraw),
init(root){const st={seed:7};return wire(root,c=>{
 const SR=c.get("ar_k_s"),h=c.get("ar_k_h");c.set("ar_k_s",f1(SR,1));c.set("ar_k_h",h);
 const T=1500,die=500,mu=SR/Math.sqrt(252),k=mu/2,R=rngF(st.seed*389+Math.round(SR*10)*13),g=gauss(R);
 const path=d=>{const x=new Float64Array(T);for(let t=0;t<T;t++)x[t]=g()+((t<die||!d)?mu:0);return x};
 const cus=(x,from,keep)=>{let S=0;const p=keep?[]:null;for(let t=from;t<T;t++){S=Math.max(0,S+(mu-x[t])-k);if(keep)p.push([t,S]);else if(S>h)return t-from}return keep?p:null};
 const x=path(true),sp=cus(x,0,true);let alarm=null;for(const q of sp)if(q[1]>h){alarm=q[0];break}
 let v=0;const eq=Array.from(x,(y,t)=>[t,(v+=y*0.01)]),e0=Math.min(...eq.map(p=>p[1]),0),e1=Math.max(...eq.map(p=>p[1]),0.05)*1.1;
 const mk=[{x:die,c:"#9cc9c4",t:"dies",end:1}];if(alarm!==null)mk.push({x:alarm,c:"#ff9e7a",t:"alarm",end:1,dy:16});
 chart(c.svg(0),{L:44,xr:[0,T],yr:[e0,e1],lines:[{p:eq,c:"#ffffff",w:2}],marks:mk,xt:[0,500,1000,1500],yt:ticks(e0,e1,4),yf:t=>pct(t,0),xlab:"trading days",title:"Cumulative P&L at 1% daily volatility"});
 const s1=Math.max(h*1.3,...sp.map(p=>p[1]))*1.05;
 chart(c.svg(1),{L:36,xr:[0,T],yr:[0,s1],lines:[{p:sp,c:"#f6c768",w:2},{p:[[0,h],[T,h]],c:"#ff9e7a",w:1.5,dash:1}],marks:[{x:die,c:"#9cc9c4",t:"dies",end:1}],xt:[0,500,1000,1500],yt:ticks(0,s1,4),yf:t=>Math.round(t)+"",xlab:"trading days",title:"CUSUM statistic (amber), threshold (coral)"});
 let fa=0;const dl=[];for(let n=0;n<200;n++){if(cus(path(false),0,false)!==null)fa++;const y=path(true),d0=cus(y,0,false);if(d0===null||d0>=die){const d=cus(y,die,false);if(d!==null)dl.push(d)}}
 dl.sort((a,b)=>a-b);const med=dl.length?dl[Math.floor(dl.length/2)]:null;
 c.stats(stat("False alarms, healthy",pct(fa/200,0),"in six years",1)+stat("Caught after death",pct(dl.length/200,0),"within the remaining 1,000 days")+stat("Median delay",med===null?"never":med+" days","after it dies")+stat("Daily Sharpe",f1(mu,3),"k = "+f1(k,3))+stat("This history",alarm===null?"no alarm":(alarm<die?"false alarm on day "+alarm:"alarm "+(alarm-die)+" days after death"),""));
 c.note("P&L is standardised by its backtest mean and volatility. A low threshold catches the death fast but also fires on healthy histories; a high one rarely cries wolf and reacts late. A higher Sharpe makes both better, because each day says more.");
},st)}};
