/* m15 deep learning */
function heatSVG(svg,title,nx,ny,colorAt,extra){const W=svg.clientWidth||420,H=svg.clientHeight||260,T=24,cw=(W-16)/nx,ch=(H-T-8)/ny;let s=`<text x="8" y="15" style="font-weight:700">${title}</text>`;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const [f,o]=colorAt(i,j);s+=`<rect x="${(8+i*cw).toFixed(1)}" y="${(T+j*ch).toFixed(1)}" width="${(cw+0.6).toFixed(1)}" height="${(ch+0.6).toFixed(1)}" fill="${f}" fill-opacity="${o}"/>`}
 if(extra)s+=extra((u)=>8+u*(W-16),(v)=>T+v*(H-T-8));svg.innerHTML=s}
const mixC=(a,b,t)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(",")})`;

SIMS.dl_net={html:()=>panel(slider("dl_n_h","Hidden units",1,32,1,8)+slider("dl_n_e","Training epochs",50,2000,50,800)+seg("ds","Dataset",[["spiral","Spirals"],["ring","Ring"],["xor","XOR"]],"spiral")+redraw),
init(root){const st={seed:2,ds:"spiral"};return wire(root,c=>{
 const H=c.get("dl_n_h"),E=c.get("dl_n_e");c.set("dl_n_h",H);c.set("dl_n_e",E);
 const R=rngF(st.seed*97+(c.seg.ds==="ring"?1:c.seg.ds==="xor"?2:0)),g=gauss(R);
 const make=n=>{const X=[],Y=[];for(let i=0;i<n;i++){const cl=i%2;let x,y;
   if(c.seg.ds==="spiral"){const t=Math.sqrt(R())*3*Math.PI,sg=cl?-1:1;x=sg*t*Math.cos(t)/10;y=sg*t*Math.sin(t)/10}
   else if(c.seg.ds==="ring"){const a=R()*2*Math.PI,r=cl?0.7+0.15*R():0.3*Math.sqrt(R());x=r*Math.cos(a);y=r*Math.sin(a)}
   else{x=R()*2-1;y=R()*2-1;Y.push((x*y>0)?1:0);X.push([x+g()*0.03,y+g()*0.03]);continue}
   X.push([x+g()*0.03,y+g()*0.03]);Y.push(cl)}return[X,Y]};
 const [X,Y]=make(160),[Xt,Yt]=make(160),Ri=rngF(st.seed*13+H);
 const W1=[],b1=[],W2=[];for(let h=0;h<H;h++){W1.push([gauss(Ri)()*1.5,gauss(Ri)()*1.5]);b1.push(0);W2.push(gauss(Ri)()/Math.sqrt(H))}let b2=0;
 const P=[W1,b1,W2],m=new Float64Array(4*H+1),v=new Float64Array(4*H+1),lr=0.03,loss=[];
 const fwd=(x)=>{const a=new Array(H);let z=b2;for(let h=0;h<H;h++){a[h]=Math.tanh(W1[h][0]*x[0]+W1[h][1]*x[1]+b1[h]);z+=W2[h]*a[h]}return[a,1/(1+Math.exp(-z))]};
 for(let e=1;e<=E;e++){const G=new Float64Array(4*H+1);let L=0;
  for(let i=0;i<X.length;i++){const [a,p]=fwd(X[i]),d=(p-Y[i])/X.length;L-=(Y[i]?Math.log(p+1e-12):Math.log(1-p+1e-12))/X.length;
   for(let h=0;h<H;h++){const gz=d*W2[h]*(1-a[h]*a[h]);G[h]+=gz*X[i][0];G[H+h]+=gz*X[i][1];G[2*H+h]+=gz;G[3*H+h]+=d*a[h]}G[4*H]+=d}
  for(let k=0;k<4*H+1;k++){m[k]=0.9*m[k]+0.1*G[k];v[k]=0.999*v[k]+0.001*G[k]*G[k];const step=lr*(m[k]/(1-Math.pow(0.9,e)))/(Math.sqrt(v[k]/(1-Math.pow(0.999,e)))+1e-8);
   if(k<H)W1[k][0]-=step;else if(k<2*H)W1[k-H][1]-=step;else if(k<3*H)b1[k-2*H]-=step;else if(k<4*H)W2[k-3*H]-=step;else b2-=step}
  if(e%10===0||e===1)loss.push([e,L])}
 const acc=(Xs,Ys)=>Xs.reduce((s,x,i)=>s+((fwd(x)[1]>0.5?1:0)===Ys[i]?1:0),0)/Xs.length;
 const ext=1.1,nx=44,ny=30,tc=[156,201,196],ac=[246,199,104];
 heatSVG(c.svg(0),"Network's probability of the amber class",nx,ny,(i,j)=>{const x=-ext+2*ext*(i+0.5)/nx,y=ext-2*ext*(j+0.5)/ny,p=fwd([x,y])[1];return[mixC(tc,ac,p),0.45]},
  (U,V)=>X.map((x,i)=>`<circle cx="${U((x[0]+ext)/(2*ext)).toFixed(1)}" cy="${V((ext-x[1])/(2*ext)).toFixed(1)}" r="3" fill="${Y[i]?"#f6c768":"#0f766e"}" stroke="#0b1530" stroke-width="0.8"/>`).join(""));
 const lm=Math.max(...loss.map(p=>p[1]));
 chart(c.svg(1),{L:46,xr:[0,E],yr:[0,lm*1.05],lines:[{p:loss,c:"#ff9e7a",w:2}],xt:ticks(0,E,4),yt:ticks(0,lm*1.05,4),yf:t=>f1(t,2),xlab:"epoch",title:"Training loss (cross-entropy)"});
 c.stats(stat("Train accuracy",pct(acc(X,Y),1),"160 points",1)+stat("Test accuracy",pct(acc(Xt,Yt),1),"160 new points")+stat("Parameters",4*H+1,"weights and biases")+stat("Final loss",f1(loss[loss.length-1][1],3),"0.693 is guessing"));
 c.note("One unit draws a single straight boundary. Each extra unit adds a bend; the spirals need around 8 or more, and too few epochs leave the boundary unfinished.");
},st)}};

