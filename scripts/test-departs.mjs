// Tests des positions de départ spéciales : handicap et variante personnalisée.
// Usage : node --no-warnings scripts/test-departs.mjs
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { DEPART, HANDICAPS, ajouter, compter, enlever, erreurPosition, fenHandicap } from '../web/departs.js';

let err = 0;
const ok = (c, msg) => { if (!c) { err++; console.log('ÉCHEC :', msg); } };
const sf = spawn(process.execPath, [fileURLToPath(new URL('../node_modules/stockfish/bin/stockfish-19-lite-single.js', import.meta.url))]);
let ecoute = null;
createInterface({ input: sf.stdout }).on('line', (l) => ecoute && ecoute(l));
const evaluer = (fen, ms = 800) => new Promise((res, rej) => {
  let s = ''; const t = setTimeout(() => rej(new Error('moteur muet ' + fen)), 20000);
  ecoute = (l) => { const m = l.match(/score (cp|mate) (-?\d+)/); if (m) s = `${m[1]} ${m[2]}`; if (l.startsWith('bestmove')) { clearTimeout(t); res([s, l.split(' ')[1]]); } };
  sf.stdin.write(`position fen ${fen}\ngo movetime ${ms}\n`);
});

for (const camp of ['w', 'b']) for (let n = 0; n < HANDICAPS.length; n++) {
  const fen = fenHandicap(n, camp);
  ok(!erreurPosition(fen), `handicap ${n + 1} ${camp} ${erreurPosition(fen)}`);
  ok(compter(fen).total === 32, `32 pièces ${fen}`);
  const [s, best] = await evaluer(fen, 1500);
  console.log(`Handicap ${n + 1}, avance aux ${camp === 'w' ? 'Blancs' : 'Noirs'} : ${s} (côté blanc), meilleur coup ${best}`);
  ok(!s.startsWith('mate'), 'mat immédiat');
}
// Exemple demandé : un cavalier en moins pour les Blancs, deux dames pour les Noirs.
let f = enlever(DEPART, 'w', 'n');
f = ajouter(f, 'b', 'q');
ok(f && compter(f).w.n === 1 && compter(f).b.q === 2 && compter(f).b.p === 7, 'exemple ' + f);
ok(enlever(ajouter(DEPART, 'b', 'q'), 'b', 'q') === DEPART, 'le pion revient');
ok(!!erreurPosition('rnbqkb1r/pppppppp/3q4/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), '2 dames et 8 pions refusés');
console.log('Exemple :', f, (await evaluer(f)).join(' '));
ok(ajouter(DEPART, 'b', 'p') === null, '9 pions refusés');
// Remettre une pièce enlevée redonne la position normale.
for (const t of 'qrbnp') for (const c of 'wb') ok(ajouter(enlever(DEPART, c, t), c, t) === DEPART, `aller-retour ${c}${t}`);
// Réglages au hasard : toujours une position jouable, et le moteur répond.
for (let k = 0; k < 250; k++) {
  let p = DEPART;
  for (let i = 0; i < 40; i++) p = (Math.random() < 0.5 ? enlever : ajouter)(p, 'wb'[Math.floor(Math.random() * 2)], 'qrbnp'[Math.floor(Math.random() * 5)]) || p;
  ok(!erreurPosition(p) && !new Chess(p).inCheck(), p);
  if (k % 10 === 0) { const [, b] = await evaluer(p, 60); const c = new Chess(p); try { c.move({ from: b.slice(0, 2), to: b.slice(2, 4), promotion: b[4] }); } catch { ok(false, 'coup ' + b + ' ' + p); } }
}
sf.kill();
console.log(err ? `${err} échec(s)` : 'Tous les tests sont passés.');
process.exit(err ? 1 : 0);
