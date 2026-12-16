/* ---------- shared maths and chart helpers ---------- */
function rngF(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(R){let spare=null;return()=>{if(spare!==null){const v=spare;spare=null;return v}let u=0;while(u===0)u=R();const v=R(),r=Math.sqrt(-2*Math.log(u));spare=r*Math.sin(2*Math.PI*v);return r*Math.cos(2*Math.PI*v)}}
const phi=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
function Phi(x){const t=1/(1+0.2316419*Math.abs(x)),d=phi(x),p=d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>0?1-p:p}
function invPhi(p){const a=[-39.6968302866538,220.946098424521,-275.928510446969,138.357751867269,-30.6647980661472,2.50662827745924],b=[-54.4760987982241,161.585836858041,-155.698979859887,66.8013118877197,-13.2806815528857],c=[-0.00778489400243029,-0.322396458041136,-2.40075827716184,-2.54973253934373,4.37466414146497,2.93816398269878],d=[0.00778469570904146,0.32246712907004,2.445134137143,3.75440866190742],pl=0.02425;let q,r;
 if(p<pl){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 q=p-0.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}
const f1=(x,d=1)=>Number(x).toFixed(d),pct=(x,d=1)=>(100*x).toFixed(d)+"%";
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const vari=a=>{const m=mean(a);return a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1)};
const fmt=v=>Math.abs(v)>=1000?Math.round(v).toLocaleString("en"):Math.abs(v)>=10?(+v.toFixed(1)).toString():(+v.toFixed(2)).toString();

/* chart(svg,{xr,yr,bars,lines,dots,marks,title,xlab,yt,xt,logy}) draws into an svg with a dark background */
function chart(svg,o){
 const W=svg.clientWidth||420,H=svg.clientHeight||260,L=o.L??46,B=30,T=24,Rr=12;
 const [x0,x1]=o.xr,[y0,y1]=o.yr;
 const X=v=>L+(W-L-Rr)*(v-x0)/((x1-x0)||1),Y=v=>T+(H-T-B)*(1-(v-y0)/((y1-y0)||1));
 let s="";
 (o.yt||[]).forEach(t=>{s+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(t)}" y2="${Y(t)}" stroke="#3a5394" stroke-opacity=".5"/><text x="${L-6}" y="${Y(t)+4}" text-anchor="end">${o.yf?o.yf(t):fmt(t)}</text>`});
 (o.xt||[]).forEach(t=>{s+=`<text x="${X(t)}" y="${H-10}" text-anchor="middle">${o.xf?o.xf(t):fmt(t)}</text>`});
 (o.bars||[]).forEach(b=>{const h=Math.max(0,Y(y0)-Y(b.y));s+=`<rect x="${X(b.a)+.5}" y="${Y(b.y)}" width="${Math.max(1,X(b.b)-X(b.a)-1)}" height="${h}" fill="${b.c||"#6f8fe0"}"/>`});
 (o.lines||[]).forEach(l=>{s+=`<polyline fill="none" stroke="${l.c||"#fff"}" stroke-width="${l.w||2}" stroke-opacity="${l.o??1}" ${l.dash?'stroke-dasharray="5 4"':""} points="${l.p.filter(q=>isFinite(q[1])).map(q=>`${X(q[0]).toFixed(1)},${Y(Math.max(y0,Math.min(y1,q[1]))).toFixed(1)}`).join(" ")}"/>`});
 (o.dots||[]).forEach(d=>{s+=`<circle cx="${X(d[0]).toFixed(1)}" cy="${Y(d[1]).toFixed(1)}" r="${d[3]||2.2}" fill="${d[2]||"#9fb4ea"}" fill-opacity="${d[4]??.75}"/>`});
 (o.marks||[]).forEach(m=>{if(m.x<x0||m.x>x1)return;const xx=X(m.x);s+=`<line x1="${xx}" x2="${xx}" y1="${T-4}" y2="${H-B}" stroke="${m.c}" stroke-width="2"/><text x="${xx+(m.end?-5:5)}" y="${T+8+(m.dy||0)}" text-anchor="${m.end?"end":"start"}" style="fill:${m.c}">${m.t}</text>`});
 if(o.title)s+=`<text x="${L}" y="15" style="font-weight:700">${o.title}</text>`;
 if(o.xlab)s+=`<text x="${W-Rr}" y="${H-10}" text-anchor="end" opacity=".75">${o.xlab}</text>`;
 svg.innerHTML=s;
}
function histBars(vals,lo,hi,nb,density){const c=new Array(nb).fill(0),w=(hi-lo)/nb;let n=0;vals.forEach(v=>{if(v>=lo&&v<hi){c[Math.floor((v-lo)/w)]++}n++});return c.map((k,i)=>({a:lo+i*w,b:lo+(i+1)*w,y:density?k/(n*w):k}))}
const ticks=(a,b,n=4)=>{const st=(b-a)/n,p=10**Math.floor(Math.log10(st)),m=[1,2,2.5,5,10].find(k=>k*p>=st)*p,out=[];for(let v=Math.ceil(a/m)*m;v<=b+1e-9;v+=m)out.push(+v.toFixed(10));return out};

/* sim panel helpers */
function slider(id,label,min,max,step,val){return`<label for="${id}">${label}: <b data-v="${id}"></b><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`}
function seg(name,label,opts,cur){return`<div><label>${label}</label><div class="seg" role="group" aria-label="${label}">${opts.map(([k,t])=>`<button class="btn" data-seg="${name}" data-k="${k}" aria-pressed="${k===cur}">${t}</button>`).join("")}</div></div>`}
function panel(ctrls,n=2){return`<div class="sim"><div class="ctrl">${ctrls}</div><div class="charts">${Array.from({length:n},(_,i)=>`<svg data-c="${i}" role="img" aria-label="chart ${i+1}"></svg>`).join("")}</div><div class="stats"></div><p class="small simnote" style="color:var(--bandsoft)"></p></div>`}
function wire(root,draw,segState){
 const get=id=>+root.querySelector("#"+id).value;
 let raf=0;const go=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>draw({get,set:(id,t)=>{const e=root.querySelector(`[data-v="${id}"]`);if(e)e.textContent=t},svg:i=>root.querySelector(`[data-c="${i}"]`),stats:h=>root.querySelector(".stats").innerHTML=h,note:t=>root.querySelector(".simnote").textContent=t,seg:segState}))};
 root.addEventListener("input",e=>{if(e.target.type==="range"||e.target.tagName==="SELECT")go()});
 root.addEventListener("click",e=>{const b=e.target.closest("[data-seg]");if(b){segState[b.dataset.seg]=b.dataset.k;root.querySelectorAll(`[data-seg="${b.dataset.seg}"]`).forEach(x=>x.setAttribute("aria-pressed",String(x===b)));go()}const r=e.target.closest("[data-redraw]");if(r){segState.seed=(segState.seed||1)+1;go()}});
 const ro=new ResizeObserver(()=>go());root.querySelectorAll("svg").forEach(s=>ro.observe(s));
 go();return()=>ro.disconnect();
}
const stat=(label,val,sub,hot)=>`<div>${label}<b${hot?' class="m"':""}>${val}</b>${sub?`<small>${sub}</small>`:""}</div>`;
const redraw=`<div><label>Randomness</label><div class="seg"><button class="btn" data-redraw="1">New draw</button></div></div>`;

