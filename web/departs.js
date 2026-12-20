// Positions de départ spéciales (logique pure, sans écran) :
// - handicap : un joueur commence avec une ouverture déjà avancée (5 niveaux) ;
// - personnalisée : on enlève ou on ajoute des pièces ; vérification que la position est jouable.
import { Chess } from 'chess.js';
import { tr } from './i18n.js';

export const DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const NORMAL = { q: 1, r: 2, b: 2, n: 2 };
// Pièces « en plus » d'un camp : comme après une promotion, chacune prend la place d'un pion.
// C'est aussi une limite du moteur : il s'arrête si cette règle n'est pas respectée.
const enPlus = (n) => Object.keys(NORMAL).reduce((s, t) => s + Math.max(0, n[t] - NORMAL[t]), 0);

// ---------- Handicap ----------
// Moitié blanche de l'échiquier (rangées 4 à 1) pour chaque niveau.
export const HANDICAPS = [
  { rangs: ['4P3', '8', 'PPPP1PPP', 'RNBQKBNR'], roque: true, fr: 'Un pion au centre', en: 'One pawn in the centre' },
  { rangs: ['4P3', '2N2N2', 'PPPP1PPP', 'R1BQKB1R'], roque: true, fr: 'Un pion au centre et les 2 cavaliers sortis', en: 'One centre pawn and both knights out' },
  { rangs: ['2B1P3', '2NP1N2', 'PPP2PPP', 'R1BQK2R'], roque: true, fr: 'Deux pions, les 2 cavaliers et un fou sortis', en: 'Two pawns, both knights and a bishop out' },
  { rangs: ['2BPPB2', '2N2N2', 'PPP2PPP', 'R2Q1RK1'], roque: false, fr: 'Toutes les pièces légères sorties et le roi roqué', en: 'All minor pieces out and the king castled' },
  { rangs: ['2BPPB2', '2N2N2', 'PPP1QPPP', '3RR1K1'], roque: false, fr: 'Ouverture entièrement développée : dame et tours en place', en: 'Fully developed opening: queen and rooks in place' },
];
const miroir = (r) => [...r].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
// niv : 0 à 4 ; camp : couleur du joueur qui a de l'avance. Les Blancs commencent toujours.
export function fenHandicap(niv, camp) {
  const H = HANDICAPS[niv] || HANDICAPS[0];
  const fond = ['8', '8', 'PPPPPPPP', 'RNBQKBNR'];
  const blancs = camp === 'w' ? H.rangs : fond;
  const noirs = (camp === 'b' ? H.rangs : fond).map(miroir).reverse();
  const roques = (camp === 'w' && !H.roque ? '' : 'KQ') + (camp === 'b' && !H.roque ? '' : 'kq');
  return `${[...noirs, ...blancs].join('/')} w ${roques} - 0 1`;
}

// ---------- Outils sur les positions ----------
export function lire(fen) {
  const b = {};
  fen.split(' ')[0].split('/').forEach((rang, i) => {
    let f = 0;
    for (const x of rang) {
      if (+x) { f += +x; continue; }
      b['abcdefgh'[f] + (8 - i)] = { type: x.toLowerCase(), color: x === x.toLowerCase() ? 'b' : 'w' };
      f++;
    }
  });
  return b;
}
export function ecrire(b, trait, roques) {
  const rangs = [];
  for (let r = 8; r >= 1; r--) {
    let s = ''; let vide = 0;
    for (const f of 'abcdefgh') {
      const p = b[f + r];
      if (!p) { vide++; continue; }
      if (vide) { s += vide; vide = 0; }
      s += p.color === 'w' ? p.type.toUpperCase() : p.type;
    }
    rangs.push(s + (vide || ''));
  }
  const est = (sq, t, c) => b[sq] && b[sq].type === t && b[sq].color === c;
  const ok = { K: est('e1', 'k', 'w') && est('h1', 'r', 'w'), Q: est('e1', 'k', 'w') && est('a1', 'r', 'w'), k: est('e8', 'k', 'b') && est('h8', 'r', 'b'), q: est('e8', 'k', 'b') && est('a8', 'r', 'b') };
  return `${rangs.join('/')} ${trait} ${[...'KQkq'].filter((x) => roques.includes(x) && ok[x]).join('') || '-'} - 0 1`;
}
export function compter(fen) {
  const n = { w: { k: 0, q: 0, r: 0, b: 0, n: 0, p: 0 }, b: { k: 0, q: 0, r: 0, b: 0, n: 0, p: 0 }, total: 0 };
  for (const p of Object.values(lire(fen))) { n[p.color][p.type]++; n.total++; }
  return n;
}

