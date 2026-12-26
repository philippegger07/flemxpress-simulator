const FX=require('../web/engine.js'),dbg=require('./dbg.js');
for(const a of process.argv.slice(2)){const s=new FX.Sim(JSON.parse(a));while(s.t<18*3600){s.step();const k=s.R.findIndex(r=>r.stopSum>90);if(k>=0){console.log(a,'t',(s.t/3600).toFixed(3),'sec',k,s.R.map(r=>r.up.length+'/'+r.dn.length).join(' '),'mov',s.S.map(S=>S.mov).join(' '));[0,1,2,3].forEach(i=>dbg(s,i));break}}}
