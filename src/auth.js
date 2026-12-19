/* ---------- sign-in (Vercel copy only) ---------- */
(()=>{
const CFG=self.QF_FIREBASE;if(!CFG||!CFG.apiKey||!CFG.projectId)return;
const V="10.12.2",G=`https://www.gstatic.com/firebasejs/${V}/`;
const OWN="qf-owner";
let F=null,AU=null,FS=null,unsub=null;
const acEl=document.createElement("aside");acEl.className="acct-pop";acEl.hidden=true;acEl.setAttribute("aria-label","Account");document.body.appendChild(acEl);
let mode="in",msg="",err="",gate=false;
const welEl=document.createElement("div");welEl.className="welcome";welEl.hidden=true;welEl.innerHTML=`<div class="wl-in"><div class="wl-brand"><b class="wm">quant<em>.</em></b><small>From the ground up</small></div>
 <p class="wl-eye">Probability · Stochastic calculus · Derivatives · ML</p><h1>Learn quant finance <em>the way interviews test it.</em></h1>
 <p>A Master's-level course with a study plan that moves with you, from probability to market microstructure.</p>
 <ul class="wl-feats"><li><b>100+ lessons</b><span>Maths, live demos and Python you can run</span></li><li><b>Daily practice</b><span>Spaced review, timed mocks, mental maths</span></li><li><b>Your own plan</b><span>Dated tasks, a roadmap and streaks</span></li></ul></div>`;document.body.appendChild(welEl);
function setGate(on){gate=on;welEl.hidden=!on;document.body.classList.toggle("gated",on);acEl.classList.toggle("gate",on);if(on){acEl.hidden=false;render()}else if(acEl.classList.contains("was-gate")){acEl.hidden=true}acEl.classList.toggle("was-gate",on)}
const errText=c=>({"auth/invalid-credential":"That email and password don't match. Check them, or reset your password.","auth/wrong-password":"That password doesn't match this email.","auth/user-not-found":"No account uses that email yet. Create one below.","auth/email-already-in-use":"That email already has an account. Sign in instead.","auth/weak-password":"Use at least 6 characters for the password.","auth/invalid-email":"That email address doesn't look right.","auth/popup-closed-by-user":"The Google window closed before sign-in finished.","auth/popup-blocked":"Your browser blocked the Google window. Allow pop-ups for this site, then try again.","auth/too-many-requests":"Too many tries. Wait a minute, then try again.","auth/network-request-failed":"No connection. Check your internet and try again.","auth/unauthorized-domain":"Sign-in isn't allowed on this web address yet."}[c]||"Sign-in didn't work. Please try again.");
const remembered=()=>{try{return localStorage.getItem("qf-remember")!=="0"}catch(e){return true}};
function render(){const u=AUTH.user;
 if(u){acEl.innerHTML=`<div class="ac-me">${u.photoURL?`<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">`:`<span class="ini">${esc((u.displayName||u.email||"?").trim()[0].toUpperCase())}</span>`}<div><b>${esc(u.displayName||"Signed in")}</b><span>${esc(u.email||"")}</span></div></div>
 <p class="ac-note">${AUTH.busy?"Syncing your progress…":"Your progress saves to your account and follows you to any device."}</p>
 <button class="btn" type="button" data-a="out">Sign out</button>`;return}
 const up=mode==="up";
 acEl.innerHTML=`${gate?`<div class="ac-brand"><b class="wm">quant<em>.</em></b></div>`:""}<b class="ac-h">${up?"Create your account":gate?"Sign in to start studying":"Sign in"}</b>
 <p class="ac-note">Your plan, ticks and reviews save to your account, so you can pick up on any device.</p>
 <button class="btn ac-g" type="button" data-a="google"><svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continue with Google</button>
 <div class="ac-or"><span>or use email</span></div>
 <form id="ac-form" method="post" action="#" autocomplete="on" novalidate>
 ${up?`<label>Name<input name="name" autocomplete="name" required></label>`:""}
 <label>Email<input name="email" id="ac-email" type="email" autocomplete="username" inputmode="email" required></label>
 <label>Password<input name="password" id="ac-pass" type="password" autocomplete="${up?"new-password":"current-password"}" minlength="6" required></label>
 <label class="ac-rem"><input type="checkbox" name="remember" ${remembered()?"checked":""}> Remember me on this device</label>
 ${err?`<p class="ac-err" role="alert">${esc(err)}</p>`:""}${msg?`<p class="ac-ok" role="status">${esc(msg)}</p>`:""}
 <button class="btn pri" type="submit" ${AUTH.busy?"disabled":""}>${up?"Create account":"Sign in"}</button>
 </form>
 <div class="ac-links">${up?`<button type="button" class="linkbtn" data-a="in">I already have an account</button>`:`<button type="button" class="linkbtn" data-a="up">Create an account</button><button type="button" class="linkbtn" data-a="reset">Forgot password?</button></div><button type="button" class="btn ac-link" data-a="link">Email me a sign-in link instead</button><div>`}</div>`}
function open(){if(gate)return;acEl.hidden=!acEl.hidden;if(!acEl.hidden){err="";msg="";render();const f=acEl.querySelector("input,button");if(f)f.focus()}}
AUTH.open=open;
addEventListener("keydown",e=>{if(e.key==="Escape"&&!acEl.hidden&&!gate){acEl.hidden=true}});
document.addEventListener("click",e=>{if(!gate&&!acEl.hidden&&!acEl.contains(e.target)&&!e.target.closest('[data-act="acct"]'))acEl.hidden=true});
async function load(){if(F)return F;
 const imp=self.__qfImport||(u=>import(u));const [app,auth,fs]=await Promise.all([imp(G+"firebase-app.js"),imp(G+"firebase-auth.js"),imp(G+"firebase-firestore.js")]);
 const a=app.initializeApp(CFG);F={app,auth,fs,A:auth.getAuth(a),D:fs.initializeFirestore(a,{ignoreUndefinedProperties:true})};return F}
async function persist(rem){try{localStorage.setItem("qf-remember",rem?"1":"0")}catch(e){}await F.auth.setPersistence(F.A,rem?F.auth.browserLocalPersistence:F.auth.browserSessionPersistence)}
async function storeCred(em,pw,nm){try{if(self.PasswordCredential&&navigator.credentials){const c=new PasswordCredential({id:em,password:pw,name:nm||em});await navigator.credentials.store(c)}}catch(e){}}
acEl.addEventListener("click",async e=>{const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;
 if(a==="in"||a==="up"){mode=a;err="";msg="";render();return}
 await load();err="";msg="";
 try{
  if(a==="google"){const rem=acEl.querySelector('[name="remember"]');await persist(rem?rem.checked:true);const p=new F.auth.GoogleAuthProvider();p.setCustomParameters({prompt:"select_account"});await F.auth.signInWithPopup(F.A,p)}
  if(a==="link"){const em=((acEl.querySelector("#ac-email")||{}).value||"").trim();if(!em){err="Type your email above first, then tap Email me a sign-in link.";render();return}const rem=acEl.querySelector('[name="remember"]');await persist(rem?rem.checked:true);await F.auth.sendSignInLinkToEmail(F.A,em,{url:location.origin+location.pathname,handleCodeInApp:true});try{localStorage.setItem("qf-link-email",em)}catch(e){}msg="Check "+em+" for a sign-in link. Open it on this device to sign in.";render();return}
  if(a==="reset"){const em=(acEl.querySelector("#ac-email")||{}).value||"";if(!em.trim()){err="Type your email above first, then tap Forgot password.";render();return}await F.auth.sendPasswordResetEmail(F.A,em.trim());msg="If that email has an account, a reset link is on its way.";render()}
  if(a==="out"){await signOutClean()}
 }catch(x){err=errText(x&&x.code);render()}});
acEl.addEventListener("submit",async e=>{e.preventDefault();const f=e.target,q=n=>f.querySelector(`[name="${n}"]`);const em=q("email").value.trim(),pw=q("password").value;
 if(!em||!pw){err="Enter your email and password.";render();return}
 AUTH.busy=true;err="";render();
 try{await load();await persist(q("remember").checked);
  if(mode==="up"){const r=await F.auth.createUserWithEmailAndPassword(F.A,em,pw);const nm=q("name")&&q("name").value.trim();if(nm){await F.auth.updateProfile(r.user,{displayName:nm});AUTH.user={...AUTH.user,displayName:nm}}}
  else await F.auth.signInWithEmailAndPassword(F.A,em,pw);
  await storeCred(em,pw,q("name")&&q("name").value.trim());
 }catch(x){err=errText(x&&x.code)}
 AUTH.busy=false;render()});
async function signOutClean(){docRef=null;try{if(unsub)unsub()}catch(e){}unsub=null;await F.auth.signOut(F.A);
 try{localStorage.removeItem(OWN)}catch(e){}applyRemote({...DEF,updated:0},true);acEl.hidden=true}
async function attach(u){const ref=F.fs.doc(F.D,"users",u.uid);
 let owner=null;try{owner=localStorage.getItem(OWN)}catch(e){}
 AUTH.busy=true;render();
 let snap=null;try{snap=await F.fs.getDoc(ref)}catch(e){}
 const o=snap&&snap.exists()?snap.data():null;
 if(owner&&owner!==u.uid){applyRemote(o&&o.state?o.state:{...DEF,updated:0},true)}
 else if(o&&o.state&&(o.state.updated||0)>(S.updated||0)){applyRemote(o.state)}
 try{localStorage.setItem(OWN,u.uid)}catch(e){}
 docRef={set:st=>F.fs.setDoc(ref,{state:st,name:u.displayName||"",email:u.email||"",lastActive:F.fs.serverTimestamp()},{merge:true})};
 if(!o||!o.state||(S.updated||0)>(o.state.updated||0)){if(!S.updated)S.updated=Date.now();docRef.set(stateOut()).catch(()=>{})}
 AUTH.busy=false;render()}
AUTH.on=true;
try{if(!localStorage.getItem(OWN))setGate(true)}catch(e){}
async function finishLink(){try{if(!F.auth.isSignInWithEmailLink(F.A,location.href))return;let em=null;try{em=localStorage.getItem("qf-link-email")}catch(e){}
 if(!em)em=(prompt("Confirm the email address you used for the sign-in link")||"").trim();if(!em)return;
 await F.auth.signInWithEmailLink(F.A,em,location.href);try{localStorage.removeItem("qf-link-email")}catch(e){}
 history.replaceState(null,"",location.pathname+"#plan")}catch(x){err=x&&x.code==="auth/invalid-action-code"?"That sign-in link has expired or was already used. Ask for a new one.":errText(x&&x.code);acEl.hidden=false;render()}}
(async()=>{try{await load();setTimeout(finishLink,0);F.auth.onAuthStateChanged(F.A,async u=>{AUTH.user=u?{uid:u.uid,email:u.email,displayName:u.displayName,photoURL:u.photoURL}:null;
 setGate(!u);if(u){await attach(u)}else{docRef=null;let ow=null;try{ow=localStorage.getItem(OWN)}catch(e){}if(ow){try{localStorage.removeItem(OWN)}catch(e){}applyRemote({...DEF,updated:0},true)}}
 const h0=location.hash.slice(1).split("/")[0];if(!h0||h0==="plan")route();else shell(h0);if(!acEl.hidden)render()})}catch(e){AUTH.on=false;setGate(false);acEl.hidden=true}
 shell(location.hash.slice(1).split("/")[0])})();
})();
