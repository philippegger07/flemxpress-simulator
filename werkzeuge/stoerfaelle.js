// Spitzentage mit zufälligen Störfällen, Varianten im Vergleich (gleiche Tage je Variante). Schreibt daten/ergebnisse/stoerfaelle.json
// node werkzeuge/stoerfaelle.js [Tage je Variante]
const {Worker,isMainThread,parentPort}=require('worker_threads'),os=require('os'),fs=require('fs'),FX=require('../web/engine.js');
if(!isMainThread)parentPort.on('message',j=>{if(!j)process.exit();const s=new FX.Sim({tag:'spitze',seed:j.seed,...j.c});s.run(17.75*3600);const r=s.result();parentPort.postMessage({v:j.v,seed:j.seed,w:r.warten,p95:r.p95,N:r.haltN,h:r.halt.reduce((a,b)=>a+b),off:r.offen})});
else{const N=+process.argv[2]||100,a={alltag:1,hilfe:true},V={heute:{},heute_a:a,voraus_a:{...a,voraus:1.5},tuer_a:{...a,tuer:15},frei_a:{...a,trennung:false},alles_a:{...a,voraus:1.5,tuer:15,trennung:false},ausbau_a:{...a,voraus:1.5,takt:20,kabinen:120},ohne_a:{...a,schutz:false}},J=[];
 for(let s=1;s<=N;s++)for(const v in V)J.push({v,c:V[v],seed:100+s});
 let i=0,d=0;const out=[];for(let w=0;w<os.cpus().length;w++){const W=new Worker(__filename),nx=()=>W.postMessage(J[i++]||0);W.on('message',m=>{out.push(m);if(++d===J.length)ende();nx()});nx()}
 function ende(){const o={n:N,tag:{}},m=x=>x.reduce((p,q)=>p+q)/x.length,st=x=>{const q=m(x);return[q,Math.sqrt(x.reduce((p,y)=>p+(y-q)**2,0)/(x.length-1)/x.length)].map(z=>+z.toFixed(1))},B=new Map(out.filter(x=>x.v==='heute_a').map(x=>[x.seed,x.w]));
  for(const v in V){const R=out.filter(x=>x.v===v),w=R.map(x=>x.w).sort((p,q)=>p-q);o.tag[v]={warten:st(w),med:Math.round(w[w.length>>1]),diff:st(R.map(x=>x.w-B.get(x.seed))),p95:st(R.map(x=>x.p95)),haltN:st(R.map(x=>x.N)),h1:+m(R.map(x=>+(x.h>3600))).toFixed(3),offen:R.filter(x=>x.off>50).length};console.log(v,JSON.stringify(o.tag[v]))}
  fs.writeFileSync(__dirname+'/../daten/ergebnisse/stoerfaelle.json',JSON.stringify(o))}}
