// Règles des variantes (logique pure, sans écran) :
// - VarChess : une partie d'échecs (chess.js) qui gère en plus le roque des échecs 960
//   (on roque en posant le roi sur sa tour ; notation UCI « roi prend tour », comme Stockfish en mode 960) ;
// - depart960 : une des 960 positions de départ ;
// - placement libre : règles de pose des pièces (moitié de l'échiquier, pas d'échec au départ) ;
// - pièce imposée : tirage de la pièce à jouer, le même sur les deux téléphones (graine + numéro du coup).
import { Chess } from 'chess.js';

const FILES = 'abcdefgh';
export const VAR_NOMS = {
  std: ['Échecs', 'Chess'], 960: ['Échecs 960', 'Chess960'], placement: ['Placement libre', 'Free placement'], imposee: ['La pièce imposée', 'The imposed piece'],
  perso: ['Personnalisée', 'Custom'], handicap: ['Handicap', 'Handicap'],
};
const other = (c) => (c === 'w' ? 'b' : 'w');

export class VarChess {
  // fen : position de départ (le champ du roque est ignoré) ; roques : { w: { k: 'h', q: 'a' }, b: {…} } ou null.
  constructor(fen, roques = null) {
    const f = fen.split(' ');
    f[2] = '-';
    this.c = new Chess(f.join(' '));
    this.r = roques ? JSON.parse(JSON.stringify(roques)) : { w: {}, b: {} };
    this.start = this.fen();
    this.hist = [];
    this.saves = [];
    this.keys = [this.key()];
  }

  // Champ du roque au format « Shredder » (lettres des colonnes des tours), compris par Stockfish.
  castleField() {
    const s = (col) => ['k', 'q'].filter((k) => this.r[col][k]).map((k) => (col === 'w' ? this.r[col][k].toUpperCase() : this.r[col][k])).join('');
    return s('w') + s('b') || '-';
  }
  fen() { const f = this.c.fen().split(' '); f[2] = this.castleField(); return f.join(' '); }
  key() { return this.fen().split(' ').slice(0, 4).join(' '); }
  turn() { return this.c.turn(); }
  get(sq) { return this.c.get(sq); }
  board() { return this.c.board(); }
  inCheck() { return this.c.inCheck(); }
  isCheckmate() { return this.c.isCheckmate(); }
  isStalemate() { return !this.c.inCheck() && this.moves().length === 0; }
  isInsufficientMaterial() { return this.c.isInsufficientMaterial(); }
  isThreefoldRepetition() { const k = this.key(); return this.keys.filter((x) => x === k).length >= 3; }
  isDraw() { return this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition() || +this.c.fen().split(' ')[4] >= 100; }
  isGameOver() { return this.isCheckmate() || this.isDraw(); }
  history(o) { return o && o.verbose ? this.hist.slice() : this.hist.map((m) => m.san); }

  kingSq(col) {
    for (const row of this.c.board()) for (const p of row) if (p && p.type === 'k' && p.color === col) return p.square;
    return null;
  }

  // Roques possibles pour le camp au trait.
  castles() {
    const col = this.turn();
    const out = [];
    if (this.c.inCheck()) return out;
    const k = this.kingSq(col);
    if (!k) return out;
    const rank = col === 'w' ? '1' : '8';
    if (k[1] !== rank) return out;
    for (const side of ['k', 'q']) {
      const rf = this.r[col][side];
      if (!rf) continue;
      const rSq = rf + rank;
      const rp = this.c.get(rSq);
      if (!rp || rp.type !== 'r' || rp.color !== col) continue;
      const kf = FILES.indexOf(k[0]);
      const kd = side === 'k' ? 6 : 2;
      const rd = side === 'k' ? 5 : 3;
      const ri = FILES.indexOf(rf);
      const lo = Math.min(kf, ri, kd, rd);
      const hi = Math.max(kf, ri, kd, rd);
      let ok = true;
      for (let i = lo; i <= hi && ok; i++) {
        const sq = FILES[i] + rank;
        if (sq === k || sq === rSq) continue;
        if (this.c.get(sq)) ok = false;
      }
      if (!ok) continue;
      // Les cases traversées par le roi (arrivée comprise) ne doivent pas être attaquées.
      const t = new Chess(this.c.fen());
      t.remove(k);
      t.remove(rSq);
      for (let i = Math.min(kf, kd); i <= Math.max(kf, kd) && ok; i++) if (t.isAttacked(FILES[i] + rank, other(col))) ok = false;
      if (ok) out.push({ side, from: k, to: rSq, kDest: FILES[kd] + rank, rDest: FILES[rd] + rank });
    }
    return out;
  }

