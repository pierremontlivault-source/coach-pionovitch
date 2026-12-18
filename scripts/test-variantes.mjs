// Tests des règles des variantes : roque 960, placement libre, pièce imposée.
import { VarChess, depart960, roquesDe, RESERVE, posePc, posable, fenPlacement, pieceImposee } from '../web/varchess.js';
import { Chess } from 'chess.js';

let err = 0;
const ok = (c, msg) => { if (!c) { err++; console.log('ÉCHEC :', msg); } };

// 1) Position classique jouée comme une 960 : petit et grand roque.
{
  const g = new VarChess('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1', roquesDe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1'));
  ok(g.fen().split(' ')[2] === 'HAha', 'champ du roque ' + g.fen());
  for (const s of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']) g.move(s);
  ok(g.moves().includes('O-O'), 'petit roque proposé');
  const m = g.move({ from: 'e1', to: 'h1' });
  ok(m.san === 'O-O' && g.get('g1')?.type === 'k' && g.get('f1')?.type === 'r', 'petit roque joué');
  ok(g.fen().split(' ')[2] === 'ha', 'droits après roque ' + g.fen());
  g.undo();
  ok(g.get('e1')?.type === 'k' && g.fen().split(' ')[2] === 'HAha', 'annulation du roque');
}
// 2) Roque interdit à travers une case attaquée.
{
  const g = new VarChess('4k3/8/8/8/8/8/5r2/R3K2R w - - 0 1', { w: { k: 'h', q: 'a' }, b: {} });
  ok(!g.moves().includes('O-O'), 'pas de petit roque (f1 attaquée par la tour f2)');
}
// 3) 960 : roi en b1, tour en a1 — grand roque : roi c1, tour d1.
{
  const g = new VarChess('rk6/8/8/8/8/8/8/RK6 w - - 0 1', { w: { q: 'a' }, b: { q: 'a' } });
  const m = g.move({ from: 'b1', to: 'a1' });
  ok(m.san.startsWith('O-O-O') && g.get('c1')?.type === 'k' && g.get('d1')?.type === 'r', '960 grand roque');
}
// 4) Parties aléatoires 960 : aucune exception, positions valides pour chess.js.
let roques = 0;
for (let n = 0; n < 300; n++) {
  const d = depart960();
  const b = d.fen.split(' ')[0].split('/')[7];
  ok(/^[RNBQK]{8}$/.test(b) && b.indexOf('R') < b.indexOf('K') && b.lastIndexOf('R') > b.indexOf('K'), 'départ 960 ' + b);
  const g = new VarChess(d.fen, d.roques);
  for (let i = 0; i < 120 && !g.isGameOver(); i++) {
    const ms = g.moves({ verbose: true });
    const cs = ms.filter((m) => m.castle);
    const m = cs.length && Math.random() < 0.6 ? cs[0] : ms[Math.floor(Math.random() * ms.length)];
    if (m.castle) roques++;
    g.move({ from: m.from, to: m.to, promotion: m.promotion ? 'q' : undefined });
    const f = g.fen().split(' '); f[2] = '-';
    try { new Chess(f.join(' ')); } catch (e) { ok(false, 'FEN invalide ' + g.fen()); break; }
  }
}
ok(roques > 50, 'des roques ont été joués : ' + roques);
// 5) Placement libre : l'ordinateur pose les 32 pièces sans échec, la position est valide.
for (let n = 0; n < 200; n++) {
  const board = {};
  const reste = { w: { ...RESERVE }, b: { ...RESERVE } };
  let col = 'w';
  for (let i = 0; i < 32; i++) {
    const p = posePc(board, col, reste[col]);
    ok(p && posable(board, col, p.type, p.sq), 'pose ' + JSON.stringify(p));
    if (!p) break;
    board[p.sq] = { type: p.type, color: col };
    reste[col][p.type]--;
    col = col === 'w' ? 'b' : 'w';
  }
  const fen = fenPlacement(board);
  try { const c = new Chess(fen); ok(!c.inCheck(), 'pas d\'échec au départ ' + fen); } catch (e) { ok(false, 'FEN placement ' + fen + ' ' + e.message); }
}
// 6) Pièce imposée : même tirage pour la même graine, et toujours une pièce jouable.
{
  const c = new Chess();
  const a = pieceImposee(c, 'ABCD', 0);
  ok(a === pieceImposee(c, 'ABCD', 0) && ['p', 'n'].includes(a), 'tirage stable ' + a);
}
console.log(err ? `${err} échec(s)` : 'Tous les tests sont passés.');
process.exit(err ? 1 : 0);
