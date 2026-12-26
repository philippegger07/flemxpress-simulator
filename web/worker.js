importScripts('engine.js');
onmessage = e => { const { cfg, seeds } = e.data; seeds.forEach((seed, i) => { const s = new FX.Sim({ ...cfg, seed }); s.run(17.75 * 3600); postMessage({ i, r: s.result() }); }); };