  moves(o) {
    const ms = this.c.moves({ verbose: true }).map((m) => ({ color: m.color, from: m.from, to: m.to, piece: m.piece, captured: m.captured, promotion: m.promotion, san: m.san, flags: m.flags }));
    for (const cs of this.castles()) ms.push({ color: this.turn(), from: cs.from, to: cs.to, piece: 'k', san: cs.side === 'k' ? 'O-O' : 'O-O-O', flags: cs.side, castle: true });
    return o && o.verbose ? ms : ms.map((m) => m.san);
  }

  move(mv) {
    const col = this.turn();
    const before = this.fen();
    if (typeof mv === 'string') {
      const s = mv.replace(/[+#]/g, '');
      if (s === 'O-O' || s === 'O-O-O' || s === '0-0' || s === '0-0-0') {
        const cs = this.castles().find((x) => x.side === (s.length > 3 ? 'q' : 'k'));
        if (!cs) throw new Error('Roque illégal');
        mv = { from: cs.from, to: cs.to };
      }
    }
    if (typeof mv === 'object') {
      const p = this.c.get(mv.from);
      const dst = this.c.get(mv.to);
      if (p && p.type === 'k' && dst && dst.color === p.color && dst.type === 'r') {
        const cs = this.castles().find((x) => x.to === mv.to);
        if (!cs) throw new Error('Roque illégal');
        return this._castle(cs, before);
      }
    }
    this.saves.push({ fen: this.c.fen(), r: JSON.stringify(this.r) });
    let m;
    try { m = this.c.move(mv); } catch (e) { this.saves.pop(); throw e; }
    // Droits de roque : le roi ou une tour bouge, ou une tour est prise sur sa case.
    if (m.piece === 'k') this.r[col] = {};
    const rank = (c) => (c === 'w' ? '1' : '8');
    for (const side of ['k', 'q']) {
      if (this.r[col][side] && m.from === this.r[col][side] + rank(col)) delete this.r[col][side];
      const o = other(col);
      if (this.r[o][side] && m.to === this.r[o][side] + rank(o)) delete this.r[o][side];
    }
    const out = { color: m.color, from: m.from, to: m.to, piece: m.piece, captured: m.captured, promotion: m.promotion, san: m.san, flags: m.flags, before, after: this.fen(), lan: m.from + m.to + (m.promotion || '') };
    this.hist.push(out);
    this.keys.push(this.key());
    return out;
  }

  _castle(cs, before) {
    const col = this.turn();
    this.saves.push({ fen: this.c.fen(), r: JSON.stringify(this.r) });
    const f = this.c.fen().split(' ');
    const t = new Chess(this.c.fen());
    t.remove(cs.from);
    t.remove(cs.to);
    t.put({ type: 'k', color: col }, cs.kDest);
    t.put({ type: 'r', color: col }, cs.rDest);
    const g = t.fen().split(' ');
    g[1] = other(col);
    g[2] = '-';
    g[3] = '-';
    g[4] = String(+f[4] + 1);
    g[5] = String(+f[5] + (col === 'b' ? 1 : 0));
    this.c.load(g.join(' '));
    this.r[col] = {};
    let san = cs.side === 'k' ? 'O-O' : 'O-O-O';
    if (this.c.isCheckmate()) san += '#';
    else if (this.c.inCheck()) san += '+';
    const out = { color: col, from: cs.from, to: cs.to, piece: 'k', san, flags: cs.side, castle: true, before, after: this.fen(), lan: cs.from + cs.to };
    this.hist.push(out);
    this.keys.push(this.key());
    return out;
  }

  undo() {
    const s = this.saves.pop();
    if (!s) return null;
    this.c.load(s.fen);
    this.r = JSON.parse(s.r);
    this.keys.pop();
    return this.hist.pop();
  }
}

// ---------- Échecs 960 ----------
// Fous sur des cases de couleurs différentes, roi entre les deux tours ; les Noirs en miroir.
export function depart960(rand = Math.random) {
  const row = Array(8).fill(null);
  const libres = () => row.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  const pose = (p, liste) => { const i = liste[Math.floor(rand() * liste.length)]; row[i] = p; };
  pose('b', [0, 2, 4, 6]);
  pose('b', [1, 3, 5, 7]);
  pose('q', libres());
  pose('n', libres());
  pose('n', libres());
  const [a, k, h] = libres();
  row[a] = 'r'; row[k] = 'k'; row[h] = 'r';
  const blancs = row.join('').toUpperCase();
  const fen = `${row.join('')}/pppppppp/8/8/8/8/PPPPPPPP/${blancs} w - - 0 1`;
  return { fen, roques: { w: { k: FILES[h], q: FILES[a] }, b: { k: FILES[h], q: FILES[a] } } };
}
export function roquesDe(fen) {
  // Retrouve les tours de roque d'une position de départ 960 (tours de part et d'autre du roi).
  const r1 = fen.split(' ')[0].split('/')[7];
  const k = r1.indexOf('K');
  return { w: { k: FILES[r1.indexOf('R', k)], q: FILES[r1.lastIndexOf('R', k)] }, b: { k: FILES[r1.indexOf('R', k)], q: FILES[r1.lastIndexOf('R', k)] } };
}

// ---------- Placement libre ----------
export const RESERVE = { k: 1, q: 1, r: 2, b: 2, n: 2, p: 8 };
export const ORDRE_PIECES = ['k', 'q', 'r', 'b', 'n', 'p'];
const sqIdx = (sq) => [FILES.indexOf(sq[0]), +sq[1] - 1];
const idxSq = (f, r) => FILES[f] + (r + 1);

// Cases attaquées par une pièce posée (les autres pièces bloquent les lignes).
export function attaques(board, sq, p) {
  const [f, r] = sqIdx(sq);
  const out = [];
  const add = (df, dr, ligne) => {
    let x = f + df;
    let y = r + dr;
    while (x >= 0 && x < 8 && y >= 0 && y < 8) {
      const s = idxSq(x, y);
      out.push(s);
      if (!ligne || board[s]) break;
      x += df; y += dr;
    }
  };
  const t = p.type;
  if (t === 'p') { const d = p.color === 'w' ? 1 : -1; add(-1, d, false); add(1, d, false); }
  if (t === 'n') for (const [a, b] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) add(a, b, false);
  if (t === 'k') for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) add(a, b, false);
  if (t === 'b' || t === 'q') for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(a, b, true);
  if (t === 'r' || t === 'q') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(a, b, true);
  return out;
}
function attaquePar(board, sq, col) {
  return Object.entries(board).some(([s, p]) => p.color === col && attaques(board, s, p).includes(sq));
}
// Peut-on poser cette pièce sur cette case ? (board : { e1: { type, color } })
export function posable(board, col, type, sq) {
  if (board[sq]) return false;
  const r = +sq[1];
  if (col === 'w' ? r > 4 : r < 5) return false;
  if (type === 'p' && (r === 1 || r === 8)) return false;
  const o = other(col);
  if (type === 'k') return !attaquePar(board, sq, o);
  const roiAdv = Object.entries(board).find(([, p]) => p.type === 'k' && p.color === o);
  if (roiAdv && attaques({ ...board, [sq]: { type, color: col } }, sq, { type, color: col }).includes(roiAdv[0])) return false;
  return true;
}
export function casesPosables(board, col, type) {
  const out = [];
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { const s = idxSq(f, r); if (posable(board, col, type, s)) out.push(s); }
  return out;
}
export function fenPlacement(board, trait = 'w') {
  const rows = [];
  for (let r = 7; r >= 0; r--) {
    let row = '';
    let vide = 0;
    for (let f = 0; f < 8; f++) {
      const p = board[idxSq(f, r)];
      if (!p) { vide++; continue; }
      if (vide) { row += vide; vide = 0; }
      row += p.color === 'w' ? p.type.toUpperCase() : p.type;
    }
    if (vide) row += vide;
    rows.push(row);
  }
  return `${rows.join('/')} ${trait} - - 0 1`;
}
// Choix de l'ordinateur : le roi d'abord, bien à l'abri ; ensuite des pièces pas trop exposées.
export function posePc(board, col, reste, rand = Math.random) {
  const types = ORDRE_PIECES.filter((t) => reste[t] > 0);
  if (!types.length) return null;
  const type = reste.k ? 'k' : types[Math.floor(rand() * types.length)];
  const cases = casesPosables(board, col, type);
  if (!cases.length) return null;
  const o = other(col);
  const fond = col === 'w' ? 1 : 8;
  let best = null;
  let bs = -1e9;
  for (const s of cases) {
    const r = +s[1];
    const dist = Math.abs(r - fond); // 0 = dernière rangée
    let sc = rand() * 4;
    if (type === 'k') sc += (dist === 0 ? 6 : -dist * 3) + (['a', 'h'].includes(s[0]) ? -1 : 0);
    else if (type === 'p') sc += dist === 1 ? 3 : dist === 2 ? 1.5 : 0;
    else sc += dist <= 1 ? 2 : 0;
    if (type !== 'k' && attaquePar(board, s, o) && !attaquePar(board, s, col)) sc -= 6;
    if (sc > bs) { bs = sc; best = s; }
  }
  return { type, sq: best };
}

// ---------- Pièce imposée ----------
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// On tire une des pièces qui peuvent bouger (chaque pièce a la même chance), on annonce son type.
export function pieceImposee(chess, graine, ply) {
  const ms = chess.moves({ verbose: true });
  const pieces = [...new Set(ms.map((m) => m.from))].sort();
  if (!pieces.length) return null;
  const sq = pieces[hash(`${graine}:${ply}`) % pieces.length];
  return chess.get(sq).type;
}
