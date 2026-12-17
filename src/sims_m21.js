/* ---------- Module 21: economics for markets ---------- */
/* helpers, prefixed ec_ */
const ec_ns=(t,b0,b1,b2,tau)=>{const x=Math.max(t,1e-6)/tau,g=(1-Math.exp(-x))/x;return b0+b1*g+b2*(g-Math.exp(-x))};
function ec_mom(a){const n=a.length,m=a.reduce((s,x)=>s+x,0)/n;let s2=0,s3=0;for(const x of a){const d=x-m;s2+=d*d;s3+=d*d*d}const v=s2/n;return{m,sd:Math.sqrt(v),sk:v>0?(s3/n)/Math.pow(v,1.5):0}}
/* E[k-th smallest of n standard normals], by numerical integration */
function ec_order(k,n){let lc=0;for(let i=1;i<=n;i++)lc+=Math.log(i);for(let i=1;i<=k-1;i++)lc-=Math.log(i);for(let i=1;i<=n-k;i++)lc-=Math.log(i);
 let s=0;const h=0.01;for(let z=-7;z<=7;z+=h){const P=Phi(z);if(P<=0||P>=1)continue;s+=z*Math.exp(lc+(k-1)*Math.log(P)+(n-k)*Math.log(1-P))*phi(z)*h}return s}

/* Lesson ec1: the yield curve, its forwards and what a shock does to bond prices */
SIMS.ec_curve={html:()=>panel(slider("ec_c_l","Level (long-run rate)",3,10,0.05,7.25)+slider("ec_c_s","Slope (short minus long)",-4,3,0.05,-1.5)+slider("ec_c_k","Curvature (hump)",-3,3,0.05,0.5)+slider("ec_c_d","Shock size",-200,200,5,100)+seg("ec_c_m","Shock shape",[["par","Parallel"],["st","Steepener"],["fl","Flattener"]],"par")),
init(root){const st={ec_c_m:"par"};return wire(root,c=>{
 const b0=c.get("ec_c_l")/100,b1=c.get("ec_c_s")/100,b2=c.get("ec_c_k")/100,dbp=c.get("ec_c_d"),d=dbp/1e4,tau=2;
 c.set("ec_c_l",(b0*100).toFixed(2)+"%");c.set("ec_c_s",(b1*100>0?"+":"")+(b1*100).toFixed(2)+" pp");c.set("ec_c_k",(b2*100).toFixed(2)+" pp");c.set("ec_c_d",(dbp>0?"+":"")+dbp+" bp");
 const z=t=>ec_ns(t,b0,b1,b2,tau);
 // shock profile: parallel d everywhere; steepener -d at 0 rising to +d at 30y; flattener the mirror image
 const sh=t=>st.ec_c_m==="par"?d:(st.ec_c_m==="st"?d*(2*Math.min(t,30)/30-1):-d*(2*Math.min(t,30)/30-1));
 const T=[];for(let t=0.25;t<=30.0001;t+=0.25)T.push(t);
 const zc=T.map(t=>[t,100*z(t)]),zs=T.map(t=>[t,100*(z(t)+sh(t))]);
 const fw=T.filter(t=>t<=29).map(t=>[t,100*((z(t+1)*(t+1)-z(t)*t))]);   // 1y forward rate starting at t (continuous)
 const all=zc.concat(zs,fw).map(q=>q[1]),lo=Math.min(...all),hi=Math.max(...all),pad=0.3;
 chart(c.svg(0),{L:40,xr:[0,30],yr:[lo-pad,hi+pad],lines:[{p:fw,c:"#9cc9c4",w:1.8},{p:zs,c:"#ffffff",w:1.5,dash:1},{p:zc,c:"#f6c768",w:2.8}],xt:[0,5,10,20,30],xf:t=>t+"y",yt:ticks(lo-pad,hi+pad,4),yf:t=>t.toFixed(1)+"%",xlab:"maturity",title:"Zero curve (amber), 1y forwards (teal), shocked (white)"});
 const M=[];for(let t=1;t<=30;t++)M.push(t);
 const ex=M.map(t=>[t,100*(Math.exp(-sh(t)*t)-1)]),du=M.map(t=>[t,-100*t*sh(t)]),dc=M.map(t=>[t,100*(-t*sh(t)+0.5*t*t*sh(t)*sh(t))]);
 const a2=ex.concat(du,dc).map(q=>q[1]),l2=Math.min(...a2,0),h2=Math.max(...a2,0),p2=(h2-l2)*0.08+0.5;
 chart(c.svg(1),{L:40,xr:[0,30],yr:[l2-p2,h2+p2],lines:[{p:[[0,0],[30,0]],c:"#ffffff",w:1,o:.5},{p:du,c:"#9cc9c4",w:2},{p:dc,c:"#ff9e7a",w:2,dash:1},{p:ex,c:"#f6c768",w:2.8}],xt:[1,5,10,20,30],xf:t=>t+"y",yt:ticks(l2-p2,h2+p2,4),yf:t=>t.toFixed(0)+"%",xlab:"zero-coupon maturity",title:"Price change: exact (amber), duration (teal), + convexity (coral)"});
 const spr=1e4*(z(10)-z(0.25)),s210=1e4*(z(10)-z(2)),P10=100*Math.exp(-z(10)*10),e10=ex[9][1],d10=du[9][1],c10=dc[9][1];
 c.stats(stat("10y minus 3m spread",fmt(spr)+" bp",spr<0?"inverted":"upward sloping",1)+stat("10y minus 2y spread",fmt(s210)+" bp")+stat("10y zero price (₹100 face)","₹"+f1(P10,2),"duration 10, convexity 100")+stat("10y zero after the shock",(e10>0?"+":"")+f1(e10,2)+"%","duration "+(d10>0?"+":"")+f1(d10,2)+"%, with convexity "+(c10>0?"+":"")+f1(c10,2)+"%")+stat("30y zero after the shock",(ex[29][1]>0?"+":"")+f1(ex[29][1],2)+"%","duration only "+(du[29][1]>0?"+":"")+f1(du[29][1],2)+"%"));
 c.note("Nelson–Siegel zero curve, continuous compounding. Duration misses most for long bonds and big moves; the convexity term repairs almost all of it, and always in the bondholder's favour.");
},st)}};

