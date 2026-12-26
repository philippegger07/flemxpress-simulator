// Schreibt web/ergebnis.js aus den Dateien von fin.js und stoerfaelle.js.
const fs=require('fs'),d=__dirname+'/../daten/ergebnisse/',o={},L=f=>JSON.parse(fs.readFileSync(d+f));for(const t of ['spitze','winter','sommer'])o[t]=L('fin_'+t+'.json');
o.mit=L('stoerfaelle.json').tag;o.lang=L('saison.json');
fs.writeFileSync(__dirname+'/../web/ergebnis.js','window.ERG='+JSON.stringify(o)+';');
