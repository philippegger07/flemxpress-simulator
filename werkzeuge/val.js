const FX=require('../web/engine.js');const m=process.argv[2];
if(m==='zeit'){ // Fahrzeiten bei schwacher Nachfrage: Abfahrt (Türen zu) bis Türen offen
 const s=new FX.Sim({tag:'winter',gaeste:.5});s.run(18*3600);const T={};
 // tb = Einstieg
 for(const g of s.done){const k=g.o+'>'+g.d;(T[k]=T[k]||[]).push(g.ta-g.tb)}
 for(const k of ['0>1','1>2','2>3','3>4','3>5','0>3','0>4','0>5','5>0']){const a=(T[k]||[]).sort((x,y)=>x-y);console.log(k,'n',a.length,'Einstieg->Ausstieg min',(a[0]/60).toFixed(1),'median',(a[a.length>>1]/60).toFixed(1),'p90',(a[Math.floor(a.length*.9)]/60).toFixed(1))}
}
if(m==='kap'){for(const x of [{},{takt:20,takt5:36,kabinen:130}]){const s=new FX.Sim({tag:'spitze',gaeste:2.2,...x});s.run(9.5*3600);const a=s.R.map(r=>[r.pUp,r.nUp,r.nDn]);let on=0,n=0;for(let i=0;i<60;i++){s.run(s.t+60);on+=s.R.reduce((a,r)=>a+r.up.length+r.dn.length,0);n++}
 console.log(JSON.stringify(x),'P/h bergwärts',s.R.map((r,k)=>r.pUp-a[k][0]).join(' '),'Kab/h',s.R.map((r,k)=>(r.nUp-a[k][1])+'/'+(r.nDn-a[k][2])).join(' '),'Seil-Kabinen',(on/n).toFixed(0),'St',s.S.map(S=>s.cab.filter(q=>q.st==S.i).length).join(' '),'wait',s.S.map(S=>S.wait).join(' '),'symEx',s.symEx)}}
if(m==='inv'){const s=new FX.Sim({tag:'spitze',voraus:1});let mg=1e9,ms=1e9,mb=0,N0=s.G.reduce((a,g)=>a+g.n,0),bad=0,maxv=0;
 while(s.t<13*3600){s.step();if(s.n%4)continue;for(const S of s.S)for(const e of S.g.E){const V=S.V[e.i];for(let j=1;j<V.length;j++)mg=Math.min(mg,V[j-1].s-V[j].s);for(const q of V){if(e.kind==''&&q.v>maxv)maxv=q.v;if(q.e!==e)bad++}}
  s.R.forEach((r,k)=>{if(s.t>8.4*3600)for(const V of [r.up,r.dn])for(let j=1;j<V.length;j++)ms=Math.min(ms,(V[j-1].x-V[j].x)/r.v/r.h);mb=Math.max(mb,Math.abs(r.up.length-r.dn.length))})}
 let c=s.done.reduce((a,g)=>a+g.n,0)+s.waitN+s.aboard,exp=s.G.slice(0,s.gi).reduce((a,g)=>a+g.n,0);
 console.log('min Abstand Station',mg.toFixed(2),'m; min Folgezeit/Takt am Seil',ms.toFixed(2),'; max Symmetrie-Differenz',mb,'; Ausnahmen',s.symEx||0,'; Kabinen',s.cab.length,s.R.reduce((a,r)=>a+r.up.length+r.dn.length,0)+s.S.reduce((a,S)=>a+S.V.reduce((x,v)=>x+v.length,0),0),'; Gäste',c,exp,'bad',bad,'vmax Station',maxv.toFixed(2))}