/* Lesson ec2: carry trade returns with crash risk */
SIMS.ec_carry={html:()=>panel(slider("ec_k_d","Interest differential",0,10,0.25,4)+slider("ec_k_v","FX volatility (normal times)",2,20,0.5,8)+slider("ec_k_l","Crashes per decade",0,5,0.1,1)+slider("ec_k_j","Crash size",0,30,1,12)+slider("ec_k_y","Sample length",5,40,1,10)+redraw),
init(root){const st={seed:21};return wire(root,c=>{
 const d=c.get("ec_k_d")/100,sg=c.get("ec_k_v")/100,lam=c.get("ec_k_l")/10,J=c.get("ec_k_j")/100,Y=c.get("ec_k_y");
 c.set("ec_k_d",(d*100).toFixed(2)+"% a year");c.set("ec_k_v",(sg*100).toFixed(1)+"% a year");c.set("ec_k_l",(lam*10).toFixed(1));c.set("ec_k_j",Math.round(J*100)+"%");c.set("ec_k_y",Y+" years");
 const R=rngF(st.seed),nz=gauss(R),p=lam/12,mu=d/12,s=sg/Math.sqrt(12);
 const draw=()=>{const cr=R()<p;return[mu+s*nz()-(cr?J:0),cr]};
 const long=[];for(let i=0;i<24000;i++)long.push(draw()[0]);
 const mo=ec_mom(long),va=s*s+p*(1-p)*J*J,skT=va>0?p*(1-p)*(1-2*p)*Math.pow(-J,3)/Math.pow(va,1.5):0;
 const lo=Math.min(-0.05,mo.m-4.5*mo.sd,...long),hi=Math.max(mo.m+4.5*mo.sd,0.03),hb=histBars(long,lo,hi+1e-9,50,true);
 const dens=Array.from({length:120},(_,i)=>{const x=lo+(hi-lo)*i/119;return[x,phi((x-mo.m)/mo.sd)/mo.sd]});
 const ymax=Math.max(...hb.map(b=>b.y),dens.reduce((a,q)=>Math.max(a,q[1]),0))*1.1;
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,ymax],bars:hb.map(b=>({...b,c:"#f6c768"})),lines:[{p:dens,c:"#ffffff",w:1.6}],xt:ticks(lo,hi,4),xf:t=>pct(t,0),xlab:"monthly return",title:"Monthly carry returns (amber) vs a normal (white)"});
 const n=Y*12,P=300,paths=[],srs=[];let free=0;const srFree=[];
 for(let k=0;k<P;k++){let w=0,s1=0,s2=0,any=false;const pts=k<20?[[0,0]]:null;
  for(let t=1;t<=n;t++){const[r,cr]=draw();w+=r;s1+=r;s2+=r*r;if(cr)any=true;if(pts&&(t%3===0||t===n))pts.push([t/12,100*w])}
  const m=s1/n,sd=Math.sqrt(Math.max(s2/n-m*m,1e-12)),sr=Math.sqrt(12)*m/sd;srs.push(sr);if(!any){free++;srFree.push(sr)}if(pts)paths.push(pts)}
 const allv=paths.flat().map(q=>q[1]),pl=Math.min(...allv,0),ph=Math.max(...allv,0);
 chart(c.svg(1),{L:40,xr:[0,Y],yr:[pl,ph],lines:paths.map((q,i)=>({p:q,c:i?"#9cc9c4":"#f6c768",w:i?1.1:2.4,o:i?.5:1})).concat([{p:[[0,0],[Y,0]],c:"#ffffff",w:1,o:.6,dash:1}]),xt:ticks(0,Y,4),xf:t=>t+"y",yt:ticks(pl,ph,4),yf:t=>Math.round(t)+"%",title:"Cumulative return, 20 of 300 samples"});
 const srT=va>0?(d-lam*J)/Math.sqrt(12*va):0,med=a=>{if(!a.length)return NaN;const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
 c.stats(stat("Mean return a year",pct(12*mo.m,2),"theory d − λJ = "+pct(d-lam*J,2),1)+stat("Sharpe ratio",f1(Math.sqrt(12)*mo.m/mo.sd,2),"theory "+f1(srT,2))+stat("Monthly skewness",f1(mo.sk,2),"theory "+f1(skT,2))+stat("Samples with no crash",pct(free/P,0),"theory (1 − p)^months = "+pct(Math.pow(1-p,n),0))+stat("Median Sharpe, crash-free samples",srFree.length?f1(med(srFree),2):"none","all samples "+f1(med(srs),2)));
 c.note("Monthly return = differential/12 + normal FX noise − a crash of size J with probability λ/12. Crash-free samples overstate the Sharpe ratio and show no skew: the peso problem.");
},st)}};