SIMS.dl_opt={html:()=>panel(slider("dl_o_l","Learning rate (log₁₀)",-4,-1,0.1,-2.7)+slider("dl_o_s","Steps",100,5000,100,2000)+seg("op","Optimiser",[["gd","Gradient descent"],["mom","Momentum"],["adam","Adam"]],"gd")),
init(root){const st={seed:1,op:"gd"};return wire(root,c=>{
 const lr=10**c.get("dl_o_l"),N=c.get("dl_o_s"),op=c.seg.op;c.set("dl_o_l",lr<0.001?lr.toExponential(1):f1(lr,4));c.set("dl_o_s",N);
 const f=(x,y)=>(1-x)*(1-x)+100*(y-x*x)*(y-x*x),gr=(x,y)=>[-2*(1-x)-400*x*(y-x*x),200*(y-x*x)];
 let x=-1.5,y=2,vx=0,vy=0,mx=0,my=0,sx=0,sy=0,hit=-1,div=false;const path=[[x,y]];
 for(let t=1;t<=N;t++){const [gx,gy]=gr(x,y);
  if(op==="gd"){x-=lr*gx;y-=lr*gy}else if(op==="mom"){vx=0.9*vx-lr*gx;vy=0.9*vy-lr*gy;x+=vx;y+=vy}
  else{mx=0.9*mx+0.1*gx;my=0.9*my+0.1*gy;sx=0.999*sx+0.001*gx*gx;sy=0.999*sy+0.001*gy*gy;const b1=1-Math.pow(0.9,t),b2=1-Math.pow(0.999,t);x-=lr*(mx/b1)/(Math.sqrt(sx/b2)+1e-8);y-=lr*(my/b1)/(Math.sqrt(sy/b2)+1e-8)}
  if(!isFinite(x)||!isFinite(y)||Math.abs(x)>1e3||Math.abs(y)>1e3){div=true;break}
  if(t%Math.max(1,Math.floor(N/400))===0)path.push([x,y]);if(hit<0&&Math.hypot(x-1,y-1)<1e-2)hit=t}
 const nx=50,ny=34,x0=-2,x1=2,y0=-1,y1=3,lo=[11,21,48],hi=[156,201,196];
 heatSVG(c.svg(0),"Path over the Rosenbrock valley (darker is lower)",nx,ny,(i,j)=>{const xx=x0+(x1-x0)*(i+0.5)/nx,yy=y1-(y1-y0)*(j+0.5)/ny,v=Math.log10(f(xx,yy)+1e-3);return[mixC(lo,hi,Math.min(1,Math.max(0,(v+1)/4))),0.85]},
  (U,V)=>{const pts=path.filter(p=>p[0]>=x0&&p[0]<=x1&&p[1]>=y0&&p[1]<=y1).map(p=>`${U((p[0]-x0)/(x1-x0)).toFixed(1)},${V((y1-p[1])/(y1-y0)).toFixed(1)}`).join(" ");
   return`<polyline points="${pts}" fill="none" stroke="#ff9e7a" stroke-width="2"/><circle cx="${U(3/4)}" cy="${V(2/4)}" r="5" fill="#f6c768"/><circle cx="${U(0.5/4)}" cy="${V(1/4)}" r="4" fill="#ffffff"/>`});
 const fx=path.map((p,i)=>[i*Math.max(1,Math.floor(N/400)),Math.log10(Math.max(f(p[0],p[1]),1e-12))]).filter(p=>isFinite(p[1]));
 const fy=fx.map(p=>p[1]),ylo=Math.max(-12,Math.min(...fy)),yhi=Math.max(...fy,1);
 chart(c.svg(1),{L:46,xr:[0,N],yr:[ylo,yhi],lines:[{p:fx,c:"#f6c768",w:2}],xt:ticks(0,N,4),yt:ticks(ylo,yhi,4),yf:t=>"10^"+fmt(t),xlab:"step",title:"Loss along the path (log scale)"});
 c.stats(stat("Reached the minimum",div?"diverged":hit>0?"after "+hit+" steps":"not yet","within 0.01 of (1, 1)",1)+stat("Final loss",div?"infinite":f(x,y).toExponential(2),"")+stat("Final point",div?"off the map":"("+f1(x,3)+", "+f1(y,3)+")","target (1, 1)"));
 c.note(op==="gd"?"Plain gradient descent rushes into the valley, then crawls along its flat floor. Push the learning rate above about 0.003 and it overshoots and blows up.":op==="mom"?"Momentum builds speed along the floor; too much speed and it swings across the valley walls.":"Adam scales each coordinate's step by its recent gradient size, so it copes with the steep walls and the flat floor at once.");
},st)}};

