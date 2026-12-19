/* ---------- app: data, state, routing ---------- */
const $=i=>document.getElementById(i);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const byId=Object.fromEntries(M.map(m=>[m.id,m]));
const num=id=>+id.slice(1);
// lesson 5 comes from the first version's lesson, in the same format
Object.assign(LESSONS.find(l=>l.id==="p5"),P5,{sim:"gbm",static:false});
// modules with full lessons; more are added as they are built
const MODLES={m01:LESSONS};
for(const [k,v] of Object.entries(typeof EXTRA_MODS==="object"?EXTRA_MODS:{}))MODLES[k]=v;
Object.entries(MODLES).forEach(([mid,ls])=>ls.forEach(l=>l.mod=mid));
const ALLLES=Object.values(MODLES).flat();
const LES=Object.fromEntries(ALLLES.map(l=>[l.id,l]));
if(typeof XVIDS==="object")for(const [k,v] of Object.entries(XVIDS)){const l=ALLLES.find(x=>x.id===k);if(l&&(!l.vids||!l.vids.length))l.vids=v}
const modShort=mid=>mid==="m01"?"Probability":mid==="sprint"?"Interview sprint":byId[mid].name;
const SPRINT=[
 ["sp1","Interview sprint: mock interviews and spaced review",25,[["Run two timed mocks a week in the Practice tab",.4],["Clear your daily review cards every day",.3],["Redo every missed question until it sticks",.3]]],
 ["sp2","Written proofs: probability, combinatorics and game theory",20,[["Write full solutions to 15 Graviton-style problems",.6],["Get two written solutions checked, by a friend or the tutor",.4]]],
 ["sp3","Coding practice: timed NeetCode mediums",20,[["Solve 25 medium problems at 25 minutes each",.7],["Re-solve the ones you missed a week later",.3]]],
 ["sp4","IMC Prosperity and peak interview prep",38,[["Play IMC Prosperity, about 50 hours over its two weeks",.7],["Write up your Prosperity strategy for your CV and outreach",.3]]],
 ["sp5","Interview season: stay sharp until offers land",119,[["Mental maths drill daily and one mock a week",.4],["Prepare each firm from its interview guide",.3],["Review your notes after every interview",.3]]]];
const SPR=Object.fromEntries(SPRINT.map(x=>[x[0],x]));
const ROUTE_ORDER=["m19","m03","m04","m20","m12","m14","sp1","sp2","sp3","sp4","sp5","m02","m05","m06","m07","m16","m17","m21","m08","m09","m11","m13","m18","m10","m15"];
const curOrder=()=>S.settings.order==="mfe"?ORDER:ROUTE_ORDER;
const allOrder=()=>[...new Set(["m01",...curOrder().filter(x=>!SPR[x]),"m19","m20"])];
const VIEW=$("view");
/* ---------- day and night mode ---------- */
const TKEY="qf-theme";
function applyTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem(TKEY,t)}catch(e){}}
applyTheme((()=>{try{return localStorage.getItem(TKEY)}catch(e){return null}})()||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"));
const PALS=[["volt","Volt","#08090a","#c3f53c","#ecede8"],["graphite","Graphite","#08090a","#ecede8","#6c6e69"],["ocean","Ice","#08090a","#8ab4ff","#ecede8"],["emerald","Mint","#08090a","#5eead4","#ecede8"],["royal","Iris","#08090a","#b6a6ff","#ecede8"],["sunset","Ember","#08090a","#ff8a4c","#ecede8"],];
function applyPal(p){document.documentElement.dataset.pal=p;try{localStorage.setItem("qf-pal",p)}catch(e){}}
applyPal((()=>{try{if(!localStorage.getItem("qf-v7")){localStorage.setItem("qf-v7","1");return "volt"}return localStorage.getItem("qf-pal")}catch(e){return null}})()||"volt");
const ICO={search:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',pal:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7.5" cy="11" r="1.4" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1.4" fill="currentColor"/><circle cx="15" cy="7.8" r="1.4" fill="currentColor"/></svg>',sun:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>',moon:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="currentColor"/></svg>',clock:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4.5l3 2M9.5 2.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>'};

Object.assign(ICO,{
home:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
book:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.7 1.5 1.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
cards:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3.5" y="6.5" width="13" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M7.5 3.5h10a3 3 0 0 1 3 3v11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="m8 13.5 2 2 3.5-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
route:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="6" cy="18" r="2.4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="18" cy="6" r="2.4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.4 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
grid:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>',
chat:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
dots:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="5.5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18.5" cy="12" r="1.8" fill="currentColor"/></svg>',
flame:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3c.6 3.2 4.8 5.2 4.8 10a4.8 4.8 0 0 1-9.6 0c0-2.3 1.2-3.7 2.3-4.8.3 1.7 1.1 2.6 2 2.9C11.6 8.8 11 6 12 3z" fill="currentColor"/></svg>'});
/* ---------- state ---------- */
const KEY="qf-state-v2";
const DEF={settings:{start:"2027-01-05",wd:2.5,we:6,ivwd:30,ivwe:90,stretch:false,anchor:"",breaks:"",order:"route"},done:{},mods:{},updated:0};
let S=JSON.parse(JSON.stringify(DEF));
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);S={...S,...o,settings:{...S.settings,...(o.settings||{})}}}else{const old=JSON.parse(localStorage.getItem("qf-progress")||"{}");if(old&&typeof old==="object")S.mods=old}}catch(e){}
function mig(){const t=S.settings;if(t.start==="2026-12-17"){t.start="2027-01-05";if(t.anchor&&t.anchor<"2027-01-05")t.anchor=""}}mig();
let chat=[];try{chat=JSON.parse(localStorage.getItem("qf-chat")||"[]")||[]}catch(e){}
let db=null,docRef=null,dbTimer=0;
const AUTH={on:false,user:null,open:null,busy:false};
ICO.user='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20.5c1.4-3.6 4.4-5.5 8-5.5s6.6 1.9 8 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function applyRemote(o,force){if(!o||(!force&&(o.updated||0)<=(S.updated||0)))return false;S={settings:{...DEF.settings,...(o.settings||{})},done:{...(o.done||{})},mods:{...(o.mods||{})},focus:{...(force?{}:S.focus||{}),...(o.focus||{})},rmg:{...(force?{}:S.rmg||{}),...(o.rmg||{})},ms:{...(force?{}:S.ms||{}),...(o.ms||{})},srs:{...(force?{}:S.srs||{}),...(o.srs||{})},deck:o.deck||(force?[]:S.deck)||[],deckL:{...(force?{}:S.deckL||{}),...(o.deckL||{})},mocks:o.mocks||(force?[]:S.mocks)||[],mm:o.mm||(force?[]:S.mm)||[],notes:{...(force?{}:S.notes||{}),...(o.notes||{})},conf:{...(force?{}:S.conf||{}),...(o.conf||{})},last:o.last||(force?null:S.last)||null,updated:o.updated||0};mig();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(typeof route==="function")route();return true}
function stateOut(){return{settings:S.settings,done:S.done,mods:S.mods,focus:S.focus||{},rmg:S.rmg||{},ms:S.ms||{},srs:S.srs||{},deck:S.deck||[],deckL:S.deckL||{},mocks:S.mocks||[],mm:S.mm||[],notes:S.notes||{},conf:S.conf||{},last:S.last||null,updated:S.updated}}
function save(){S.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
 if(docRef){clearTimeout(dbTimer);dbTimer=setTimeout(()=>{docRef.set(stateOut()).catch(()=>{})},800)}}
(async()=>{try{
 if(!self.claude?.use)return;
 const [d,u]=await Promise.all([claude.use("db"),claude.use("user")]);if(!d||!u)return;
 const id=await u.id();if(!id)return;db=d;const ref=d.doc(`data/users/${id}/state`);
 const snap=await Promise.race([ref.get(),new Promise((_,r)=>setTimeout(()=>r(new Error("timeout")),10000))]);
 docRef=ref;
 if(snap.exists)applyRemote(snap.data());
}catch(e){}})();

/* ---------- dates ---------- */
const D=s=>{const [y,m,d]=s.split("-").map(Number);return Date.UTC(y,m-1,d)};
const iso=t=>new Date(t).toISOString().slice(0,10);
const DAY=864e5;
const todayISO=()=>{const n=new Date();return iso(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))};
const nice=s=>new Date(D(s)).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});
const niceY=s=>new Date(D(s)).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
function breaks(){return S.settings.breaks.split("\n").map(l=>l.match(/(\d{4}-\d{2}-\d{2})\s*(?:to|-|–)?\s*(\d{4}-\d{2}-\d{2})?/)).filter(Boolean).map(m=>[D(m[1]),D(m[2]||m[1])])}
function cap(t,br){if(br.some(([a,b])=>t>=a&&t<=b))return[0,0];const w=new Date(t).getUTCDay(),we=w===0||w===6,st=S.settings;
 const tot=we?+st.we:+st.wd,iv=(we?+st.ivwe:+st.ivwd)/60;return[Math.max(0,tot-iv),iv]}

/* ---------- units and tasks ---------- */
const LT=[["watch","Watch the videos",.25],["learn","Work through intuition and maths",.3],["code","Run and change the code",.2],["probs","Do the practice questions",.25]];
const MT=[["watch","Watch the videos",.2],["learn","Study the key ideas",.3],["probs","Do the interview questions",.2],["proj","Build the code project",.3]];
function lifeHTML(id){const x=(typeof LIFE!=="undefined")&&LIFE[id];if(!x)return"";
 return `<div class="life"><h4>Make it click</h4><div class="life-g">
 <article class="lc fin"><span class="lk">In the markets</span>${x.fin}</article>
 <article class="lc main"><span class="lk">In everyday life</span>${x.life}</article>
 <article class="lc"><span class="lk">Quick analogy</span>${x.a2}</article>
 <article class="lc"><span class="lk">Another way to see it</span>${x.a3}</article></div></div>`}
function units(){
 const u=[],addL=(mid,stretch)=>MODLES[mid].forEach(l=>u.push({id:l.id,mod:mid,name:modShort(mid)+" "+l.n+": "+l.title,hours:l.hours,kind:"lesson",href:"#"+l.id,stretch}));
 addL("m01",false);
 let after=false;curOrder().forEach(id=>{if(SPR[id]){const x=SPR[id];u.push({id,mod:"sprint",name:x[1],hours:x[2],kind:"sprint",href:"#practice",tl:x[3].map(([l,f],i)=>["t"+i,l,f])});if(id==="sp5")after=true;return}const m=byId[id];if(m.stretch&&!S.settings.stretch)return;const n0=u.length;if(MODLES[id])addL(id,!!m.stretch);else u.push({id,mod:id,name:"Module "+num(id)+": "+m.name,hours:m.hours,kind:"module",href:"#"+id,stretch:!!m.stretch});if(after)u.slice(n0).forEach(x=>x.depth=true)});
 return u}
function plan(){
 const br=breaks(),U=units(),tasks=[];
 U.forEach(u=>(u.kind==="lesson"?LT:u.kind==="sprint"?u.tl:MT).forEach(([k,label,fr])=>tasks.push({id:u.id+":"+k,unit:u,label,hours:+(u.hours*fr).toFixed(2)})));
 const st=S.settings,start=D(st.start||"2027-01-05"),anchor=Math.max(start,st.anchor?D(st.anchor):start);
 let d=anchor,left=cap(d,br)[0],guard=0;
 for(const t of tasks){
  if(S.done[t.id]){t.done=S.done[t.id];continue}
  let need=t.hours;t.from=null;
  while(need>1e-9&&guard<5000){if(left<=1e-9){d+=DAY;left=cap(d,br)[0];guard++;continue}if(t.from===null)t.from=iso(d);const take=Math.min(left,need);need-=take;left-=take}
  t.due=iso(d);if(!t.from)t.from=t.due;
 }
 U.forEach(u=>{const ts=tasks.filter(t=>t.unit===u);u.tasks=ts;u.doneH=ts.filter(t=>t.done).reduce((a,t)=>a+t.hours,0);const open=ts.filter(t=>!t.done);u.from=open.length?open[0].from:null;u.due=open.length?open[open.length-1].due:null});
 // weekly interview track from the start date until the last due date or 15 June 2027, whichever is later
 const end=Math.max(D("2027-06-13"),...tasks.filter(t=>t.due).map(t=>D(t.due))),iv=[];
 const sunday=t=>{const w=new Date(t).getUTCDay();return t+((7-w)%7)*DAY};
 let ws=start,w=0;while(ws<=end&&w<60){const due=sunday(ws),id="iv-w"+(w+1);iv.push({id,week:w+1,from:iso(ws),due:iso(due),done:S.done[id],...ivWeek(w)});ws=due+DAY;w++}
 return{tasks,units:U,iv}}
const DSA=["Arrays and hashing","Two pointers","Sliding window","Stack","Binary search","Linked lists","Trees","Tries","Heaps and priority queues","Backtracking","Graphs","Advanced graphs","1-D dynamic programming","2-D dynamic programming","Greedy","Intervals","Maths and geometry","Bit manipulation"];
const PZ=["counting and combinatorics","conditional probability and Bayes","expected value with indicators","states and recursions (Markov chains)","stopping times and martingales","order statistics and extremes","geometric probability","betting games and Kelly sizing","market making: quote a fair price and a spread","estimation questions (Fermi problems)","game theory and auctions","mental arithmetic speed (fractions, squares, percentages)"];
function ivWeek(w){return{dsa:DSA[w%DSA.length],pz:PZ[w%PZ.length],label:`Interview week ${w+1}: ${DSA[w%DSA.length]} from the NeetCode 150 list, 6 puzzles on ${PZ[w%PZ.length]}, and 20 minutes of mental maths a day (Practice tab)`}}

/* ---------- shell ---------- */
const TABS=[["plan","Today"],["learn","Learn"],["practice","Practice"],["roadmap","Roadmap"],["map","Map"],["tutor","Tutor"]];
function tabFor(h){if(h==="plan"||!h)return"plan";if(LES[h]||h==="learn"||h==="prob")return"learn";if(h==="tutor")return"tutor";if(h==="roadmap")return"roadmap";if(h==="practice")return"practice";return"map"}
const NAV=[["plan","Today","home"],["learn","Learn","book"],["practice","Practice","cards"],["roadmap","Roadmap","route"],["map","Map","grid"],["tutor","Tutor","chat"]];
function acctBtn(){return AUTH.on?`<button class="ibtn acct${AUTH.user?" in":""}" data-act="acct" type="button" aria-label="${AUTH.user?"Your account":"Sign in"}">${AUTH.user&&AUTH.user.photoURL?`<img src="${esc(AUTH.user.photoURL)}" alt="" referrerpolicy="no-referrer">`:AUTH.user?`<span class="ini">${esc((AUTH.user.displayName||AUTH.user.email||"?").trim()[0].toUpperCase())}</span>`:ICO.user}</button>`:""}
function toolBtns(){const dk=document.documentElement.dataset.theme==="dark";return`<button class="ibtn" data-act="search" type="button" aria-label="Search (Ctrl K)">${ICO.search}</button><button class="ibtn" data-act="timer" type="button" aria-label="Study timer" aria-expanded="${!tmEl.hidden}">${ICO.clock}<span class="tmr-mini">${TM.end?mmss(tmLeft()):""}</span></button><button class="ibtn" data-act="pal" type="button" aria-label="Colour palette" aria-expanded="${!palEl.hidden}">${ICO.pal}</button><button class="ibtn" data-act="theme" type="button" aria-label="${dk?"Switch to day mode":"Switch to night mode"}">${dk?ICO.sun:ICO.moon}</button>`}
function shell(h){const cur=tabFor(h),title=h&&LES[h]?modShort(LES[h].mod):(NAV.find(n=>n[0]===cur)||["","Today"])[1];
 $("tabs").innerHTML=`<aside class="side" aria-label="Main"><a class="brand" href="#plan"><b class="wm">quant<em>.</em></b><small>From the ground up</small></a>
 <div class="side-nav">${NAV.map(([k,t,ic])=>`<a href="#${k}" aria-current="${cur===k?"page":"false"}">${ICO[ic]}<span>${t}</span></a>`).join("")}</div>
 <div class="side-foot"><div class="side-tools">${toolBtns()}</div>${acctBtn()?`<div class="side-acct">${acctBtn()}<span>${AUTH.user?esc((AUTH.user.displayName||AUTH.user.email||"").split(/[ @]/)[0]):"Sign in"}</span></div>`:""}</div></aside>
 <header class="topbar"><a class="brand mini" href="#plan" aria-label="Today"><b class="wm">q<em>.</em></b></a><b class="tb-title">${esc(title)}</b><span class="tb-tools"><button class="ibtn" data-act="search" type="button" aria-label="Search">${ICO.search}</button><button class="ibtn" data-act="timer" type="button" aria-label="Study timer">${ICO.clock}<span class="tmr-mini">${TM.end?mmss(tmLeft()):""}</span></button>${acctBtn()}</span></header>
 <nav class="bnav" aria-label="Main">${NAV.slice(0,4).map(([k,t,ic])=>`<a href="#${k}" aria-current="${cur===k?"page":"false"}">${ICO[ic]}<span>${t}</span></a>`).join("")}<button type="button" data-act="more" aria-current="${cur==="map"||cur==="tutor"?"page":"false"}">${ICO.dots}<span>More</span></button></nav>`}
