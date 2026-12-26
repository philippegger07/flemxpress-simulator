// Wertet den Langzeitlauf aus: node werkzeuge/auswerten.js <lauf.jsonl> -> daten/ergebnisse/saison.json
const fs=require('fs'),FX=require('../web/engine.js');const L=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(l=>JSON.parse(l));
const m=a=>a.reduce((x,y)=>x+y,0)/a.length,se=a=>{const q=m(a);return Math.sqrt(a.reduce((x,y)=>x+(y-q)**2,0)/(a.length-1)/a.length)},pc=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))],r1=x=>+x.toFixed(2);
const typen=Object.keys(FX.FAELLE),o={tage:L.length,fall:{},saison:{}};
const F=L.filter(d=>d.art==='fall'),B=new Map(F.filter(d=>!d.typ).map(d=>[d.seed,d]));
for(const t of typen){const D=F.filter(d=>d.typ===t&&d.ok&&B.has(d.seed)),x=D.map(d=>(d.w-B.get(d.seed).w)/60),h=D.map(d=>d.h.reduce((a,b)=>a+b)/60);if(D.length<2)continue;o.fall[t]={n:D.length,std:r1(m(x)),se:r1(se(x)),med:r1(pc(x,.5)),p90:r1(pc(x,.9)),warten:r1(m(D.map(d=>d.w/d.n))),halt:r1(m(h)),lang:r1(m(D.map(d=>d.max>=3600?1:0)))}}
{const b=[...B.values()];o.basis={n:b.length,warten:r1(m(b.map(d=>d.w/d.n)))}}
// Regression: Gästewartezeit eines Tages auf Zahl der Störfälle
function ols(X,y){const n=X[0].length,A=Array.from({length:n},()=>Array(n+1).fill(0));X.forEach((r,i)=>{for(let a=0;a<n;a++){for(let b=0;b<n;b++)A[a][b]+=r[a]*r[b];A[a][n]+=r[a]*y[i]}});const I=A.map((r,i)=>[...r.slice(0,n),...r.map((_,j)=>j===i?1:0).slice(0,n),r[n]]),w=2*n+1;for(let c=0;c<n;c++){let p=c;for(let r=c;r<n;r++)if(Math.abs(I[r][c])>Math.abs(I[p][c]))p=r;[I[c],I[p]]=[I[p],I[c]];const d=I[c][c];if(Math.abs(d)<1e-9)return null;for(let k=0;k<w;k++)I[c][k]/=d;for(let r=0;r<n;r++)if(r!==c){const f=I[r][c];if(f)for(let k=0;k<w;k++)I[r][k]-=f*I[c][k]}}
 const b=I.map(r=>r[w-1]),e=y.map((v,i)=>v-X[i].reduce((a,x,j)=>a+x*b[j],0)),s2=e.reduce((a,x)=>a+x*x,0)/(y.length-n);return{b,se:I.map((r,i)=>Math.sqrt(s2*r[n+i]))}}
const S=L.filter(d=>d.art==='saison'),R=L.filter(d=>d.art==='ruhig');
if(S.length>200){const win=S.length/120;o.winter=r1(win);for(const tg of ['spitze','winter']){const s=S.filter(d=>d.tag===tg),q=R.filter(d=>d.tag===tg),h=d=>d.h.reduce((a,b)=>a+b)/3600;
  o.saison[tg]={n:s.length,warten:r1(m(s.map(d=>d.w))/m(s.map(d=>d.n))),ruhig:r1(m(q.map(d=>d.w))/m(q.map(d=>d.n))),p95:r1(pc(s.map(d=>d.w/d.n),.95)),stopp:r1(m(s.map(d=>d.N))),m10:r1(m(s.map(d=>+(d.max>=600)))),m30:r1(m(s.map(d=>+(d.max>=1800)))),m60:r1(m(s.map(d=>+(d.max>=3600)))),hand:r1(m(s.map(d=>+(d.hand>0)))),off:r1(m(s.map(d=>+(d.off>50))))};
  const f=ols(s.map(d=>[1,d.g,d.g*d.g,...typen.map(t=>d.z[t]||0)]),s.map(d=>d.w/60));if(f)o.saison[tg].reg=Object.fromEntries(typen.map((t,i)=>[t,{je:r1(f.b[3+i]),se:r1(f.se[3+i]),proWinter:r1(f.b[3+i]*s.reduce((a,d)=>a+(d.z[t]||0),0)/win)}]))}
 o.jeWinter={stdStillstand:r1(S.reduce((a,d)=>a+d.h.reduce((x,y)=>x+y),0)/3600/win),tage60:r1(S.filter(d=>d.max>=3600).length/win),tage30:r1(S.filter(d=>d.max>=1800).length/win),haeuf:Object.fromEntries(typen.map(t=>[t,r1(S.reduce((a,d)=>a+(d.z[t]||0),0)/win)]))};
 const gs=S.reduce((a,d)=>a.map((x,i)=>x+d.gs[i]),Array(7).fill(0)),t=gs.reduce((a,b)=>a+b);o.grund=gs.map(x=>r1(x/t));
 let x=S.reduce((a,b)=>b.w/b.n>a.w/a.n?b:a);o.schlimm={seed:x.seed,tag:x.tag,g:x.g,warten:r1(x.w/x.n),z:x.z}}
fs.writeFileSync(__dirname+'/../daten/ergebnisse/saison.json',JSON.stringify(o));console.log(JSON.stringify(o,null,1).replace(/\n\s{3,}/g,' '));
