const fs=require("fs");
const v1=fs.readFileSync("index.html","utf8");
const hot=v1.slice(v1.indexOf('<script type="module">const h=self.claude?.hot'),v1.indexOf("</body>"));
const css=fs.readFileSync("src/style.css","utf8");
const p5=JSON.parse(fs.readFileSync("build/p5.json","utf8"));delete p5.code;
const cells=JSON.parse(fs.readFileSync("build/cells_all.json","utf8"));
const MODS=["m02","m03","m04","m05","m06","m07","m08","m09","m10","m11","m12","m13","m14","m15","m16","m17","m18","m19","m20","m21"].filter(m=>fs.existsSync(`src/mod_${m}.js`));
const safe=o=>JSON.stringify(o).replace(/</g,"\\u003c");
const js=k=>[fs.readFileSync(k==="pub"?"build/modules_pub.js":"build/modules_art.js","utf8"),fs.readFileSync("src/lessons.js","utf8"),fs.readFileSync("src/life.js","utf8"),fs.readFileSync("src/vids_extra.js","utf8"),...MODS.map(m=>fs.readFileSync(`src/mod_${m}.js`,"utf8")),...["A","B"].filter(k=>fs.existsSync(`src/about_${k}.js`)).map(k=>fs.readFileSync(`src/about_${k}.js`,"utf8")),"const ABOUT=Object.assign({},"+["A","B"].filter(k=>fs.existsSync(`src/about_${k}.js`)).map(k=>"ABOUT_"+k).join(",")+");","const EXTRA_MODS={"+MODS.map(m=>`${m}:MOD_${m}`).join(",")+"};","const P5="+safe(p5)+";","const PYCELLS="+safe(cells)+";",fs.readFileSync("src/sims.js","utf8"),...MODS.map(m=>fs.existsSync(`src/sims_${m}.js`)?fs.readFileSync(`src/sims_${m}.js`,"utf8"):""),fs.readFileSync("src/app.js","utf8"),k==="pub"?fs.readFileSync("src/auth.js","utf8"):""].join("\n");
const CMAP={"#e0115f":"#0f766e","#5b7fe0":"#d97706","#ff5c97":"#f6c768","#ffb3cc":"#fbe3a8","#6f8fe0":"#4fb3a9","#9fb4ea":"#9cc9c4","#b8c8f2":"#c6e3df","#7d8fbf":"#7a9ea2","#0e2763":"#0e2b31","#0b1630":"#0c1c20","#0b1f4b":"#133c45","#3f5a96":"#2e5a62","#24407e":"#24484f","#24345e":"#23393f","#3a5394":"#2e4f56","#cdd7f0":"#cfe1e3","#c9d4f2":"#cde0e2","#b9c6e6":"#b9d3d6","#dfe6f7":"#e3ecee","#8fa6dd":"#7cc0b8","#ff9db9":"#ffb4a2","#ff4f8e":"#f6c768","#a9b5d3":"#a7bcbf","#e0115f55":"#0f766e55"};
const recolor=t=>t.replace(/#[0-9a-fA-F]{6}\b/g,c=>CMAP[c.toLowerCase()]||c);
const CMAP2={"#f6c768":"#ff8a3d","#9cc9c4":"#7cc4ff","#ff9e7a":"#8be0a4","#0f766e":"#1d6fd8","#d97706":"#e8692a","#fbe3a8":"#ffd2b3","#4fb3a9":"#5aa9ff","#c6e3df":"#cfe8ff","#3a5394":"#2c5a86","#2e4f56":"#2c5a86"};
const recolor2=t=>t.replace(/#[0-9a-fA-F]{6}\b/g,c=>CMAP2[c.toLowerCase()]||c);
const fonts=t=>t.replace(/Red Hat Display|Red Hat Text/g,"Inter").replace(/"Hanken Grotesk"/g,"Inter").replace(/Red Hat Mono/g,"JetBrains Mono");
const page=k=>fonts(recolor2(recolor(pageRaw(k))));
const pageRaw=k=>`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quant finance curriculum</title>${k==="pub"?`
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#08090a">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<script src="auth-config.js"></script>`:""}
<meta name="claude:search" content="A self-study app for Master's-level quantitative finance and quant interviews. It has a dated study plan with tasks and deadlines that re-plans itself, a clickable map of 21 modules from probability to market microstructure, a full 10-lesson probability unit with live demos, runnable Python, practice questions and video links, and an AI tutor for explanations, quizzes and mock interviews.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css">
<style>${css}</style>
</head>
<body>
<nav class="tabs" id="tabs" aria-label="Main"></nav>
<div id="view"></div>
<footer class="band grow"><div class="wrap"><p class="small" style="color:var(--bandsoft)">${k==="art"?"Progress saves in this browser and, when you're signed in to Claude, to your account. Use Export on the Plan tab to move it to another device.":"Your progress saves to your account once you sign in, so it follows you to any device."}</p></div></footer>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js"></script>
<script>
(()=>{
${js(k)}
})();
</script>
${k==="art"?hot:`<script>if("serviceWorker" in navigator&&location.protocol==="https:"&&self===top)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}))</script>`}</body>
</html>
`;
fs.mkdirSync("dist",{recursive:true});
fs.writeFileSync("dist/artifact.html",page("art"));
fs.writeFileSync("dist/index.html",page("pub"));
// syntax check of the script
for(const k of ["art","pub"])fs.writeFileSync(`build/check_${k}.js`,"(()=>{\n"+js(k)+"\n})");
console.log("built",fs.statSync("dist/artifact.html").size,fs.statSync("dist/index.html").size);