let cleanup=[];
function route(){
 cleanup.forEach(f=>{try{f()}catch(e){}});cleanup=[];
 const h=location.hash.slice(1).split("/")[0];shell(h);
 if(LES[h])lessonView(h);else if(h.startsWith("ov-")&&byId[h.slice(3)])overviewView(h.slice(3));else if(h==="prob"||h==="learn")learnView();else if(h==="tutor")tutorView();else if(h==="roadmap")roadmapView();else if(h==="practice")practiceView();else if(h==="map"||byId[h])mapView(byId[h]?h:null);else planView();
 renderMath(VIEW);
 VIEW.classList.remove("enter");void VIEW.offsetWidth;VIEW.classList.add("enter");
 afterRender();
 const sub=location.hash.split("/")[1];if(sub&&!LES[h]&&$(sub)){const el=$(sub);if(el.tagName==="DETAILS")el.open=true;setTimeout(()=>el.scrollIntoView({block:"start"}),60)}
}
const RM=matchMedia("(prefers-reduced-motion: reduce)");
function splitWords(el){if(!el||el.dataset.split)return;let i=0;const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(p=>{if(!p)return;if(/^\s+$/.test(p))f.appendChild(document.createTextNode(p));else{const w=document.createElement("span");w.className="w";w.style.setProperty("--w",i++);w.textContent=p;f.appendChild(w)}});c.replaceWith(f)}else if(c.nodeType===1&&!c.classList.contains("katex"))walk(c)})};walk(el);el.dataset.split="1"}
function afterRender(){
 let i=0;VIEW.querySelectorAll("main .wrap > *, header .wrap > *").forEach(el=>{if(i<14)el.style.setProperty("--i",i++)});
 VIEW.querySelectorAll(".lesson section>h3,#view section>h3").forEach(h=>{if(h.querySelector(".sn"))return;const m=h.firstChild&&h.firstChild.nodeType===3&&h.firstChild.textContent.match(/^(\d+)\.\s*/);if(m){h.firstChild.textContent=h.firstChild.textContent.slice(m[0].length);const sn=document.createElement("span");sn.className="sn";sn.textContent=String(m[1]).padStart(2,"0")+" /";h.prepend(sn)}});
 if(RM.matches)return;
 splitWords(VIEW.querySelector("h1"));
 VIEW.querySelectorAll("[data-count]").forEach(b=>{const to=+b.dataset.count;if(!(to>1))return;const t0=performance.now(),dur=700;const step=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);b.textContent=Math.round(to*e);if(k<1)requestAnimationFrame(step)};b.textContent="0";requestAnimationFrame(step)});
 VIEW.querySelectorAll(".ring-fg").forEach(c=>{const off=c.getAttribute("stroke-dashoffset");c.style.strokeDashoffset=c.style.getPropertyValue("--c");requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.transition="stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)";c.style.strokeDashoffset=off}))});
}
function navigate(){const go=()=>{route();if(!location.hash.includes("/"))scrollTo(0,0)};if(document.startViewTransition&&!RM.matches){document.startViewTransition(go)}else go()}
function renderMath(el){if(window.renderMathInElement){try{renderMathInElement(el,{delimiters:[{left:"$$",right:"$$",display:true},{left:"\\(",right:"\\)",display:false}],throwOnError:false})}catch(e){}}}
addEventListener("hashchange",navigate);

/* ---------- task list rendering ---------- */
const lateCls=t=>!t.done&&t.due<todayISO()?" late":"";
function taskLi(t,showUnit=true){
 const meta=t.done?"Done "+nice(t.done):(t.due<todayISO()?"Was due "+nice(t.due):"Due "+nice(t.due))+(t.hours?` · about ${fmtH(t.hours)}`:"");
 return`<li class="${t.done?"isdone":""}${lateCls(t)}"><input type="checkbox" data-task="${t.id}" ${t.done?"checked":""} aria-label="Mark done: ${esc(t.label)}"><span class="tx">${showUnit&&t.unit?`<a href="${t.unit.href}">${esc(t.unit.name)}</a><br>`:""}${esc(t.label)}<span class="meta">${meta}</span></span></li>`}
const fmtH=h=>h>=1?(+h.toFixed(1))+" h":Math.round(h*60)+" min";
function toggleTask(id,on){if(on)S.done[id]=todayISO();else delete S.done[id];save()}
VIEW.addEventListener("change",e=>{const c=e.target.closest("[data-ms]");if(!c)return;S.ms=S.ms||{};if(c.checked)S.ms[c.dataset.ms]=todayISO();else delete S.ms[c.dataset.ms];save();const y=scrollY;route();scrollTo(0,y)});
VIEW.addEventListener("click",e=>{const a=e.target.closest("[data-msall]");if(a&&$("msbox")){$("msbox").innerHTML=msHTML(todayISO());a.remove()}});
VIEW.addEventListener("click",e=>{const b=e.target.closest("#add-rev");if(!b)return;const id=location.hash.slice(1).split("/")[0];if(!LES[id])return;S.deckL=S.deckL||{};S.deckL[id]=1;save();b.textContent="In your review deck";b.disabled=true});
VIEW.addEventListener("change",e=>{const c=e.target.closest("[data-task]");if(!c)return;toggleTask(c.dataset.task,c.checked);
 const li=c.closest("li,label");if(c.checked){if(navigator.vibrate)try{navigator.vibrate(12)}catch(x){}if(!RM.matches)burst(c)}
 if(li)li.classList.add(c.checked?"ticked":"unticked");
 clearTimeout(tickT);tickT=setTimeout(()=>{const y=scrollY;route();scrollTo(0,y)},RM.matches?0:520)});
let tickT=0;
function burst(el){const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,cols=["var(--acc)","var(--pink)","var(--mint)","var(--sky)"];
 for(let k=0;k<10;k++){const d=document.createElement("i");d.className="spark";const a=k/10*Math.PI*2+Math.random()*.4,dist=22+Math.random()*16;
  d.style.cssText=`left:${cx}px;top:${cy}px;background:${cols[k%4]};--dx:${Math.cos(a)*dist}px;--dy:${Math.sin(a)*dist}px`;document.body.appendChild(d);setTimeout(()=>d.remove(),700)}}

