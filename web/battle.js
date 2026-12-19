// Moteur des « battles » : échecs sans roi, sans échec ni roque ni prise en passant.
// Les Blancs (le joueur) gagnent en prenant toutes les pièces noires ; ils perdent si un pion noir
// arrive sur la 1re rangée, s'ils n'ont plus de pièces, ou s'ils dépassent le nombre de coups permis.
// Un pion blanc qui arrive au bout devient une dame. Un camp sans coup possible passe son tour.
// Échiquier : Int8Array(64), case = rangée * 8 + colonne (a1 = 0, h8 = 63) ; > 0 = blanc, < 0 = noir.
// Pièces : 1 pion, 2 cavalier, 3 fou, 4 tour, 5 dame.

export const P = 1, N = 2, B = 3, R = 4, Q = 5;
export const LETTRE = { 1: 'p', 2: 'n', 3: 'b', 4: 'r', 5: 'q' };
const VAL = [0, 1, 3, 3.2, 5, 9];
const DN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const DB = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const DR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DQ = DB.concat(DR);
const FILES = 'abcdefgh';
export const sqName = (i) => FILES[i & 7] + ((i >> 3) + 1);
export const sqIdx = (s) => (+s[1] - 1) * 8 + FILES.indexOf(s[0]);

// Coup codé : from | to << 6 | promotion << 12
export function genMoves(bd, col) {
  const out = [];
  const s = col === 'w' ? 1 : -1;
  for (let i = 0; i < 64; i++) {
    const v = bd[i] * s;
    if (v <= 0) continue;
    const f = i & 7;
    const r = i >> 3;
    if (v === P) {
      const d = s;
      const r1 = r + d;
      if (r1 < 0 || r1 > 7) continue;
      const promo = (col === 'w' && r1 === 7) || (col === 'b' && r1 === 0) ? 1 : 0;
      const t1 = r1 * 8 + f;
      if (!bd[t1]) {
        out.push(i | (t1 << 6) | (promo << 12));
        const start = col === 'w' ? 1 : 6;
        const t2 = (r + 2 * d) * 8 + f;
        if (r === start && !bd[t2]) out.push(i | (t2 << 6));
      }
      for (const df of [-1, 1]) {
        const ff = f + df;
        if (ff < 0 || ff > 7) continue;
        const t = r1 * 8 + ff;
        if (bd[t] * s < 0) out.push(i | (t << 6) | (promo << 12));
      }
    } else if (v === N) {
      for (const [a, b] of DN) {
        const ff = f + a; const rr = r + b;
        if (ff < 0 || ff > 7 || rr < 0 || rr > 7) continue;
        const t = rr * 8 + ff;
        if (bd[t] * s <= 0) out.push(i | (t << 6));
      }
    } else {
      const dirs = v === B ? DB : v === R ? DR : DQ;
      for (const [a, b] of dirs) {
        let ff = f + a; let rr = r + b;
        while (ff >= 0 && ff <= 7 && rr >= 0 && rr <= 7) {
          const t = rr * 8 + ff;
          if (bd[t] * s > 0) break;
          out.push(i | (t << 6));
          if (bd[t]) break;
          ff += a; rr += b;
        }
      }
    }
  }
  return out;
}
export const mFrom = (m) => m & 63;
export const mTo = (m) => (m >> 6) & 63;
export const mPromo = (m) => (m >> 12) & 1;

// Joue le coup ; renvoie ce qu'il faut pour l'annuler.
export function make(bd, m) {
  const fr = m & 63; const to = (m >> 6) & 63;
  const cap = bd[to]; const pc = bd[fr];
  bd[to] = mPromo(m) && pc > 0 ? Q : pc; // pion noir au bout : il reste pion (défaite des Blancs)
  bd[fr] = 0;
  return cap;
}
export function unmake(bd, m, cap) {
  const fr = m & 63; const to = (m >> 6) & 63;
  const pc = bd[to];
  bd[fr] = mPromo(m) && pc > 0 ? P : pc;
  bd[to] = cap;
}

// Fin de partie ? 'win' / 'lose' / null (du point de vue des Blancs).
export function etat(bd) {
  let w = 0; let b = 0;
  for (let i = 0; i < 64; i++) {
    if (bd[i] > 0) w++;
    else if (bd[i] < 0) { b++; if (bd[i] === -P && i < 8) return 'lose'; }
  }
  if (!b) return 'win';
  if (!w) return 'lose';
  return null;
}

// Évaluation du point de vue des Blancs.
const AVANCE = [0, 6, 2.2, 1.1, 0.5, 0.2, 0, 0]; // bonus d'un pion noir selon sa rangée (1 = à un pas)
function evalW(bd) {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const v = bd[i];
    if (!v) continue;
    if (v > 0) s += VAL[v] + (v === P ? (i >> 3) * 0.15 : 0);
    else s -= VAL[-v] + (v === -P ? AVANCE[i >> 3] : 0);
  }
  return s;
}

