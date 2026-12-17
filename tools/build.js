const fs=require("fs");
const hot="";
const css=fs.readFileSync("src/style.css","utf8");
const p5=JSON.parse(fs.readFileSync("data/p5.json","utf8"));delete p5.code;
const cells=JSON.parse(fs.readFileSync("data/cells.json","utf8"));
const MODS=["m02","m03","m04","m05","m06","m07","m08","m09","m10","m11","m12","m13","m14","m15","m16","m17","m18","m19","m20","m21"].filter(m=>fs.existsSync(`src/mod_${m}.js`));
const safe=o=>JSON.stringify(o).replace(/</g,"\\u003c");
const js=k=>[fs.readFileSync("src/modules.js","utf8"),fs.readFileSync("src/lessons.js","utf8"),...MODS.map(m=>fs.readFileSync(`src/mod_${m}.js`,"utf8")),...["A","B"].filter(k=>fs.existsSync(`src/about_${k}.js`)).map(k=>fs.readFileSync(`src/about_${k}.js`,"utf8")),"const ABOUT=Object.assign({},"+["A","B"].filter(k=>fs.existsSync(`src/about_${k}.js`)).map(k=>"ABOUT_"+k).join(",")+");","const EXTRA_MODS={"+MODS.map(m=>`${m}:MOD_${m}`).join(",")+"};","const P5="+safe(p5)+";","const PYCELLS="+safe(cells)+";",fs.readFileSync("src/sims.js","utf8"),...MODS.map(m=>fs.existsSync(`src/sims_${m}.js`)?fs.readFileSync(`src/sims_${m}.js`,"utf8"):""),fs.readFileSync("src/app.js","utf8")].join("\n");
const CMAP={"#e0115f":"#0f766e","#5b7fe0":"#d97706","#ff5c97":"#f6c768","#ffb3cc":"#fbe3a8","#6f8fe0":"#4fb3a9","#9fb4ea":"#9cc9c4","#b8c8f2":"#c6e3df","#7d8fbf":"#7a9ea2","#0e2763":"#0e2b31","#0b1630":"#0c1c20","#0b1f4b":"#133c45","#3f5a96":"#2e5a62","#24407e":"#24484f","#24345e":"#23393f","#3a5394":"#2e4f56","#cdd7f0":"#cfe1e3","#c9d4f2":"#cde0e2","#b9c6e6":"#b9d3d6","#dfe6f7":"#e3ecee","#8fa6dd":"#7cc0b8","#ff9db9":"#ffb4a2","#ff4f8e":"#f6c768","#a9b5d3":"#a7bcbf","#e0115f55":"#0f766e55"};
const recolor=t=>t.replace(/#[0-9a-fA-F]{6}\b/g,c=>CMAP[c.toLowerCase()]||c);
const page=k=>recolor(pageRaw(k));
const pageRaw=k=>`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quant finance curriculum</title>
<meta name="claude:search" content="A self-study app for Master's-level quantitative finance and quant interviews. It has a dated study plan with tasks and deadlines that re-plans itself, a clickable map of 21 modules from probability to market microstructure, a full 10-lesson probability unit with live demos, runnable Python, practice questions and video links, and an AI tutor for explanations, quizzes and mock interviews.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@500;700&family=Red+Hat+Text:ital,wght@0,400;0,500;0,700;1,400&family=Red+Hat+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css">
<style>${css}</style>
</head>
<body>
<nav class="tabs" id="tabs" aria-label="Main"></nav>
<div id="view"></div>
<footer class="band grow"><div class="wrap"><p class="small" style="color:var(--bandsoft)">Progress saves in this browser${k==="art"?" and, when you're signed in to Claude, to your account":""}. Use Export on the Plan tab to move it to another device.</p></div></footer>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js"></script>
<script>
(()=>{
${js(k)}
})();
</script>
${k==="art"?hot:""}</body>
</html>
`;
fs.writeFileSync("index.html",page("pub"));
fs.writeFileSync("/tmp/qf_check.js","(()=>{\n"+js("pub")+"\n})");
console.log("built index.html",fs.statSync("index.html").size,"bytes");