const SIMS={};

/* GBM: returns, lognormal, fat tails (lesson 5) */
SIMS.gbm={html:()=>panel(slider("mu","Drift μ",-10,30,1,10)+slider("sg","Volatility σ",5,80,1,30)+slider("hz","Horizon",0.25,5,0.25,1)+seg("d","Daily shocks",[["n","Normal"],["t","Fat-tailed (t, ν=3)"]],"n")+redraw),
init(root){const st={d:"n",seed:7};return wire(root,c=>{
 const mu=c.get("mu")/100,sg=c.get("sg")/100,T=c.get("hz");c.set("mu",Math.round(mu*100)+"% a year");c.set("sg",Math.round(sg*100)+"% a year");c.set("hz",T+(T===1?" year":" years"));
 const R=rngF(st.seed),nz=gauss(R),tz=()=>{const z=nz(),k=nz()**2+nz()**2+nz()**2;return z/Math.sqrt(k/3)/Math.sqrt(3)},draw=st.d==="n"?nz:tz;
 const P=2000,steps=Math.max(1,Math.round(252*T)),dt=T/steps,dr=(mu-sg*sg/2)*dt,vol=sg*Math.sqrt(dt),every=Math.max(1,Math.floor(steps/80));
 const ST=new Float64Array(P),paths=[];let s1=0,s2=0,s3=0,s4=0,n=0;
 for(let p=0;p<P;p++){let x=0;const pts=p<24?[[0,100]]:null;for(let k=1;k<=steps;k++){const r=dr+vol*draw();x+=r;s1+=r;s2+=r*r;s3+=r*r*r;s4+=r**4;n++;if(pts&&(k%every===0||k===steps))pts.push([k*dt,100*Math.exp(x)])}ST[p]=100*Math.exp(x);if(pts)paths.push(pts)}
 const m1=s1/n,v=s2/n-m1*m1,m4=s4/n-4*m1*s3/n+6*m1*m1*s2/n-3*m1**4,ku=m4/(v*v);
 const so=Float64Array.from(ST).sort(),av=ST.reduce((a,b)=>a+b,0)/P,med=so[P>>1],loss=ST.filter(x=>x<100).length/P;
 const all=paths.flat().map(q=>q[1]),lo=Math.min(...all,100),hi=Math.max(...all,100);
 chart(c.svg(0),{xr:[0,T],yr:[Math.log(lo),Math.log(hi)],lines:paths.map((p,i)=>({p:p.map(q=>[q[0],Math.log(q[1])]),c:i?"#9fb4ea":"#ff5c97",w:i?1.2:2,o:i?.55:1})).concat([{p:[[0,Math.log(100)],[T,Math.log(100)]],c:"#7d8fbf",w:1,dash:1}]),yt:[lo,100,hi].map(Math.log),yf:t=>Math.round(Math.exp(t)),xt:[0,T],xf:t=>t?T+" yr":"today",title:"24 of 2,000 paths (log scale)"});
 const a=so[Math.floor(P*.002)],b=so[Math.floor(P*.985)],bars=histBars(Array.from(ST),a,b,40);
 chart(c.svg(1),{L:12,xr:[a,b],yr:[0,Math.max(...bars.map(q=>q.y))*1.1],bars,marks:[{x:med,c:"#ffffff",t:"median",end:1},{x:av,c:"#ff5c97",t:"mean"}],xt:[a,b],xf:t=>"₹"+Math.round(t),xlab:"final price",title:"Distribution of final prices"});
 c.stats(stat("Average final price","₹"+f1(av),"theory ₹"+f1(100*Math.exp(mu*T)),1)+stat("Median final price","₹"+f1(med),"theory ₹"+f1(100*Math.exp((mu-sg*sg/2)*T)))+stat("Gap from volatility drag","₹"+f1(av-med),"mean minus median")+stat("Chance of ending below ₹100",pct(loss),"even with positive drift")+stat("Kurtosis of daily returns",f1(ku),"normal is 3"));
 c.note("Start price ₹100, daily steps. With fat-tailed shocks the lognormal formulas stop holding exactly, so read the theory numbers as the normal-model benchmark.");
},st)}};

