// Compare la notation des coups de l'appli (Stockfish lite, réglage « normal ») à celle obtenue
// avec les évaluations profondes de Lichess présentes dans la base de parties.
// Usage : node --no-warnings scripts/test-notation.mjs parties.pgn.zst [nb parties] [profondeur] [ms]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const [fichier, nbTxt = '12', depTxt = '13', msTxt = '1500'] = process.argv.slice(2);
const NB = +nbTxt; const DEPTH = +depTxt; const MS = +msTxt;
const racine = fileURLToPath(new URL('..', import.meta.url));

// analysis.js tel quel (avec chess.js), sans le navigateur.
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {}, querySelector: () => null, querySelectorAll: () => [] };
const b = await build({ stdin: { contents: "export * from './analysis.js';", resolveDir: racine + 'web' }, bundle: true, write: false, format: 'esm', platform: 'node' });
const A = await import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].contents).toString('base64'));

// Moteur : même analyse que web/engine.js (2 lignes, pleine force).
const sf = spawn(process.execPath, [racine + 'node_modules/stockfish/bin/stockfish-19-lite-single.js']);
let ecoute = null;
createInterface({ input: sf.stdout }).on('line', (l) => ecoute && ecoute(l));
const envoyer = (c) => sf.stdin.write(c + '\n');
const attendre = (p) => new Promise((r) => { ecoute = (l) => { if (p(l)) { ecoute = null; r(l); } }; });
envoyer('uci'); await attendre((l) => l === 'uciok');
envoyer('setoption name MultiPV value 2'); envoyer('isready'); await attendre((l) => l === 'readyok');
const engine = {
  ready: Promise.resolve(),
  newGame() { envoyer('ucinewgame'); },
  analyse(fen, depth, movetime) {
    return new Promise((res) => {
      const lines = {};
      ecoute = (l) => {
        if (l.startsWith('info ') && l.includes(' pv ') && !l.includes('bound')) {
          const t = l.split(' ');
          const mi = t.indexOf('multipv'); const k = mi >= 0 ? Number(t[mi + 1]) : 1;
          const si = t.indexOf('score');
          const line = { pv: t.slice(t.indexOf('pv') + 1) }; line.move = line.pv[0];
          if (t[si + 1] === 'cp') line.cp = Number(t[si + 2]); else line.mate = Number(t[si + 2]);
          lines[k] = line;
        } else if (l.startsWith('bestmove')) { ecoute = null; res({ best: l.split(' ')[1], lines: [1, 2].map((k) => lines[k]).filter(Boolean) }); }
      };
      envoyer('position fen ' + fen);
      envoyer(`go depth ${depth} movetime ${movetime}`);
    });
  },
};

// Parties de la base, avec les évaluations de Lichess.
const buf = fs.readFileSync(fichier);
const parties = [];
let h = {}; let reste = Buffer.alloc(0);
for (let p = 0; p + 12 < buf.length && parties.length < NB * 40;) {
  const n = buf.readUInt32LE(p + 8); p += 12;
  if (p + n > buf.length) break;
  const d = Buffer.concat([reste, zlib.zstdDecompressSync(buf.subarray(p, p + n))]); p += n;
  const k = d.lastIndexOf(10) + 1; reste = d.subarray(k);
  for (const l of d.toString('utf8', 0, k).split('\n')) {
    if (l[0] === '[') { const m = l.match(/^\[(\w+) "(.*)"\]/); if (m) h[m[1]] = m[2]; }
    else if (l.trim()) {
      const e = (+h.WhiteElo + +h.BlackElo) / 2;
      if (l.includes('%eval') && e >= 1000 && e <= 2000 && !/BOT/.test(h.WhiteTitle + h.BlackTitle) && +(h.TimeControl || '0+0').split('+')[0] >= 300) parties.push(l);
      h = {};
    }
  }
}
const choix = parties.filter((_, i) => i % 40 === 0).slice(0, NB);