const GRAND = 100000;
let noeuds = 0;
function nega(bd, col, depth, alpha, beta, ply) {
  noeuds++;
  const e = etat(bd);
  const sgn = col === 'w' ? 1 : -1;
  if (e) return (e === 'win' ? GRAND - ply : -GRAND + ply) * sgn;
  if (depth <= 0) return evalW(bd) * sgn;
  const ms = genMoves(bd, col);
  const o = col === 'w' ? 'b' : 'w';
  if (!ms.length) return -nega(bd, o, depth - 1, -beta, -alpha, ply + 1); // passe
  // Prises d'abord (gros butin, petit attaquant).
  ms.sort((x, y) => score(bd, y) - score(bd, x));
  let best = -Infinity;
  for (const m of ms) {
    const cap = make(bd, m);
    const v = -nega(bd, o, depth - 1, -beta, -alpha, ply + 1);
    unmake(bd, m, cap);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}
function score(bd, m) {
  const cap = bd[(m >> 6) & 63];
  return (cap ? 10 * VAL[Math.abs(cap)] - VAL[Math.abs(bd[m & 63])] : 0) + (mPromo(m) ? 50 : 0);
}

// Meilleur coup pour « col » ; bruit = part de hasard (niveaux faciles).
export function meilleurCoup(bd, col, depth, bruit = 0, rand = Math.random) {
  const ms = genMoves(bd, col);
  if (!ms.length) return null;
  const o = col === 'w' ? 'b' : 'w';
  ms.sort((x, y) => score(bd, y) - score(bd, x));
  let best = null; let bv = -Infinity;
  noeuds = 0;
  for (const m of ms) {
    const cap = make(bd, m);
    const v = -nega(bd, o, depth - 1, -Infinity, Infinity, 1) + (bruit ? (rand() - 0.5) * bruit : 0);
    unmake(bd, m, cap);
    if (v > bv) { bv = v; best = m; }
  }
  return best;
}
export const derniersNoeuds = () => noeuds;

// Construit l'échiquier d'un niveau : { w: 'Qd1 Qe1', b: 'Pa7 Pb7 …' }
export function plateau(niv) {
  const bd = new Int8Array(64);
  const T = { P, N, B, R, Q };
  for (const [col, s] of [['w', 1], ['b', -1]]) {
    for (const x of niv[col].split(' ')) if (x) bd[sqIdx(x.slice(1))] = T[x[0]] * s;
  }
  return bd;
}
// FEN (pièces seulement) pour l'affichage avec chessground.
export function fenDe(bd) {
  const rows = [];
  for (let r = 7; r >= 0; r--) {
    let row = ''; let n = 0;
    for (let f = 0; f < 8; f++) {
      const v = bd[r * 8 + f];
      if (!v) { n++; continue; }
      if (n) { row += n; n = 0; }
      row += v > 0 ? LETTRE[v].toUpperCase() : LETTRE[-v];
    }
    if (n) row += n;
    rows.push(row);
  }
  return rows.join('/');
}

// Niveaux, du plus facile au plus dur. prof = profondeur de calcul des Noirs ; bruit = hasard ;
// max = nombre de coups permis aux Blancs.
const rang = (r, cols = 'abcdefgh', t = 'P') => [...cols].map((c) => t + c + r).join(' ');
export const NIVEAUX_B = [
  { id: 1, w: 'Qd1', b: rang(7, 'cdef'), prof: 1, bruit: 2, max: 30 },
  { id: 2, w: 'Ra1 Rh1', b: rang(7, 'bcdefg'), prof: 1, bruit: 1.5, max: 35 },
  { id: 3, w: 'Qd1 Ra1', b: rang(7), prof: 2, bruit: 1, max: 40 },
  { id: 4, w: 'Nb1 Bc1 Bf1 Ng1', b: rang(7, 'abcdef'), prof: 2, bruit: 1, max: 45 },
  { id: 5, w: 'Qc1 Qd1 Qe1', b: rang(7) + ' ' + rang(6), prof: 2, bruit: 0.5, max: 50 },
  { id: 6, w: 'Ra1 Qd1 Rh1', b: rang(7) + ' Nb8 Ng8', prof: 2, bruit: 0.5, max: 50 },
  { id: 7, w: 'Nb1 Nc1 Nd1 Ne1 Nf1', b: rang(7) + ' ' + rang(6), prof: 2, bruit: 0.3, max: 60 },
  { id: 8, w: 'Bc1 Bd1 Be1 Bf1', b: rang(7) + ' ' + rang(6, 'cdef'), prof: 2, bruit: 0.3, max: 55 },
  { id: 9, w: 'Qd1', b: rang(7), prof: 2, bruit: 0.2, max: 50 },
  { id: 10, w: 'Qa1 Qc1 Qf1 Qh1', b: rang(8, 'abcdefgh', 'N') + ' Nc6 Nf6', prof: 2, bruit: 0.2, max: 50 },
  { id: 11, w: 'Ra1 Rb1 Rg1 Rh1', b: rang(7) + ' ' + rang(6) + ' Bc8 Bf8', prof: 3, bruit: 0.2, max: 60 },
  { id: 12, w: 'Qd1 Nb1 Ng1', b: rang(7) + ' Nb8 Nc8 Nf8 Ng8', prof: 3, bruit: 0.1, max: 60 },
  { id: 13, w: 'Ra1 Rh1', b: rang(7) + ' Bc8 Bf8', prof: 3, bruit: 0.1, max: 60 },
  { id: 14, w: 'Qc1 Qd1 Qf1', b: rang(7) + ' ' + rang(6, 'cdef') + ' Ra8 Rh8', prof: 3, bruit: 0, max: 60 },
  { id: 15, w: 'Qd1 Bc1 Bf1', b: rang(7) + ' ' + rang(6) + ' Nb8 Ng8 Bc8 Bf8', prof: 3, bruit: 0, max: 70 },
  // Deuxième série : l'ordinateur calcule plus loin et ses pièces sont plus fortes.
  { id: 16, w: 'Ra1 Rd1 Rh1', b: rang(7) + ' Nb8 Ng8 Bc8', prof: 3, bruit: 0, max: 60 },
  { id: 17, w: rang(2) + ' Qd1', b: rang(7) + ' Nb8 Ng8 Ra8', prof: 3, bruit: 0, max: 80 },
  { id: 18, w: 'Qd1 Qe1', b: rang(7) + ' ' + rang(6), prof: 3, bruit: 0, max: 60 },
  { id: 19, w: 'Bb1 Bc1 Bd1 Be1 Bf1 Bg1', b: rang(7) + ' ' + rang(6) + ' Nb8 Ng8', prof: 3, bruit: 0, max: 80 },
  { id: 20, w: 'Na1 Nb1 Nc1 Nd1 Ne1 Nf1 Ng1 Nh1', b: rang(7) + ' ' + rang(6, 'bcdefg') + ' Rd8', prof: 3, bruit: 0, max: 80 },
  { id: 21, w: 'Qc1 Qd1 Qe1 Qf1', b: rang(8, 'abcdefgh', 'N') + ' ' + rang(7), prof: 3, bruit: 0, max: 80 },
  { id: 22, w: rang(2) + ' Ra1 Nb1 Bc1 Bf1 Ng1 Rh1', b: rang(7) + ' Ra8 Nb8 Bc8 Bf8 Ng8 Rh8', prof: 3, bruit: 0, max: 90 },
  { id: 23, w: 'Ra1 Rb1 Rc1 Rf1 Rg1 Rh1', b: rang(7) + ' ' + rang(6, 'cdef') + ' Nb8 Ng8', prof: 3, bruit: 0, max: 90 },
  { id: 24, w: rang(2) + ' Nb1 Ng1', b: rang(7) + ' Bc8 Bf8', prof: 3, bruit: 0, max: 80 },
  { id: 25, w: 'Qc1 Qe1 Ra1 Rh1', b: rang(7) + ' ' + rang(6) + ' Ra8 Rh8', prof: 3, bruit: 0, max: 90 },
  { id: 26, w: 'Nb1 Nc1 Ne1 Nf1 Ng1', b: rang(7) + ' ' + rang(6) + ' Bc8', prof: 3, bruit: 0, max: 70 },
  { id: 27, w: rang(2) + ' Qd1 Ra1 Rh1', b: rang(7) + ' Nb8 Bc8 Qd8 Bf8 Ng8', prof: 4, bruit: 0, max: 100 },
  { id: 28, w: 'Qb1 Qc1 Qf1 Qg1', b: rang(8, 'abcdefgh', 'B') + ' ' + rang(7), prof: 3, bruit: 0, max: 80 },
  { id: 29, w: 'Qb1 Qc1 Qd1 Qe1 Qf1 Qg1', b: rang(7) + ' Ra8 Rb8 Nc8 Nf8 Rg8 Rh8', prof: 3, bruit: 0, max: 110 },
  { id: 30, w: 'Qa1 Qb1 Qc1 Qd1 Qe1 Qf1 Qg1 Qh1', b: rang(8, 'abcdefg', 'Q') + ' ' + rang(7), prof: 4, bruit: 0, max: 100 },
];

// Étoiles : 0 pièce perdue = 3, 1 = 2. Avec une grande armée (6 pièces et plus), on a droit à plus de pertes.
export function etoiles(depart, perdues) {
  const s3 = depart >= 6 ? Math.floor(depart / 4) : 0;
  const s2 = depart >= 6 ? Math.floor(depart / 2) : 1;
  return perdues <= s3 ? 3 : perdues <= s2 ? 2 : 1;
}