/* ---------- route chart ---------- */
function routeHTML(P,td){
 const mods=[];P.units.forEach(u=>{if(!u.tasks||!u.tasks.length)return;const f=u.tasks.reduce((a,t)=>t.from<a?t.from:a,u.tasks[0].from),e=u.tasks.reduce((a,t)=>t.due>a?t.due:a,u.tasks[0].due);
  let m=mods.find(x=>x.mod===u.mod);if(!m){m={mod:u.mod,name:modShort(u.mod),from:f,due:e,h:0,d:0,stretch:!!u.stretch};mods.push(m)}if(f<m.from)m.from=f;if(e>m.due)m.due=e;m.h+=u.hours;m.d+=u.doneH||0});
 if(!mods.length)return"";
 const t0=D(mods.reduce((a,m)=>m.from<a?m.from:a,mods[0].from)),last=mods.reduce((a,m)=>m.due>a?m.due:a,mods[0].due),t1=Math.max(D(last),D("2027-06-15"))+10*DAY,W=t1-t0,pos=x=>Math.max(0,Math.min(100,100*(D(x)-t0)/W));
 const months=[];const d0=new Date(t0);for(let y=d0.getUTCFullYear(),m=d0.getUTCMonth()+1;;m++){if(m>11){m=0;y++}const t=Date.UTC(y,m,1);if(t>t1)break;months.push([100*(t-t0)/W,new Date(t).toLocaleDateString("en-GB",{month:"short",timeZone:"UTC"})])}
 months.unshift([0,new Date(t0).toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"}),1]);
 const today=D(td)>=t0&&D(td)<=t1?`<div class="mk" style="--p:${(D(td)-t0)/W}"><em>Today</em></div>`:"";
 return`<figure class="route" aria-label="Your route: each module's dates from start to finish"><div class="ax">${months.filter(([p,l,f])=>f||p>7).map(([p,l,f])=>`<span class="${f?"first":""}" style="left:${p.toFixed(2)}%">${l}</span>`).join("")}</div>
 <div class="rows">${mods.map(m=>{const l=pos(m.from),w=Math.max(0.8,pos(m.due)-l);return`<a class="rr" href="${m.mod==="sprint"?"#practice":"#"+m.mod}" title="${esc(m.name)}: ${nice(m.from)} to ${nice(m.due)}, ${Math.round(m.h)} h"><span class="rl">${esc(m.name)}</span><span class="rt"><i class="${m.stretch?"stretch":""}" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%"><b style="width:${m.h?(100*m.d/m.h).toFixed(0):0}%"></b></i></span></a>`}).join("")}</div>
 ${today}<div class="win" style="--p:${(D("2027-04-15")-t0)/W};--w:${(D("2027-04-29")-D("2027-04-15"))/W}"><em>Apply</em></div><div class="mk gv" style="--p:${(D("2027-03-15")-t0)/W}"><em>Graviton</em></div><div class="mk tg" style="--p:${(D("2027-06-15")-t0)/W}"><em>15 Jun target</em></div></figure><p class="rleg small"><span class="k gv"></span>Graviton, 15 Mar <span class="k win"></span>Apply window, 15 to 29 Apr <span class="k tg"></span>Target, 15 Jun</p>`}
/* ---------- roadmap ---------- */
const RM_MFE=[
 ["Level 1","Foundations",["m01","m04","m03","m02"],["Solve probability brainteasers on expectation, conditioning and Markov chains against the clock","Write clean NumPy and pandas code to load, clean and simulate market data","Estimate a strategy's mean return with a confidence interval and test it properly","Explain PCA and least squares through eigenvectors and projections"]],
 ["Level 2","Pricing core",["m05","m06","m07","m12"],["Price forwards and options by no-arbitrage and replication","Apply Itô's lemma and derive the Black–Scholes equation","Compute the Greeks and delta-hedge an option book","Fit ARMA and GARCH models and test for stationarity"]],
 ["Level 3","Data, portfolios and markets",["m14","m16","m17","m21","m08"],["Build a leak-free ML pipeline with walk-forward validation","Construct mean-variance and factor portfolios with risk limits","Explain order books, market impact and optimal execution","Price options by trees, finite differences and Monte Carlo"]],
 ["Level 4","Research ready",["m09","m11","m13","m18"],["Model implied volatility smiles and stochastic volatility","Measure VaR, expected shortfall and credit risk","Tell causal effects from correlations in market data","Take an alpha idea from hypothesis to a cost-aware backtest"]],
 ["Stretch","Specialist depth",["m10","m15"],["Build yield curves and hedge rate risk with factor hedges","Train, regularise and honestly validate a neural network"]]];
const RM_ROUTE=[
 ["Level 1","Probability and puzzles",["m01","m19"],["Solve probability brainteasers on expectation, conditioning and Markov chains against the clock","Make a two-sided market and size bets with Kelly in a trading game","Score 80 or more in the 8-minute mental maths drill","Write a clean proof for a combinatorics or game theory puzzle"]],
 ["Level 2","Stats, coding and ML",["m03","m04","m20","m12","m14"],["Estimate a strategy's mean return with a confidence interval and test it properly","Solve a medium NeetCode problem in Python in 25 minutes","Fit ARMA and GARCH models and test for stationarity","Build a leak-free ML pipeline with walk-forward validation"]],
 ["Level 3","Interview sprint and applications",["sp1","sp2","sp3","sp4","sp5"],["Pass a timed 10-question mock with 8 right","Write a clean, complete proof under exam conditions","Apply to Graviton by Mar 15 and to every target firm between Apr 15 and Apr 29","Finish IMC Prosperity with a strategy you can explain in an interview"]],
 ["After offers","Pricing core",["m02","m05","m06","m07"],["Explain PCA and least squares through eigenvectors and projections","Price forwards and options by no-arbitrage and replication","Apply Itô's lemma and derive the Black–Scholes equation","Compute the Greeks and delta-hedge an option book"]],
 ["After offers","Markets and research depth",["m16","m17","m21","m08","m09","m11","m13","m18"],["Construct mean-variance and factor portfolios with risk limits","Explain order books, market impact and optimal execution","Model implied volatility smiles and measure VaR and expected shortfall","Take an alpha idea from hypothesis to a cost-aware backtest"]],
 ["Stretch","Specialist depth",["m10","m15"],["Build yield curves and hedge rate risk with factor hedges","Train, regularise and honestly validate a neural network"]]];
const rmLevels=()=>S.settings.order==="mfe"?RM_MFE:RM_ROUTE;
const gid=g=>g.replace(/[^A-Za-z]/g,"").slice(0,32);
/* career milestones from the route strategy (dates as planned on Dec 16, 2026) */
const MS=[["2026-12-31","Sign up on WorldQuant BRAIN","Start submitting alphas; aim for about 5 hours a week from January."],
 ["2026-12-31","List 40 people at target firms","Alumni first. These become advice chats, then referrals."],
 ["2027-01-31","Hold 3 to 5 advice chats a week","Ask for advice, not referrals, from January onwards."],
 ["2027-02-28","Reach BRAIN Gold","Keep about 5 hours a week on alphas."],
 ["2027-02-28","Write a one-page CV led by proof of skill","Lead with BRAIN and your strongest research and ML projects."],
 ["2027-03-15","Apply to Graviton","Its process runs about three months, so it goes first."],
 ["2027-03-31","Ask warm contacts for referrals","Referrals get a CV past hard grade filters."],
 ["2027-03-31","Register for IMC Prosperity","Dates for 2027 are not announced; assumed mid-April for about 16 days."],
 ["2027-04-15","Apply to elite firms","Optiver, IMC, Tower, Graviton, Jane Street, Citadel, and Quadeye through a referral."],
 ["2027-04-20","Reach BRAIN consultant status","Expected around mid-April; lead cold emails with it."],
 ["2027-04-29","Apply to mid-tier firms and safety roles","Between Apr 22 and Apr 29: prop and HFT firms, then bank and asset-manager quant roles."],
 ["2027-05-31","Follow up with every contact who helped","Interviews and follow-ups through May."],
 ["2027-06-15","Decide","Take the best quant offer, or your fallback offer, and keep BRAIN going."]];
function msHTML(td,limit){const M2=MS.map((m,i)=>({d:m[0],t:m[1],x:m[2],id:"ms"+i,ok:(S.ms||{})["ms"+i]}));let list=M2;if(limit){const open=M2.filter(m=>!m.ok);list=open.slice(0,limit)}
 return`<ul class="tasks ms">${list.map(m=>`<li class="${m.ok?"isdone":""}${!m.ok&&m.d<td?" late":""}"><input type="checkbox" data-ms="${m.id}" ${m.ok?"checked":""} aria-label="Done: ${esc(m.t)}"><span class="tx"><b>${esc(m.t)}</b><span class="meta">${m.ok?"Done":(m.d<td?"Was due ":"By ")+nice(m.d)} · ${esc(m.x)}</span></span></li>`).join("")}</ul>`}
const RM_W=1120;let rmZ=0;
function modSpan(P,mid){let f=null,e=null,h=0,d=0;P.units.filter(u=>u.mod===mid||u.id===mid).forEach(u=>{(u.tasks||[]).forEach(t=>{if(!f||t.from<f)f=t.from;if(!e||t.due>e)e=t.due});h+=u.hours;d+=u.doneH||0});return{f,e,h,d}}
function rmCard(P,mid,side,td){
 if(SPR[mid]){const x=SPR[mid],sp=modSpan(P,mid),dn=x[3].filter((_,i)=>S.done[mid+":t"+i]).length,cur=sp.f&&sp.f<=td&&sp.e>=td;
  return`<div class="rm-card t5 spr${cur?" cur":""}" data-side="${side}" data-mid="${mid}"><div class="rm-h"><span>${esc(x[1])}</span><em>${dn}/${x[3].length}</em></div><ul>${x[3].map(([l],i)=>`<li class="${S.done[mid+":t"+i]?"ok":""}"><a href="#practice">${esc(l)}</a></li>`).join("")}</ul><a class="rm-go" href="#plan">${sp.f?`${nice(sp.f).slice(4)} to ${nice(sp.e).slice(4)} · `:""}On your plan</a></div>`}
 const m=byId[mid],ls=MODLES[mid]||[],done=ls.filter(l=>lessonDone(l.id)).length,sp=modSpan(P,mid),cur=sp.f&&sp.f<=td&&sp.e>=td;
 return`<div class="rm-card t${m.t}${cur?" cur":""}${done===ls.length&&ls.length?" ok":""}" data-side="${side}" data-mid="${mid}">
 <div class="rm-h"><span>${esc(m.name)}</span><em>${done}/${ls.length}</em></div>
 <ul>${ls.map(l=>`<li class="${lessonDone(l.id)?"ok":""}"><a href="#${l.id}">${esc(l.title)}</a></li>`).join("")}</ul>
 <a class="rm-go" href="#ov-${mid}">${sp.f?`${nice(sp.f).slice(4)} to ${nice(sp.e).slice(4)} · `:""}Open module</a></div>`}
function roadmapView(){
 const P=plan(),td=todayISO(),G=S.rmg||{};
 const allL=rmLevels().flatMap(l=>l[2]).flatMap(mid=>MODLES[mid]||[]),doneL=allL.filter(l=>lessonDone(l.id)).length,allG=rmLevels().reduce((a,l)=>a+l[3].length,0),doneG=Object.values(G).filter(Boolean).length;
 const lvSpan=mods=>{let f=null,e=null;mods.forEach(mid=>{const s=modSpan(P,mid);if(s.f&&(!f||s.f<f))f=s.f;if(s.e&&(!e||s.e>e))e=s.e});return f?`${nice(f).slice(4)} to ${nice(e).slice(4)}`:"switch on stretch modules to schedule"};
 VIEW.innerHTML=`<header class="band top slim"><div class="wrap">
 <h1>Your quant <em>roadmap.</em></h1>
 <p class="lede">The whole route on one map: four levels and a stretch, each with the modules to learn and what you should be able to do at the end. Click any lesson to open it, and tick the goals as you reach them.</p>
 <div class="cards"><div>Lessons done<b>${doneL} of ${allL.length}</b></div><div>Goals reached<b>${doneG} of ${allG}</b></div><div>Every week<b>Interview track</b>puzzles and DSA alongside</div></div></div></header>
 <main class="band rm-band"><div class="wrap">
 <div class="rm-bar"><button type="button" class="ibtn" data-z="in" aria-label="Zoom in">+</button><button type="button" class="ibtn" data-z="out" aria-label="Zoom out">−</button><button type="button" class="btn" data-z="fit">Fit to screen</button><span class="small">Drag to move around. Zoom in to read on a phone.</span></div>
 <div class="rm-view" id="rmv"><div class="rm-size" id="rms"><div class="rm-canvas" id="rmc" style="width:${RM_W}px">
 <svg class="rm-lines" id="rml" aria-hidden="true"></svg>
 <div class="rm-top"><div class="rm-lane rm-career"><div class="rm-lh">Career track, next steps</div>${MS.map((m,i)=>({m,i})).filter(o=>!(S.ms||{})["ms"+o.i]).slice(0,4).map(({m})=>`<span class="rm-ms"><b>${nice(m[0]).slice(4)}</b>${esc(m[1])}</span>`).join("")}<a href="#plan">All milestones on the Plan page</a></div><div class="rm-title" id="rm-start">Start: ${niceY(S.settings.start)}</div>
 <div class="rm-lane"><div class="rm-lh">Every week, alongside</div>${["m19","m20"].map(mid=>`<a href="#ov-${mid}">${esc(byId[mid].name)}</a>`).join("")}<span class="small">Weekly tasks on the Plan page</span></div></div>
 ${rmLevels().map(([lv,name,mods,goals],i)=>{const L=mods.filter((_,j)=>j%2===0),R=mods.filter((_,j)=>j%2===1);
  return`<section class="rm-level${lv==="Stretch"?" st":""}" data-lv="${i}">
  <div class="rm-col l">${L.map(m=>rmCard(P,m,"l",td)).join("")}</div>
  <div class="rm-mid"><div class="rm-node" id="rmn${i}"><b>${lv}</b>${esc(name)}<small>${lvSpan(mods)}</small></div></div>
  <div class="rm-col r">${R.map(m=>rmCard(P,m,"r",td)).join("")}</div>
  <div class="rm-goals" id="rmg${i}"><div class="rm-gh">At the end of ${/^Level/.test(lv)?lv.toLowerCase():"this stage"} you can</div>${goals.map((g,k)=>{const id=gid(g);return`<label><input type="checkbox" data-goal="${id}" ${G[id]?"checked":""}><span>${esc(g)}</span></label>`}).join("")}</div>
  </section>`}).join("")}
 <div class="rm-end" id="rm-end"><b>15 June 2027</b>Interview ready</div>
 </div></div></div></div></main>`;
 const view=$("rmv"),size=$("rms"),can=$("rmc"),svg=$("rml");
 const fit=()=>Math.min(1,(view.clientWidth-2)/RM_W);
 const setZ=z=>{rmZ=Math.max(0.3,Math.min(1.6,z));can.style.transform=`scale(${rmZ})`;size.style.width=(RM_W*rmZ)+"px";size.style.height=(can.offsetHeight*rmZ)+"px"};
 const draw=()=>{const cr=can.getBoundingClientRect(),z=rmZ||1,box=el=>{const r=el.getBoundingClientRect();return{x:(r.left-cr.left)/z,y:(r.top-cr.top)/z,w:r.width/z,h:r.height/z}};
  svg.setAttribute("width",RM_W);svg.setAttribute("height",can.offsetHeight);let p="";
  const spine=[$("rm-start"),...rmLevels().flatMap((_,i)=>[$("rmn"+i),$("rmg"+i)]),$("rm-end")].map(box);
  for(let i=0;i<spine.length-1;i++){const a=spine[i],b=spine[i+1],x1=a.x+a.w/2,y1=a.y+a.h,x2=b.x+b.w/2,y2=b.y;p+=`<path class="sp" d="M${x1},${y1} C${x1},${(y1+y2)/2} ${x2},${(y1+y2)/2} ${x2},${y2}"/>`}
  rmLevels().forEach((_,i)=>{const n=box($("rmn"+i));can.querySelectorAll(`.rm-level[data-lv="${i}"] .rm-card`).forEach(c=>{const b=box(c),left=c.dataset.side==="l",x1=left?n.x:n.x+n.w,y1=n.y+n.h/2,x2=left?b.x+b.w:b.x,y2=b.y+22,mx=(x1+x2)/2;
   p+=`<path class="br t${(byId[c.dataset.mid]||{t:5}).t}${i===4?" st":""}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`})});
  svg.innerHTML=p};
 setZ(rmZ||fit());draw();
 const ro=new ResizeObserver(()=>{size.style.height=(can.offsetHeight*rmZ)+"px";draw()});ro.observe(can);cleanup.push(()=>ro.disconnect());
 VIEW.querySelector(".rm-bar").addEventListener("click",e=>{const b=e.target.closest("[data-z]");if(!b)return;const k=b.dataset.z;setZ(k==="in"?rmZ*1.2:k==="out"?rmZ/1.2:fit());draw()});
 let drag=null;view.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"||e.target.closest("a,input,label,button"))return;drag={x:e.clientX,y:e.clientY,l:view.scrollLeft,t:view.scrollTop};view.classList.add("drag")});
 const mv=e=>{if(!drag)return;view.scrollLeft=drag.l-(e.clientX-drag.x);view.scrollTop=drag.t-(e.clientY-drag.y)},up=()=>{drag=null;view.classList.remove("drag")};
 addEventListener("pointermove",mv);addEventListener("pointerup",up);cleanup.push(()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up)});
 VIEW.querySelectorAll("[data-goal]").forEach(c=>c.addEventListener("change",()=>{S.rmg=S.rmg||{};if(c.checked)S.rmg[c.dataset.goal]=1;else delete S.rmg[c.dataset.goal];save();const n=Object.values(S.rmg).filter(Boolean).length;const b=VIEW.querySelectorAll(".cards b")[1];if(b)b.textContent=n+" of "+allG}));
}
/* ---------- practice: spaced review, mock interviews, mental maths ---------- */
const AREAS=[["prob","Probability and puzzles",["m01","m19"]],["stat","Statistics and econometrics",["m03","m12","m13"]],["math","Linear algebra and optimisation",["m02"]],["price","Pricing and stochastic calculus",["m05","m06","m07","m08","m09","m10"]],["ml","Machine learning",["m14","m15"]],["code","Coding and DSA",["m04","m20"]],["mkt","Markets, risk and portfolios",["m11","m16","m17","m18","m21"]]];
const areaOf=mid=>(AREAS.find(a=>a[2].includes(mid))||AREAS[6])[0];
const CARDS=ALLLES.flatMap(l=>(l.qs||[]).map(([q,a],k)=>({id:l.id+":"+k,l:l.id,mod:l.mod,area:areaOf(l.mod),q,a})));
const CARD=Object.fromEntries(CARDS.map(c=>[c.id,c]));
const IVL=[0,1,3,7,14,30,60,120];
const addDays=(d,n)=>iso(D(d)+n*DAY);
function deckLessons(){const s=new Set();(S.deck||[]).forEach(mid=>(MODLES[mid]||[]).forEach(l=>s.add(l.id)));Object.keys(S.deckL||{}).forEach(id=>s.add(id));
 ALLLES.forEach(l=>{if(LT.some(([k])=>S.done[l.id+":"+k]))s.add(l.id)});return s}
function srsQueue(){const td=todayISO(),R=S.srs||{},dl=deckLessons(),due=[],fresh=[];
 CARDS.forEach(c=>{const r=R[c.id];if(r){if(r.due<=td)due.push(c)}else if(dl.has(c.l))fresh.push(c)});
 const order=allOrder();fresh.sort((a,b)=>order.indexOf(a.mod)-order.indexOf(b.mod)||a.id.localeCompare(b.id,undefined,{numeric:true}));
 const newToday=Object.values(R).filter(r=>r.first===td).length,room=Math.max(0,(S.settings.newPerDay||12)-newToday);
 due.sort((a,b)=>R[a.id].due.localeCompare(R[b.id].due));return{due,fresh:fresh.slice(0,room),freshAll:fresh.length,deckN:CARDS.filter(c=>dl.has(c.l)).length}}
function srsGrade(id,g){const td=todayISO();S.srs=S.srs||{};const r=S.srs[id]||{b:0,n:0,first:td};let b=r.b;
 if(g===0)b=0;else if(g===1)b=Math.max(1,b);else if(g===2)b=Math.min(IVL.length-1,b+1);else b=Math.min(IVL.length-1,b+2);
 const days=g===0?0:g===1?Math.max(1,Math.round(IVL[b]/2)):IVL[b];S.srs[id]={b,n:r.n+1,first:r.first||td,due:addDays(td,days),last:td,lapse:(r.lapse||0)+(g===0?1:0)};save()}
function readiness(){const R=S.srs||{};return AREAS.map(([k,name,mods])=>{const cs=CARDS.filter(c=>c.area===k),seen=cs.filter(c=>R[c.id]),str=seen.reduce((a,c)=>a+Math.min(1,R[c.id].b/5),0);
 const mk=(S.mocks||[]).flatMap(m=>m.items||[]).filter(it=>CARD[it.id]&&CARD[it.id].area===k);
 return{k,name,total:cs.length,seen:seen.length,strength:cs.length?str/cs.length:0,mock:mk.length?mk.filter(i=>i.ok).length/mk.length:null}})}
let PR={mode:"home",i:0,show:false,list:[],mock:null,mm:null};
function practiceView(){
 const Q=srsQueue(),rd=readiness(),mmBest=Math.max(0,...(S.mm||[]).filter(x=>x.dur===480).map(x=>x.score)),todayDone=Object.values(S.srs||{}).filter(r=>r.last===todayISO()).length;
 VIEW.innerHTML=`<header class="band top slim"><div class="wrap">
 <h1>${Q.due.length+Q.fresh.length?`${Q.due.length+Q.fresh.length} cards <em>to review today.</em>`:"Practice, <em>a little every day.</em>"}</h1>
 <p class="lede">Interviews test recall under pressure. Review a few cards every day, run a timed mock each week, and drill mental maths until it is automatic.</p>
 <div class="cards"><div>Due today<b>${Q.due.length}</b>${Q.fresh.length} new to learn</div><div>Reviewed today<b>${todayDone}</b>cards</div><div>In your deck<b>${Q.deckN}</b>of ${CARDS.length} questions</div><div>Mental maths best<b>${mmBest||"none yet"}</b>8-minute drill</div></div></div></header>
 <main class="band"><div class="wrap" id="pr-main"></div></main>`;
 prHome(Q,rd)}
