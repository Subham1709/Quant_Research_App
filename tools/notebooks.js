// Writes notebooks/<mid>.ipynb for every module with lessons. Usage: node tools/notebooks.js [outdir] [modulesFile] [cellsJson]
const fs=require("fs"),out=process.argv[2]||"notebooks",modf=process.argv[3]||"src/modules.js",cellf=process.argv[4]||"data/cells.json";
const R=String.raw;const PYCELLS=JSON.parse(fs.readFileSync(cellf,"utf8"));
let TIERS,M,LESSONS;eval(fs.readFileSync(modf,"utf8")+";this.M=M");M=this.M||M;
eval(fs.readFileSync("src/lessons.js","utf8").replace(/^const R=String\.raw;?/,"")+";this.L1=LESSONS");
const MODLES={m01:this.L1};
for(const f of fs.readdirSync("src").filter(f=>/^mod_m\d\d\.js$/.test(f))){const id=f.slice(4,7);eval(fs.readFileSync("src/"+f,"utf8")+`;MODLES.${id}=MOD_${id}`)}
const plain=h=>String(h||"").replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");
const lines=t=>t.split("\n").map((l,i,a)=>i<a.length-1?l+"\n":l);
fs.mkdirSync(out,{recursive:true});let n=0;
for(const [mid,ls] of Object.entries(MODLES)){const m=M.find(x=>x.id===mid);
 const md=t=>({cell_type:"markdown",metadata:{},source:lines(t)}),code=t=>({cell_type:"code",execution_count:null,metadata:{},outputs:[],source:lines(t)});
 const cells=[md(`# Module ${+mid.slice(1)}: ${m.name}\n\nThe runnable code from every lesson in this module of the quant finance study app. Each cell needs only NumPy, pandas and the Python standard library. Run the cells, then change them: new parameters, new questions.`),code("import numpy as np\nimport pandas as pd\nprint(np.__version__, pd.__version__)")];
 ls.forEach(l=>{cells.push(md(`## Lesson ${l.n}: ${l.title}\n\n${plain(l.goal)}`));Object.entries(l.cells||{}).forEach(([cid,[h,intro]])=>{if(PYCELLS[cid])cells.push(md(`### ${h}\n\n${plain(intro)}`),code(PYCELLS[cid]))})});
 if(m.project)cells.push(md(`## Module project\n\n${m.project}\n\nWrite your solution in the cells below.`),code("# Your project code here\n"));
 fs.writeFileSync(`${out}/${mid}.ipynb`,JSON.stringify({nbformat:4,nbformat_minor:5,metadata:{kernelspec:{name:"python3",display_name:"Python 3",language:"python"},language_info:{name:"python"}},cells},null,1));n++}
console.log("notebooks",n);