/* Lesson ec3: event study with a known announcement effect */
SIMS.ec_event={html:()=>panel(slider("ec_e_e","Total effect of the news",0,5,0.1,2)+slider("ec_e_k","Share of the move on day 0",40,160,5,100)+slider("ec_e_n","Number of events",20,500,10,100)+slider("ec_e_s","Daily idiosyncratic volatility",0.5,4,0.1,2)+redraw),
init(root){const st={seed:31};return wire(root,c=>{
 const E=c.get("ec_e_e")/100,k=c.get("ec_e_k")/100,N=c.get("ec_e_n"),sg=c.get("ec_e_s")/100;
 c.set("ec_e_e",(E*100).toFixed(1)+"%");c.set("ec_e_k",Math.round(k*100)+"%"+(k<1?" (underreaction)":k>1?" (overreaction)":" (efficient)"));c.set("ec_e_n",N);c.set("ec_e_s",(sg*100).toFixed(1)+"%");
 const R=rngF(st.seed),nz=gauss(R),D=31,truth=d=>d<0?0:d===0?E*k:E*(1-k)/20;
 const AR=[];for(let i=0;i<N;i++){const row=new Float64Array(D);for(let j=0;j<D;j++)row[j]=sg*nz()+truth(j-10);AR.push(row)}
 const aar=Array.from({length:D},(_,j)=>{let s=0;for(const r of AR)s+=r[j];return s/N});
 const caar=[],band=[],tru=[];let cs=0,ct=0;for(let j=0;j<D;j++){cs+=aar[j];ct+=truth(j-10);caar.push([j-10,100*cs]);tru.push([j-10,100*ct]);band.push(100*2*sg*Math.sqrt(j+1)/Math.sqrt(N))}
 const up=caar.map((q,j)=>[q[0],q[1]+band[j]]),dn=caar.map((q,j)=>[q[0],q[1]-band[j]]);
 const vals=up.concat(dn,tru).map(q=>q[1]),lo=Math.min(...vals,0)-0.2,hi=Math.max(...vals,0)+0.2;
 chart(c.svg(0),{L:40,xr:[-10,20],yr:[lo,hi],lines:[{p:[[-10,0],[20,0]],c:"#ffffff",w:1,o:.4},{p:up,c:"#9cc9c4",w:1.2,o:.8},{p:dn,c:"#9cc9c4",w:1.2,o:.8},{p:tru,c:"#ffffff",w:1.6,dash:1},{p:caar,c:"#f6c768",w:2.6}],marks:[{x:0,c:"#ff9e7a",t:"announcement"}],xt:[-10,-5,0,5,10,15,20],yt:ticks(lo,hi,4),yf:t=>f1(t,1)+"%",xlab:"days from the event",title:"CAAR (amber), ±2 SE (teal), true path (white)"});
 const car=AR.map(r=>r[9]+r[10]+r[11]),cm=mean(car),cl=Math.min(...car),ch=Math.max(...car),hb=histBars(car,cl,ch+1e-9,30);
 chart(c.svg(1),{L:12,xr:[cl,ch],yr:[0,Math.max(...hb.map(b=>b.y))*1.2],bars:hb.map(b=>({...b,c:"#f6c768"})),marks:[{x:cm,c:"#ffffff",t:"mean "+pct(cm,2)},{x:0,c:"#ff9e7a",t:"0",end:1,dy:14}],xt:ticks(cl,ch,4),xf:t=>pct(t,0),xlab:"CAR(−1, +1) of each event",title:"Individual three-day reactions"});
 const a0=aar[10],se0=sg/Math.sqrt(N),post=aar.slice(11).reduce((s,x)=>s+x,0),sePost=sg*Math.sqrt(20/N),trPost=E*(1-k),pw=Phi(Math.abs(trPost)/sePost-1.96)+Phi(-Math.abs(trPost)/sePost-1.96);
 c.stats(stat("AAR on day 0",pct(a0,2),"true "+pct(E*k,2),1)+stat("t-stat, day 0",f1(a0/se0,1),"SE = σ/√N = "+pct(se0,2))+stat("CAAR(+1, +20)",pct(post,2),"true "+pct(trPost,2)+", t = "+f1(post/sePost,1))+stat("Power to detect the drift",pct(pw,0),"at the 5% level, two-sided"));
 c.note("Abnormal returns are drawn directly (market model known), signed by the news. Below 100% the price drifts after the news; above 100% it overshoots and reverses. A small drift needs hundreds of events to see.");
},st)}};