/* Bayes: base rates (lesson 1) */
SIMS.bayes={html:()=>panel(slider("pr","Base rate (how rare the condition is)",0,100,1,40)+slider("se","Hit rate P(+ | true)",50,99.9,0.1,99)+slider("fp","False alarm rate P(+ | false)",0.1,20,0.1,1)+slider("k","Independent positive results",1,4,1,1)),
init(root){return wire(root,c=>{
 const prior=10**(-3+(Math.log10(0.5)+3)*c.get("pr")/100),se=c.get("se")/100,fp=c.get("fp")/100,k=c.get("k");
 c.set("pr",(prior*100<1?(prior*100).toFixed(2):(prior*100).toFixed(1))+"%");c.set("se",(se*100).toFixed(1)+"%");c.set("fp",(fp*100).toFixed(1)+"%");c.set("k",k);
 const LR=se/fp,post=n=>{const o=prior/(1-prior)*LR**n;return o/(1+o)};
 const N=10000,tp=N*prior*se,fpN=N*(1-prior)*fp;
 chart(c.svg(0),{L:12,xr:[0,2],yr:[0,Math.max(tp,fpN)*1.15],bars:[{a:0.15,b:0.85,y:tp,c:"#ff5c97"},{a:1.15,b:1.85,y:fpN,c:"#6f8fe0"}],xt:[0.5,1.5],xf:t=>t<1?`true +: ${Math.round(tp)}`:`false +: ${Math.round(fpN)}`,title:"Positive results among 10,000 people"});
 const pts=[0,1,2,3,4].map(n=>[n,post(n)]);
 chart(c.svg(1),{xr:[0,4],yr:[0,1],lines:[{p:pts,c:"#ff5c97",w:2.5}],dots:pts.map(q=>[q[0],q[1],q[0]===k?"#fff":"#ff5c97",q[0]===k?5:3.5,1]),yt:[0,.25,.5,.75,1],yf:t=>pct(t,0),xt:[0,1,2,3,4],xlab:"positive results in a row",title:"Belief after each positive"});
 c.stats(stat("P(true | "+k+" positive"+(k>1?"s":"")+")",pct(post(k)),"posterior",1)+stat("Likelihood ratio",fmt(LR)+"×","each positive multiplies the odds")+stat("Prior odds","1 : "+fmt((1-prior)/prior))+stat("Log-odds added per positive",f1(Math.log(LR),2),"evidence adds in log-odds"));
 c.note("With a rare condition, one positive is mostly false alarms. Each independent positive multiplies the odds by the same likelihood ratio.");
},{})}};

