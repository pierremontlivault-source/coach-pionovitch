// Mesure la difficulté du mode carrière : des joueurs simulés jouent des parties accélérées à chaque niveau.
// Usage : node --no-warnings scripts/sim-carriere.mjs [parties par case] [Elo adverses] [niveaux Stockfish du joueur]
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { NIVEAUX, OUVERTURES } from '../web/careerData.js';
import { analyserPosition, avancer, cible, coupSolide, evaluerCoup, gain, jouerUci, tolerance } from '../web/moments.js';

const parties = +(process.argv[2] || 6);
const elos = (process.argv[3] || '950,1500,2100,2600,2750').split(',').map(Number);
const joueurs = (process.argv[4] || '0,8,20').split(',').map(Number);

const sf = spawn(process.execPath, [fileURLToPath(new URL('../node_modules/stockfish/bin/stockfish-19-lite-single.js', import.meta.url))]);
let ecoute = null;
createInterface({ input: sf.stdout }).on('line', (l) => ecoute && ecoute(l));
const dire = (s) => sf.stdin.write(s + '\n');
const attendre = (mot) => new Promise((r) => { ecoute = (l) => { if (l.trim() === mot) r(); }; });
dire('uci'); await attendre('uciok');
function search(fen, { depth, movetime, multipv = 1, skill = 20 }) {
  return new Promise((res) => {
    const L = {}; const trace = [];
    ecoute = (l) => {
      if (l.startsWith('info ') && l.includes(' pv ') && !l.includes('bound')) {
        const t = l.split(' '); const k = +(t[t.indexOf('multipv') + 1] || 1); const si = t.indexOf('score');
        const o = { pv: t.slice(t.indexOf('pv') + 1) }; o.move = o.pv[0];
        if (t[si + 1] === 'cp') o.cp = +t[si + 2]; else o.mate = +t[si + 2];
        L[k] = o; if (k === 1) trace[+t[t.indexOf('depth') + 1]] = o.move;
      } else if (l.startsWith('bestmove')) { const lines = []; for (let k = 1; k <= multipv; k++) if (L[k]) lines.push(L[k]); res({ best: l.split(' ')[1], lines, trace }); }
    };
    dire('setoption name MultiPV value ' + multipv); dire('setoption name Skill Level value ' + skill);
    dire('position fen ' + fen); dire(`go depth ${depth} movetime ${movetime}`);
  });
}
const tierDe = (e) => (e < 1200 ? 0 : e < 2150 ? 1 : e < 2500 ? 2 : e < 2680 ? 3 : 4);

for (const elo of elos) {
  const total = NIVEAUX[tierDe(elo)].moments;
  for (const sk of joueurs) {
    let v = 0; let n = 0; let d = 0; let trouves = 0; let nb = 0; let D = 0; let evid = 0; let net = 0; let attente = 0; const ex = [];
    for (let k = 0; k < parties; k++) {
      const chess = new Chess();
      for (const m of OUVERTURES[Math.floor(Math.random() * OUVERTURES.length)][1].split(' ')) chess.move(m);
      const color = k % 2 ? 'b' : 'w'; let idx = 0; let tot = total; let w = 50; let decide = false;
      while (idx < tot && !chess.isGameOver()) {
        const ply = 20 + Math.round((idx * 34) / Math.max(1, total - 1));
        const t0 = Date.now();
        const o = await avancer({ chess, color, elo, ply: Math.max(ply, chess.history().length + 3), search, jouer: async (u) => { jouerUci(chess, u); }, stop: () => false, abandon: idx >= Math.ceil(tot / 2) });
        attente += Date.now() - t0;
        if (!o || o.decide) { decide = true; break; }
        if (o.mate) tot = Math.max(tot, idx + 1);
        const fen = chess.fen();
        const pool = await analyserPosition(search, fen);
        const r = await search(fen, { depth: sk >= 20 ? 12 : sk ? 5 : 2, movetime: 300, skill: sk });
        const e = pool.find((p) => p.uci === r.best) || await evaluerCoup(search, fen, r.best);
        nb++; const perte = pool[0].win - e.win; if (perte < 5) trouves++;
        if (o.D != null) { D += o.D; if (o.D <= 1) evid++; if (o.ecart >= 10) net++; ex.push(`${o.mv.san}(D${o.D.toFixed(1)},é${Math.round(o.ecart)},f${Math.round(o.perte)})`); }
        jouerUci(chess, r.best); w = e.win; idx++;
        if (!chess.isGameOver()) jouerUci(chess, (await coupSolide(search, chess.fen(), tolerance(elo), 11, 500)).uci);
      }
      if (chess.isCheckmate()) w = chess.turn() === color ? 0 : 100;
      else if (chess.isDraw()) w = 50;
      else { const r = await search(chess.fen(), { depth: 12, movetime: 1000 }); w = gain(r.lines[0]); if (chess.turn() !== color) w = 100 - w; }
      if (w >= 62) v++; else if (w <= 38) d++; else n++;
      void decide;
    }
    console.log(`Adversaire ${elo} (visé ${cible(elo).toFixed(1)}) · joueur niveau ${sk} : ${v} V ${n} N ${d} D · bons coups ${Math.round((100 * trouves) / nb)} % · difficulté ${(D / nb).toFixed(1)} · évidents ${evid}/${nb} · un seul bon coup ${net}/${nb} · attente ${(attente / nb / 1000).toFixed(1)} s`);
    console.log('   ' + ex.slice(0, 12).join(' '));
  }
}
sf.kill();
process.exit(0);