const ORDRE = ['bon', 'imprecision', 'erreur', 'gaffe'];
const rang = (c) => (['catastrophe'].includes(c) ? 3 : ORDRE.indexOf(c) < 0 ? 0 : ORDRE.indexOf(c));
const nom = ['correct', 'imprécision', 'erreur', 'gaffe+'];
const tab = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
const exemples = [];
const genre = [[0, 0], [0, 0]]; // [erreur, gaffe+] × [vraie faute, cadeau non saisi]
const cadeaux = [];
const t0 = Date.now();
for (const txt of choix) {
  const evL = [...txt.matchAll(/\[%eval ([^\]]+)\]/g)].map((m) => (m[1][0] === '#' ? { mate: m[1][1] === '-' ? -1 : 1 } : { cp: Math.round(parseFloat(m[1]) * 100) }));
  const san = txt.replace(/\{[^}]*\}/g, ' ').replace(/\d+\.+/g, ' ').replace(/[?!]/g, '').split(/\s+/).filter((x) => x && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(x));
  const { moves, fens } = A.readPgn(san.join(' '));
  const evals = await A.evaluate(engine, fens, { depth: DEPTH, movetime: MS });
  const nous = A.classify(moves, evals);
  // Référence : même formule, mais avec l'évaluation de Lichess avant et après le coup.
  const wl = [A.winWhite({ cp: 20 }), ...evL.map((s) => A.winWhite(s))];
  moves.forEach((m, i) => {
    // Erreurs et gaffes de l'appli : cadeau de l'adversaire non saisi (sans finir moins bien qu'avant le cadeau) ?
    if (['erreur', 'gaffe', 'catastrophe'].includes(nous[i].cls)) {
      const v = (k) => (m.color === 'w' ? evals[k].win : 100 - evals[k].win);
      const cadeau = i >= 1 && ['erreur', 'gaffe', 'catastrophe'].includes(nous[i - 1].cls) && v(i + 1) >= v(i - 1) - 5;
      genre[nous[i].cls === 'erreur' ? 0 : 1][cadeau ? 1 : 0]++;
      if (cadeau) cadeaux.push(`${Math.floor(i / 2) + 1}${m.color === 'w' ? '.' : '…'}${m.san} ${nous[i].cls}: avant le cadeau ${v(i - 1).toFixed(0)} %, après le cadeau ${v(i).toFixed(0)} %, après ce coup ${v(i + 1).toFixed(0)} %`);
    }
    if (i >= evL.length) return;
    const avant = m.color === 'w' ? wl[i] : 100 - wl[i];
    const apres = m.color === 'w' ? wl[i + 1] : 100 - wl[i + 1];
    const perte = Math.max(0, avant - apres);
    const ref = perte < 5 ? 0 : perte < 10 ? 1 : perte < 20 ? 2 : 3;
    const r = rang(nous[i].cls);
    tab[ref][r]++;
    if (r === 3 && ref === 0) exemples.push(`${Math.floor(i / 2) + 1}${m.color === 'w' ? '.' : '…'}${m.san}  appli ${nous[i].cls} (perte ${nous[i].loss.toFixed(1)}) · Lichess perte ${perte.toFixed(1)} · ${fens[i]}`);
  });
}
sf.kill();
console.log(`${choix.length} parties, profondeur ${DEPTH}, ${MS} ms, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log('Lichess ↓ / appli →  ' + nom.join(' | '));
tab.forEach((l, i) => console.log(nom[i].padEnd(12), l.join(' | ')));
const total = (j) => tab.reduce((s, l) => s + l[j], 0);
console.log(`Gaffes appli : ${total(3)}, gaffes Lichess : ${tab[3].reduce((a, b) => a + b, 0)}, gaffes appli sur un coup correct pour Lichess : ${tab[0][3]}`);
exemples.slice(0, 12).forEach((e) => console.log('  ' + e));
console.log(`Erreurs : ${genre[0][0]} vraies fautes, ${genre[0][1]} cadeaux non saisis · Gaffes : ${genre[1][0]} vraies fautes, ${genre[1][1]} cadeaux non saisis`);
cadeaux.slice(0, 10).forEach((e) => console.log('  ' + e));
