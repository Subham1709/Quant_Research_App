const fs=require("fs");
const hot="";
const css=fs.readFileSync("src/style.css","utf8");
const p5=JSON.parse(fs.readFileSync("data/p5.json","utf8"));delete p5.code;
const cells=JSON.parse(fs.readFileSync("data/cells.json","utf8"));
const safe=o=>JSON.stringify(o).replace(/</g,"\\u003c");
const js=k=>[fs.readFileSync("src/modules.js","utf8"),fs.readFileSync("src/lessons.js","utf8"),"const P5="+safe(p5)+";","const PYCELLS="+safe(cells)+";",fs.readFileSync("src/sims.js","utf8"),fs.readFileSync("src/app.js","utf8")].join("\n");
const page=k=>`<!DOCTYPE html>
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