function prHome(Q,rd){Q=Q||srsQueue();rd=rd||readiness();const m=$("pr-main");if(!m)return;const dl=deckLessons(),deckMods=new Set(S.deck||[]);
 m.innerHTML=`<div class="pr-grid">
 <section class="pr-box"><h3>Daily review</h3><p class="small">Spaced repetition: cards you get right come back after longer gaps; cards you miss come back tomorrow.</p>
 ${Q.due.length+Q.fresh.length?`<button class="btn pri" data-pr="review">Start review (${Q.due.length+Q.fresh.length})</button>`:`<p>${Q.deckN?"All caught up for today.":"Your deck is empty. Add the modules you are studying below."}</p>`}</section>
 <section class="pr-box"><h3>Mock interview</h3><p class="small">10 questions, 25 minutes, answered out loud. Missed questions go straight into your review deck.</p>
 <div class="row"><select id="mk-area" aria-label="Topic"><option value="deck">What I have studied</option><option value="all">Everything</option>${AREAS.map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join("")}</select><button class="btn pri" data-pr="mock">Start mock</button></div>
 ${(S.mocks||[]).length?`<p class="small">Last mock: ${S.mocks[S.mocks.length-1].ok} of ${S.mocks[S.mocks.length-1].n} on ${nice(S.mocks[S.mocks.length-1].d)}</p>`:""}</section>
 <section class="pr-box"><h3>Mental maths</h3><p class="small">Trading firms test fast arithmetic, often 80 questions in 8 minutes. Type the answer; it moves on when you are right.</p>
 <div class="row"><select id="mm-dur" aria-label="Length"><option value="120">2 minutes</option><option value="300">5 minutes</option><option value="480" selected>8 minutes</option></select><button class="btn pri" data-pr="mm">Start drill</button></div>
 ${mmSpark()}</section></div>
 <h2>Readiness by interview area</h2>
 <p class="small">Recall strength grows as cards move to longer review gaps. Mock accuracy comes from your timed mocks.</p>
 <div class="rd">${rd.map(r=>`<div class="rd-row"><span class="rd-n">${esc(r.name)}<small>${r.seen} of ${r.total} cards seen${r.mock!=null?` · mock ${Math.round(100*r.mock)}%`:""}</small></span><span class="rd-bar"><i style="width:${(100*r.strength).toFixed(1)}%"></i></span><b>${Math.round(100*r.strength)}%</b></div>`).join("")}</div>
 <h2>Your review deck</h2>
 <p class="small">Lessons join automatically once you tick any of their tasks. Add whole modules early if you want to start reviewing now.</p>
 <div class="chips">${allOrder().filter(x=>MODLES[x]).map(mid=>{const n=(MODLES[mid]||[]).filter(l=>dl.has(l.id)).length,tot=MODLES[mid].length;return`<button class="chip" data-deck="${mid}" aria-pressed="${deckMods.has(mid)}">${esc(modShort(mid))}${n&&!deckMods.has(mid)?` · ${n}/${tot}`:""}</button>`}).join("")}</div>
 <div class="form"><label>New cards a day<input type="number" id="pr-new" min="0" max="60" value="${S.settings.newPerDay||12}"></label></div>`;
 m.onclick=e=>{const b=e.target.closest("[data-pr],[data-deck]");if(!b)return;
  if(b.dataset.deck){S.deck=S.deck||[];const k=b.dataset.deck,i=S.deck.indexOf(k);if(i>=0)S.deck.splice(i,1);else S.deck.push(k);save();practiceView();return}
  const a=b.dataset.pr;if(a==="review")prReview();if(a==="mock")prMock($("mk-area").value);if(a==="mm")prMM(+$("mm-dur").value)};
 $("pr-new").onchange=e=>{S.settings.newPerDay=Math.max(0,Math.min(60,+e.target.value||0));save();practiceView()}}
function mmSpark(){const h=(S.mm||[]).slice(-14);if(!h.length)return"";const mx=Math.max(...h.map(x=>x.score/x.dur*480),1);
 return`<div class="spark" aria-label="Recent drill scores, scaled to 8 minutes">${h.map(x=>`<i title="${nice(x.d)}: ${x.score} in ${x.dur/60} min" style="height:${(8+92*(x.score/x.dur*480)/mx).toFixed(0)}%"></i>`).join("")}</div>`}
function cardHTML(c,show,extra){const l=LES[c.l];return`<div class="flash"><div class="fl-meta">${esc(modShort(c.mod))} · <a href="#${c.l}">${esc(l.title)}</a></div><div class="fl-q">${esc(c.q)}</div>${show?`<div class="fl-a">${c.a}</div>`:""}${extra||""}</div>`}
function prReview(){const Q=srsQueue();PR={mode:"review",list:[...Q.due,...Q.fresh],i:0,show:false,again:[]};prDrawReview()}
function prDrawReview(){const m=$("pr-main");if(!m)return;const c=PR.list[PR.i];
 if(!c){m.innerHTML=`<div class="pr-done"><h2>Review done</h2><p>You went through ${PR.i} cards. Come back tomorrow for the next batch.</p><button class="btn pri" data-pr="home">Back to practice</button></div>`;m.onclick=e=>{if(e.target.closest("[data-pr=home]"))practiceView()};return}
 const r=(S.srs||{})[c.id],lbl=["Again","Hard","Good","Easy"],nxt=g=>{const b=r?r.b:0;const nb=g===0?0:g===1?Math.max(1,b):g===2?Math.min(7,b+1):Math.min(7,b+2);const d=g===0?0:g===1?Math.max(1,Math.round(IVL[nb]/2)):IVL[nb];return d?d+" d":"today"};
 m.innerHTML=`<div class="pr-top"><button class="btn" data-pr="home">Stop</button><span class="small">${PR.i+1} of ${PR.list.length}${r?"":" · new card"}</span><span class="pr-prog"><i style="width:${(100*PR.i/PR.list.length).toFixed(1)}%"></i></span></div>
 ${cardHTML(c,PR.show)}
 <div class="row pr-act">${PR.show?lbl.map((t,g)=>`<button class="btn${g===2?" pri":""}" data-g="${g}">${t}<small>${nxt(g)}</small></button>`).join(""):`<button class="btn pri" data-pr="show">Show answer</button>`}</div>
 <p class="small pr-keys">${matchMedia("(pointer:coarse)").matches?"Tap the card to see the answer, then swipe right if you knew it or left to see it again.":"Keys: space shows the answer, 1 to 4 grade it."}</p>`;
 renderMath(m);
 const grade=g=>{srsGrade(c.id,g);if(g===0)PR.list.push(c);PR.i++;PR.show=false;prDrawReview()};
 m.onclick=e=>{const b=e.target.closest("[data-pr],[data-g]");if(!b){if(!PR.show&&e.target.closest(".flash")){PR.show=true;prDrawReview()}return}if(b.dataset.pr==="home"){practiceView();return}if(b.dataset.pr==="show"){PR.show=true;prDrawReview();return}
  flyOut(m.querySelector(".flash"),+b.dataset.g===0?-1:1,()=>grade(+b.dataset.g))};
 const card=m.querySelector(".flash");if(card)swipeCard(card,dir=>{if(!PR.show){PR.show=true;prDrawReview();return}flyOut(card,dir,()=>grade(dir>0?2:0))})}
function flyOut(el,dir,done){if(!el||RM.matches){done();return}el.style.transition="transform .28s cubic-bezier(.4,0,.2,1),opacity .28s";el.style.transform=`translateX(${dir*110}%) rotate(${dir*8}deg)`;el.style.opacity="0";setTimeout(done,240)}
function swipeCard(el,cb){let x0=null,y0=0,dx=0,id=null;
 el.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"||e.target.closest("button,a,textarea,input"))return;x0=e.clientX;y0=e.clientY;dx=0;id=e.pointerId;el.style.transition="none"});
 el.addEventListener("pointermove",e=>{if(x0===null||e.pointerId!==id)return;dx=e.clientX-x0;if(Math.abs(e.clientY-y0)>Math.abs(dx)&&Math.abs(dx)<10)return;el.style.transform=`translateX(${dx}px) rotate(${dx/22}deg)`;el.classList.toggle("sw-r",dx>40);el.classList.toggle("sw-l",dx<-40)});
 const end=()=>{if(x0===null)return;x0=null;el.classList.remove("sw-r","sw-l");if(Math.abs(dx)>90){cb(dx>0?1:-1)}else{el.style.transition="transform .3s cubic-bezier(.22,1,.36,1)";el.style.transform=""}};
 el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end)}
function prMock(area){const dl=deckLessons();let pool=CARDS.filter(c=>area==="all"?true:area==="deck"?dl.has(c.l):c.area===area);if(area==="deck"&&!pool.length)pool=CARDS.filter(c=>c.mod==="m01"||c.mod==="m19");
 const R=rngF(Date.now()%1e9),p=pool.slice();for(let i=p.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[p[i],p[j]]=[p[j],p[i]]}
 PR={mode:"mock",list:p.slice(0,10),i:0,show:false,res:[],end:Date.now()+25*60e3,area};prDrawMock();clearInterval(PR.t);PR.t=setInterval(()=>{const el=$("mk-clock");if(!el||PR.mode!=="mock"){clearInterval(PR.t);return}const l=PR.end-Date.now();el.textContent=mmss(Math.max(0,l));if(l<=0){clearInterval(PR.t);prMockEnd()}},1000)}
function prDrawMock(){const m=$("pr-main");if(!m)return;const c=PR.list[PR.i];if(!c){prMockEnd();return}
 m.innerHTML=`<div class="pr-top"><button class="btn" data-pr="home">Stop</button><span class="small">Question ${PR.i+1} of ${PR.list.length}</span><span class="mk-clock" id="mk-clock">${mmss(PR.end-Date.now())}</span></div>
 ${cardHTML(c,PR.show,PR.show?"":`<p class="small">Say your answer out loud, with your reasoning, then check it.</p>`)}
 <div class="row pr-act">${PR.show?`<button class="btn" data-ok="0">I missed it</button><button class="btn pri" data-ok="1">I got it</button>`:`<button class="btn pri" data-pr="show">Show answer</button>`}</div>`;
 renderMath(m);
 m.onclick=e=>{const b=e.target.closest("[data-pr],[data-ok]");if(!b)return;if(b.dataset.pr==="home"){clearInterval(PR.t);PR.mode="home";practiceView();return}if(b.dataset.pr==="show"){PR.show=true;prDrawMock();return}
  const ok=b.dataset.ok==="1";PR.res.push({id:c.id,ok});if(!ok){S.srs=S.srs||{};const r=S.srs[c.id];S.srs[c.id]={b:0,n:r?r.n:0,first:r?r.first:todayISO(),due:todayISO(),last:r?r.last:null,lapse:(r?r.lapse||0:0)+1}}PR.i++;PR.show=false;prDrawMock()}}