// ---------- Personnalisée : enlever / ajouter une pièce ----------
const MAISON = { q: 'd', r: 'ah', b: 'cf', n: 'bg', p: 'edcfbgah' }; // colonnes de départ, dans l'ordre où on les remplit
const CENTRE = 'decfbgah';
const jouable = (fen) => !erreurPosition(fen) && !new Chess(fen).inCheck(); // pas d'échec dès le départ
// Renvoie la nouvelle FEN, ou null si c'est impossible.
export function ajouter(fen, col, t) {
  const n = compter(fen)[col];
  const b = lire(fen);
  const fond = col === 'w' ? 1 : 8; const d = col === 'w' ? 1 : -1;
  const f = fen.split(' ');
  const surplus = t !== 'p' && n[t] >= NORMAL[t];
  if (t === 'p' && n.p + enPlus(n) >= 8) return null;
  const cases = [...MAISON[t]].map((x) => x + (t === 'p' ? fond + d : fond));
  if (surplus && n.p + enPlus(n) >= 8) {
    // Une pièce de plus : elle remplace un pion (de préférence sur sa case de départ).
    const pions = Object.keys(b).filter((s) => b[s].color === col && b[s].type === 'p');
    const rang = (s) => (+s[1] === fond + d ? 0 : 10) + 'dechbgaf'.indexOf(s[0]);
    cases.length = 0;
    cases.push(...pions.sort((x, y) => rang(x) - rang(y)));
  } else if (t === 'p') for (const k of [2, 3]) cases.push(...[...CENTRE].map((x) => x + (fond + d * k)));
  else for (const k of [0, 1, 2, 3]) cases.push(...[...CENTRE].map((x) => x + (fond + d * k)));
  for (const sq of cases) {
    if (b[sq] && !(surplus && b[sq].type === 'p' && b[sq].color === col)) continue;
    const neuf = ecrire({ ...b, [sq]: { type: t, color: col } }, f[1], 'KQkq');
    if (jouable(neuf)) return neuf;
  }
  return null;
}
export function enlever(fen, col, t) {
  const b = lire(fen);
  const n = compter(fen)[col];
  const miennes = Object.keys(b).filter((s) => b[s].color === col && b[s].type === t);
  if (!miennes.length) return null;
  const rang = (col === 'w' ? 1 : 8) + (t === 'p' ? (col === 'w' ? 1 : -1) : 0);
  // D'abord une pièce ajoutée (hors de sa case normale), sinon la dernière case de la liste.
  const ordre = (s) => { const i = +s[1] === rang ? MAISON[t].indexOf(s[0]) : -1; return i < 0 ? 99 : i; };
  miennes.sort((x, y) => ordre(y) - ordre(x));
  const f = fen.split(' ');
  for (const sq of miennes) {
    const c = { ...b }; delete c[sq];
    // Une pièce en plus qui avait pris la place d'un pion : le pion revient.
    if (t !== 'p' && n[t] > NORMAL[t] && +sq[1] === (col === 'w' ? 2 : 7)) c[sq] = { type: 'p', color: col };
    const neuf = ecrire(c, f[1], 'KQkq');
    if (jouable(neuf)) return neuf;
  }
  return null;
}

// Message si la position ne peut pas être jouée, sinon ''.
export function erreurPosition(fen) {
  const trait = fen.split(' ')[1];
  const b = lire(fen);
  const n = compter(fen);
  for (const [k, p] of Object.entries(b)) if (p.type === 'p' && (k[1] === '1' || k[1] === '8')) return tr(`Un pion ne peut pas être en ${k}.`, `A pawn cannot be on ${k}.`);
  for (const c of ['w', 'b']) {
    const nom = c === 'w' ? tr('blanc', 'white') : tr('noir', 'black');
    const noms = c === 'w' ? tr('blanches', 'white') : tr('noires', 'black');
    if (n[c].k !== 1) return n[c].k ? tr(`Il faut un seul roi ${nom}.`, `There must be only one ${nom} king.`) : tr(`Il manque le roi ${nom}.`, `The ${nom} king is missing.`);
    if (n[c].p > 8) return tr(`Pas plus de 8 pions ${nom}s.`, `No more than 8 ${nom} pawns.`);
    const tot = Object.values(n[c]).reduce((x, y) => x + y, 0);
    if (tot > 16) return tr(`Pas plus de 16 pièces ${noms}.`, `No more than 16 ${noms} pieces.`);
    if (n[c].p + enPlus(n[c]) > 8) return tr(`Trop de pièces ${noms} : une pièce en plus doit remplacer un pion. Enlève un pion.`, `Too many ${noms} pieces: an extra piece must replace a pawn. Remove a pawn.`);
  }
  let c;
  try { c = new Chess(fen); } catch { return tr('Cette position n\'est pas valable.', 'This position is not valid.'); }
  const autre = trait === 'w' ? 'b' : 'w';
  if (c.isAttacked(c.findPiece({ type: 'k', color: autre })[0], trait)) {
    return autre === 'w' ? tr('Le roi blanc est en échec : c\'est donc aux Blancs de jouer.', 'The white king is in check, so it must be White to move.')
      : tr('Le roi noir est en échec : c\'est donc aux Noirs de jouer.', 'The black king is in check, so it must be Black to move.');
  }
  if (c.isCheckmate()) return tr('C\'est déjà échec et mat !', 'It is already checkmate!');
  if (c.isStalemate()) return tr('C\'est déjà pat : plus aucun coup possible.', 'It is already stalemate: no move left.');
  if (c.isInsufficientMaterial()) return tr('Pas assez de pièces pour gagner : c\'est nul.', 'Not enough pieces to win: it is a draw.');
  return '';
}