SIMS.dl_leak={html:()=>panel(slider("dl_l_k","Neighbours k",1,50,1,5)+seg("sp","Split",[["shuf","Shuffled"],["time","By time"]],"shuf")+redraw),
init(root){const st={seed:4,sp:"shuf"};return wire(root,c=>{
 const k=c.get("dl_l_k");c.set("dl_l_k",k);
 const R=rngF(st.seed*577),g=gauss(R),T=1400,r=[],cs=[0];for(let i=0;i<T;i++){r.push(0.01*g());cs.push(cs[i]+r[i])}
 const ts=[];for(let t=250;t<T-20;t++)ts.push(t);
 const F=[60,120,250].map(L=>ts.map(t=>cs[t]-cs[t-L]));F.push(ts.map(t=>{let s=0,s2=0;for(let i=t-60;i<t;i++){s+=r[i];s2+=r[i]*r[i]}return Math.sqrt(s2/60-(s/60)**2)}));
 const Z=F.map(a=>{const m=mean(a),s=Math.sqrt(vari(a));return a.map(x=>(x-m)/s)}),X=ts.map((_,i)=>Z.map(z=>z[i])),Y=ts.map(t=>cs[t+20]-cs[t]),n=X.length;
 const run=(tr,te)=>{const nb=te.map(i=>{const d=tr.map(j=>{let s=0;for(let q=0;q<4;q++){const e=X[i][q]-X[j][q];s+=e*e}return[s,j]});d.sort((a,b)=>a[0]-b[0]);return d.slice(0,50).map(p=>Y[p[1]])});
  const yt=te.map(i=>Y[i]),my=mean(yt),vy=yt.reduce((s,y)=>s+(y-my)**2,0);
  const r2=kk=>{let e=0;nb.forEach((v,i)=>{let s=0;for(let q=0;q<kk;q++)s+=v[q];e+=(s/kk-yt[i])**2});return 1-e/vy};
  return{r2,pred:kk=>nb.map(v=>v.slice(0,kk).reduce((a,b)=>a+b,0)/kk),yt}};
 const perm=Array.from({length:n},(_,i)=>i);const R2=rngF(st.seed*31);for(let i=n-1;i>0;i--){const j=Math.floor(R2()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
 const cut=Math.floor(0.7*n),S=run(perm.slice(0,cut),perm.slice(cut)),Tm=run(perm.map((_,i)=>i).slice(0,cut-20),perm.map((_,i)=>i).slice(cut));
 const use=c.seg.sp==="shuf"?S:Tm,pr=use.pred(k),lim=Math.max(...use.yt.map(Math.abs),...pr.map(Math.abs))*1.05;
 chart(c.svg(0),{L:46,xr:[-lim,lim],yr:[-lim,lim],lines:[{p:[[-lim,-lim],[lim,lim]],c:"#ffffff",w:1,o:.5,dash:1}],dots:use.yt.map((y,i)=>[pr[i],y,c.seg.sp==="shuf"?"#ff9e7a":"#9cc9c4",2.4,.7]),xt:ticks(-lim,lim,4),yt:ticks(-lim,lim,4),yf:t=>pct(t,0),xf:t=>pct(t,0),xlab:"prediction",title:"Test set: outcome against prediction"});
 const ks=[1,2,3,5,8,12,20,30,50],l1=ks.map(q=>[q,S.r2(q)]),l2=ks.map(q=>[q,Tm.r2(q)]),all=[...l1,...l2].map(p=>p[1]),ylo=Math.min(-0.6,...all),yhi=Math.max(0.8,...all);
 chart(c.svg(1),{L:46,xr:[1,50],yr:[ylo,yhi],lines:[{p:l1,c:"#ff9e7a",w:2.5},{p:l2,c:"#9cc9c4",w:2.5},{p:[[1,0],[50,0]],c:"#ffffff",w:1,o:.5}],dots:[[k,(c.seg.sp==="shuf"?S:Tm).r2(k),"#f6c768",5,1]],xt:[1,10,20,30,40,50],yt:ticks(ylo,yhi,4),yf:t=>f1(t,1),xlab:"neighbours k",title:"Test R²: shuffled (coral) against by time (teal)"});
 c.stats(stat("Test R², shuffled",f1(S.r2(k),3),"looks like skill",1)+stat("Test R², by time",f1(Tm.r2(k),3),"with a 20-day purge")+stat("True predictability","none","prices are a random walk")+stat("Test days",n-cut,""));
 c.note("Shuffling puts each test day next to training days from the day before and after, with nearly the same features and 19 of 20 days of the same target. The model copies them. Split by time and the skill disappears.");
},st)}};

SIMS.dl_attn={html:()=>panel(slider("dl_a_d","Dimension d (log₂)",1,9,1,6)+seg("sc","Scaling",[["on","Divide by √d"],["off","No scaling"]],"on")+redraw),
init(root){const st={seed:6,sc:"on"};return wire(root,c=>{
 const ld=c.get("dl_a_d"),d=2**ld,scale=c.seg.sc==="on";c.set("dl_a_d","d = "+d);
 const R=rngF(st.seed*211+ld),g=gauss(R),M=20,q=Array.from({length:d},g),K=Array.from({length:M},()=>Array.from({length:d},g));
 const sm=s=>{const mx=Math.max(...s),e=s.map(x=>Math.exp(x-mx)),t=e.reduce((a,b)=>a+b);return e.map(x=>x/t)};
 const sc=K.map(k=>k.reduce((s,x,i)=>s+x*q[i],0)/(scale?Math.sqrt(d):1)),w=sm(sc),ent=-w.reduce((s,x)=>s+(x>0?x*Math.log(x):0),0);
 chart(c.svg(0),{L:40,xr:[0.4,M+0.6],yr:[0,1],bars:w.map((y,i)=>({a:i+0.6,b:i+1.4,y,c:y===Math.max(...w)?"#ff9e7a":"#f6c768"})),xt:[1,5,10,15,20],yt:[0,0.25,0.5,0.75,1],yf:t=>pct(t,0),xlab:"key",title:"Softmax weights of one query over 20 keys"});
 const Rr=rngF(st.seed*7),gg=gauss(Rr),curve=(sc2)=>{const out=[];for(let L=1;L<=9;L++){const dd=2**L;let mw=0;for(let r=0;r<60;r++){const qq=Array.from({length:dd},gg);const s=[];for(let m=0;m<M;m++){let z=0;for(let i=0;i<dd;i++)z+=qq[i]*gg();s.push(z/(sc2?Math.sqrt(dd):1))}mw+=Math.max(...sm(s))/60}out.push([L,mw])}return out};
 const cOn=curve(true),cOff=curve(false);
 chart(c.svg(1),{L:40,xr:[1,9],yr:[0,1],lines:[{p:cOn,c:"#9cc9c4",w:2.5},{p:cOff,c:"#ff9e7a",w:2.5}],dots:[[ld,Math.max(...w),"#f6c768",5,1]],xt:[1,3,5,7,9],xf:t=>String(2**t),yt:[0,0.25,0.5,0.75,1],yf:t=>pct(t,0),xlab:"dimension d",title:"Average largest weight: scaled (teal), unscaled (coral)"});
 c.stats(stat("Largest weight",pct(Math.max(...w),1),"of 20 keys",1)+stat("Entropy",f1(ent,2),"maximum "+f1(Math.log(M),2))+stat("Score spread",f1(Math.sqrt(vari(sc)),2),scale?"about 1 after scaling":"about √d = "+f1(Math.sqrt(d),1))+stat("Gradient size",f1(w.reduce((s,x)=>s+x*(1-x),0),3),"Σ a(1 − a): near 0 when one-hot"));
 c.note(scale?"Dividing by √d keeps the scores' spread near 1 at every dimension, so the weights stay spread out and trainable.":"Without scaling, scores spread out like √d and the softmax puts nearly all its weight on one key. Its gradient then vanishes, and the layer stops learning.");
},st)}};

SIMS.dl_snr={html:()=>panel(slider("dl_s_s","Signal strength",0,1,0.05,0.3)+slider("dl_s_k","Neighbours k",1,150,1,10)+redraw),
init(root){const st={seed:8};return wire(root,c=>{
 const s=c.get("dl_s_s"),k=c.get("dl_s_k");c.set("dl_s_s",f1(s,2));c.set("dl_s_k",k);
 const R=rngF(st.seed*389),g=gauss(R),n=300,fn=x=>s*Math.sin(1.3*x);
 const mk=()=>{const a=[];for(let i=0;i<n;i++){const x=R()*6-3;a.push([x,fn(x)+g()])}return a.sort((p,q)=>p[0]-q[0])};
 const tr=mk(),te=mk(),xs=tr.map(p=>p[0]);
 const knn=(x,kk,excl)=>{let lo=0,hi=n;while(lo<hi){const m=(lo+hi)>>1;if(xs[m]<x)lo=m+1;else hi=m}let L=lo-1,Rr=lo,sum=0,cnt=0;
  while(cnt<kk&&(L>=0||Rr<n)){if(Rr>=n||(L>=0&&x-xs[L]<=xs[Rr]-x)){sum+=tr[L][1];L--}else{sum+=tr[Rr][1];Rr++}cnt++}return sum/cnt};
 const r2=(set,kk)=>{const m=mean(set.map(p=>p[1]));let e=0,v=0;set.forEach(p=>{e+=(knn(p[0],kk)-p[1])**2;v+=(p[1]-m)**2});return 1-e/v};
 const fit=[];for(let x=-3;x<=3.001;x+=0.03)fit.push([x,knn(x,k)]);const truth=fit.map(p=>[p[0],fn(p[0])]);
 const ylo=-3.5,yhi=3.5;
 chart(c.svg(0),{L:36,xr:[-3,3],yr:[ylo,yhi],dots:tr.map(p=>[p[0],p[1],"#ffffff",1.8,.35]),lines:[{p:truth,c:"#f6c768",w:2.5},{p:fit,c:"#9cc9c4",w:2.5}],xt:[-3,-1.5,0,1.5,3],yt:[-3,-1.5,0,1.5,3],xlab:"feature",title:"Data, true signal (amber), fit (teal)"});
 const ks=[1,2,3,5,8,12,20,30,50,80,120,150],ins=ks.map(q=>[q,r2(tr,q)]),out=ks.map(q=>[q,r2(te,q)]);
 const trueR2=(()=>{const m=mean(te.map(p=>p[1]));let e=0,v=0;te.forEach(p=>{e+=(fn(p[0])-p[1])**2;v+=(p[1]-m)**2});return 1-e/v})();
 const all=[...ins,...out].map(p=>p[1]),lo=Math.max(-1,Math.min(...all,-0.1)),hi=Math.min(1,Math.max(...all,0.2));
 chart(c.svg(1),{L:40,xr:[1,150],yr:[lo,hi],lines:[{p:ins,c:"#ff9e7a",w:2.5},{p:out,c:"#9cc9c4",w:2.5},{p:[[1,trueR2],[150,trueR2]],c:"#f6c768",w:1.5,dash:1},{p:[[1,0],[150,0]],c:"#ffffff",w:1,o:.5}],dots:[[k,r2(te,k),"#f6c768",5,1]],xt:[1,50,100,150],yt:ticks(lo,hi,4),yf:t=>f1(t,2),xlab:"neighbours k (small = flexible)",title:"R²: in sample (coral), out of sample (teal)"});
 c.stats(stat("Out-of-sample R²",f1(r2(te,k),3),"at this k",1)+stat("In-sample R²",f1(r2(tr,k),3),"flatters flexible fits")+stat("True signal's R²",f1(trueR2,3),"the most anyone can get")+stat("Best k here",String(ks[out.reduce((b,p,i)=>p[1]>out[b][1]?i:b,0)]),"by out-of-sample R²"));
 c.note("With a weak signal, small k chases noise: in-sample R² is high and out-of-sample R² is negative. Only heavy smoothing gets close to the true signal's R², which is the lesson for return prediction.");
},st)}};