function prMockEnd(){const m=$("pr-main");clearInterval(PR.t);const ok=PR.res.filter(r=>r.ok).length;S.mocks=S.mocks||[];if(PR.res.length){S.mocks.push({d:todayISO(),n:PR.res.length,ok,area:PR.area,items:PR.res});S.mocks=S.mocks.slice(-40);save()}PR.mode="home";if(!m)return;
 const by=AREAS.map(([k,n])=>{const it=PR.res.filter(r=>CARD[r.id].area===k);return it.length?[n,it.filter(r=>r.ok).length,it.length]:null}).filter(Boolean);
 m.innerHTML=`<div class="pr-done"><h2>${ok} of ${PR.res.length} right</h2><p>${PR.res.length-ok?`The ${PR.res.length-ok} you missed are in today's review.`:"Clean sweep."}</p>
 <div class="rd">${by.map(([n,a,t])=>`<div class="rd-row"><span class="rd-n">${esc(n)}</span><span class="rd-bar"><i style="width:${(100*a/t).toFixed(0)}%"></i></span><b>${a}/${t}</b></div>`).join("")}</div>
 <button class="btn pri" data-pr="home">Back to practice</button></div>`;m.onclick=e=>{if(e.target.closest("[data-pr=home]"))practiceView()}}
function mmGen(R){const r=(a,b)=>a+Math.floor(R()*(b-a+1)),t=r(0,5);
 if(t===0){const a=r(12,999),b=r(12,999);return[`${a} + ${b}`,a+b]}
 if(t===1){const a=r(100,999),b=r(12,a);return[`${a} − ${b}`,a-b]}
 if(t===2){const a=r(2,12),b=r(12,99);return[`${a} × ${b}`,a*b]}
 if(t===3){const a=r(11,49),b=r(11,29);return[`${a} × ${b}`,a*b]}
 if(t===4){const b=r(2,12),q=r(5,99);return[`${b*q} ÷ ${b}`,q]}
 const p=[5,10,12.5,15,20,25,40,50,75][r(0,8)],n=r(2,40)*8;return[`${p}% of ${n}`,p*n/100]}
function prMM(dur){const R=rngF(Date.now()%1e9);PR={mode:"mm",dur,end:Date.now()+dur*1e3,score:0,skip:0,R,cur:mmGen(R)};const m=$("pr-main");
 m.innerHTML=`<div class="pr-top"><button class="btn" data-pr="home">Stop</button><span class="small">Score <b id="mm-score">0</b></span><span class="mk-clock" id="mm-clock">${mmss(dur*1e3)}</span></div>
 <div class="mm"><div class="mm-q" id="mm-q">${PR.cur[0]}</div><input id="mm-in" inputmode="decimal" autocomplete="off" aria-label="Your answer"><p class="small">Press Enter to skip a question.</p></div>`;
 const inp=$("mm-in");inp.focus();
 inp.oninput=()=>{const v=parseFloat(inp.value.replace(/,/g,""));if(Math.abs(v-PR.cur[1])<1e-9){PR.score++;$("mm-score").textContent=PR.score;PR.cur=mmGen(PR.R);$("mm-q").textContent=PR.cur[0];inp.value=""}};
 inp.onkeydown=e=>{if(e.key==="Enter"){PR.skip++;PR.cur=mmGen(PR.R);$("mm-q").textContent=PR.cur[0];inp.value=""}};
 m.onclick=e=>{if(e.target.closest("[data-pr=home]")){clearInterval(PR.t);PR.mode="home";practiceView()}};
 clearInterval(PR.t);PR.t=setInterval(()=>{const el=$("mm-clock");if(!el||PR.mode!=="mm"){clearInterval(PR.t);return}const l=PR.end-Date.now();el.textContent=mmss(Math.max(0,l));if(l<=0){clearInterval(PR.t);
  S.mm=S.mm||[];S.mm.push({d:todayISO(),score:PR.score,dur:PR.dur});S.mm=S.mm.slice(-60);save();PR.mode="home";
  const best=Math.max(...S.mm.filter(x=>x.dur===PR.dur).map(x=>x.score));
  m.innerHTML=`<div class="pr-done"><h2>${PR.score} correct in ${PR.dur/60} minutes</h2><p>${PR.score>=best?"A new best for this length.":`Your best at this length is ${best}.`} ${PR.dur===480?(PR.score>=80?"That is at the level trading firms look for.":"Firms often look for around 80 in 8 minutes; keep drilling."):""}</p>${mmSpark()}<button class="btn pri" data-pr="home">Back to practice</button></div>`;
  m.onclick=e=>{if(e.target.closest("[data-pr=home]"))practiceView()}}},250)}
addEventListener("keydown",e=>{if(PR.mode!=="review"||location.hash.slice(1)!=="practice"||e.target.matches("input,textarea,select"))return;
 if(e.key===" "&&!PR.show){e.preventDefault();PR.show=true;prDrawReview()}else if(PR.show&&"1234".includes(e.key)){const b=document.querySelector(`[data-g="${+e.key-1}"]`);if(b)b.click()}});
/* ---------- search ---------- */
const SIDX=[...ALLLES.map(l=>({t:l.title,s:modShort(l.mod)+" · lesson "+l.n,h:"#"+l.id,k:(l.title+" "+l.hook).toLowerCase()})),
 ...M.map(m=>({t:m.name,s:"Module "+num(m.id)+" overview",h:"#ov-"+m.id,k:(m.name+" "+m.why+" "+m.ideas.join(" ")).toLowerCase()})),
 ...CARDS.map(c=>({t:c.q,s:"Question · "+LES[c.l].title,h:"#"+c.l,q:1,k:c.q.toLowerCase()}))];
const srEl=document.createElement("div");srEl.className="sr";srEl.hidden=true;srEl.setAttribute("role","dialog");srEl.setAttribute("aria-label","Search");
srEl.innerHTML=`<div class="sr-box"><input id="sr-in" type="search" placeholder="Search lessons, modules and interview questions" aria-label="Search" autocomplete="off"><div id="sr-res" class="sr-res" role="listbox"></div><p class="small sr-hint">Enter opens the top result. Esc closes.</p></div>`;document.body.appendChild(srEl);
function srOpen(){srEl.hidden=false;const i=$("sr-in");i.value="";srRun("");i.focus()}
function srClose(){srEl.hidden=true}
function srRun(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean),res=w.length?SIDX.filter(x=>w.every(t=>x.k.includes(t))).sort((a,b)=>(a.q||0)-(b.q||0)).slice(0,24):SIDX.slice(0,0);
 $("sr-res").innerHTML=w.length?(res.length?res.map((r,i)=>`<a href="${r.h}" role="option" class="${i===0?"on":""}" data-q="${r.q?1:""}"><b>${esc(r.t.length>140?r.t.slice(0,140)+"…":r.t)}</b><small>${esc(r.s)}</small></a>`).join(""):`<p class="small">Nothing matches. Try fewer words.</p>`):`<p class="small">Try "Itô", "GARCH", "Kelly" or "order book".</p>`}
srEl.addEventListener("input",e=>{if(e.target.id==="sr-in")srRun(e.target.value)});
srEl.addEventListener("click",e=>{const a=e.target.closest("a");if(a){const q=a.dataset.q;srClose();if(q)setTimeout(()=>{const p=$("practice");if(p)p.scrollIntoView()},120)}else if(e.target===srEl)srClose()});
srEl.addEventListener("keydown",e=>{if(e.key==="Escape")srClose();if(e.key==="Enter"){const a=$("sr-res").querySelector("a");if(a){a.click();location.hash=a.getAttribute("href")}}});
addEventListener("keydown",e=>{if((e.key==="k"&&(e.ctrlKey||e.metaKey))||(e.key==="/"&&!e.target.matches("input,textarea,select"))){e.preventDefault();srOpen()}});
/* ---------- plan view ---------- */
function srsDueCount(){try{const q=srsQueue();return q.due.length+q.fresh.length}catch(e){return 0}}
function rhythmStreak(td){const a=activity();let i=a[td]>0?0:1,n=0;while(a[iso(D(td)-i*DAY)]>0){n++;i++}return n}
function ringSVG(f){const r=22,c=2*Math.PI*r,p=Math.max(0,Math.min(1,f));return`<svg class="ring" viewBox="0 0 56 56" width="56" height="56" aria-hidden="true"><circle cx="28" cy="28" r="${r}" fill="none" stroke="var(--line)" stroke-width="6"/><circle class="ring-fg" cx="28" cy="28" r="${r}" fill="none" stroke="var(--acc)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c*(1-p)).toFixed(1)}" style="--c:${c.toFixed(1)}" transform="rotate(-90 28 28)"/><text x="28" y="32" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${Math.round(p*100)}%</text></svg>`}
function planView(){
 const P=plan(),td=todayISO(),open=P.tasks.filter(t=>!t.done),core=P.units.filter(u=>!u.stretch);
 const totalH=P.tasks.reduce((a,t)=>a+t.hours,0),doneH=P.tasks.filter(t=>t.done).reduce((a,t)=>a+t.hours,0);
 const late=open.filter(t=>t.due<td),todayT=open.filter(t=>t.from<=td&&t.due>=td),week=open.filter(t=>t.due>td&&D(t.due)<=D(td)+6*DAY&&!(t.from<=td));
 const route=S.settings.order!=="mfe",spU=P.units.filter(u=>u.kind==="sprint"),prepEnd=(P.units.find(u=>u.id==="sp4")||{}).due,seasonEnd=(P.units.find(u=>u.id==="sp5")||{}).due,coreEnd=(route?P.units.filter(u=>!u.stretch&&!u.depth):core).map(u=>u.due).filter(Boolean).sort().pop()||td,ivNow=P.iv.find(w=>w.from<=td&&w.due>=td)||P.iv.find(w=>w.from>td);
 const lateIv=P.iv.filter(w=>!w.done&&w.due<td);
 const st=S.settings,weekly=(5*(st.wd-st.ivwd/60)+2*(st.we-st.ivwe/60));
 const hr=new Date().getHours(),fn=AUTH.user&&(AUTH.user.displayName||"").trim().split(" ")[0],due=srsDueCount(),fs=focusStats(),rs=rhythmStreak(td);
 VIEW.innerHTML=`<header class="pg"><div class="wrap">
 <p class="eyebrow">${new Date(D(td)).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"})}</p>
 <h1>${hr<5?"Up late":hr<12?"Good morning":hr<17?"Good afternoon":"Good evening"}${fn?`, <em>${esc(fn)}.</em>`:""}</h1>
 <p class="sub">${late.length?`${late.length} task${late.length>1?"s":""} behind. Catch up and the plan holds.`:route&&prepEnd?(prepEnd<="2027-05-01"?`On course to peak for your Apr 15 to 29 application window`:`Your interview prep runs past the April window`):D(coreEnd)<=D("2027-06-15")?`On course to finish the core by ${niceY(coreEnd)}`:`The core runs past your 15 June target`}</p>
 <div class="stats">
 <a class="stat" href="#plan/rhythm"><span class="st-ic fire">${ICO.flame}</span><b data-count="${rs}">${rs}</b><span>day streak</span></a>
 <a class="stat" href="#practice"><span class="st-ic">${ICO.cards}</span><b data-count="${due}">${due}</b><span>cards due</span></a>
 <a class="stat" href="#plan/whole"><span class="st-ic">${ICO.route}</span><b data-count="${Math.max(0,Math.round((D("2027-06-15")-D(td))/DAY))}">${Math.max(0,Math.round((D("2027-06-15")-D(td))/DAY))}</b><span>days to 15 Jun</span></a>
 <div class="stat ring-st">${ringSVG(totalH?doneH/totalH:0)}<span>${Math.round(doneH)} of ${Math.round(totalH)} h done</span></div>
 </div></div></header>
 <main class="band"><div class="wrap">
 ${contHTML()}
 ${late.length||lateIv.length?`<h2>Overdue</h2><ul class="tasks">${late.map(t=>taskLi(t)).join("")}${lateIv.map(w=>ivLi(w)).join("")}</ul>`:""}
 <h2>Today, ${nice(td)}</h2>
 <ul class="tasks">${todayT.length?todayT.map(t=>taskLi(t)).join(""):`<li class="empty">${td<st.start?"Your plan starts on "+niceY(st.start)+".":"Nothing scheduled today. A rest day, or get ahead on the next task."}</li>`}${ivNow?ivLi(ivNow):""}</ul>
 <section class="panel-sec" id="whole-route"><div class="sec-head"><h2>Your route to June</h2><span class="small">${route?"Interview prep peaks by "+nice(prepEnd||td):"Theory-first order"}</span></div>
 ${routeHTML(P,td)}
 <div class="cards">
 <div>Days to your target<b>${Math.max(0,Math.round((D("2027-06-15")-D(td))/DAY))}</b>${route&&prepEnd?"interview prep peaks by "+nice(prepEnd)+"; depth modules continue after offers":D(coreEnd)<=D("2027-06-15")?Math.round((D("2027-06-15")-D(coreEnd))/DAY)+" days of slack after the core":"add hours or drop a module"}</div>
 <div>Done so far<b>${Math.round(doneH)} of ${Math.round(totalH)} h</b><div class="pbar"><i style="width:${(100*doneH/totalH).toFixed(1)}%"></i></div></div>
 <div>Pace<b class="${late.length?"bad":"good"}">${late.length?late.length+" behind":"On pace"}</b>${late.length?"about "+fmtH(late.reduce((a,t)=>a+t.hours,0))+" to catch up":"nothing overdue"}</div>
 <div>Main track<b>${weekly.toFixed(1)} h a week</b>plus ${Math.round((5*st.ivwd+2*st.ivwe)/60*10)/10} h of interview practice</div>
 <div>Focused this week<b>${fmtMin(focusStats().week)}</b>${focusStats().today?fmtMin(focusStats().today)+" today":"start the timer to log time"}${focusStats().streak>1?" · "+focusStats().streak+"-day streak":""}</div>
 </section>
 <h2>Milestones</h2>
 <p class="small">From your route strategy: build proof of skill and contacts now, then apply in one window when your skill peaks. <button type="button" class="linkbtn" data-msall>Show all ${MS.length}</button></p>
 <div id="msbox">${msHTML(td,4)}</div>
 ${rhythmHTML(td)}
 ${week.length?`<h3>Coming up this week</h3><ul class="tasks">${week.map(t=>taskLi(t)).join("")}</ul>`:""}
 <h2 style="margin-top:28px" id="whole">The whole route</h2>
 <p class="small">Interview-first order: probability, puzzles and mental maths, statistics, Python, coding and ML come first because every quant interview tests them, then the sprint and interview season. The deeper theory follows once offers are in. Stretch modules stay off the plan unless you switch them on below.</p>
 <div class="scroll"><table class="tl"><tr><th>Unit</th><th>Hours</th><th>Dates</th><th>Progress</th></tr>
 ${P.units.map(u=>{const pc=u.hours?100*u.doneH/u.hours:0,cur=u.from&&u.from<=td&&u.due>=td;return`<tr class="${cur?"cur":""}"><td><a href="${u.href}">${esc(u.name)}</a>${u.stretch?' <span class="small">(stretch)</span>':u.depth?' <span class="small">(after offers)</span>':""}</td><td>${u.hours}</td><td>${u.due?nice(u.from)+" to "+nice(u.due):"Done"}</td><td style="min-width:110px">${Math.round(pc)}%<div class="pbar"><i style="width:${pc.toFixed(0)}%"></i></div></td></tr>`}).join("")}
 </table></div>
 <h3>Interview track, every week</h3>
 <ul class="tasks">${P.iv.filter(w=>w.due>=td||!w.done).slice(0,4).map(w=>ivLi(w)).join("")}</ul>
 <p class="small">The DSA topics follow the NeetCode 150 sections in order and repeat. Puzzle themes rotate through the probability lessons, market making and mental maths.</p>
 <details class="fold" id="settings"><summary><h2>Plan settings</h2></summary>
 <div class="form">
 <label>Plan start date<input type="date" id="s-start" value="${esc(st.start)}"></label>
 <label>Hours on a weekday<input type="number" id="s-wd" min="0.5" max="12" step="0.5" value="${st.wd}"></label>
 <label>Hours on a weekend day<input type="number" id="s-we" min="0.5" max="14" step="0.5" value="${st.we}"></label>
 <label>Interview practice on a weekday (minutes)<input type="number" id="s-ivwd" min="0" max="180" step="5" value="${st.ivwd}"></label>
 <label>Interview practice on a weekend day (minutes)<input type="number" id="s-ivwe" min="0" max="300" step="5" value="${st.ivwe}"></label>
 <label>Study order<select id="s-order"><option value="route" ${st.order!=="mfe"?"selected":""}>Your route strategy: puzzles and interviews first</option><option value="mfe" ${st.order==="mfe"?"selected":""}>Full MFE order: theory first</option></select></label>
 <label class="chk"><input type="checkbox" id="s-stretch" ${st.stretch?"checked":""}> Include stretch modules (rates, deep learning)</label>
 </div>
 <label class="small" for="s-breaks">Days off, one per line, like 2026-12-24 to 2026-12-27. These days get no study time.</label>
 <div class="form" style="grid-template-columns:1fr"><textarea id="s-breaks" rows="3">${esc(st.breaks)}</textarea></div>
 <div class="row"><button class="btn pri" id="s-save">Save settings</button><button class="btn" id="s-replan">Re-plan from today</button><button class="btn" id="s-export">Export progress</button><label class="btn" style="display:inline-flex;align-items:center">Import progress<input type="file" id="s-import" accept="application/json" hidden></label><span class="small" id="s-msg"></span></div>
 <p class="small">Re-plan keeps everything you've ticked and spreads what's left from today. Export saves your ticks as a file you can import on another device or on your own hosted copy.</p></details>
 </div></main>`;
 const msg=t=>$("s-msg").textContent=t;
 $("s-save").onclick=()=>{const g=i=>$(i).value;const wd=+g("s-wd"),we=+g("s-we"),a=+g("s-ivwd"),b=+g("s-ivwe");
  if(!(wd>0&&we>0)||a/60>=wd||b/60>=we){msg("Interview minutes must be less than the day's hours.");return}
  Object.assign(S.settings,{start:g("s-start")||DEF.settings.start,wd,we,ivwd:a,ivwe:b,stretch:$("s-stretch").checked,order:$("s-order").value,breaks:g("s-breaks")});save();route();$("s-msg").textContent="Saved."};
 $("s-replan").onclick=()=>{S.settings.anchor=todayISO();save();route();$("s-msg").textContent="Re-planned from today."};
 $("s-export").onclick=async()=>{const data=JSON.stringify(S,null,1),name="quant-progress.json";
  if(self.claude?.use){const dl=await claude.use("downloads").catch(()=>null);if(dl){try{await dl.save({filename:name,data});msg("Saved.")}catch(e){msg("The download was cancelled.")}return}msg("Downloads aren't available here.");return}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 $("s-import").onchange=async e=>{try{const o=JSON.parse(await e.target.files[0].text());if(!o||typeof o.done!=="object")throw 0;S={settings:{...DEF.settings,...o.settings},done:o.done||{},mods:o.mods||{},updated:0};save();route();$("s-msg").textContent="Imported."}catch(err){msg("That file isn't a progress export.")}};
}
function ivLi(w){return`<li class="${w.done?"isdone":""}${lateCls(w)}"><input type="checkbox" data-task="${w.id}" ${w.done?"checked":""} aria-label="Mark interview week ${w.week} done"><span class="tx"><a href="#m20">Interview track</a><br>${esc(w.label)}<span class="meta">${w.done?"Done "+nice(w.done):"Week of "+nice(w.from)+" · due "+nice(w.due)}</span></span></li>`}

/* ---------- map view ---------- */
let curMod="m01";
function modStatus(id){if(MODLES[id]){const ls=MODLES[id],n=ls.filter(l=>lessonDone(l.id)).length,any=ls.some(l=>LT.some(([k])=>S.done[l.id+":"+k]));return n===ls.length?"done":any?"learning":""}const ts=MT.map(([k])=>S.done[id+":"+k]).filter(Boolean).length;return S.mods[id]||(ts===MT.length?"done":ts?"learning":"")}
const lessonDone=id=>LT.every(([k])=>S.done[id+":"+k]);
function mapView(id){
 if(id)curMod=id;
 VIEW.innerHTML=`<header class="band top" id="map"><div class="wrap">
 <h1>Quant finance, <em>from the ground up.</em></h1>
 <p class="lede">A Master's-level route through financial engineering and mathematical finance, plus the interview track that quant firms test: puzzles, DSA, ML and economics. Every lesson explains each idea three ways, as maths, as code and as a picture, then adds the stats and ML logic behind it. The order follows the course lists of Baruch MFE, CMU MSCF and Berkeley MFE.</p>
 <div class="cards"><div>Modules<b>21</b>from probability to research</div><div>Lessons<b>${ALLLES.length}</b>with maths, code and demos</div><div>Finished<b>${M.filter(m=>modStatus(m.id)==="done").length}</b>modules done</div></div>
 <div class="tiers" id="tiers"></div><div class="detail" id="detail" aria-live="polite"></div></div></header>`;
 drawMap();drawDetail();
 $("tiers").addEventListener("click",e=>{const b=e.target.closest(".node");if(b){history.replaceState(null,"","#"+b.dataset.id);curMod=b.dataset.id;drawMap();drawDetail();if(innerWidth<700)$("detail").scrollIntoView({block:"start"})}});
 $("detail").addEventListener("click",e=>{const c=e.target.closest(".chip");if(c){history.replaceState(null,"","#"+c.dataset.id);curMod=c.dataset.id;drawMap();drawDetail();$("detail").scrollIntoView({block:"start"});return}
  const s=e.target.closest("[data-st]");if(s){const k=s.dataset.st;if(k)S.mods[curMod]=k;else delete S.mods[curMod];save();drawMap();drawDetail()}});
}
function drawMap(){
 $("tiers").innerHTML=TIERS.map((t,i)=>`<div class="tier"><h4><span>${esc(t[0])}</span>${esc(t[1])}</h4><div class="nodes">${
 M.filter(m=>m.t===i).map(m=>{const st=modStatus(m.id);return`<button class="node" data-id="${m.id}" aria-current="${m.id===curMod}">${MODLES[m.id]?`<span class="tag">${MODLES[m.id].length} lessons</span>`:""}<span class="n">${num(m.id)}</span><span>${esc(m.name)}</span><span class="st ${st}" aria-label="${st||"not started"}"></span></button>`}).join("")}</div></div>`).join("");
}
function drawDetail(){
 const m=byId[curMod],P=plan(),u=P.units.find(x=>x.id===m.id);
 const pre=m.pre.length?m.pre.map(p=>`<button class="chip" data-id="${p}">${num(p)} · ${esc(byId[p].name)}</button>`).join(""):'<span class="small">None. Start here.</span>';
 const next=M.filter(x=>x.pre.includes(m.id)),st=S.mods[m.id]||"";
 const vids=MODLES[m.id]?"":m.vids.length?`<div class="lab">Watch</div>${vidList(m.vids)}`:`<div class="lab">Watch</div><p class="small">Videos come with this module's full lesson.</p>`;
 const sched=MODLES[m.id]?`<div class="lab">The lessons</div><ul class="tasks">${MODLES[m.id].map(l=>`<li class="${lessonDone(l.id)?"isdone":""}"><span class="tx"><a href="#${l.id}">${l.n}. ${esc(l.title)}</a><span class="meta">${l.hours} h${lessonDone(l.id)?" · done":""}</span></span></li>`).join("")}</ul><a class="btn pri go" href="#${MODLES[m.id][0].id}">Start lesson 1</a> <a class="btn go" href="#ov-${m.id}">Module overview</a>`
 :u?`<div class="lab">Your tasks (${m.hours} h)</div><ul class="tasks">${u.tasks.map(t=>taskLi(t,false)).join("")}</ul>`
 :m.t===5?`<p class="small"><a href="#ov-${m.id}">Module overview and resources</a>. Runs every week alongside the main track. See the interview tasks on the Plan tab.</p>`:m.stretch?`<p class="small">A stretch module. Switch stretch modules on in the Plan settings to schedule it.</p>`:"";
 $("detail").innerHTML=`<div>
 <div class="kicker">Module ${num(m.id)} · ${esc(TIERS[m.t][0])}</div><h2>${esc(m.name)}</h2><p class="small"><a href="#ov-${m.id}">Module overview, resources and notebook</a></p>
 <p class="why">${esc(m.why)}</p>
 <div class="lab">Needs first</div><div class="chips">${pre}</div>
 <div class="lab">Key ideas</div><ul class="ideas">${m.ideas.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>
 <div class="lab">Code project</div><p>${esc(m.project)}</p>
 ${m.extra?`<div class="box"><b>${esc(m.extra.h)}</b><ul>${m.extra.items.map(i=>`<li>${esc(i)}</li>`).join("")}</ul><p style="margin:6px 0 0">${esc(m.extra.tip)}</p></div>`:""}
 ${vids}
 </div><div>
 <div class="lab">Interview questions</div><ol class="qs">${m.qs.map(q=>`<li>${esc(q)}</li>`).join("")}</ol>
 <div class="lab">Where it's taught</div><p>${esc(m.taught)}</p>
 ${m.iitj?`<div class="lab">Link to your courses</div><p>${esc(m.iitj)}</p>`:""}
 ${next.length?`<div class="lab">Opens up</div><div class="chips">${next.map(x=>`<button class="chip" data-id="${x.id}">${num(x.id)} · ${esc(x.name)}</button>`).join("")}</div>`:""}
 ${sched}
 ${!MODLES[m.id]&&!u?`<div class="lab">Your progress</div><div class="status" role="group" aria-label="Progress">${[["","Not started"],["learning","Learning"],["done","Done"]].map(([k,l])=>`<button class="btn" data-st="${k}" aria-pressed="${st===k}">${l}</button>`).join("")}</div>`:""}
 ${!MODLES[m.id]?`<p class="small">The full lesson for this module, at the depth of the probability unit, is being built and will appear here before your plan reaches it.</p>`:""}
 </div>`;
}

/* ---------- probability unit ---------- */
function learnView(){
 const order=allOrder().filter(id=>MODLES[id]);
 VIEW.innerHTML=`<header class="band top slim"><div class="wrap">
 <div class="kicker">${ALLLES.length} lessons in ${order.length} modules · more added as your plan reaches them</div>
 <h1>Every lesson, <em>in order.</em></h1>
 <p class="lede">Each lesson has intuition, maths, a live demo, runnable Python, the stats and ML link, interview questions with answers, videos and reading. They're listed in the order your plan takes them.</p></div></header>
 <main class="band"><div class="wrap">
 ${order.map(mid=>{const ls=MODLES[mid];return`<h2 style="margin-top:22px">${mid==="m01"?"Module 1":"Module "+num(mid)} · ${esc(modShort(mid))} <span class="small">${ls.reduce((a,l)=>a+l.hours,0)} h · <a href="#ov-${mid}">Module overview, resources and notebook</a></span></h2>
 <div class="units">${ls.map(l=>`<a href="#${l.id}" class="${lessonDone(l.id)?"done":""}"><span class="n">Lesson ${l.n} · ${l.hours} h${lessonDone(l.id)?" · done":""}</span><b>${esc(l.title)}</b><small>${esc(l.hook)}</small></a>`).join("")}</div>`}).join("")}
 <h2 style="margin-top:28px">How to use a lesson</h2>
 <ol class="qs"><li>Start with the core video, marked in the Watch list. Add the others if a topic still feels shaky.</li><li>Read the intuition, then the maths, with a notebook. Re-derive each displayed result yourself.</li><li>Play with the demo until the numbers stop surprising you.</li><li>Run the code, then change it: new parameters, new questions.</li><li>Do the practice questions out loud, as if in an interview, before opening the answers.</li><li>Tick each task as you finish it. Your plan moves with you.</li></ol>
 </div></main>`;
}
async function saveFile(name,data,mime,say){
 if(self.claude?.use){const dl=await claude.use("downloads").catch(()=>null);if(dl){try{await dl.save({filename:name,data});say("Saved "+name+".")}catch(e){say("The download was cancelled.")}return}say("Downloads aren't available here.");return}
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);say("Saved "+name+".")}
const plainTxt=h=>String(h||"").replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");
function notebook(mid){const m=byId[mid],ls=MODLES[mid]||[],md=t=>({cell_type:"markdown",metadata:{},source:t}),code=t=>({cell_type:"code",execution_count:null,metadata:{},outputs:[],source:t});
 const cells=[md(`# Module ${num(mid)}: ${m.name}\n\nThe runnable code from every lesson in this module, from your quant finance study app. Each cell needs only NumPy, pandas and the Python standard library. Run the cells, then change them: new parameters, new questions.`),code("import numpy as np\nimport pandas as pd\nprint(np.__version__, pd.__version__)")];
 ls.forEach(l=>{cells.push(md(`## Lesson ${l.n}: ${l.title}\n\n${plainTxt(l.goal)}`));Object.entries(l.cells||{}).forEach(([cid,[h,intro]])=>{if(!PYCELLS[cid])return;cells.push(md(`### ${h}\n\n${plainTxt(intro)}`),code(PYCELLS[cid]))})});
 if(m.project)cells.push(md(`## Module project\n\n${m.project}\n\nWrite your solution in the cells below.`),code("# Your project code here\n"));
 return JSON.stringify({nbformat:4,nbformat_minor:5,metadata:{kernelspec:{name:"python3",display_name:"Python 3",language:"python"},language_info:{name:"python"}},cells},null,1)}
