// Langzeitlauf: viele ganze Wintersaisons mit zufälligen Störfällen, dazu jeder Störfall einzeln.
// node werkzeuge/saison.js <Winter> <Tage je Fall> <Ausgabe.jsonl>. Kann abgebrochen und fortgesetzt werden.
const {Worker,isMainThread,parentPort}=require('worker_threads'),os=require('os'),fs=require('fs'),FX=require('../web/engine.js');
const ENDE=17.75*3600;
function tag(j){const rnd=x=>{const v=Math.sin(j.seed*12.9898+x*78.233)*43758.5453;return v-Math.floor(v)};
 const c={seed:j.seed,hilfe:true,tag:j.art==='fall'||rnd(1)<.25?'spitze':'winter',gaeste:j.art==='fall'?1:.8+.4*rnd(2),alltag:j.art==='saison'?1:0};
 const s=new FX.Sim(c);let f=null;if(j.typ){s.run(10.5*3600);f=s.fall(j.typ)}let max=0;const seit=s.R.map(()=>0);
 while(s.t<ENDE){s.run(s.t+30);s.R.forEach((r,k)=>{seit[k]=r.stop?seit[k]+30:0;max=Math.max(max,seit[k])})}
 const r=s.result(),z={};for(const f of s.faelle)if(f.t>0)z[f.typ]=(z[f.typ]||0)+1;
 return {...j,tag:c.tag,g:+c.gaeste.toFixed(3),n:r.gaeste,w:Math.round(r.warten*r.gaeste/60),p95:Math.round(r.p95),h:r.halt.map(Math.round),max,off:r.offen,hand:r.hand,N:r.haltN,z,gs:r.blkGs.map(x=>Math.round(x/60)),ok:f?f.t>0:true}}
if(!isMainThread)parentPort.on('message',j=>j?parentPort.postMessage(tag(j)):process.exit());
else{const [W,F,out]=[+process.argv[2],+process.argv[3],process.argv[4]],id=j=>j.art+'|'+(j.typ||'')+'|'+j.seed,da=new Set(fs.existsSync(out)?fs.readFileSync(out,'utf8').trim().split('\n').filter(Boolean).map(l=>id(JSON.parse(l))):[]);
 const J=[];for(let s=1;s<=F;s++)for(const typ of ['',...Object.keys(FX.FAELLE)])J.push({art:'fall',typ,seed:s});for(let d=1;d<=W*120;d++){J.push({art:'saison',seed:10000+d});if(d%4===0)J.push({art:'ruhig',seed:10000+d})}
 const Q=J.filter(j=>!da.has(id(j)));let i=0,n=0;console.log('Tage',Q.length);const t0=Date.now();for(let w=0;w<os.cpus().length;w++){const k=new Worker(__filename),nx=()=>k.postMessage(Q[i++]||0);k.on('message',m=>{fs.appendFileSync(out,JSON.stringify(m)+'\n');if(++n%200===0)console.log(n,((Date.now()-t0)/6e4).toFixed(1)+' min');nx()});nx()}}