/* Poisson process of trades (lesson 2) */
SIMS.poisson={html:()=>panel(slider("lam","Average trades per second λ",0.5,10,0.5,3)+seg("m","Arrivals",[["p","Poisson"],["c","Clustered (two regimes)"]],"p")+redraw),
init(root){const st={m:"p",seed:3};return wire(root,c=>{
 const lam=c.get("lam");c.set("lam",lam);const R=rngF(st.seed),secs=600,times=[];
 let t=0;while(t<secs){const rate=st.m==="p"?lam:(Math.floor(t/20)%2?lam*1.75:lam*0.25);t+=-Math.log(1-R())/rate;if(t<secs)times.push(t)}
 const cnt=new Array(secs).fill(0);times.forEach(x=>cnt[Math.floor(x)]++);
 const m=mean(cnt),v=vari(cnt),mx=Math.max(...cnt,Math.ceil(lam*2.5));
 const bars=histBars(cnt,-0.5,mx+0.5,mx+1).map(b=>({...b,y:b.y/secs}));
 const pmf=[];let pk=Math.exp(-lam);for(let k=0;k<=mx;k++){pmf.push([k,pk]);pk*=lam/(k+1)}
 chart(c.svg(0),{L:40,xr:[-0.5,mx+0.5],yr:[0,Math.max(...bars.map(b=>b.y),...pmf.map(q=>q[1]))*1.15],bars,dots:pmf.map(q=>[q[0],q[1],"#ff5c97",4,1]),xt:ticks(0,mx,5),xlab:"trades in a second",title:"Counts per second vs Poisson (amber dots)"});
 const gaps=times.slice(1).map((x,i)=>x-times[i]),g=histBars(gaps,0,4/lam,30,true);
 chart(c.svg(1),{L:40,xr:[0,4/lam],yr:[0,lam*1.25],bars:g,lines:[{p:Array.from({length:60},(_,i)=>{const x=i*4/lam/59;return[x,lam*Math.exp(-lam*x)]}),c:"#ff5c97"}],xt:ticks(0,4/lam,4),xlab:"seconds between trades",title:"Gaps vs exponential density"});
 c.stats(stat("Mean trades per second",f1(m,2),"",1)+stat("Variance",f1(v,2),"Poisson: equal to the mean")+stat("Variance ÷ mean",f1(v/m,2),"above 1 means clustering")+stat("Seconds with no trade",pct(cnt.filter(x=>!x).length/secs),"Poisson e^−λ = "+pct(Math.exp(-lam))));
 c.note(st.m==="p"?"600 simulated seconds. A Poisson process has memoryless exponential gaps and mean equal to variance.":"The rate switches between quiet and busy every 20 seconds. Same average, but the variance blows past the mean, the way real order flow clusters.");
},st)}};

/* Penney's game (lesson 3) */
const PATS=["HHH","HHT","HTH","HTT","THH","THT","TTH","TTT"];
function penney(A,B){const st=["","H","T","HH","HT","TH","TT"];let p=Object.fromEntries(st.map(s=>[s,.5]));
 for(let it=0;it<400;it++){const q={};for(const s of st){let v=0;for(const f of"HT"){const w=s+f;if(w.endsWith(A))v+=.5;else if(w.endsWith(B))v+=0;else v+=.5*p[w.slice(-2)]}q[s]=v}p=q}return p[""]}
