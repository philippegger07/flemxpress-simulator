// Folgen der Störfälle: gleicher Tag mit und ohne Fall um 10:30. Schreibt daten/ergebnisse/stoerfaelle.json
const {Worker,isMainThread,parentPort}=require('worker_threads'),os=require('os'),fs=require('fs'),FX=require('../web/engine.js');
const T0=10.5*3600,bis=12.5*3600;
if(!isMainThread)parentPort.on('message',j=>{if(!j)process.exit();const s=new FX.Sim({tag:'spitze',seed:j.seed,...j.c});
 if(j.ganz){s.run(17.75*3600);const r=s.result();return parentPort.postMessage({j,r})}
 s.run(T0);const b0=s.blk.s;let f=null;if(j.typ)f=s.fall(j.typ);s.run(bis);let w=0;const add=(g,e)=>{if(g.t<T0-1800||g.id>=1e6)return;w+=g.n*(e-g.t)};
 for(const g of s.done)add(g,g.tb);for(const q of s.cab)for(const g of q.pax)add(g,g.tb);for(const S of s.S)for(const g of S.q)add(g,s.t);
 parentPort.postMessage({j,r:{w:w/60,b:(s.blk.s-b0)/60,halt:s.R.reduce((a,x)=>a+x.stopSum,0)/60,ok:!f||f.t>0}})});
else{const J=[],N=24,typen=['',...Object.keys(FX.FAELLE)];for(const typ of typen)for(let seed=1;seed<=N;seed++)J.push({typ,seed});
 const V={heute:{},heute_a:{alltag:1},voraus_a:{alltag:1,voraus:1.5},ausbau_a:{alltag:1,voraus:1.5,takt:20,kabinen:120},ohne_a:{alltag:1,schutz:false}};
 for(const v in V)for(let seed=11;seed<=20;seed++)J.push({ganz:v,c:V[v],seed});
 let i=0,d=0;const out=[];for(let w=0;w<Math.min(os.cpus().length,8);w++){const W=new Worker(__filename),nx=()=>W.postMessage(J[i++]||0);W.on('message',m=>{out.push(m);if(++d===J.length)ende();nx()});nx()}
 function ende(){const o={fall:{},tag:{}},G=(t,s)=>out.find(m=>m.j.typ===t&&m.j.seed===s).r,st=a=>{const m=a.reduce((x,y)=>x+y)/a.length;return[m,Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1)/a.length)].map(x=>+x.toFixed(1))};
  for(const t of typen.slice(1)){const S=[...Array(N)].map((_,k)=>k+1).filter(s=>G(t,s).ok),D=k=>st(S.map(s=>G(t,s)[k]-G('',s)[k]));o.fall[t]={n:S.length,warten:D('w'),rueckstau:D('b'),halt:D('halt')};console.log(t,JSON.stringify(o.fall[t]))}
  for(const v in V){const R=out.filter(m=>m.j.ganz===v).map(m=>m.r),h=R.map(r=>Math.round(r.halt.reduce((a,b)=>a+b)));o.tag[v]={warten:st(R.map(r=>r.warten)),p95:st(R.map(r=>r.p95)),haltN:st(R.map(r=>r.haltN)),halt:h,faelle:st(R.map(r=>r.faelle)),grund:R[0].blkG.map((_,k)=>Math.round(R.reduce((a,r)=>a+r.blkG[k],0)/R.length)),gs:R[0].blkGs.map((_,k)=>Math.round(R.reduce((a,r)=>a+r.blkGs[k],0)/R.length/60)),wo:R[0].blkWo.map((_,k)=>Math.round(R.reduce((a,r)=>a+r.blkWo[k],0)/R.length)),offen:R.map(r=>r.offen)};console.log(v,JSON.stringify(o.tag[v]))}
  fs.writeFileSync(__dirname+'/../daten/ergebnisse/stoerfaelle.json',JSON.stringify(o))}}