/* Lesson ec4: first-price vs second-price auctions and the winner's curse */
SIMS.ec_auc={html:()=>panel(slider("ec_a_n","Number of bidders",2,20,1,5)+slider("ec_a_s","Noise in each estimate σ (common value)",0.02,0.4,0.01,0.15)+seg("ec_a_v","Values",[["pv","Private"],["cv","Common"]],"cv")+seg("ec_a_f","Format",[["fp","First price"],["sp","Second price"]],"sp")+seg("ec_a_b","Bidders",[["nv","Naive"],["ad","Curse-corrected"]],"nv")+redraw),
init(root){const st={ec_a_v:"cv",ec_a_f:"sp",ec_a_b:"nv",seed:41};return wire(root,c=>{
 const n=c.get("ec_a_n"),sg=c.get("ec_a_s"),cv=st.ec_a_v==="cv",fp=st.ec_a_f==="fp",ad=st.ec_a_b==="ad";
 c.set("ec_a_n",n);c.set("ec_a_s",cv?f1(sg,2):"not used");
 const R=rngF(st.seed),nz=gauss(R),M=4000,mn=ec_order(n,n),mn1=ec_order(n-1,n),corr=cv&&ad?sg*mn:0;
 const rev=[],prof=[];let lose=0,shade=0;
 for(let a=0;a<M;a++){const V=R();let b1=-1e9,b2=-1e9,w=-1;const val=new Array(n);
  for(let i=0;i<n;i++){const x=cv?V+sg*nz():R();val[i]=cv?V:x;const est=x-corr,b=fp?(n-1)/n*est:est;if(b>b1){b2=b1;b1=b;w=i}else if(b>b2)b2=b}
  const price=fp?b1:b2,pr=val[w]-price;rev.push(price);prof.push(pr);if(pr<0)lose++;shade+=val[w]-b1}
 let revT,profT;
 if(!cv){revT=(n-1)/(n+1);profT=1/(n+1)}
 else if(fp){revT=(n-1)/n*(0.5+sg*(mn-(ad?mn:0)));profT=0.5-revT}
 else{revT=0.5+sg*(mn1-(ad?mn:0));profT=0.5-revT}
 const rl=Math.min(...rev),rh=Math.max(...rev),hr=histBars(rev,rl,rh+1e-9,36);
 chart(c.svg(0),{L:12,xr:[rl,rh],yr:[0,Math.max(...hr.map(b=>b.y))*1.2],bars:hr.map(b=>({...b,c:"#f6c768"})),marks:[{x:mean(rev),c:"#ffffff",t:"mean"}],xt:ticks(rl,rh,4),xlab:"price paid",title:"Seller's revenue over 4,000 auctions"});
 const pl=Math.min(...prof,0),ph=Math.max(...prof,0.01),hp=histBars(prof,pl,ph+1e-9,36);
 chart(c.svg(1),{L:12,xr:[pl,ph],yr:[0,Math.max(...hp.map(b=>b.y))*1.2],bars:hp.map(b=>({...b,c:b.b<=0?"#ff9e7a":"#9cc9c4"})),marks:[{x:0,c:"#ffffff",t:"break even",end:1},{x:mean(prof),c:"#f6c768",t:"mean",dy:14}],xt:ticks(pl,ph,4),xlab:"winner's profit",title:"Winner's profit: losses (coral), gains (teal)"});
 c.stats(stat("Average revenue",f1(mean(rev),3),"theory "+f1(revT,3),1)+stat("Winner's average profit",f1(mean(prof),3),"theory "+f1(profT,3))+stat("Winner loses money",pct(lose/M,0),cv?"of auctions":"never, with private values")+stat("E[max of n noises] / σ",f1(mn,3),cv&&ad?"each bid shaded by "+f1(sg*mn,3):"used by curse-corrected bidders"));
 c.note(cv?"Item worth V, uniform on 0 to 1, the same for everyone; each bidder sees V plus noise. Naive bidders treat their estimate as the value, so the winner is the most optimistic one. First-price bids are (n−1)/n of the estimate.":"Private values, uniform on 0 to 1: first-price bids (n−1)/n of value, second-price bids value. Revenue is the same on average (revenue equivalence); the bidder toggle has nothing to correct.");
},st)}};