function waitTime(A){let e=0;for(let k=1;k<=A.length;k++)if(A.slice(0,k)===A.slice(-k))e+=2**k;return e}
SIMS.race={html:()=>`<div class="sim"><div class="ctrl"><label>Your pattern<select id="pa">${PATS.map(p=>`<option${p==="HHT"?" selected":""}>${p}</option>`).join("")}</select></label><label>Opponent's pattern<select id="pb">${PATS.map(p=>`<option${p==="THH"?" selected":""}>${p}</option>`).join("")}</select></label>${redraw}</div><div class="charts"><svg data-c="0" role="img" aria-label="win chances"></svg><svg data-c="1" role="img" aria-label="game lengths"></svg></div><div class="stats"></div><p class="small simnote" style="color:var(--bandsoft)"></p></div>`,
init(root){const st={seed:5};return wire(root,c=>{
 const A=root.querySelector("#pa").value,B=root.querySelector("#pb").value,R=rngF(st.seed);
 if(A===B){c.stats(stat("Pick two different patterns","—"));c.note("");return}
 let wa=0;const len=[];for(let g=0;g<20000;g++){let s="";for(;;){s+=R()<.5?"H":"T";if(s.endsWith(A)){wa++;break}if(s.endsWith(B))break}len.push(s.length)}
 const ex=penney(A,B),best=PATS.filter(p=>p!==A).map(p=>[p,1-penney(A,p)]).sort((a,b)=>b[1]-a[1])[0];
 chart(c.svg(0),{L:12,xr:[0,4],yr:[0,1],bars:[{a:.2,b:.9,y:wa/20000,c:"#ff5c97"},{a:1.1,b:1.8,y:ex,c:"#ffb3cc"},{a:2.2,b:2.9,y:1-wa/20000,c:"#6f8fe0"},{a:3.1,b:3.8,y:1-ex,c:"#b8c8f2"}],xt:[.55,1.45,2.55,3.45],xf:t=>t<1?"you, sim":t<2?"you, exact":t<3?"them, sim":"them, exact",title:"Who sees their pattern first?"});
 const mx=Math.min(40,Math.max(...len)),hb=histBars(len,0.5,mx+.5,mx);
 chart(c.svg(1),{L:12,xr:[.5,mx+.5],yr:[0,Math.max(...hb.map(b=>b.y))*1.1],bars:hb,xt:ticks(0,mx,5).filter(x=>x>0),xlab:"flips in the game",title:"Length of 20,000 games"});
 c.stats(stat("Your win chance",pct(ex),"exact, from the Markov chain",1)+stat("Your pattern alone takes",waitTime(A)+" flips","on average")+stat("Theirs alone takes",waitTime(B)+" flips","on average")+stat("Best reply to "+A,best[0],"wins "+pct(best[1])));
 c.note("Penney's game: every pattern has a reply that beats it, so 'which pattern comes first' isn't transitive. Waiting times differ because of self-overlap: HHH overlaps itself, so it takes 14 flips, while HHT takes 8.");
},st)}};

/* Correlation and the bivariate normal (lesson 4) */
SIMS.corr={html:()=>panel(slider("rho","Correlation ρ",-0.95,0.95,0.05,0.6)+slider("s2","Volatility of asset 2",10,50,1,30)+redraw),
init(root){const st={seed:2};return wire(root,c=>{
 const r=c.get("rho"),s1=.2,s2=c.get("s2")/100;c.set("rho",f1(r,2));c.set("s2",Math.round(s2*100)+"%");
 const nz=gauss(rngF(st.seed)),pts=[];for(let i=0;i<700;i++){const z1=nz(),z2=nz();pts.push([z1,r*z1+Math.sqrt(1-r*r)*z2])}
 const mx=mean(pts.map(p=>p[0])),my=mean(pts.map(p=>p[1]));let sxy=0,sxx=0,syy=0;pts.forEach(([x,y])=>{sxy+=(x-mx)*(y-my);sxx+=(x-mx)**2;syy+=(y-my)**2});
 const rc=sxy/Math.sqrt(sxx*syy),sd=Math.sqrt(1-r*r);
 chart(c.svg(0),{L:30,xr:[-3.5,3.5],yr:[-3.5,3.5],dots:pts.map(p=>[p[0],p[1],"#9fb4ea",2,.6]),lines:[{p:[[-3.5,-3.5*r],[3.5,3.5*r]],c:"#ff5c97",w:2.5},{p:[[-3.5,-3.5*r+2*sd],[3.5,3.5*r+2*sd]],c:"#ff5c97",w:1,dash:1},{p:[[-3.5,-3.5*r-2*sd],[3.5,3.5*r-2*sd]],c:"#ff5c97",w:1,dash:1}],xt:[-3,0,3],yt:[-3,0,3],xlab:"X",title:"E[Y | X] = ρX, band ±2√(1−ρ²)"});
 const pv=w=>Math.sqrt(w*w*s1*s1+(1-w)**2*s2*s2+2*w*(1-w)*r*s1*s2),wst=(s2*s2-r*s1*s2)/(s1*s1+s2*s2-2*r*s1*s2),cur=Array.from({length:51},(_,i)=>[i/50,pv(i/50)]);
 const wc=Math.max(0,Math.min(1,wst));
 chart(c.svg(1),{L:40,xr:[0,1],yr:[0,Math.max(...cur.map(q=>q[1]))*1.1],lines:[{p:cur,c:"#ff5c97",w:2.5}],dots:[[wc,pv(wc),"#fff",5,1]],xt:[0,.5,1],xf:t=>pct(t,0),yt:ticks(0,Math.max(...cur.map(q=>q[1])),3),yf:t=>pct(t,0),xlab:"weight in asset 1 (vol 20%)",title:"Portfolio volatility"});
 c.stats(stat("Sample correlation",f1(rc,3),"true "+f1(r,2),1)+stat("Regression slope of Y on X",f1(sxy/sxx,3),"equals ρ for unit variances")+stat("Uncertainty left in Y given X",f1(sd,3),"√(1−ρ²)")+stat("Minimum-variance mix",pct(wc,0)+" in asset 1","volatility "+pct(pv(wc))));
 c.note("Lower correlation bends the volatility curve down: that's diversification. At ρ = −1 the right mix has zero risk.");
},st)}};

