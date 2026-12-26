// Wertet den Langzeitlauf aus: node werkzeuge/auswerten.js <lauf.jsonl> -> daten/ergebnisse/saison.json
const fs=require('fs'),FX=require('../web/engine.js');const L=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(l=>JSON.parse(l));
const m=a=>a.reduce((x,y)=>x+y,0)/a.length,se=a=>{const q=m(a);return Math.sqrt(a.reduce((x,y)=>x+(y-q)**2,0)/(a.length-1)/a.length)},pc=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))],r1=x=>+x.toFixed(2);
const typen=Object.keys(FX.FAELLE),o={tage:L.length,fall:{},saison:{}};
const F=L.filter(d=>d.art==='fall'),B=new Map(F.filter(d=>!d.typ).map(d=>[d.seed,d]));
for(const t of typen){const D=F.filter(d=>d.typ===t&&d.ok&&B.has(d.seed)),x=D.map(d=>(d.w-B.get(d.seed).w)/60),h=D.map(d=>d.h.reduce((a,b)=>a+b)/60);if(D.length<2)continue;o.fall[t]={n:D.length,std:r1(m(x)),se:r1(se(x)),med:r1(pc(x,.5)),p90:r1(pc(x,.9)),warten:r1(m(D.map(d=>d.w/d.n))),halt:r1(m(h)),lang:r1(m(D.map(d=>d.max>=3600?1:0)))}}
{const b=[...B.values()];o.basis={n:b.length,warten:r1(m(b.map(d=>d.w/d.n)))}}
const S=L.filter(d=>d.art==='saison'),R=L.filter(d=>d.art==='ruhig');
if(S.length>200){const win=S.length/120;o.winter=r1(win);for(const tg of ['spitze','winter']){const s=S.filter(d=>d.tag===tg),q=R.filter(d=>d.tag===tg),l=s.filter(d=>!typen.some(t=>FX.FAELLE[t].schwer&&d.z[t]));
  o.saison[tg]={n:s.length,warten:r1(m(s.map(d=>d.w))/m(s.map(d=>d.n))),ruhig:r1(m(q.map(d=>d.w))/m(q.map(d=>d.n))),med:r1(pc(s.map(d=>d.w/d.n),.5)),leicht:l.length,ohneSchwer:r1(m(l.map(d=>d.w))/m(l.map(d=>d.n))),p95:r1(pc(s.map(d=>d.w/d.n),.95)),stopp:r1(m(s.map(d=>d.N))),m10:r1(m(s.map(d=>+(d.max>=600)))),m30:r1(m(s.map(d=>+(d.max>=1800)))),m60:r1(m(s.map(d=>+(d.max>=3600)))),hand:r1(m(s.map(d=>+(d.hand>0)))),off:r1(m(s.map(d=>+(d.off>50))))};}
 o.jeWinter={stdStillstand:r1(S.reduce((a,d)=>a+d.h.reduce((x,y)=>x+y),0)/3600/win),tage60:r1(S.filter(d=>d.max>=3600).length/win),tage30:r1(S.filter(d=>d.max>=1800).length/win),haeuf:Object.fromEntries(typen.map(t=>[t,r1(S.reduce((a,d)=>a+(d.z[t]||0),0)/win)]))};
 const gs=S.reduce((a,d)=>a.map((x,i)=>x+d.gs[i]),Array(7).fill(0)),t=gs.reduce((a,b)=>a+b);o.grund=gs.map(x=>r1(x/t));
 let x=S.reduce((a,b)=>b.w/b.n>a.w/a.n?b:a);o.schlimm={seed:x.seed,tag:x.tag,g:x.g,warten:r1(x.w/x.n),z:x.z}}
fs.writeFileSync(__dirname+'/../daten/ergebnisse/saison.json',JSON.stringify(o));console.log(JSON.stringify(o,null,1).replace(/\n\s{3,}/g,' '));
