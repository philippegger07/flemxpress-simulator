// Schreibt web/ergebnis.js aus den Dateien von fin.js.
const fs=require('fs'),d=__dirname+'/../daten/ergebnisse/',o={};for(const t of ['spitze','winter','sommer'])o[t]=JSON.parse(fs.readFileSync(d+'fin_'+t+'.json'));
fs.writeFileSync(__dirname+'/../web/ergebnis.js','window.ERG='+JSON.stringify(o)+';');