/* Best of N backtests (lesson 6) */
SIMS.bestof={html:()=>panel(slider("nn","Strategies tried (log scale)",0,3,0.1,2)+slider("yy","Years of backtest",1,20,1,5)+redraw),
init(root){const st={seed:9};return wire(root,c=>{
 const N=Math.round(10**c.get("nn")),T=c.get("yy");c.set("nn",N.toLocaleString("en"));c.set("yy",T);
 const nz=gauss(rngF(st.seed)),trials=400,best=[];for(let t=0;t<trials;t++){let m=-1e9;for(let i=0;i<N;i++){const v=nz()/Math.sqrt(T);if(v>m)m=v}best.push(m)}
 const g=0.5772156649,emax=N>1?((1-g)*invPhi(1-1/N)+g*invPhi(1-1/(N*Math.E)))/Math.sqrt(T):0;
 const lo=Math.min(...best),hi=Math.max(...best),hb=histBars(best,lo,hi+1e-9,30);
 chart(c.svg(0),{L:12,xr:[lo,hi],yr:[0,Math.max(...hb.map(b=>b.y))*1.15],bars:hb,marks:[{x:emax,c:"#ff5c97",t:"theory"}],xt:ticks(lo,hi,4),xlab:"best backtest Sharpe",title:"Best of "+N.toLocaleString("en")+", true Sharpe 0 for all"});
 const cur=[];for(let k=0;k<=30;k++){const n=Math.round(10**(k/10));cur.push([k/10,n>1?((1-g)*invPhi(1-1/n)+g*invPhi(1-1/(n*Math.E)))/Math.sqrt(T):0])}
 chart(c.svg(1),{L:40,xr:[0,3],yr:[0,Math.max(...cur.map(q=>q[1]))*1.1],lines:[{p:cur,c:"#ff5c97",w:2.5}],dots:[[Math.log10(N),emax,"#fff",5,1]],xt:[0,1,2,3],xf:t=>(10**t).toLocaleString("en"),yt:ticks(0,cur[30][1],3),xlab:"strategies tried",title:"Expected best Sharpe from pure noise"});
 c.stats(stat("Average best Sharpe",f1(mean(best),2),"every strategy is worthless",1)+stat("Expected maximum (theory)",f1(emax,2),"grows like √(2 ln N)/√T")+stat("Chance best looks above 1",pct(best.filter(x=>x>1).length/trials,0))+stat("Out-of-sample Sharpe","0.00","what you'd actually earn"));
 c.note("Each strategy's backtest Sharpe is noise with standard error about 1/√years. Try enough of them and the best one looks great. This is why research teams deflate Sharpe ratios for the number of trials.");
},st)}};