const REPO="https://github.com/Subham1709/Quant_Research_App";
function overviewView(mid){
 const m=byId[mid],A=(typeof ABOUT==="object"&&ABOUT[mid])||null,ls=MODLES[mid],P=plan(),u=P.units.filter(x=>x.mod===mid||x.id===mid);
 const ncells=ls?ls.reduce((a,l)=>a+Object.keys(l.cells||{}).filter(c=>PYCELLS[c]).length,0):0;
 const hrs=ls?ls.reduce((a,l)=>a+l.hours,0):m.hours;
 const due=u.length?u.flatMap(x=>x.tasks).reduce((a,t)=>t.due>a?t.due:a,""):"";
 VIEW.innerHTML=`<header class="band top slim"><div class="wrap">
 <div class="kicker"><a href="#learn" style="color:inherit">Lessons</a> · Module ${num(mid)} overview · ${hrs?hrs+" hours":"weekly track"}${ls?` · ${ls.length} lessons`:""}${due?` · plan finishes it by ${nice(due)}`:""}</div>
 <h1>${esc(m.name)}</h1><p class="lede">${esc(m.why)}</p></div></header>
 <main class="band"><div class="wrap lesson">
 <section><h3>Why it matters in quant finance</h3>${A?A.why:`<p>${esc(m.why)}</p>`}</section>
 ${A&&A.uses?`<section><h3>Where you'll use it</h3><ul class="qs">${A.uses.map(([w,h])=>`<li><b>${esc(w)}:</b> ${h}</li>`).join("")}</ul></section>`:""}
 <section><h3>What interviewers test</h3>${A&&A.interview?A.interview:""}<ul class="qs">${m.qs.map(q=>`<li>${esc(q)}</li>`).join("")}</ul></section>
 <section><h3>${ls?"The lessons":"What it covers"}</h3>${ls?`<div class="units">${ls.map(l=>`<a href="#${l.id}" class="${lessonDone(l.id)?"done":""}"><span class="n">Lesson ${l.n} · ${l.hours} h${lessonDone(l.id)?" · done":""}</span><b>${esc(l.title)}</b><small>${esc(l.hook)}</small></a>`).join("")}</div>`:`<ul class="qs">${m.ideas.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><p class="small">Full lessons for this module are on the way.</p>`}
 <p><b>Module project:</b> ${esc(m.project)}</p></section>
 <section><h3>Code notebook</h3>${ls&&ncells?`<p>All ${ncells} Python cells from this module in one Jupyter notebook, in lesson order, with the module project at the end. Run it in Google Colab, Jupyter or VS Code.</p>
 <div class="row"><button class="btn pri" id="nb-dl">Download notebook</button><a class="btn" href="https://colab.research.google.com/github/Subham1709/Quant_Research_App/blob/main/notebooks/${mid}.ipynb" target="_blank" rel="noopener">Open in Colab</a><a class="btn" href="${REPO}/blob/main/notebooks/${mid}.ipynb" target="_blank" rel="noopener">View on GitHub</a><span class="small" id="nb-msg"></span></div>`:`<p class="small">The notebook comes with this module's lessons.</p>`}
 ${A&&A.notebooks?`<p class="small" style="margin-top:10px">More notebooks to code along with:</p><ul class="vids">${A.notebooks.map(([t,url,note])=>`<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(t)}</a><span>${esc(note)}</span></li>`).join("")}</ul>`:""}</section>
 <section><h3>Study resources</h3>
 ${A&&A.books?`<div class="lab">Books</div><ul class="qs">${A.books.map(([t,n])=>`<li><b>${esc(t)}</b>. ${esc(n)}</li>`).join("")}</ul>`:""}
 ${A&&A.links?`<div class="lab">Courses, notes and papers</div><ul class="vids">${A.links.map(([t,url,note])=>`<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(t)}</a><span>${esc(note)}</span></li>`).join("")}</ul>`:""}
 ${m.vids&&m.vids.length?`<div class="lab">Videos for the whole module</div>${vidList(m.vids)}`:""}
 <p class="small">Taught in: ${esc(m.taught||"")}</p></section>
 ${ls?`<a class="btn pri go" href="#${ls[0].id}">Start lesson 1</a>`:""}
 </div></main>`;
 const b=$("nb-dl");if(b)b.onclick=()=>saveFile(`${mid}_${m.name.replace(/[^A-Za-z0-9]+/g,"_")}.ipynb`,notebook(mid),"application/x-ipynb+json",t=>$("nb-msg").textContent=t);
}
function lessonView(id){
 const l=LES[id],P=plan(),u=P.units.find(x=>x.id===id)||{tasks:LT.map(([k,label,fr])=>({id:id+":"+k,label,hours:l.hours*fr,done:S.done[id+":"+k]}))},sib=MODLES[l.mod],i=sib.indexOf(l),prev=sib[i-1],nxt=sib[i+1];
 const mods=allOrder().filter(x=>MODLES[x]),nm=mods[mods.indexOf(l.mod)+1],nextMod=nm?MODLES[nm][0]:null;
 const cells=l.cells?Object.entries(l.cells):[];
 VIEW.innerHTML=`<header class="band top slim"><div class="wrap">
 <div class="kicker"><a href="#ov-${l.mod}" style="color:inherit">${esc(modShort(l.mod))}</a> · Lesson ${l.n} of ${sib.length} · about ${l.hours} hours</div>
 <h1>${esc(l.title)}</h1><p class="lede">${esc(l.hook)}</p><p><b>Goal:</b> ${esc(l.goal)}</p>
 <div class="ltasks">${u.tasks.map(t=>`<label><input type="checkbox" data-task="${t.id}" ${t.done?"checked":""}>${esc(t.label)} <span class="small" style="color:var(--bandsoft)">${t.done?"done":t.due?"due "+nice(t.due):"not on your plan"}</span></label>`).join("")}</div>
 </div></header>
 <nav class="nav" aria-label="Lesson sections"><div class="scroll">${[["intuition","Intuition"],["maths","Maths"],l.sim?["see","See it"]:null,cells.length?["code","Code"]:null,["logic","Stats and ML"],["practice","Practice"],["watch","Watch"],["read","Read"],["check","Check yourself"]].filter(Boolean).map(([k,t])=>`<a href="#${id}/${k}" data-jump="${k}">${t}</a>`).join("")}</div></nav>
 <main class="band lesson"><div class="wrap">
 <section id="intuition"><h3>1. Intuition</h3><div class="two"><div>${l.intu}</div><div>${l.dia||""}</div></div>${lifeHTML(l.id)}</section>
 <section id="maths"><h3>2. The maths</h3><div class="two"><div>${l.mathsL}</div><div>${l.mathsR}</div></div></section>
 ${l.sim?`<section id="see"><h3>3. See it working</h3><p>${l.simIntro||""}</p><div id="simroot">${SIMS[l.sim].html()}</div></section>`:""}
 ${cells.length?`<section id="code"><h3>${l.sim?4:3}. Code</h3><p>Each cell runs real Python with NumPy in this page. The first run loads Python, which takes a few seconds. Edit anything and run it again. If Python won't load on your device, copy a cell into Colab.</p>${cells.map(([cid,[h,p]])=>cellHTML(cid,h,p)).join("")}</section>`:""}
 <section id="logic"><h3>The stats and ML logic</h3><div class="two"><div>${l.logicL}</div><div>${l.logicR}</div></div></section>
 <section id="practice"><h3>Practice</h3><p>Interview-style questions. Answer out loud before you open each one.</p><div class="row"><button class="btn" id="add-rev" type="button">${deckLessons().has(id)?"In your review deck":"Add these questions to daily review"}</button><a class="btn" href="#practice">Open Practice</a></div>${l.qs.map(([q,a],k)=>`<details class="q"><summary>${k+1}. ${esc(q)}</summary><div class="a">${a}</div></details>`).join("")}</section>
 <section id="watch"><h3>Watch</h3>${l.vids&&l.vids.length?vidList(l.vids):byId[l.mod]&&byId[l.mod].vids&&byId[l.mod].vids.length?`<p class="small">Videos picked for this lesson are on the way. Until then, these cover the whole module.</p>${vidList(byId[l.mod].vids)}`:`<p class="small">Videos for this lesson are on the way.</p>`}</section>
 <section id="read"><h3>Read</h3><ul class="ideas">${(l.read||[]).map(r=>`<li>${r}</li>`).join("")}</ul>
 <div class="row"><a class="btn" href="#tutor" data-ask="${id}">Ask the tutor about this lesson</a></div></section>
 <section id="check"><h3>Check yourself</h3><p>How well could you explain this lesson to a friend, with the maths, without notes?</p>
 <div class="conf" role="group" aria-label="How well you understand this lesson">${[["1","Shaky","I'd need to reread it"],["2","Getting there","I get the idea, not every step"],["3","Solid","I could teach it"]].map(([v,t,d])=>`<button type="button" data-conf="${v}" aria-pressed="${(S.conf||{})[id]&&S.conf[id].v==v}"><b>${t}</b><span>${d}</span></button>`).join("")}</div>
 <p class="small" id="conf-msg">${confMsg(id)}</p>
 <h4 style="margin-top:22px">My notes</h4><textarea id="lnotes" class="lnotes" rows="5" placeholder="Your own summary, a doubt to clear, a link to keep. It saves as you type${AUTH.on?" and follows your account":""}.">${esc((S.notes||{})[id]||"")}</textarea><p class="small" id="lnotes-msg"></p></section>
 <div class="pager">${prev?`<a class="btn" href="#${prev.id}">← ${esc(prev.title)}</a>`:`<a class="btn" href="#learn">← All lessons</a>`}${nxt?`<a class="btn pri" href="#${nxt.id}">${esc(nxt.title)} →</a>`:nextMod?`<a class="btn pri" href="#${nextMod.id}">Next module: ${esc(modShort(nextMod.mod))} →</a>`:`<a class="btn pri" href="#plan">Back to the plan →</a>`}</div>
 </div></main>`;
 // number the sections in order
 let n=0;VIEW.querySelectorAll(".lesson section > h3").forEach(h=>{n++;h.textContent=h.textContent.replace(/^\d+\.\s*/,"");h.textContent=n+". "+h.textContent});
 if(l.sim){const r=$("simroot");const stop=SIMS[l.sim].init(r);if(stop)cleanup.push(stop)}
 VIEW.querySelector(".nav").addEventListener("click",e=>{const a=e.target.closest("[data-jump]");if(a){e.preventDefault();const s=$(a.dataset.jump);if(s)s.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}});
 VIEW.querySelector("[data-ask]").addEventListener("click",()=>{tutorCtx=id});
 const sub=location.hash.split("/")[1];if(sub&&$(sub))setTimeout(()=>$(sub).scrollIntoView(),50);
 lessonExtras(id,prev,nxt,nextMod);
}

function vidList(vs){const mins=vs.filter(v=>v[4]).reduce((a,v)=>a+(+v[3]||0),0);
 return`${mins?`<p class="small">Core watch: about ${mins} minutes. The rest are optional extras.</p>`:""}<ul class="vids">${vs.map(v=>`<li${v[4]?' class="core"':""}><a href="${esc(v[1])}" target="_blank" rel="noopener">${esc(v[0])}</a>${v[3]||v[4]?`<em>${v[4]?"Core":"Optional"}${v[3]?" · "+esc(v[3])+" min":""}</em>`:""}<span>${esc(v[2])}</span></li>`).join("")}</ul>`}
/* ---------- learning extras ---------- */
const SECN={intuition:"Intuition",maths:"The maths",see:"See it working",code:"Code",logic:"Stats and ML",practice:"Practice",watch:"Watch",read:"Read",check:"Check yourself"};
function confMsg(id){const c=(S.conf||{})[id];if(!c)return"Your answer shapes your review deck and the list of lessons to revisit on your plan.";
 return c.v==1?"Marked shaky. Its questions are in your daily review, and it's on your revisit list on the Plan tab.":c.v==2?"Getting there. A second pass through the maths and practice usually makes it click.":"Solid. It drops off your revisit list."}
function lessonExtras(id,prev,nxt,nextMod){
 S.last={id,sec:(location.hash.split("/")[1])||"intuition",t:Date.now()};try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
 const bar=document.createElement("div");bar.className="readbar";bar.innerHTML="<i></i>";document.body.appendChild(bar);
 const secs=[...VIEW.querySelectorAll(".lesson section[id]")];let lastSave=0;
 const onScroll=()=>{const h=document.documentElement,max=h.scrollHeight-h.clientHeight;bar.firstChild.style.width=(max>0?Math.min(100,100*h.scrollTop/max):0)+"%";
  let cur=secs[0];for(const x of secs){if(x.getBoundingClientRect().top<innerHeight*.35)cur=x}
  if(cur&&S.last&&S.last.id===id&&S.last.sec!==cur.id){S.last.sec=cur.id;S.last.t=Date.now();const n=Date.now();if(n-lastSave>4000){lastSave=n;save()}}};
 addEventListener("scroll",onScroll,{passive:true});onScroll();
 const onKey=e=>{if(e.target.closest&&e.target.closest("input,textarea,select,[contenteditable]"))return;if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==="]"){const t=nxt||nextMod;if(t)location.hash="#"+t.id}if(e.key==="["&&prev)location.hash="#"+prev.id};
 addEventListener("keydown",onKey);
 cleanup.push(()=>{removeEventListener("scroll",onScroll);removeEventListener("keydown",onKey);bar.remove();save()});
 VIEW.querySelector(".conf").addEventListener("click",e=>{const b=e.target.closest("[data-conf]");if(!b)return;const v=+b.dataset.conf;S.conf=S.conf||{};S.conf[id]={v,d:todayISO()};
  if(v===1){S.deckL=S.deckL||{};S.deckL[id]=1;const ab=$("add-rev");if(ab)ab.textContent="In your review deck"}
  save();VIEW.querySelectorAll("[data-conf]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));$("conf-msg").textContent=confMsg(id)});
 const ta=$("lnotes");let nt=0;ta.addEventListener("input",()=>{clearTimeout(nt);$("lnotes-msg").textContent="Saving…";nt=setTimeout(()=>{S.notes=S.notes||{};const v=ta.value;if(v.trim())S.notes[id]=v;else delete S.notes[id];save();$("lnotes-msg").textContent="Saved."},600)});
}
function contHTML(){const L=S.last&&LES[S.last.id]?S.last:null;const shaky=Object.entries(S.conf||{}).filter(([k,c])=>c.v==1&&LES[k]).map(([k])=>k);
 if(!L&&!shaky.length)return"";
 return`<div class="cont">${L?`<a class="cont-go" href="#${L.id}/${L.sec}"><span class="small">Pick up where you left off</span><b>${esc(LES[L.id].title)}</b><span>${esc(SECN[L.sec]||"")}${L.t?" · "+agoTxt(L.t):""}</span><i aria-hidden="true">→</i></a>`:""}${shaky.length?`<div class="cont-rev"><span class="small">Marked shaky, worth a second pass</span><div class="chips">${shaky.slice(0,6).map(k=>`<a class="chip" href="#${k}">${esc(LES[k].title)}</a>`).join("")}</div></div>`:""}</div>`}
function agoTxt(t){const m=Math.round((Date.now()-t)/60000);return m<2?"just now":m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":Math.round(m/1440)+" days ago"}
function activity(){const a={},add=(d,v)=>{if(d)a[d]=(a[d]||0)+v};
 Object.entries(S.focus||{}).forEach(([d,m])=>add(d,m));Object.values(S.done||{}).forEach(d=>typeof d==="string"&&add(d,20));
 Object.values(S.srs||{}).forEach(r=>r&&add(r.last,2));(S.mocks||[]).forEach(m=>add(m.d,15));(S.mm||[]).forEach(m=>add(m.d,Math.round((m.dur||120)/60)));
 Object.values(S.conf||{}).forEach(c=>add(c.d,3));return a}
function rhythmHTML(td){const a=activity(),W=18,end=D(td),start=end-((W-1)*7+new Date(end).getUTCDay())*DAY;let cells="",days=0,tot=0;
 for(let t=start;t<=end;t+=DAY){const d=iso(t),v=a[d]||0,lv=v<=0?0:v<20?1:v<60?2:v<120?3:4;if(v>0){days++;tot+=v}
  cells+=`<i class="l${lv}" title="${nice(d)}: ${v?Math.round(v)+" activity points":"no study logged"}" style="grid-row:${new Date(t).getUTCDay()+1}"></i>`}
 let i=a[td]>0?0:1,streak=0;while(a[iso(end-i*DAY)]>0){streak++;i++}
 let best=0,run=0;Object.keys(a).sort().forEach((d,j,arr)=>{run=j&&D(d)-D(arr[j-1])===DAY?run+1:1;if(a[d]>0)best=Math.max(best,run)});
 return`<h2 style="margin-top:28px" id="rhythm">Your study rhythm</h2><div class="rhythm"><div class="rh-stats"><div><b>${streak}</b>day streak</div><div><b>${best}</b>best streak</div><div><b>${days}</b>active days in ${W} weeks</div></div>
 <div class="rh-grid" aria-label="Study activity over the last ${W} weeks">${cells}</div><p class="small">Each square is a day. Ticked tasks, timer minutes, reviews, mocks and drills all count. A short session keeps the streak alive.</p></div>`}
/* ---------- Python cells ---------- */
function cellHTML(id,h,p){const c=PYCELLS[id]||"";return`<div class="cell"><header><h3>${esc(h)}</h3><p>${esc(p)}</p></header>
<textarea id="code-${id}" spellcheck="false" aria-label="Python code: ${esc(h)}" rows="${Math.min(40,c.split("\n").length+1)}">${esc(c)}</textarea>
<div class="bar"><button class="btn pri" data-run="${id}">Run</button><button class="btn" data-reset="${id}">Reset</button><button class="btn" data-copy="${id}">Copy</button><span class="msg" id="msg-${id}"></span></div>
<pre class="out" id="out-${id}"></pre></div>`}
let pyP=null,busy=false;
function loadPy(say){
 if(pyP)return pyP;
 pyP=new Promise((res,rej)=>{say("Loading Python, first run only…");const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
  s.onload=async()=>{try{const py=await loadPyodide({indexURL:"https://cdn.jsdelivr.net/pyodide/v0.26.4/full/"});say("Loading NumPy…");await py.loadPackage("numpy");res(py)}catch(e){rej(e)}};
  s.onerror=()=>rej(new Error("script"));document.body.appendChild(s)});
 pyP.catch(()=>{pyP=null});return pyP}
VIEW.addEventListener("click",async e=>{
 const b=e.target.closest("[data-run],[data-reset],[data-copy]");if(!b)return;
 const id=b.dataset.run||b.dataset.reset||b.dataset.copy,ta=$("code-"+id),msg=$("msg-"+id),out=$("out-"+id);
 if(b.dataset.reset){ta.value=PYCELLS[id];out.textContent="";msg.textContent="";return}
 if(b.dataset.copy){navigator.clipboard.writeText(ta.value).then(()=>msg.textContent="Copied.",()=>msg.textContent="Select the code and copy it by hand.");return}
 if(busy){msg.textContent="Another cell is running.";return}
 busy=true;out.className="out";out.textContent="";
 try{const py=await loadPy(t=>msg.textContent=t);msg.textContent="Running…";let buf="";
  py.setStdout({batched:t=>{buf+=t+"\n"}});py.setStderr({batched:t=>{buf+=t+"\n"}});
  const t0=performance.now();await py.loadPackagesFromImports(ta.value);await py.runPythonAsync(ta.value);
  out.textContent=buf||"(no output)";msg.textContent=`Done in ${((performance.now()-t0)/1000).toFixed(1)} s.`}
 catch(err){if(String(err.message)==="script"||!window.loadPyodide)msg.textContent="Python couldn't load here. Copy the cell into Colab instead.";else{out.className="out err";out.textContent=String(err.message||err).split("\n").slice(-6).join("\n");msg.textContent="Error."}}
 finally{busy=false}});
VIEW.addEventListener("keydown",e=>{if(e.key==="Tab"&&e.target.tagName==="TEXTAREA"&&e.target.id.startsWith("code-")&&!e.shiftKey){const t=e.target,a=t.selectionStart;t.setRangeText("    ",a,t.selectionEnd,"end");e.preventDefault()}});

/* ---------- tutor ---------- */
let tutorCtx="",tutorMode="explain",sampleP=null,ctl=null,webOK=false;
const MODES=[["explain","Explain"],["quiz","Quiz me"],["mock","Mock interview"],["check","Check my answer"]];
function getSample(){if(!sampleP)sampleP=(self.claude?.use?claude.use("sample"):Promise.resolve(null)).then(async s=>{if(s){try{webOK=!!(await s.limits())?.webSearch}catch(e){}}return s}).catch(()=>null);return sampleP}
function ctxText(id){
 if(LES[id]){const l=LES[id];return`Current lesson: ${modShort(l.mod)} lesson ${l.n}, "${l.title}". Goal: ${l.goal}`}
 if(byId[id]){const m=byId[id];return`Current module: ${m.name}. Key ideas: ${m.ideas.join("; ")}.`}return"No specific lesson selected."}
function sysPrompt(){
 const mode={explain:"Explain the student's question. Give the intuition first, then the maths, then a short Python snippet if it helps, then how it connects to statistics, ML or trading. End with one short check question.",
 quiz:"Quiz the student on the current lesson. Ask one question at a time, interview style, starting easy and getting harder. Wait for their answer, then mark it, explain briefly and ask the next.",
 mock:"Run a quant research or trading interview. Ask one question at a time: probability puzzles, expected value, market making, statistics or coding, in the style of top quant firms. Push back on hand-waving, ask for the reasoning, and after each answer give a short verdict on what an interviewer would think.",
 check:"The student will give a question and their answer. Check it carefully, say whether it's right, find the first mistake if any, and show the correct reasoning. Don't just give the final answer if their method was close."}[tutorMode];
 return`You are the tutor inside a self-study app for Master's-level quantitative finance, aimed at quant researcher and trader interviews. The curriculum: Probability (10 lessons: counting and Bayes; distributions and the Poisson process; expectation tricks; joint distributions and the multivariate normal; returns, lognormal and fat tails; order statistics and extremes; Markov chains, random walks and martingales; limit theorems and inequalities; Monte Carlo; Kelly betting and trading games), then ${M.slice(1).map(m=>m.name).join(", ")}.