/* Gambler's ruin (lesson 7) */
SIMS.ruin={html:()=>panel(slider("pp","Win chance per bet p",0.4,0.6,0.01,0.5)+slider("kk","Starting stake",1,49,1,10)+slider("NN","Target",10,50,1,20)+redraw),
init(root){const st={seed:4};return wire(root,c=>{
 const p=c.get("pp"),N=c.get("NN"),k=Math.min(c.get("kk"),N-1),q=1-p;c.set("pp",f1(p,2));c.set("kk",k);c.set("NN",N);
 const R=rngF(st.seed),G=3000,paths=[];let win=0,dur=0;
 for(let g=0;g<G;g++){let x=k,n=0;const pts=g<15?[[0,x]]:null;while(x>0&&x<N&&n<20000){x+=R()<p?1:-1;n++;if(pts)pts.push([n,x])}if(x>=N)win++;dur+=n;if(pts)paths.push(pts)}
 const r=q/p,pw=Math.abs(p-.5)<1e-9?k/N:(1-r**k)/(1-r**N),ed=Math.abs(p-.5)<1e-9?k*(N-k):k/(q-p)-N/(q-p)*(1-r**k)/(1-r**N);
 const xm=Math.min(Math.max(...paths.map(a=>a.length)),Math.max(60,ed*3));
 chart(c.svg(0),{L:30,xr:[0,xm],yr:[0,N],lines:paths.map((a,i)=>({p:a.filter(z=>z[0]<=xm),c:i?"#9fb4ea":"#ff5c97",w:i?1.1:2,o:i?.6:1})),yt:[0,k,N],xt:ticks(0,xm,4),xlab:"bets",title:"15 games: ruin at 0, win at "+N});
 chart(c.svg(1),{L:12,xr:[0,2],yr:[0,1],bars:[{a:.15,b:.85,y:win/G,c:"#ff5c97"},{a:1.15,b:1.85,y:pw,c:"#ffb3cc"}],xt:[.5,1.5],xf:t=>t<1?"simulated":"exact",title:"Chance of reaching the target"});
 c.stats(stat("P(reach "+N+" before 0)",pct(win/G),"exact "+pct(pw),1)+stat("Average length",f1(dur/G),"exact "+f1(ed))+stat("Fair game?",Math.abs(p-.5)<1e-9?"yes":"no",Math.abs(p-.5)<1e-9?"P(win) = stake ÷ target":"a small edge compounds fast"));
 c.note("At p = 0.5 the walk is a martingale, so the chance of winning is just start ÷ target. Move p a little and watch it swing far more than you'd expect.");
},st)}};

/* CLT and its failures (lesson 8) */
SIMS.clt={html:()=>panel(seg("dist","Draw from",[["u","Uniform"],["e","Exponential"],["b","Rare coin (5%)"],["t","Student-t(3)"],["c","Cauchy"]],"e")+slider("ln","Sample size n (log scale)",0,2.3,0.1,1)+redraw),
init(root){const st={dist:"e",seed:6};return wire(root,c=>{
 const n=Math.max(1,Math.round(10**c.get("ln")));c.set("ln",n);
 const R=rngF(st.seed),nz=gauss(R);const D={u:[()=>R(),.5,Math.sqrt(1/12)],e:[()=>-Math.log(1-R()),1,1],b:[()=>R()<.05?1:0,.05,Math.sqrt(.05*.95)],t:[()=>{const z=nz(),k=nz()**2+nz()**2+nz()**2;return z/Math.sqrt(k/3)},0,Math.sqrt(3)],c:[()=>Math.tan(Math.PI*(R()-.5)),0,1]}[st.dist];
 const reps=4000,zs=[];for(let r=0;r<reps;r++){let s=0;for(let i=0;i<n;i++)s+=D[0]();const m=s/n;zs.push(st.dist==="c"?m:(m-D[1])/(D[2]/Math.sqrt(n)))}
 const hb=histBars(zs,-4,4,48,true);
 chart(c.svg(0),{L:12,xr:[-4,4],yr:[0,.6],bars:hb,lines:[{p:Array.from({length:81},(_,i)=>{const x=-4+i/10;return[x,phi(x)]}),c:"#ff5c97",w:2.5}],xt:[-3,-2,-1,0,1,2,3],xlab:st.dist==="c"?"sample mean":"standardised mean",title:"Mean of "+n+" draws vs N(0,1)"});
 const m=mean(zs),sd=Math.sqrt(vari(zs)),sk=mean(zs.map(z=>((z-m)/sd)**3)),ku=mean(zs.map(z=>((z-m)/sd)**4))-3,tail=zs.filter(z=>Math.abs(z)>2).length/reps;
 const so=zs.slice().sort((a,b)=>a-b),qq=[];for(let i=1;i<40;i++){const p=i/40;qq.push([invPhi(p),so[Math.floor(p*reps)]])}
 chart(c.svg(1),{L:30,xr:[-2.5,2.5],yr:[-4,4],lines:[{p:[[-2.5,-2.5],[2.5,2.5]],c:"#ff5c97",w:1.5,dash:1}],dots:qq.map(q=>[q[0],q[1],"#fff",3.5,.9]),xt:[-2,0,2],yt:[-4,-2,0,2,4],xlab:"normal quantile",title:"Q–Q plot: on the line means normal"});
 c.stats(stat("Skewness",f1(sk,2),"normal: 0",1)+stat("Excess kurtosis",f1(ku,2),"normal: 0")+stat("P(|z| > 2)",pct(tail),"normal: 4.6%")+stat("Draws averaged",n));
 c.note(st.dist==="c"?"The Cauchy has no mean, so the average of n draws is exactly as wild as one draw. No n fixes it: the CLT needs finite variance.":st.dist==="b"?"A rare event needs a big n before its average looks normal. Skewed data converge slowly, which matters for option P&L and default counts.":"Push n up and the histogram settles on the amber curve. Skewed and fat-tailed inputs take longer.");
},st)}};

/* Kelly betting (lesson 10) */
SIMS.kelly={html:()=>panel(slider("kp","Win chance p",0.5,0.7,0.01,0.55)+slider("kb","Payout b (win b per 1 staked)",0.5,3,0.1,1)+slider("kf","Bet size as a multiple of Kelly",0,2.5,0.05,1)+redraw),
init(root){const st={seed:8};return wire(root,c=>{
 const p=c.get("kp"),b=c.get("kb"),m=c.get("kf"),q=1-p,fs=Math.max(0,(b*p-q)/b),f=Math.min(.99,m*fs);
 c.set("kp",f1(p,2));c.set("kb",f1(b,1));c.set("kf",f1(m,2)+"× → "+pct(f)+" of wealth");
 const R=rngF(st.seed),paths=[],fin=[],bets=500;let half=0;
 for(let g=0;g<400;g++){let w=0,minw=0;const pts=g<20?[[0,0]]:null;for(let k=1;k<=bets;k++){w+=R()<p?Math.log(1+b*f):Math.log(1-f);if(w<minw)minw=w;if(pts&&k%5===0)pts.push([k,w])}if(minw<Math.log(.5))half++;fin.push(w);if(pts)paths.push(pts)}
 const so=fin.slice().sort((a,b)=>a-b),med=Math.exp(so[200]),gr=x=>p*Math.log(1+b*x)+q*Math.log(1-x);
 const all=paths.flat().map(z=>z[1]),lo=Math.min(...all,-1),hi=Math.max(...all,1);
 chart(c.svg(0),{L:44,xr:[0,bets],yr:[lo,hi],lines:paths.map((a,i)=>({p:a,c:i?"#9fb4ea":"#ff5c97",w:i?1.1:2,o:i?.55:1})).concat([{p:[[0,0],[bets,0]],c:"#7d8fbf",w:1,dash:1}]),yt:ticks(lo,hi,4),yf:t=>"×"+fmt(Math.exp(t)),xt:[0,250,500],xlab:"bets",title:"Wealth, 20 of 400 runs (log scale)"});
 const fx=Math.min(.99,Math.max(fs*2.6,.05)),cur=Array.from({length:61},(_,i)=>{const x=fx*i/60;return[x,gr(x)]}),ys=cur.map(z=>z[1]).filter(isFinite);
 chart(c.svg(1),{L:50,xr:[0,fx],yr:[Math.max(Math.min(...ys),-Math.max(...ys)*3,-0.05),Math.max(...ys,1e-4)*1.25],lines:[{p:cur,c:"#ff5c97",w:2.5},{p:[[0,0],[fx,0]],c:"#7d8fbf",w:1,dash:1}],marks:[{x:fs,c:"#ffffff",t:"Kelly",end:1},{x:f,c:"#ff5c97",t:"you",dy:16}],xt:ticks(0,fx,4),xf:t=>pct(t,0),yt:ticks(0,Math.max(...ys,1e-4),2),yf:t=>f1(t*100,2)+"%",xlab:"fraction bet",title:"Growth per bet"});
 c.stats(stat("Kelly fraction",pct(fs),"(bp − q) ÷ b",1)+stat("Median final wealth","×"+fmt(med),"after "+bets+" bets")+stat("Growth per bet",f1(gr(f)*100,3)+"%","maximised at Kelly")+stat("Runs that fell below half",pct(half/400,0),"at some point"));
 c.note("Betting twice Kelly gives zero growth, and more than that loses money even with an edge. Half Kelly keeps three-quarters of the growth with far smaller drawdowns.");
},st)}};