${ctxText(tutorCtx)}
${mode}
Be accurate and say so when unsure. Keep answers short and focused. Write maths in LaTeX using \\( \\) for inline and $$ $$ for display. Use fenced code blocks for code. Use plain prose, no tables.`}
function md(t){
 const parts=String(t).split(/```[a-zA-Z0-9]*\n?/);
 return parts.map((p,i)=>i%2?`<pre><code>${esc(p.replace(/\n$/,""))}</code></pre>`:esc(p).replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>")).join("")}
function tutorView(){
 VIEW.innerHTML=`<header class="band top slim"><div class="wrap"><div class="kicker">AI tutor</div><h1>Ask about <em>any lesson.</em></h1>
 <p class="lede">Explanations, quizzes and mock interviews on the curriculum. It's Claude, briefed on this course and the lesson you pick, not a separately trained model, so check anything important against the lesson or a book.</p></div></header>
 <main class="band"><div class="wrap tutor"><div>
 <div class="log" id="log" aria-live="polite"></div>
 <div class="compose"><label for="tq" class="small">Your question or answer</label><textarea id="tq" placeholder="e.g. Why is the expected wait for HH six flips and not four?"></textarea>
 <div class="row"><button class="btn pri" id="tsend">Send</button><button class="btn" id="tstop" hidden>Stop</button><button class="btn" id="tclear">Clear chat</button><span class="small" id="tmsg"></span></div></div>
 </div><aside>
 <div class="lab">Mode</div><div class="status" role="group" aria-label="Tutor mode">${MODES.map(([k,t])=>`<button class="btn" data-mode="${k}" aria-pressed="${k===tutorMode}">${t}</button>`).join("")}</div>
 <div class="lab">Lesson in focus</div><select id="tctx"><option value="">None</option>${ALLLES.map(l=>`<option value="${l.id}"${l.id===tutorCtx?" selected":""}>${esc(modShort(l.mod))} ${l.n}: ${esc(l.title)}</option>`).join("")}${M.filter(m=>!MODLES[m.id]).map(m=>`<option value="${m.id}"${m.id===tutorCtx?" selected":""}>Module ${num(m.id)}: ${esc(m.name)}</option>`).join("")}</select>
 <div id="twebw" hidden><div class="lab">Sources</div><label class="chk small" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="tweb" style="width:20px;height:20px"> Search the web for this question</label></div>
 <div class="note" style="margin-top:16px">Your chat stays in this browser. The tutor works when this page is open in Claude. On a hosted copy, ask the same questions in a Claude chat.</div>
 </aside></div></main>`;
 drawLog();
 $("tctx").onchange=e=>tutorCtx=e.target.value;
 VIEW.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{tutorMode=b.dataset.mode;VIEW.querySelectorAll("[data-mode]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));if(tutorMode==="quiz"||tutorMode==="mock"){if(!$("tq").value)$("tq").value=tutorMode==="quiz"?"Quiz me on this lesson.":"Start the mock interview."}});
 $("tclear").onclick=()=>{chat=[];saveChat();drawLog()};
 $("tsend").onclick=send;
 $("tq").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey))send()});
 $("tstop").onclick=()=>ctl&&ctl.abort();
 getSample().then(s=>{if(!s){hostedTutor=true;$("tsend").textContent="Ask in Claude";$("tmsg").textContent="Opens Claude in a new tab with your question and this lesson's context filled in.";const nt=VIEW.querySelector(".tutor .note");if(nt)nt.textContent="On this site the tutor hands your question to Claude in a new tab, with the lesson and mode already written in. You'll need to be signed in to Claude there."}else if(webOK)$("twebw").hidden=false});
}
function saveChat(){try{localStorage.setItem("qf-chat",JSON.stringify(chat.slice(-40)))}catch(e){}}
function drawLog(){const L=$("log");if(!L)return;L.innerHTML=chat.length?chat.map(m=>m.role==="user"?`<div class="bub u">${esc(m.content)}</div>`:`<div class="bub a">${md(m.content)}${(m.sources||[]).length?`<div class="src">Sources: ${m.sources.filter(s=>/^https?:\/\//.test(s.url)).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title||s.url)}</a>`).join(" · ")}</div>`:""}</div>`).join(""):`<p class="small">Pick a mode and a lesson, then ask anything. Try "Quiz me" after each lesson, and "Mock interview" once a week.</p>`;renderMath(L);L.scrollTop=L.scrollHeight}
let hostedTutor=false;
function askInClaude(q){const mode={explain:"Explain it: intuition first, then the maths, then a short Python snippet if it helps, then the link to statistics, ML or trading. End with one short check question.",quiz:"Quiz me on this lesson, one interview-style question at a time, starting easy. Wait for my answer, mark it, then ask the next.",mock:"Run a quant research or trading interview with me, one question at a time, in the style of top quant firms. Push back on hand-waving and give a short verdict after each answer.",check:"I'll give a question and my answer. Check it carefully, find the first mistake if any, and show the correct reasoning."}[tutorMode];
 const l=LES[tutorCtx];const ctx=l?`I'm studying "${l.title}" (${modShort(l.mod)}) in a Master's-level quant finance course for quant interviews. Lesson goal: ${l.goal}`:"I'm studying Master's-level quantitative finance for quant researcher and trader interviews.";
 let text=`${ctx}\n\n${mode}\n\n${q}`;if(text.length>3500)text=text.slice(0,3500);
 try{navigator.clipboard&&navigator.clipboard.writeText(text)}catch(e){}
 window.open("https://claude.ai/new?q="+encodeURIComponent(text),"_blank","noopener");
 $("tmsg").textContent="Opened in Claude. Your question is also copied, in case it isn't filled in there.";$("tq").value=""}
async function send(){
 const q=$("tq").value.trim();if(!q||ctl)return;
 const s=await getSample();if(!s){askInClaude(q);return}
 chat.push({role:"user",content:q});$("tq").value="";drawLog();
 const hist=chat.slice(-12).map(m=>({role:m.role,content:m.content}));while(hist.length&&hist[0].role!=="user")hist.shift();
 hist[0]={role:"user",content:sysPrompt()+"\n\nStudent:\n"+hist[0].content};
 const bubble=document.createElement("div");bubble.className="bub a";bubble.textContent="Thinking…";$("log").appendChild(bubble);
 ctl=new AbortController();$("tstop").hidden=false;$("tsend").disabled=true;$("tmsg").textContent="";
 let last="";
 try{const r=await s(hist,{signal:ctl.signal,cache:false,webSearch:webOK&&$("tweb")?.checked,onText:({text})=>{last=text;bubble.innerHTML=md(text);const L=$("log");if(L)L.scrollTop=L.scrollHeight}});
  chat.push({role:"assistant",content:r.text+(r.truncated?"\n\n(The answer was cut short.)":""),sources:r.sources||[]})}
 catch(e){if(e?.name==="AbortError"||e?.code==="aborted"){if(last)chat.push({role:"assistant",content:last+"\n\n(Stopped.)"})}else{chat.pop();$("tmsg").textContent=e?.code==="rate_limited"?"Too many questions at once. Wait a minute and try again.":e?.code==="not_granted"?"The tutor wasn't allowed to run.":"Something went wrong. Try again.";if(e?.code==="not_granted")$("tsend").disabled=true}}
 finally{ctl=null;saveChat();drawLog();if($("tstop")){$("tstop").hidden=true;if($("tmsg").textContent!=="The tutor wasn't allowed to run.")$("tsend").disabled=false}}
}

/* ---------- study timer ---------- */
const TMK="qf-timer",TMODES=[["f25","Focus 25",25,"focus"],["f50","Focus 50",50,"focus"],["f90","Deep work 90",90,"focus"],["b5","Break 5",5,"break"],["b15","Break 15",15,"break"]];
let TM={len:25,mode:"focus",end:0,left:25*60e3,what:"",msg:""};
try{Object.assign(TM,JSON.parse(localStorage.getItem(TMK)||"{}"))}catch(e){}
const tmSave=()=>{try{localStorage.setItem(TMK,JSON.stringify(TM))}catch(e){}};
function tmLeft(){return TM.end?Math.max(0,TM.end-Date.now()):TM.left}
function mmss(ms){const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
const fmtMin=m=>m>=60?(Math.floor(m/60)+" h "+(m%60?Math.round(m%60)+" min":"")).trim():Math.round(m)+" min";
function focusLog(min){min=Math.floor(min);if(min<1)return;const d=todayISO();S.focus=S.focus||{};S.focus[d]=(S.focus[d]||0)+min;save()}
function focusStats(){const f=S.focus||{},td=todayISO();let week=0;for(let i=0;i<7;i++)week+=f[iso(D(td)-i*DAY)]||0;let i=f[td]>0?0:1,streak=0;while(f[iso(D(td)-i*DAY)]>0){streak++;i++}
 const days=[];for(let k=6;k>=0;k--){const d=iso(D(td)-k*DAY);days.push([d,f[d]||0])}return{today:f[td]||0,week,streak,days}}
function tmElapsedFocus(){return TM.mode==="focus"?(TM.len*60e3-tmLeft())/60e3:0}
function beep(){try{const A=new (window.AudioContext||window.webkitAudioContext)();[0,0.25,0.5].forEach((t,i)=>{const o=A.createOscillator(),g=A.createGain();o.frequency.value=[660,880,990][i];o.connect(g);g.connect(A.destination);g.gain.setValueAtTime(0.0001,A.currentTime+t);g.gain.exponentialRampToValueAtTime(0.25,A.currentTime+t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,A.currentTime+t+0.22);o.start(A.currentTime+t);o.stop(A.currentTime+t+0.25)})}catch(e){}}
const tmEl=document.createElement("aside");tmEl.className="tmr";tmEl.hidden=true;tmEl.setAttribute("aria-label","Study timer");document.body.appendChild(tmEl);
function tmRender(){
 const fs=focusStats(),mx=Math.max(60,...fs.days.map(d=>d[1])),running=!!TM.end,h=location.hash.slice(1).split("/")[0];
 const here=LES[h]?LES[h].title:"";
 tmEl.innerHTML=`<div class="tmr-head"><b>Study timer</b><button class="ibtn" data-tm="close" type="button" aria-label="Close timer">✕</button></div>
 <div class="tmr-modes">${TMODES.map(([k,t,l,m])=>`<button type="button" class="chip" data-tm="mode" data-k="${k}" aria-pressed="${TM.len===l&&TM.mode===m}">${t}</button>`).join("")}</div>
 <div class="tmr-ring ${TM.mode}"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="68" class="trk"/><circle cx="80" cy="80" r="68" class="arc" id="tm-arc"/></svg>
 <div class="tmr-time"><span id="tm-time">${mmss(tmLeft())}</span><small>${TM.mode==="focus"?"focus":"break"}${running?"":" · paused"}</small></div></div>
 ${TM.what||here?`<p class="tmr-what">${esc(TM.what&&running?TM.what:here||TM.what)}</p>`:""}
 <div class="row tmr-btns"><button type="button" class="btn pri" data-tm="go">${running?"Pause":tmLeft()<TM.len*60e3?"Resume":"Start"}</button><button type="button" class="btn" data-tm="plus">+5 min</button><button type="button" class="btn" data-tm="reset">Reset</button></div>
 ${TM.msg?`<p class="tmr-msg" role="status">${esc(TM.msg)}</p>`:""}
 <div class="tmr-stats"><div><b>${fmtMin(fs.today)}</b>today</div><div><b>${fmtMin(fs.week)}</b>last 7 days</div><div><b>${fs.streak}</b>day streak</div></div>
 <div class="tmr-week" aria-label="Focused minutes over the last 7 days">${fs.days.map(([d,m])=>`<span title="${nice(d)}: ${Math.round(m)} min"><i style="height:${(6+94*m/mx).toFixed(0)}%"></i><em>${nice(d).slice(0,2)}</em></span>`).join("")}</div>`;
 tmTick(true)}
function tmTick(silent){
 if(TM.end&&Date.now()>=TM.end){
  if(TM.mode==="focus"){focusLog(TM.len);TM.msg=`Nice work: ${TM.len} minutes logged. Take a 5-minute break.`;Object.assign(TM,{mode:"break",len:5,left:5*60e3,end:0})}
  else{TM.msg="Break over. Ready for the next focus block?";Object.assign(TM,{mode:"focus",len:25,left:25*60e3,end:0})}
  tmSave();beep();if(!tmEl.hidden)tmRender();if(location.hash.slice(1)==="plan"||!location.hash)route()}
 const left=tmLeft(),tot=TM.len*60e3,arc=$("tm-arc"),C=2*Math.PI*68;
 if(arc){arc.style.strokeDasharray=C.toFixed(1);arc.style.strokeDashoffset=(C*(1-left/tot)).toFixed(1)}
 const t=$("tm-time");if(t)t.textContent=mmss(left);
 document.querySelectorAll(".tmr-mini").forEach(m=>m.textContent=TM.end?mmss(left):"");
 document.title=TM.end?`${mmss(left)} ${TM.mode==="focus"?"focus":"break"} · Quant finance curriculum`:"Quant finance curriculum";
}
setInterval(()=>tmTick(),1000);
tmEl.addEventListener("click",e=>{const b=e.target.closest("[data-tm]");if(!b)return;const a=b.dataset.tm;TM.msg="";
 if(a==="close"){tmEl.hidden=true;document.body.classList.remove("sheet-open");return}
 if(a==="go"){if(TM.end){TM.left=tmLeft();TM.end=0}else{const h=location.hash.slice(1).split("/")[0];TM.what=LES[h]?LES[h].title:TM.what;TM.end=Date.now()+TM.left}}
 if(a==="plus"){TM.len+=5;if(TM.end)TM.end+=5*60e3;else TM.left+=5*60e3}
 if(a==="reset"){const m=tmElapsedFocus();if(m>=1){focusLog(m);TM.msg=Math.floor(m)+" minutes logged."}TM.left=TM.len*60e3;TM.end=0}
 if(a==="mode"){const md=TMODES.find(x=>x[0]===b.dataset.k);const m=tmElapsedFocus();if(m>=1){focusLog(m);TM.msg=Math.floor(m)+" minutes logged."}Object.assign(TM,{len:md[2],mode:md[3],left:md[2]*60e3,end:0})}
 tmSave();tmRender()});
addEventListener("keydown",e=>{if(e.key==="Escape"&&!tmEl.hidden){tmEl.hidden=true;closeSheets()}});
const palEl=document.createElement("aside");palEl.className="pal";palEl.hidden=true;palEl.setAttribute("aria-label","Colour palette");document.body.appendChild(palEl);
function palRender(){const cur=document.documentElement.dataset.pal;palEl.innerHTML=`<b>Colour palette</b>${PALS.map(([k,n,a,b,c])=>`<button type="button" data-pal="${k}" aria-pressed="${cur===k}"><span class="sw" style="background:${a}"><i style="background:${b}"></i><u style="background:${c}"></u></span>${n}</button>`).join("")}`}
palEl.addEventListener("click",e=>{const b=e.target.closest("[data-pal]");if(!b)return;applyPal(b.dataset.pal);palRender()});
addEventListener("keydown",e=>{if(e.key==="Escape"&&!palEl.hidden){palEl.hidden=true;closeSheets()}});
function closeSheets(){document.body.classList.remove("sheet-open");moreEl.hidden=true}
const moreEl=document.createElement("div");moreEl.className="more";moreEl.hidden=true;moreEl.setAttribute("role","dialog");moreEl.setAttribute("aria-label","More");document.body.appendChild(moreEl);
function moreRender(){const dk=document.documentElement.dataset.theme==="dark";moreEl.innerHTML=`<div class="sheet-grab" aria-hidden="true"></div><div class="more-grid">
 <a href="#map" data-close>${ICO.grid}<span>Course map</span></a><a href="#tutor" data-close>${ICO.chat}<span>Tutor</span></a>
 <button type="button" data-act="timer">${ICO.clock}<span>Study timer</span></button><button type="button" data-act="pal">${ICO.pal}<span>Colours</span></button>
 <button type="button" data-act="theme">${dk?ICO.sun:ICO.moon}<span>${dk?"Day mode":"Night mode"}</span></button><a href="#plan/settings" data-close>${ICO.home}<span>Plan settings</span></a></div>`}
const scrim=document.createElement("div");scrim.className="scrim";document.body.appendChild(scrim);
scrim.addEventListener("click",()=>{moreEl.hidden=true;palEl.hidden=true;tmEl.hidden=true;document.body.classList.remove("sheet-open")});
function act(a,btn){
 if(a==="theme"){applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");shell(location.hash.slice(1).split("/")[0]);if(!moreEl.hidden)moreRender();document.dispatchEvent(new Event("themechange"));return}
 if(a==="search"){closeSheets();srOpen();return}
 if(a==="more"){const open=moreEl.hidden;palEl.hidden=true;tmEl.hidden=true;moreEl.hidden=!open;if(open){moreRender();document.body.classList.add("sheet-open")}else closeSheets();return}
 if(a==="pal"){moreEl.hidden=true;tmEl.hidden=true;palEl.hidden=!palEl.hidden;if(!palEl.hidden){palRender();document.body.classList.add("sheet-open")}else document.body.classList.remove("sheet-open");return}
 if(a==="timer"){moreEl.hidden=true;palEl.hidden=true;tmEl.hidden=!tmEl.hidden;if(!tmEl.hidden){tmRender();document.body.classList.add("sheet-open")}else document.body.classList.remove("sheet-open");return}
 if(a==="acct"){moreEl.hidden=true;palEl.hidden=true;tmEl.hidden=true;document.body.classList.remove("sheet-open");if(AUTH.open)AUTH.open();return}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b&&(b.closest("#tabs")||b.closest(".more"))){e.preventDefault();act(b.dataset.act,b);return}
 if(e.target.closest(".more [data-close]"))closeSheets()});
route();
const sprog=document.createElement("div");sprog.id="sprog";sprog.setAttribute("aria-hidden","true");document.body.appendChild(sprog);let spT=0;const spSet=()=>{spT=0;const h=document.documentElement.scrollHeight-innerHeight;sprog.style.transform=`scaleX(${h>40?Math.min(1,scrollY/h):0})`};addEventListener("scroll",()=>{if(!spT)spT=requestAnimationFrame(spSet)},{passive:true});addEventListener("hashchange",()=>setTimeout(spSet,60));
